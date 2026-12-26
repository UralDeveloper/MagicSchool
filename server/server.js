// Lunaris Academy — бэкенд: проверка Telegram initData, облачные сохранения, рейтинг, бот (long polling).
// Без внешних зависимостей: Node 22 (node:sqlite, fetch). Токен — только из окружения TG_BOT_TOKEN.
import http from 'node:http'
import crypto from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import * as E from '../src/engine/engine.js'
import { ACTION_FEATURE, FEATURES } from '../src/features.js'
import { VERSION } from '../src/changelog.js'
import { createAdmin } from './admin.js'
import { weekOf, TW } from '../src/data.js'
import { RAID } from '../src/raid.js'
import { createPay } from './pay.js'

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
CREATE TABLE IF NOT EXISTS world(k TEXT PRIMARY KEY, v TEXT);
CREATE INDEX IF NOT EXISTS players_level ON players(level DESC, gold DESC);`)
try { db.exec('ALTER TABLE players ADD COLUMN photo TEXT') } catch { /* колонка уже есть */ }
const q = {
  get: db.prepare('SELECT * FROM players WHERE tg_id=?'),
  ins: db.prepare('INSERT INTO players(tg_id,name,username,photo,created,updated) VALUES(?,?,?,?,?,?) ON CONFLICT(tg_id) DO UPDATE SET username=excluded.username, photo=excluded.photo'),
  save: db.prepare('UPDATE players SET save=?, version=?, level=?, gold=?, name=?, updated=? WHERE tg_id=?'),
  top: db.prepare("SELECT tg_id, name, level, gold, photo, json_extract(save,'$.fac') AS fac, json_extract(save,'$.ttl') AS ttl FROM players WHERE save IS NOT NULL AND name <> '' ORDER BY level DESC, gold DESC LIMIT 20"),
  atop: db.prepare("SELECT tg_id, name, level, photo, json_extract(save,'$.fac') AS fac, json_extract(save,'$.ttl') AS ttl, json_extract(save,'$.arena.cups') AS cups, json_extract(save,'$.arena.w') AS w, json_extract(save,'$.arena.l') AS l FROM players WHERE save IS NOT NULL AND name <> '' AND json_extract(save,'$.arena.cups') IS NOT NULL AND COALESCE(json_extract(save,'$.arena.w'),0) + COALESCE(json_extract(save,'$.arena.l'),0) > 0 ORDER BY cups DESC, level DESC LIMIT 20"),
  ttop: db.prepare("SELECT tg_id, name, level, photo, json_extract(save,'$.fac') AS fac, json_extract(save,'$.ttl') AS ttl, json_extract(save,'$.tower.wbest') AS wbest, json_extract(save,'$.tower.best') AS best FROM players WHERE save IS NOT NULL AND name <> '' AND json_extract(save,'$.tower.week') = ? AND COALESCE(json_extract(save,'$.tower.wbest'),0) > 0 ORDER BY wbest DESC, level DESC LIMIT ?"),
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

/* ---- Игровой мир: игроки в памяти (источник истины на сервере), мир аукциона ---- */
const qw = { get: db.prepare("SELECT v FROM world WHERE k='main'"), set: db.prepare("INSERT INTO world(k,v) VALUES('main',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v") }
let W = { lots: [] }
try { const r = qw.get.get(); if (r) W = JSON.parse(r.v) } catch { /* новый мир */ }
const cache = new Map(), dirty = new Set()
function getPlayer(id) {
  if (cache.has(id)) return cache.get(id)
  const r = q.get.get(id); if (!r) return null
  let S; try { S = E.migrate(r.save ? JSON.parse(r.save) : null) } catch { S = E.migrate(null) }
  cache.set(id, S); return S
}
const touch = id => dirty.add(id)
function persist(id) {
  const S = cache.get(id); if (!S) return
  const r = q.get.get(id); if (!r) return
  q.save.run(JSON.stringify(S), (r.version || 0) + 1, Math.max(1, S.lvl | 0), Math.max(0, Math.floor(S.gold)), String(S.name || '').slice(0, 24), Date.now(), id)
  dirty.delete(id)
}
const admin = createAdmin({ db, E, getPlayer, persist, touch, getW: () => W, cache, startedAt: Date.now(), version: VERSION, getCtx: () => ctxFor(null) })
const ENC_SALT = process.env.MAGIC_ENC_SALT || Math.random().toString(36).slice(2) + Date.now().toString(36)   // секрет сервера для событий охоты
const qAct = db.prepare("SELECT COUNT(*) AS n FROM players WHERE save IS NOT NULL AND name <> '' AND level >= ? AND updated > ?")
const raidN = () => qAct.get(RAID.lvl, Date.now() - RAID.activeDays * 864e5).n   // активные игроки для общего пула здоровья
const ctxFor = me => { const now = Date.now(); return { now, rng: Math.random, me, players: getPlayer, touch, winter: me == null ? true : admin.avail('winter', me, now), pets: me == null ? true : admin.avail('pets', me, now), prof: me == null ? true : admin.avail('prof', me, now), encounters: me == null ? true : admin.avail('encounters', me, now), ach: me == null ? true : admin.avail('ach', me, now), salt: ENC_SALT, raidc: admin.raidCfg(), raidN, evc: admin.evCtx(me, now) } }
setInterval(() => { try { E.worldTick(W, ctxFor(null)); for (const id of [...dirty]) persist(id); qw.set.run(JSON.stringify(W)) } catch (e) { console.error('tick', e) } }, 1000)
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => { try { for (const id of cache.keys()) persist(id); qw.set.run(JSON.stringify(W)) } catch {} process.exit(0) })

/* ---- HTTP ---- */
const send = (res, code, obj, origin) => {
  res.writeHead(code, { 'content-type': 'application/json', 'access-control-allow-origin': origin || '*', 'access-control-allow-headers': 'authorization,content-type', 'access-control-allow-methods': 'GET,POST,OPTIONS', vary: 'origin' })
  res.end(JSON.stringify(obj))
}
const body = (req, lim = 1e5) => new Promise((ok, no) => { let s = ''; req.on('data', c => { s += c; if (s.length > lim) { req.destroy(); no(new Error('big')) } }); req.on('end', () => ok(s)); req.on('error', no) })
const lastAct = new Map()
const tgApi = (m, data) => fetch(`https://api.telegram.org/bot${TOKEN}/${m}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data || {}) }).then(r => r.json())
const pay = createPay({ db, tgApi, getPlayer, persist, touch, festWin: () => admin.evCtx(null) })
const packState = (S, me) => ({ state: S, lots: E.viewLots(W, me), now: Date.now(), features: admin.featuresFor(me), tuning: admin.tuningPack(), ev: admin.evCtx(me), raid: E.viewRaid(W, me, ctxFor(me)) })

http.createServer(async (req, res) => {
  const origin = ORIGINS.includes(req.headers.origin) ? req.headers.origin : ORIGINS[0]
  if (req.method === 'OPTIONS') return send(res, 204, {}, origin)
  const path = new URL(req.url, 'http://x').pathname.replace(/^\/magic/, '')
  try {
    if (/^\/admin(\/|$)/.test(req.url.split('?')[0])) return admin.handle(req, res, new URL(req.url, 'http://x').pathname, body)
    if (path === '/api/health') return send(res, 200, { ok: true }, origin)
    const m = /^tma (.+)$/.exec(req.headers.authorization || '')
    const user = verify(m && m[1])
    if (!user) return send(res, 401, { error: 'auth' }, origin)
    const now = Date.now(), me = user.id
    const ban = admin.banMessage(me)
    if (ban && (path === '/api/state' || path === '/api/act')) return send(res, 403, { error: 'banned', message: ban }, origin)
    q.ins.run(me, [user.first_name, user.last_name].filter(Boolean).join(' '), user.username || null, safePhoto(user.photo_url), now, now)
    const S = getPlayer(me)

    if (path === '/api/state' && req.method === 'GET') {
      let toasts = []
      if (S.name) { E.useCtx(ctxFor(me)); E.regenAll(S, now); E.tickOrders(S, now); toasts = E.takeInbox(S); persist(me) }
      return send(res, 200, { ...packState(S, me), toasts }, origin)
    }
    if (path === '/api/act' && req.method === 'POST') {
      if (now - (lastAct.get(me) || 0) < 80) return send(res, 429, { error: 'slow' }, origin)
      lastAct.set(me, now)
      const b = JSON.parse(await body(req))
      const fk = ACTION_FEATURE[String(b.name)]
      if (fk && !admin.avail(fk, me, now)) {
        const at = admin.featuresFor(me, now)[fk + '_at']
        return send(res, 200, { ok: false, toasts: ['🔒 «' + FEATURES[fk] + '» пока недоступно' + (at ? ' · откроется ' + new Date(at).toLocaleString('ru-RU', { timeZone: 'Europe/Moscow', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + ' МСК' : '')], phases: [{ events: [], wait: 0 }], state: S, lots: E.viewLots(W, me), now: Date.now(), features: admin.featuresFor(me) }, origin)
      }
      const inbox = S.name ? E.takeInbox(S) : []
      const r = E.act(S, W, String(b.name), b.args || [], ctxFor(me))
      persist(me)
      return send(res, 200, { ...r, toasts: [...inbox, ...r.toasts], lots: E.viewLots(W, me), now: Date.now(), features: admin.featuresFor(me), tv: admin.tuningPack().v, ev: admin.evCtx(me), raid: E.viewRaid(W, me, ctxFor(me)) }, origin)
    }
    if (path === '/api/invoice' && req.method === 'POST') {
      if (now - (lastAct.get('inv' + me) || 0) < 2000) return send(res, 429, { error: 'slow' }, origin)
      lastAct.set('inv' + me, now)
      const b = JSON.parse(await body(req)); return send(res, 200, await pay.invoice(me, String(b.pack)), origin)
    }
    if (path === '/api/top') {
      const pub = ({ tg_id, ttl, ...r }) => ({ ...r, title: E.title({ ttl, titles: [ttl], lvl: r.level }), me: tg_id === me })
      const top = q.top.all().map(pub)
      const mine = q.get.get(me)
      const rank = mine && mine.save && S.name ? q.rank.get(mine.level, mine.level, mine.gold).rank : null
      const arena = q.atop.all().map(pub)
      const tower = q.ttop.all(weekOf(Date.now()), TW.top).map(pub)
      return send(res, 200, { top, rank, arena, tower }, origin)
    }
    send(res, 404, { error: 'not found' }, origin)
  } catch (e) { console.error(e); send(res, 500, { error: 'server' }, origin) }
}).listen(PORT, '127.0.0.1', () => console.log('API на 127.0.0.1:' + PORT))

/* ---- Бот: long polling, не требует публичного адреса ---- */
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
      const r = await tgApi('getUpdates', { offset, timeout: 30, allowed_updates: ['message', 'pre_checkout_query'] })
      for (const u of r.result || []) {
        offset = u.update_id + 1
        if (u.pre_checkout_query) { await pay.preCheckout(u.pre_checkout_query); continue }
        const m = u.message; if (m && m.successful_payment) { pay.paid(m); continue }
        if (!m || !m.text) continue
        if (m.text.startsWith('/start')) await tgApi('sendMessage', { chat_id: m.chat.id, text: '🔮 Lunaris Academy — школа магии.\nУчись, охоться на монстров, вари зелья, торгуй и строй бизнес.', reply_markup: { inline_keyboard: [[{ text: '✨ Играть', web_app: { url: WEBAPP } }]] } })
      }
    } catch (e) { console.error('poll', e.message); await new Promise(r => setTimeout(r, 5000)) }
  }
}
setup().then(poll).catch(e => console.error(e))
