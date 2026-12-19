// Админ-API игрового сервера (/admin/*): только с 127.0.0.1, заголовок X-Admin-Token == MAGIC_ADMIN_TOKEN.
// Без токена в окружении эндпойнты выключены. Правки игроков — только валидируемые операции.
// Здесь же расписание релизов (features) и баны: сервер сам решает, что доступно, по своим часам.
import crypto from 'node:crypto'
import { ITEMS, EQUIP, BOSSES, BOSS_MS, bossSlot, bossOf } from '../src/data.js'
import { FEATURES } from '../src/features.js'
import { applyTuning, checkChanges, cleanMap, buildCatalog, currentTuning, tuningVersion, paramInfo, pathOk, TuningError } from '../src/tuning.js'

const ADMIN_TOKEN = process.env.MAGIC_ADMIN_TOKEN || ''

export function createAdmin({ db, E, getPlayer, persist, touch, getW, cache, startedAt, version }) {
  db.exec(`
CREATE TABLE IF NOT EXISTS config(k TEXT PRIMARY KEY, v TEXT);
CREATE TABLE IF NOT EXISTS bans(tg_id INTEGER PRIMARY KEY, reason TEXT, ts INTEGER, by TEXT);
CREATE TABLE IF NOT EXISTS admin_log(id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, actor TEXT, action TEXT, target TEXT, detail TEXT);`)
  db.exec('CREATE TABLE IF NOT EXISTS tuning(id INTEGER PRIMARY KEY CHECK(id=1), v TEXT)')
  const cfgGet = db.prepare('SELECT v FROM config WHERE k=?'), cfgSet = db.prepare('INSERT INTO config(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v')
  const readCfg = (k, def) => { try { const r = cfgGet.get(k); return r ? JSON.parse(r.v) : def } catch { return def } }

  /* ---- баны ---- */
  const bans = new Map(db.prepare('SELECT tg_id, reason FROM bans').all().map(r => [r.tg_id, r.reason || '']))
  const banMessage = id => bans.has(id) ? 'Аккаунт заблокирован' + (bans.get(id) ? ': ' + bans.get(id) : '') : null

  /* ---- расписание релизов: {key:{enabled, releaseAt, announce}}; по умолчанию всё включено ---- */
  const defFeat = () => ({ enabled: true, releaseAt: null, announce: false })
  let feats = {}, preview = []
  const loadCfg = () => {
    const f = readCfg('features', {}); feats = {}
    for (const k of Object.keys(FEATURES)) feats[k] = { ...defFeat(), ...(f[k] || {}) }
    preview = readCfg('admin_preview', []).filter(Number.isInteger)
  }
  loadCfg()
  // доступность: задана дата — работает по ней (с момента releaseAt), иначе ручной переключатель enabled
  const isOn = (k, now) => { const f = feats[k]; return !f || (f.releaseAt ? now >= f.releaseAt : f.enabled) }
  const avail = (k, me, now = Date.now()) => preview.includes(me) || isOn(k, now)
  const featuresFor = (me, now = Date.now()) => {
    const out = {}
    for (const k of Object.keys(FEATURES)) {
      const on = avail(k, me, now); out[k] = on
      if (!on && feats[k].announce && feats[k].releaseAt) out[k + '_at'] = feats[k].releaseAt
    }
    return out
  }

  /* ---- настройки баланса (tuning): одна запись JSON {путь: значение}; применяются к данным игры сразу и при старте ---- */
  let tun = {}, tunPack = { v: '', set: {} }
  const tunSet = map => { tun = applyTuning(map); tunPack = { v: tuningVersion(tun), set: { ...tun } } }
  try { const r = db.prepare('SELECT v FROM tuning WHERE id=1').get(); tunSet(cleanMap(r ? JSON.parse(r.v) : {})) } catch (e) { console.error('tuning', e.message) }
  const tunSave = () => db.prepare('INSERT INTO tuning(id,v) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET v=excluded.v').run(JSON.stringify(tun))

  /* ---- журнал ---- */
  const logIns = db.prepare('INSERT INTO admin_log(ts,actor,action,target,detail) VALUES(?,?,?,?,?)')
  const log = (actor, action, target, detail) => logIns.run(Date.now(), String(actor || 'admin').slice(0, 40), action, target == null ? '' : String(target), detail ? JSON.stringify(detail).slice(0, 500) : '')

  const tokOk = h => {
    if (!ADMIN_TOKEN || typeof h !== 'string') return false
    const a = crypto.createHash('sha256').update(h).digest(), b = crypto.createHash('sha256').update(ADMIN_TOKEN).digest()
    return crypto.timingSafeEqual(a, b)
  }
  const local = req => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress) && !req.headers['x-forwarded-for'] && !req.headers.forwarded && !req.headers['x-real-ip']

  /* ---- операции над игроком ---- */
  class Bad extends Error {}
  const int = (v, min, max, name) => { if (!Number.isInteger(v) || v < min || v > max) throw new Bad('Неверное значение: ' + name); return v }
  const text = (s, max) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, max)
  const gift = (S, b, what) => { if (b.mail) { S.inbox.push('🎁 Вам выдано: ' + what + (b.note ? '. ' + text(b.note, 100) : '')); if (S.inbox.length > 20) S.inbox.shift() } }
  const OPS = {
    setGold: (S, b) => { S.gold = int(b.value, 0, 1e12, 'золото') },
    setGems: (S, b) => { S.gems = int(b.value, 0, 1e9, 'алмазы') },
    setLevel: (S, b) => { S.lvl = int(b.value, 1, 200, 'уровень'); S.xp = 0 },
    giveItem: (S, b) => {
      if (typeof b.id !== 'string' || !Object.prototype.hasOwnProperty.call(ITEMS, b.id)) throw new Bad('Нет такого предмета')
      const n = int(b.qty ?? 1, 1, 9999, 'количество'); S.inv[b.id] = (S.inv[b.id] || 0) + n
      gift(S, b, ITEMS[b.id].e + ' ' + ITEMS[b.id].n + ' ×' + n)
    },
    giveGear: (S, b) => {
      if (typeof b.id !== 'string' || !Object.prototype.hasOwnProperty.call(EQUIP, b.id)) throw new Bad('Нет такого снаряжения')
      const n = int(b.qty ?? 1, 1, 50, 'количество')
      if (S.gear.length + n > E.gearCap(S)) throw new Bad('Сумка снаряжения полна')
      for (let i = 0; i < n; i++) S.gear.push({ id: b.id, up: 0 })
      gift(S, b, EQUIP[b.id].e + ' ' + EQUIP[b.id].n + (n > 1 ? ' ×' + n : ''))
    },
    resetHero: S => { for (const k of Object.keys(S)) delete S[k]; Object.assign(S, E.newState('', 'fire', Date.now())) }
  }
  const row = id => db.prepare('SELECT tg_id AS id,name,username,level,gold,created,updated,version FROM players WHERE tg_id=?').get(id)

  const bossInfo = now => { const slot = bossSlot(now), id = bossOf(slot); return { slot, id, name: BOSSES[id] && BOSSES[id].n, endsAt: (slot + 1) * BOSS_MS } }

  async function handle(req, res, path, readBody) {
    const out = (code, obj) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(obj)) }
    if (!ADMIN_TOKEN || !local(req)) return out(404, { error: 'not found' })
    if (!tokOk(req.headers['x-admin-token'])) return out(403, { error: 'forbidden' })
    const actor = text(req.headers['x-admin-actor'] || 'admin', 40) || 'admin'
    const url = new URL(req.url, 'http://x'), sp = url.searchParams, now = Date.now()
    const rest = path.slice('/admin'.length)
    let b = {}
    if (req.method === 'POST') { try { b = JSON.parse((await readBody(req)) || '{}') } catch { return out(400, { error: 'bad json' }) } }
    try {
      if (rest === '/ping') return out(200, { ok: true })
      if (rest === '/stats' && req.method === 'GET') {
        const r = db.prepare(`SELECT COUNT(*) AS total, COALESCE(SUM(gold),0) AS gold, COALESCE(SUM(json_extract(save,'$.gems')),0) AS gems,
          COALESCE(SUM(updated>?),0) AS online, COALESCE(SUM(created>?),0) AS fresh FROM players WHERE save IS NOT NULL AND name <> ''`).get(now - 300000, now - 864e5)
        const w = getW()
        return out(200, { ...r, banned: bans.size, version, uptime: Math.round((now - startedAt) / 1000), cached: cache.size, lots: (w.lots || []).length, boss: bossInfo(now), now })
      }
      if (rest === '/players' && req.method === 'GET') {
        const qs = text(sp.get('q'), 40), lim = Math.min(100, +sp.get('limit') || 30), off = Math.max(0, +sp.get('offset') || 0)
        const sort = { level: 'level DESC, gold DESC', gold: 'gold DESC', new: 'created DESC' }[sp.get('sort')] || 'updated DESC'
        const w = ["save IS NOT NULL AND name <> ''"], a = []
        if (qs) { w.push('(name LIKE ? OR username LIKE ? OR tg_id = ?)'); a.push('%' + qs + '%', '%' + qs.replace(/^@/, '') + '%', /^\d+$/.test(qs) ? +qs : -1) }
        const where = w.join(' AND ')
        const total = db.prepare('SELECT COUNT(*) AS n FROM players WHERE ' + where).get(...a).n
        const rows = db.prepare('SELECT tg_id AS id,name,username,level,gold,created,updated FROM players WHERE ' + where + ' ORDER BY ' + sort + ' LIMIT ? OFFSET ?').all(...a, lim, off)
        return out(200, { total, players: rows.map(p => ({ ...p, banned: bans.has(p.id), online: now - p.updated < 300000 })) })
      }
      const pm = /^\/player\/(\d+)(?:\/(edit|ban|unban))?$/.exec(rest)
      if (pm) {
        const id = +pm[1], act = pm[2]
        if (!row(id)) return out(404, { error: 'нет такого игрока' })
        if (!act && req.method === 'GET') return out(200, { info: row(id), ban: bans.has(id) ? { reason: bans.get(id) } : null, preview: preview.includes(id), save: getPlayer(id) })
        if (req.method !== 'POST') return out(405, { error: 'method' })
        if (act === 'edit') {
          if (!Object.prototype.hasOwnProperty.call(OPS, b.op)) throw new Bad('Неизвестная операция')
          const S = getPlayer(id); if (!S.name && b.op !== 'resetHero') throw new Bad('У игрока нет героя')
          OPS[b.op](S, b); touch(id); persist(id)
          log(actor, 'edit:' + b.op, id, { value: b.value, id: b.id, qty: b.qty, mail: b.mail ? 1 : undefined })
          return out(200, { ok: true, info: row(id) })
        }
        if (act === 'ban') { const reason = text(b.reason, 120); bans.set(id, reason); db.prepare('INSERT INTO bans(tg_id,reason,ts,by) VALUES(?,?,?,?) ON CONFLICT(tg_id) DO UPDATE SET reason=excluded.reason, ts=excluded.ts, by=excluded.by').run(id, reason, now, actor); log(actor, 'ban', id, { reason }); return out(200, { ok: true }) }
        if (act === 'unban') { bans.delete(id); db.prepare('DELETE FROM bans WHERE tg_id=?').run(id); log(actor, 'unban', id); return out(200, { ok: true }) }
      }
      if (rest === '/mail' && req.method === 'POST') {
        const msg = text(b.text, 200); if (!msg) throw new Bad('Пустой текст')
        let ids
        if (b.to === 'all') ids = db.prepare("SELECT tg_id FROM players WHERE save IS NOT NULL AND name <> ''").all().map(r => r.tg_id)
        else { const id = int(+b.to, 1, 1e15, 'получатель'); if (!row(id)) throw new Bad('Нет такого игрока'); ids = [id] }
        let n = 0
        for (const id of ids) { const S = getPlayer(id); if (!S || !S.name) continue; S.inbox.push('📨 ' + msg); if (S.inbox.length > 20) S.inbox.shift(); touch(id); persist(id); n++ }
        log(actor, 'mail', b.to === 'all' ? 'all' : ids[0], { text: msg, sent: n })
        return out(200, { ok: true, sent: n })
      }
      if (rest === '/world' && req.method === 'GET') {
        const w = getW(), snaps = Object.values((w.arena && w.arena.snaps) || {}).sort((a, c) => (c.cups || 0) - (a.cups || 0)).slice(0, 50)
        const top = db.prepare("SELECT tg_id AS id,name,level,gold FROM players WHERE save IS NOT NULL AND name <> '' ORDER BY level DESC, gold DESC LIMIT 10").all()
        return out(200, { lots: w.lots || [], arena: snaps, arenaCount: Object.keys((w.arena && w.arena.snaps) || {}).length, boss: bossInfo(now), top })
      }
      if (rest === '/features' && req.method === 'GET') return out(200, { now, features: Object.entries(FEATURES).map(([key, name]) => ({ key, name, ...feats[key], live: isOn(key, now) })), preview })
      if (rest === '/features' && req.method === 'POST') {
        const nf = { ...feats }
        for (const [k, v] of Object.entries(b.features || {})) {
          if (!Object.prototype.hasOwnProperty.call(FEATURES, k) || !v || typeof v !== 'object') throw new Bad('Неизвестная функция: ' + k)
          const releaseAt = v.releaseAt == null || v.releaseAt === '' ? null : int(+v.releaseAt, 1e12, 4e12, 'дата')
          nf[k] = { enabled: !!v.enabled, releaseAt, announce: !!v.announce }
        }
        let pv = preview
        if (b.preview !== undefined) { if (!Array.isArray(b.preview) || b.preview.length > 50) throw new Bad('Неверный список предпросмотра'); pv = b.preview.map(x => int(+x, 1, 1e15, 'id')) }
        cfgSet.run('features', JSON.stringify(nf)); cfgSet.run('admin_preview', JSON.stringify(pv)); loadCfg()
        log(actor, 'features', '', { features: b.features, preview: b.preview })
        return out(200, { ok: true })
      }
      if (rest === '/log' && req.method === 'GET') {
        const lim = Math.min(200, +sp.get('limit') || 50)
        return out(200, { log: db.prepare('SELECT * FROM admin_log ORDER BY id DESC LIMIT ?').all(lim) })
      }
      if (rest === '/names' && req.method === 'GET') return out(200, { items: Object.fromEntries(Object.entries(ITEMS).map(([k, v]) => [k, v.n])), gear: Object.fromEntries(Object.entries(EQUIP).map(([k, v]) => [k, v.n])) })
      if (rest === '/catalog' && req.method === 'GET') {
        const cat = sp.get('cat') || undefined
        if (cat && !['items', 'monsters', 'equip', 'bosses', 'spells', 'shops', 'school'].includes(cat)) throw new Bad('Неизвестный раздел')
        return out(200, buildCatalog(tun, cat))
      }
      if (rest === '/tuning' && req.method === 'GET') return out(200, { v: tunPack.v, set: tun, count: Object.keys(tun).length, params: Object.keys(tun).map(k => ({ ...paramInfo(k), cur: tun[k] })) })
      if (rest === '/tuning/set' && req.method === 'POST') {
        const changes = Array.isArray(b.changes) ? b.changes : [{ path: b.path, value: b.value }]
        const next = checkChanges(tun, changes), old = tun
        tunSet(next); tunSave()
        for (const c of changes) { const was = Object.prototype.hasOwnProperty.call(old, c.path) ? old[c.path] : paramInfo(c.path).def; log(actor, 'tuning:set', c.path, { was, now: c.value, label: paramInfo(c.path).label }) }
        return out(200, { ok: true, v: tunPack.v, count: Object.keys(tun).length })
      }
      if (rest === '/tuning/reset' && req.method === 'POST') {
        if (b.all === true) {
          const n = Object.keys(tun).length; tunSet({}); tunSave(); log(actor, 'tuning:reset', 'all', { count: n })
        } else {
          const paths = Array.isArray(b.paths) ? b.paths : [b.path]
          if (!paths.length || paths.length > 200 || !paths.every(pathOk)) throw new Bad('Неизвестный параметр')
          const next = { ...tun }; for (const p of paths) { if (Object.prototype.hasOwnProperty.call(next, p)) { log(actor, 'tuning:reset', p, { was: next[p], now: paramInfo(p).def }); delete next[p] } }
          tunSet(next); tunSave()
        }
        return out(200, { ok: true, v: tunPack.v, count: Object.keys(tun).length })
      }
      return out(404, { error: 'not found' })
    } catch (e) {
      if (e instanceof Bad || e instanceof TuningError) return out(400, { error: e.message })
      console.error('admin', e); return out(500, { error: 'server' })
    }
  }
  return { handle, avail, featuresFor, banMessage, tuningPack: () => tunPack, enabled: !!ADMIN_TOKEN }
}
