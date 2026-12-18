// Lunaris Academy — бэкенд: проверка Telegram initData, облачные сохранения, рейтинг, бот (long polling).
// Без внешних зависимостей: Node 22 (node:sqlite, fetch). Токен — только из окружения TG_BOT_TOKEN.
import http from 'node:http'
import crypto from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'

const TOKEN = process.env.TG_BOT_TOKEN
if (!TOKEN) { console.error('TG_BOT_TOKEN не задан'); process.exit(1) }
const PORT = +process.env.MAGIC_PORT || 4200
const WEBAPP = process.env.WEBAPP_URL || 'https://uraldeveloper.github.io/MagicSchool/'
const DB = process.env.DB_PATH || new URL('./data.sqlite', import.meta.url).pathname
const ORIGINS = (process.env.ALLOW_ORIGINS || 'https://uraldeveloper.github.io,http://localhost:5173,http://localhost:4173').split(',')

const db = new DatabaseSync(DB)
db.exec(`
CREATE TABLE IF NOT EXISTS players(
  tg_id INTEGER PRIMARY KEY, name TEXT, username TEXT, save TEXT, version INTEGER DEFAULT 0,
  level INTEGER DEFAULT 1, gold INTEGER DEFAULT 0, created INTEGER, updated INTEGER);
CREATE INDEX IF NOT EXISTS players_level ON players(level DESC, gold DESC);`)
try { db.exec('ALTER TABLE players ADD COLUMN photo TEXT') } catch { /* колонка уже есть */ }
const q = {
  get: db.prepare('SELECT * FROM players WHERE tg_id=?'),
  ins: db.prepare('INSERT INTO players(tg_id,name,username,photo,created,updated) VALUES(?,?,?,?,?,?) ON CONFLICT(tg_id) DO UPDATE SET username=excluded.username, photo=excluded.photo'),
  save: db.prepare('UPDATE players SET save=?, version=?, level=?, gold=?, name=?, updated=? WHERE tg_id=?'),
  top: db.prepare("SELECT tg_id, name, level, gold, photo, json_extract(save,'$.fac') AS fac FROM players WHERE save IS NOT NULL AND name <> '' ORDER BY level DESC, gold DESC LIMIT 20"),
  rank: db.prepare("SELECT COUNT(*) + 1 AS rank FROM players WHERE save IS NOT NULL AND name <> '' AND (level > ? OR (level = ? AND gold > ?))")
}

/* ---- проверка initData (https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app) ---- */
const secret = crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest()
function verify(initData) {
  if (!initData) return null
  const p = new URLSearchParams(initData), hash = p.get('hash'); if (!hash) return null
  p.delete('hash')
  const str = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n')
  const h = crypto.createHmac('sha256', secret).update(str).digest('hex')
  const a = Buffer.from(h), b = Buffer.from(hash)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null
  if (Date.now() / 1000 - +p.get('auth_date') > 86400) return null
  try { return JSON.parse(p.get('user')) } catch { return null }
}

const safePhoto = u => (typeof u === 'string' && /^https:\/\/(t\.me|[a-z0-9-]+\.telegram-cdn\.org|cdn\d*\.telegram-cdn\.org)\//i.test(u) ? u : null)

/* ---- HTTP ---- */
const send = (res, code, obj, origin) => {
  res.writeHead(code, { 'content-type': 'application/json', 'access-control-allow-origin': origin || '*', 'access-control-allow-headers': 'authorization,content-type', 'access-control-allow-methods': 'GET,PUT,POST,OPTIONS', vary: 'origin' })
  res.end(JSON.stringify(obj))
}
const body = req => new Promise((ok, no) => { let s = ''; req.on('data', c => { s += c; if (s.length > 1e6) { req.destroy(); no(new Error('big')) } }); req.on('end', () => ok(s)); req.on('error', no) })

http.createServer(async (req, res) => {
  const origin = ORIGINS.includes(req.headers.origin) ? req.headers.origin : ORIGINS[0]
  if (req.method === 'OPTIONS') return send(res, 204, {}, origin)
  const path = new URL(req.url, 'http://x').pathname.replace(/^\/magic/, '')
  try {
    if (path === '/api/health') return send(res, 200, { ok: true }, origin)
    const m = /^tma (.+)$/.exec(req.headers.authorization || '')
    const user = verify(m && m[1])
    if (!user) return send(res, 401, { error: 'auth' }, origin)
    const now = Date.now()
    q.ins.run(user.id, [user.first_name, user.last_name].filter(Boolean).join(' '), user.username || null, safePhoto(user.photo_url), now, now)

    if (path === '/api/save' && req.method === 'GET') {
      const r = q.get.get(user.id)
      return send(res, 200, { save: r.save ? JSON.parse(r.save) : null, version: r.version }, origin)
    }
    if (path === '/api/save' && req.method === 'PUT') {
      const b = JSON.parse(await body(req)), r = q.get.get(user.id)
      if (!b.save || typeof b.save !== 'object') return send(res, 400, { error: 'bad' }, origin)
      if ((b.version || 0) < r.version) return send(res, 409, { error: 'conflict', save: JSON.parse(r.save), version: r.version }, origin)
      const v = r.version + 1, s = b.save
      q.save.run(JSON.stringify(s), v, Math.max(1, s.lvl | 0), Math.max(0, s.gold | 0), String(s.name || '').slice(0, 24), now, user.id)
      return send(res, 200, { version: v }, origin)
    }
    if (path === '/api/top') {
      const top = q.top.all().map(({ tg_id, ...r }) => ({ ...r, me: tg_id === user.id }))
      const mine = q.get.get(user.id)
      const rank = mine && mine.save ? q.rank.get(mine.level, mine.level, mine.gold).rank : null
      return send(res, 200, { top, rank }, origin)
    }
    send(res, 404, { error: 'not found' }, origin)
  } catch (e) { console.error(e); send(res, 500, { error: 'server' }, origin) }
}).listen(PORT, '127.0.0.1', () => console.log('API на 127.0.0.1:' + PORT))

/* ---- Бот: long polling, не требует публичного адреса ---- */
const tgApi = (m, data) => fetch(`https://api.telegram.org/bot${TOKEN}/${m}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data || {}) }).then(r => r.json())
async function setup() {
  await tgApi('deleteWebhook')
  await tgApi('setMyCommands', { commands: [{ command: 'start', description: 'Играть' }] })
  await tgApi('setChatMenuButton', { menu_button: { type: 'web_app', text: 'Играть', web_app: { url: WEBAPP } } })
  const me = await tgApi('getMe'); console.log('Бот @' + (me.result && me.result.username))
}
async function poll() {
  let offset = 0
  for (;;) {
    try {
      const r = await tgApi('getUpdates', { offset, timeout: 30, allowed_updates: ['message'] })
      for (const u of r.result || []) {
        offset = u.update_id + 1
        const m = u.message; if (!m || !m.text) continue
        if (m.text.startsWith('/start')) await tgApi('sendMessage', { chat_id: m.chat.id, text: '🔮 Lunaris Academy — школа магии.\nУчись, охоться на монстров, вари зелья, торгуй и строй бизнес.', reply_markup: { inline_keyboard: [[{ text: '✨ Играть', web_app: { url: WEBAPP } }]] } })
      }
    } catch (e) { console.error('poll', e.message); await new Promise(r => setTimeout(r, 5000)) }
  }
}
setup().then(poll).catch(e => console.error(e))
