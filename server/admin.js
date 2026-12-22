// Админ-API игрового сервера (/admin/*): только с 127.0.0.1, заголовок X-Admin-Token == MAGIC_ADMIN_TOKEN.
// Без токена в окружении эндпойнты выключены. Правки игроков — только валидируемые операции.
// Здесь же расписание релизов (features) и баны: сервер сам решает, что доступно, по своим часам.
import crypto from 'node:crypto'
import { ITEMS, EQUIP, BOSSES, BOSS_MS, bossSlot, bossOf, WINTER, winterPhase, WZONE, WBOSS, WCLICK, WCOMBO, WUP, WSHOP, WSTORY, WDAILY, WWEEKLY, WACH, WMILES, WSKINS, COS_TITLES, mechText } from '../src/data.js'
import { FEATURES } from '../src/features.js'
import { RAID, RAID_BOSSES } from '../src/raid.js'
import { createPosts, POST_BODY_MAX, Bad as PostBad } from './posts.js'
import { applyTuning, checkChanges, cleanMap, buildCatalog, currentTuning, tuningVersion, paramInfo, pathOk, TuningError } from '../src/tuning.js'

const ADMIN_TOKEN = process.env.MAGIC_ADMIN_TOKEN || ''

export function createAdmin({ db, E, getPlayer, persist, touch, getW, cache, startedAt, version, getCtx }) {
  db.exec(`
CREATE TABLE IF NOT EXISTS config(k TEXT PRIMARY KEY, v TEXT);
CREATE TABLE IF NOT EXISTS bans(tg_id INTEGER PRIMARY KEY, reason TEXT, ts INTEGER, by TEXT);
CREATE TABLE IF NOT EXISTS admin_log(id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, actor TEXT, action TEXT, target TEXT, detail TEXT);`)
  db.exec('CREATE TABLE IF NOT EXISTS tuning(id INTEGER PRIMARY KEY CHECK(id=1), v TEXT)')
  const cfgGet = db.prepare('SELECT v FROM config WHERE k=?'), cfgSet = db.prepare('INSERT INTO config(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v')
  const readCfg = (k, def) => { try { const r = cfgGet.get(k); return r ? JSON.parse(r.v) : def } catch { return def } }

  /* ---- рейды: расписание {auto, day (0=пн), hour, hours, hpMul, boss}; состояние рейда — в мире (W.raid) ---- */
  const raidDef = () => ({ auto: true, day: RAID.day, hour: RAID.hour, hours: RAID.hours, hpMul: 1, boss: '' })
  let raidC = raidDef()
  const loadRaid = () => { const o = readCfg('raid', {}), d = raidDef(); raidC = { ...d, ...(o && typeof o === 'object' ? o : {}) } }
  loadRaid()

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
  const avail = (k, me, now = Date.now()) => preview.includes(me) || evPreview(k, me) || isOn(k, now)
  const featuresFor = (me, now = Date.now()) => {
    const out = {}
    for (const k of Object.keys(FEATURES)) {
      const on = avail(k, me, now); out[k] = on
      if (!on && feats[k].announce && feats[k].releaseAt) out[k + '_at'] = feats[k].releaseAt
    }
    return out
  }

  /* ---- события: параметры запуска {id:{name,startAt,endAt,shopEndAt,lvl,cap:{battle,clicker,arena},preview:[id]}}, только отличия от кода (WINTER).
     Включение события = функция features[feature] (старый переключатель в «Релизах»); пустая запись = значения из data.js ---- */
  const EVENTS = { [WINTER.id]: { feature: 'winter', def: () => WINTER } }
  const CAPS = ['battle', 'clicker', 'arena']
  let evCfg = {}
  const loadEv = () => { const c = readCfg('events', {}); evCfg = {}; for (const id of Object.keys(EVENTS)) evCfg[id] = c && typeof c[id] === 'object' && c[id] ? c[id] : {} }
  loadEv()
  const evPreview = (k, me) => Object.keys(EVENTS).some(id => EVENTS[id].feature === k && (evCfg[id].preview || []).includes(me))
  // действующие параметры события (отличия из конфига поверх кода)
  const evResolved = id => {
    const d = EVENTS[id].def(), o = evCfg[id] || {}, cap = {}
    for (const k of CAPS) cap[k] = o.cap && Number.isInteger(o.cap[k]) ? o.cap[k] : d.cap[k]
    return { id, name: o.name || d.n, startAt: o.startAt ?? d.startAt, endAt: o.endAt ?? d.endAt, shopEndAt: o.shopEndAt ?? d.shopEndAt, lvl: o.lvl ?? d.lvl, cap }
  }
  // то же для игрока: у списка предпросмотра событие открыто независимо от дат
  const evCtx = (me, now = Date.now()) => {
    const c = evResolved(WINTER.id)
    if (me != null && (preview.includes(me) || (evCfg[WINTER.id].preview || []).includes(me))) {
      const ph = winterPhase(now, c)
      if (ph === 'before') c.startAt = now - 1000
      else if (ph === 'over') { c.endAt = now + 7 * 864e5; c.shopEndAt = c.endAt + 7 * 864e5 }
    }
    return c
  }
  let evStat = { at: 0, v: null }
  const evStats = now => {
    if (evStat.v && now - evStat.at < 15000) return evStat.v
    const r = db.prepare(`SELECT COALESCE(SUM(CASE WHEN json_extract(save,'$.ev.in')=1 THEN 1 ELSE 0 END),0) AS joined, COALESCE(SUM(json_extract(save,'$.ev.tsf')),0) AS flakes,
      COALESCE(SUM(json_extract(save,'$.ev.fs')),0) AS shards, COALESCE(SUM(json_extract(save,'$.ev.c.boss')),0) AS boss FROM players WHERE save IS NOT NULL AND name <> ''`).get()
    evStat = { at: now, v: { joined: r.joined, flakes: r.flakes, shards: r.shards, boss: r.boss } }; return evStat.v
  }
  const evView = (id, now) => {
    const c = evResolved(id), d = EVENTS[id].def(), o = evCfg[id], f = feats[EVENTS[id].feature], ph = winterPhase(now, c)
    const live = isOn(EVENTS[id].feature, now)
    const timers = { toStart: ph === 'before' ? c.startAt - now : 0, toEnd: ph === 'active' ? c.endAt - now : 0, toShop: ph === 'active' || ph === 'shop' ? c.shopEndAt - now : 0 }
    return { ...c, feature: EVENTS[id].feature, enabled: f.enabled, releaseAt: f.releaseAt, live, phase: ph, status: !live ? 'off' : ph, timers,
      def: { name: d.n, startAt: d.startAt, endAt: d.endAt, shopEndAt: d.shopEndAt, lvl: d.lvl, cap: { ...d.cap } },
      custom: { name: !!o.name, startAt: o.startAt != null, endAt: o.endAt != null, shopEndAt: o.shopEndAt != null, lvl: o.lvl != null, cap: Object.fromEntries(CAPS.map(k => [k, !!(o.cap && o.cap[k] != null)])) },
      preview: o.preview || [], stats: evStats(now) }
  }

  /* ---- описание события для просмотра в админке: данные из data.js с учётом текущих правок баланса (tuning) ---- */
  const evDetail = id => {
    const P = (path, v, o = {}) => { const ch = !!path && Object.prototype.hasOwnProperty.call(tun, path), pi = ch ? paramInfo(path) : null; return { v, path: path || '', changed: ch, def: ch && pi ? pi.def : undefined, ...o } }
    const pct = x => Math.round(x * 1000) / 10
    const iName = k => (ITEMS[k] && ITEMS[k].n) || k, iE = k => (ITEMS[k] && ITEMS[k].e) || '•'
    const mt = m => { try { return mechText(m) } catch { return m.t } }
    const lootRows = (base, list) => (list || []).map(([it, ch, a, b]) => ({ item: it, name: iName(it), e: iE(it), img: { kind: 'game', name: it }, chance: P(base + '.' + it + '.chance', pct(ch)), min: P(base + '.' + it + '.min', a), max: P(base + '.' + it + '.max', b) }))
    const gearRows = (base, list) => (list || []).map(([g, ch]) => ({ item: g, name: EQUIP[g] ? EQUIP[g].n : g, e: EQUIP[g] ? EQUIP[g].e : '•', img: { kind: 'game', name: 'gear-' + g }, chance: P(base + '.' + g + '.chance', pct(ch)) }))
    const titleName = t => (COS_TITLES[t] && COS_TITLES[t].n) || t
    const reward = o => [o.sf && o.sf + ' ❄️', o.title && 'титул «' + titleName(o.title) + '»', o.frame && 'зимняя рамка', o.chest && 'сундук', o.skin && 'облик «' + ((WSKINS[o.skin] || {}).n || o.skin) + '»'].filter(Boolean).join(' + ')
    // изображения события: где используется
    const imgs = [], seen = new Set()
    const addImg = (group, label, kind, name) => { const k = kind + '/' + name; if (seen.has(k)) return; seen.add(k); imgs.push({ group, label, kind, name }) }
    addImg('Баннер и валюты', 'Баннер события', 'game', 'winter-event-banner'); addImg('Баннер и валюты', 'Снежинка (валюта)', 'game', 'ev-snowflake')
    addImg('Кликер', 'Кристалл «Ледяное Сердце»', 'game', 'ev-crystal'); addImg('Кликер', 'Кристалл: клик', 'game', 'ev-crystal-hit')
    addImg('Оформление', 'Зимняя рамка', 'game', 'ev-frame'); addImg('Оформление', 'Снежная сова', 'game', 'ev-owl')
    for (const m of WZONE.mons) addImg('Монстры и босс', m.n, 'monsters', m.id)
    addImg('Монстры и босс', WBOSS.n, 'monsters', 'boss-' + WBOSS.id)
    for (const [k, o] of Object.entries(WSHOP)) if (o.gi) addImg('Предметы магазина', o.n, 'game', o.gi)
    addImg('Предметы магазина', iName('relic'), 'game', 'relic')
    for (const [k, o] of Object.entries(EQUIP)) if (o.ev) addImg('Снаряжение события', o.n, 'game', 'gear-' + k)
    const mob = m => ({ id: m.id, n: m.n, e: m.e, img: { kind: 'monsters', name: m.id }, min: m.min,
      hp: P('monsters.' + m.id + '.hp', m.hp), atk: [P('monsters.' + m.id + '.atk.0', m.atk[0]), P('monsters.' + m.id + '.atk.1', m.atk[1])], gold: [P('monsters.' + m.id + '.gold.0', m.gold[0]), P('monsters.' + m.id + '.gold.1', m.gold[1])],
      xp: P('monsters.' + m.id + '.xp', m.xp), mech: m.mech.map(mt), loot: lootRows('monsters.' + m.id + '.loot', m.loot) })
    const bp = 'bosses.' + WBOSS.id
    const rules = [['Снежинок за монстра, от', P('winter.mob.0', WINTER.mob[0])], ['Снежинок за монстра, до', P('winter.mob.1', WINTER.mob[1])], ['Победа на арене, снежинок', P('winter.arenaWin', WINTER.arenaWin)],
      ['Босс: первая победа дня', P('winter.bossFirst', WINTER.bossFirst)], ['Босс: повторная победа', P('winter.bossRepeat', WINTER.bossRepeat)], ['Энергия на бой', P('winter.huntEn', WINTER.huntEn)], ['Энергия на босса', P('winter.bossEn', WINTER.bossEn)],
      ['Мин. уровень босса', P('', WINTER.bossLvl)], ['Шанс ледяного ветра, %', P('', pct(WINTER.wind))], ['Шанс праздничных огней, %', P('', pct(WINTER.lights))]].map(([n, v]) => ({ n, ...v }))
    const click = [['Максимум энергии', P('winter.click.max', WCLICK.max)], ['Секунд на 1 энергию', P('winter.click.regen', WCLICK.regenMs / 1000)], ['Осколков за клик', P('winter.click.base', WCLICK.base)],
      ['Шанс крита, %', P('winter.click.crit', pct(WCLICK.crit))], ['Множитель крита', P('winter.click.critX', WCLICK.critX)], ['Осколков за 1 снежинку', P('winter.click.rate', WCLICK.rate)],
      ['Шаг крита за уровень, %', P('', pct(WCLICK.critStep))], ['Шаг энергии за уровень', P('', WCLICK.heartStep)], ['Окно серии, мс', P('', WCLICK.comboMs)], ['Макс. уровень улучшения', P('', WCLICK.maxLvl)], ['Предел «Тихого сияния», ч', P('', WCLICK.glowHours)]].map(([n, v]) => ({ n, ...v }))
    const owned = new Map()
    for (const a of WACH) if (a.title) owned.set(a.title, 'достижение «' + a.n + '»')
    for (const m of WMILES) if (m.title) owned.set(m.title, 'контрольная награда за ' + m.at + ' осколков')
    for (const [k, o] of Object.entries(WSHOP)) if (o.g && o.g.title) owned.set(o.g.title, 'магазин: ' + o.n)
    return {
      id, images: imgs,
      quests: {
        story: WSTORY.map(x => ({ id: x.id, n: x.n, t: x.t, k: x.k, need: x.need, reward: reward(x) })),
        daily: { pool: WDAILY.map(x => ({ id: x.id, t: x.t, k: x.k, need: x.need })), perDay: 5, reward: P('winter.daily', WINTER.daily), rewardAll: P('winter.dailyAll', WINTER.dailyAll) },
        weekly: WWEEKLY.map(x => ({ id: x.id, t: x.t, k: x.k, need: x.need, reward: reward(x) }))
      },
      shop: Object.entries(WSHOP).map(([k, o]) => ({ id: k, n: o.n, e: o.e, d: o.d || '', img: o.gi ? { kind: 'game', name: o.gi } : null, cost: P('winter.shop.' + k + '.cost', o.cost), max: P('winter.shop.' + k + '.max', o.max) })),
      fights: { zone: { n: WZONE.n, e: WZONE.e, d: WZONE.d, lvl: P('winter.lvl', WINTER.lvl) }, rules, mobs: WZONE.mons.map(mob),
        boss: { id: WBOSS.id, n: WBOSS.n, e: WBOSS.e, d: WBOSS.d, img: { kind: 'monsters', name: 'boss-' + WBOSS.id }, hp: P(bp + '.hp', WBOSS.hp), atk: [P(bp + '.atk.0', WBOSS.atk[0]), P(bp + '.atk.1', WBOSS.atk[1])], gold: [P(bp + '.gold.0', WBOSS.gold[0]), P(bp + '.gold.1', WBOSS.gold[1])],
          gems: [P(bp + '.gems.0', WBOSS.gems[0]), P(bp + '.gems.1', WBOSS.gems[1])], xp: P(bp + '.xp', WBOSS.xp), def: WBOSS.def, iceRes: WBOSS.iceRes, mech: WBOSS.mech.map(mt), loot: lootRows(bp + '.loot', WBOSS.loot), gear: gearRows(bp + '.gear', WBOSS.gear) } },
      clicker: { params: click, combo: WCOMBO.map(([to, m], i) => ({ n: (i ? WCOMBO[i - 1][0] + 1 : 1) + (to >= 1e9 ? '+' : '–' + to) + ' клик в серии', v: '×' + m })),
        ups: Object.entries(WUP).map(([k, o]) => ({ id: k, n: o.n, e: o.e, d: o.d, hour: o.hour || null, cost: o.cost.map((c, i) => P('winter.up.' + k + '.cost.' + i, c)) })), miles: WMILES.map(m => ({ at: m.at, reward: reward(m) })),
        skins: Object.entries(WSKINS).map(([k, o]) => ({ id: k, n: o.n })) },
      ach: { list: WACH.map(a => ({ id: a.id, n: a.n, t: a.t, k: a.k, need: a.need, reward: reward(a) })), titles: Object.entries(COS_TITLES).filter(([k]) => k.startsWith('tw_')).map(([k, o]) => ({ id: k, n: o.n, from: owned.get(k) || '—' })) }
    }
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

  const posts = createPosts({ db, webapp: process.env.WEBAPP_URL || 'https://uraldeveloper.github.io/MagicSchool/', getBans: () => bans, log, playerIds: () => db.prepare("SELECT tg_id FROM players WHERE save IS NOT NULL AND name <> ''").all().map(r => r.tg_id) })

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
      if (typeof b.id === 'string' && /^egg_[0-4]$/.test(b.id)) {   // яйцо питомца: egg_<редкость 0..4>
        const n = int(b.qty ?? 1, 1, 12, 'количество'), r = Number(b.id[4]); if (!S.pets) S.pets = { own: [], act: [], eggs: [], inc: [], is: 0, as: 0, n: 1 }
        for (let i = 0; i < n; i++) S.pets.eggs.push({ r, el: '' })
        return gift(S, b, '🥚 Яйцо питомца (' + ['обычное', 'необычное', 'редкое', 'эпическое', 'легендарное'][r] + ')' + (n > 1 ? ' ×' + n : ''))
      }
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
    if (req.method === 'POST') { try { b = JSON.parse((await readBody(req, /^\/admin\/posts\/\d+\/image$/.test(path) ? POST_BODY_MAX : undefined)) || '{}') } catch { return out(400, { error: 'bad json' }) } }
    try {
      if (rest.startsWith('/posts')) { const r = await posts.handle(rest, req.method, b, actor); if (r !== undefined) return out(200, r) }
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
      if (rest === '/events' && req.method === 'GET') return out(200, { now, events: Object.keys(EVENTS).map(id => evView(id, now)), preview })
      const ed = /^\/events\/([A-Za-z0-9_]+)$/.exec(rest)
      if (ed && req.method === 'GET' && Object.prototype.hasOwnProperty.call(EVENTS, ed[1])) return out(200, { event: evView(ed[1], now), detail: evDetail(ed[1]) })
      const em = /^\/events\/(set|start|end|extend)$/.exec(rest)
      if (em && req.method === 'POST') {
        const id = String(b.id || ''); if (!Object.prototype.hasOwnProperty.call(EVENTS, id)) throw new Bad('Неизвестное событие')
        const fk = EVENTS[id].feature, o = { ...evCfg[id], cap: { ...(evCfg[id].cap || {}) } }, f = { ...feats[fk] }, ch = {}
        const date = (v, name) => int(+v, 1e12, 4e12, name)
        const cur = evResolved(id), sec = x => Math.floor(x / 1000) * 1000
        if (em[1] === 'set') {
          for (const k of ['startAt', 'endAt', 'shopEndAt']) if (b[k] !== undefined) { if (b[k] === null || b[k] === '') delete o[k]; else o[k] = date(b[k], k); ch[k] = o[k] ?? null }
          if (b.lvl !== undefined) { if (b.lvl === null || b.lvl === '') delete o.lvl; else o.lvl = int(+b.lvl, 1, 200, 'уровень'); ch.lvl = o.lvl ?? null }
          if (b.name !== undefined) { const t = text(b.name, 80); if (t && t !== EVENTS[id].def().n) o.name = t; else delete o.name; ch.name = o.name ?? null }
          if (b.cap !== undefined) {
            if (!b.cap || typeof b.cap !== 'object') throw new Bad('Неверные лимиты')
            for (const k of CAPS) if (b.cap[k] !== undefined) { if (b.cap[k] === null || b.cap[k] === '') delete o.cap[k]; else o.cap[k] = int(+b.cap[k], 0, 1e5, 'лимит'); (ch.cap = ch.cap || {})[k] = o.cap[k] ?? null }
          }
          if (b.preview !== undefined) { if (!Array.isArray(b.preview) || b.preview.length > 50) throw new Bad('Неверный список предпросмотра'); o.preview = [...new Set(b.preview.map(x => int(+x, 1, 1e15, 'id')))]; ch.preview = o.preview }
          if (b.enabled !== undefined) { f.enabled = !!b.enabled; f.releaseAt = null; f.announce = false; ch.enabled = f.enabled }
        } else if (em[1] === 'start') {
          const t = sec(now), n = { ...cur, startAt: t }, span = Math.max(864e5, cur.endAt - cur.startAt), gap = Math.max(0, cur.shopEndAt - cur.endAt)
          if (cur.endAt <= t) { n.endAt = t + span; n.shopEndAt = n.endAt + gap }
          o.startAt = n.startAt; o.endAt = n.endAt; o.shopEndAt = Math.max(n.shopEndAt, n.endAt)
          f.enabled = true; f.releaseAt = null; f.announce = false; ch.startAt = o.startAt; ch.endAt = o.endAt; ch.shopEndAt = o.shopEndAt
        } else if (em[1] === 'end') {
          const t = sec(now) - 1000
          if (cur.startAt > t) throw new Bad('Событие ещё не началось')
          o.endAt = Math.min(cur.endAt, t); if (b.shop) o.shopEndAt = o.endAt; else o.shopEndAt = Math.max(cur.shopEndAt, o.endAt)
          ch.endAt = o.endAt; ch.shopEndAt = o.shopEndAt
        } else {
          const days = int(+b.days, 1, 365, 'дней')
          o.endAt = cur.endAt + days * 864e5; o.shopEndAt = cur.shopEndAt + days * 864e5; ch.endAt = o.endAt; ch.shopEndAt = o.shopEndAt; ch.days = days
        }
        const r = { ...cur, ...o, cap: { ...cur.cap, ...o.cap } }
        if (!(r.startAt < r.endAt && r.endAt <= r.shopEndAt)) throw new Bad('Даты: начало < конец <= конец магазина')
        if (!Object.keys(o.cap).length) delete o.cap
        const all = { ...readCfg('events', {}), [id]: o }
        cfgSet.run('events', JSON.stringify(all))
        if (Object.keys(ch).includes('enabled') || em[1] === 'start') { const nf = { ...feats, [fk]: f }; cfgSet.run('features', JSON.stringify(nf)) }
        loadEv(); loadCfg(); evStat = { at: 0, v: null }
        log(actor, 'event:' + em[1], id, ch)
        return out(200, { ok: true, event: evView(id, Date.now()) })
      }
      if (rest === '/raid' && req.method === 'GET') return out(200, { now, cfg: raidC, ...E.raidSummary(getW(), getCtx()) })
      if (rest === '/raid' && req.method === 'POST') {
        const W = getW(), ctx = getCtx(), op = String(b.op || ''), fail = fn => { try { return fn() } catch (e) { throw new Bad(e.message) } }
        let res, ch = {}
        if (op === 'set') {
          const c = { ...raidC }
          if (b.auto !== undefined) c.auto = !!b.auto
          if (b.day !== undefined) c.day = int(+b.day, 0, 6, 'день недели')
          if (b.hour !== undefined) c.hour = int(+b.hour, 0, 23, 'час')
          if (b.hours !== undefined) c.hours = int(+b.hours, 1, 336, 'длительность, ч')
          if (b.hpMul !== undefined) { const v = +b.hpMul; if (!(v >= 0.1 && v <= 100)) throw new Bad('Множитель здоровья: 0.1–100'); c.hpMul = v }
          if (b.boss !== undefined) { if (b.boss && !Object.prototype.hasOwnProperty.call(RAID_BOSSES, b.boss)) throw new Bad('Неизвестный рейд-босс'); c.boss = b.boss || '' }
          cfgSet.run('raid', JSON.stringify(c)); loadRaid(); ch = c; res = E.raidSummary(W, getCtx())
        } else if (op === 'start') {
          const hours = b.hours === undefined ? undefined : int(+b.hours, 1, 336, 'длительность, ч'), mul = b.hpMul === undefined ? undefined : +b.hpMul
          if (mul !== undefined && !(mul >= 0.1 && mul <= 100)) throw new Bad('Множитель здоровья: 0.1–100')
          if (b.boss && !Object.prototype.hasOwnProperty.call(RAID_BOSSES, b.boss)) throw new Bad('Неизвестный рейд-босс')
          res = fail(() => E.raidStart(W, ctx, { boss: b.boss || undefined, hours, mul })); ch = { boss: res.raid.boss, hours, hpMul: mul, hp: res.raid.hp }
        } else if (op === 'end') res = fail(() => E.raidStop(W, ctx))
        else if (op === 'reset') { if (b.confirm !== true) throw new Bad('Сброс удаляет рейд без наград: передайте confirm: true'); res = E.raidReset(W, ctx) }
        else throw new Bad('Неизвестная операция')
        log(actor, 'raid:' + op, res.raid ? res.raid.id : '', ch)
        return out(200, { ok: true, cfg: raidC, ...res })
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
      if (e instanceof Bad || e instanceof PostBad || e instanceof TuningError) return out(400, { error: e.message })
      console.error('admin', e); return out(500, { error: 'server' })
    }
  }
  return { handle, avail, featuresFor, evCtx, raidCfg: () => raidC, banMessage, tuningPack: () => tunPack, enabled: !!ADMIN_TOKEN }
}
