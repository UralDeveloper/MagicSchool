// Игровой движок Lunaris Academy: чистая логика без Vue и браузера.
// Один и тот же код работает на сервере (источник истины) и локально в браузере (режим без Telegram).
import { FAC, SK, HERBS, MATS, RECIPES, ITEMS, BIZ, TITLES, NPC, REGEN, LESSONS, SPELLS, ZONES, SLOTS, EQUIP, ARENA, LEAGUES, ARENA_SHOP, leagueIdx, GEAR_DROPS, GEAR_MAX_UP, CAP, gearStats, upCost, gearValue, newGearInst, rollMod, QR, MODP, MOD_MAX, qOf, modsOf, reforgeCost, enchantCost, canEnchant, GEM_SWAP, gemRate, LESSON_CD, NAME_COST, BIZ_MAX, BIZ_HOURS, BIZ_UP, SCHOOL, xpNeed, examChance, DAY_LIM, COS_TITLES, GEM_SHOP, gemCost, CLICKER, CLICKER_SHOP, weekOf, clickPower, clickerSet, BOSSES, BOSS_LVL, bossSlot, bossOf, bossStats, WINTER, winterPhase, WZONE, WCLICK, winterCombo, WUP, WMILES, WSKINS, WSTORY, WDAILY, WWEEKLY, WACH, WSHOP, winterDaily, winterBossStats, TW, TW_STEP, TW_PICK, TOWER_SHOP, PROF, PF, PSLOT, profNeed, profMul, profBonus } from '../data.js'
import { ELEM, QUAL } from '../data.js'
import { COS, cosOf, cosTitleKey, BACK } from '../cosmetics.js'
import { ENC, EVENTS, RIDDLES, ZPOOL, BUFF_N, ST_N, encScale, encRng } from '../encounters.js'
import { PT, PT_DROP, PET_SHOP, PETS, petNeed, petStat, petPower, eggMs, speedCost, breedCost } from '../data.js'
import { RAID, RAID_TH, RAID_PERS, RAID_BOSSES, RAID_IDS, raidTier, raidMonster, raidHp, raidNext, raidDay } from '../raid.js'
import { MODS, AFFIXES, modFx, pickMods, towerMonster, isBossFloor, isPickFloor, startMax, milestone, floorCoins } from '../tower.js'
import { ADS, ADS_KINDS, defaultAds } from '../ads.js'
import { PASS, passReward, passLevel } from '../pass.js'
import { ACHS, AC, COLS, colEntries, colHas, colStage, colTaken, colReward, achTier, achTaken, achReward, achBonus, defaultAc } from '../ach.js'
import { ACH, achRank, achGold, achGems, besList, BES_GOLD } from '../achievements.js'
import { STEPS, UNLOCKS, unlocked, guideState } from '../guide.js'
import { SUB, defaultSub, cleanSub, subActive, subCanClaim, subDay, subTower, subGrow } from '../sub.js'
import { Q_DONE, dailyList, weeklyList, dailyReward, dailyBonus, weeklyReward, weeklyBonus, dayOfQ, weekOfQ } from '../quests.js'
import { DG, DIFFS, DUNGEONS, dgLevel, dgPlan, dgMonster } from '../dungeons.js'
import { talentBonus, talBlock, talRank, talSpent, resetCost, facCost, facReadyAt, facBlock, defaultTf, cleanTf, cleanTal, TALENTS, spellOk, spMp, elOf } from '../talents.js'

const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k)
const int = (v, min, max) => Number.isInteger(v) && v >= min && v <= max
let CS = null, NOW = Date.now(), RNG = Math.random, OUT = null, ME = null, CTX = null, WRL = null
const rnd = (a, b) => a + Math.floor(RNG() * (b - a + 1))
const uid = () => NOW.toString(36) + Math.floor(RNG() * 1e9).toString(36)

/* ---------- состояние игрока ---------- */
const startInv = () => { const o = {}; if (SCHOOL.startMoon > 0) o.moon = SCHOOL.startMoon; if (SCHOOL.startDew > 0) o.dew = SCHOOL.startDew; return o }
export const newState = (name = '', fac = 'fire', now = Date.now()) => ({
  v: 2, name, fac, lvl: 1, xp: 0, gold: SCHOOL.startGold, gems: SCHOOL.startGems, energy: SCHOOL.startEnergy, et: now, rep: 0,
  sk: { spell: { l: 1, xp: 0 }, potion: { l: 1, xp: 0 }, herb: { l: 1, xp: 0 } },
  inv: startInv(), plots: Array(SCHOOL.startPlots).fill(null), queue: [], orders: [], biz: {}, bizAt: now,
  hp: SCHOOL.startHp, mp: SCHOOL.startMp, equip: { weapon: null, robe: null, amulet: null, ring: null }, gear: [], ht: now, mt: now, fight: null, luck: false, inbox: [], guide: guideState(),
  daily: '', streak: 0, nameN: 0, dl: { d: 0, n: {} }, att: {}, lcd: {}, stats: { sold: 0, earned: 0, crafted: 0, orders: 0, lessons: 0, planted: 0, harvested: 0, wins: 0, casts: 0, lots: 0, bids: 0, gcrafted: 0, equipped: 0, duels: 0, clicks: 0, bosses: 0 },
  arena: defaultArena(now), arenaTokens: 0, gb: {}, titles: [], ttl: '', clicker: defaultClicker(now), boss: defaultBoss(), ev: defaultEv(now), q: defaultQuests(now), ach: {}, bes: {}, dg: defaultDg(), tal: {}, tf: defaultTf(), tower: defaultTower(now), pets: defaultPets(now), prof: defaultProf(), enc: defaultEnc(), ac: defaultAc(), ads: defaultAds(), sub: defaultSub(), cos: defaultCos(), back: defaultBack(now), pass: defaultPass()
})
// приведение сохранения старого формата к текущему (старые лоты возвращают предметы и ставки)
export function migrate(raw, now = Date.now()) {
  const S = Object.assign(newState('', 'fire', now), raw || {})
  if (Array.isArray(S.lots)) {
    for (const l of S.lots) { if (!has(ITEMS, l.id)) continue; if (l.mine) S.inv[l.id] = (S.inv[l.id] || 0) + l.qty; else if (l.leader === 'me') S.gold += l.bid }
    delete S.lots
  }
  delete S.ts
  if (!Array.isArray(S.inbox)) S.inbox = []
  S.stats = { ...newState().stats, ...(raw && raw.stats) }
  if (!(raw && raw.guide)) {  // сохранение до путеводителя: не показываем старичкам уже пройденное и не выдаём награды
    S.guide = guideState()
    if (S.name) { for (const st of STEPS) S.guide.done[st.id] = true; for (const u of UNLOCKS) if (unlocked(S, u)) S.guide.seen[u.id] = true; S.guide.done.__legacy = true }
  }
  S.equip = cleanEquip(S.equip); S.gear = (Array.isArray(S.gear) ? S.gear : []).map(cleanInst).filter(Boolean)
  if (!(raw && raw.equip)) for (const u of UNLOCKS) if (u.id.startsWith('gear:') && unlocked(S, u)) S.guide.seen[u.id] = true   // старичкам не показываем уже доступное снаряжение
  S.arena = cleanArena(raw && raw.arena, now); S.arenaTokens = Number.isInteger(S.arenaTokens) && S.arenaTokens > 0 ? Math.min(S.arenaTokens, 1e7) : 0
  S.gb = cleanCounts(S.gb, GEM_SHOP); S.titles = (Array.isArray(S.titles) ? S.titles : []).filter(t => has(COS_TITLES, t)).slice(0, 200); if (!S.titles.includes(S.ttl)) S.ttl = ''
  S.clicker = cleanClicker(S.clicker, now); S.boss = cleanBoss(S.boss); S.ev = cleanEv(S.ev, now); cleanAch(S); S.dg = cleanDg(S, now)
  S.tf = cleanTf(S.tf); S.tal = cleanTal(S.tal, S); S.tower = cleanTower(S.tower, S, now); S.pets = cleanPets(S.pets, S, now); S.prof = cleanProf(raw && raw.prof, S); S.enc = cleanEnc(raw && raw.enc); S.ac = cleanAc(raw && raw.ac, S); S.ads = cleanAds(raw && raw.ads); S.sub = cleanSub(S.sub); S.pass = cleanPass(raw && raw.pass)
  S.q = cleanQuests(raw && raw.q, S.stats, now); S.cos = cleanCos(raw && raw.cos, S); S.back = cleanBack(raw && raw.back, now)
  S.nameN = Number.isInteger(S.nameN) && S.nameN > 0 ? Math.min(S.nameN, 9999) : 0
  S.dl = cleanDl(S.dl); S.att = cleanAtt(S.att); S.lcd = cleanLcd(S.lcd, now)
  for (const id of Object.keys(S.biz)) {   // бизнес: уровень не выше BIZ_MAX, за лишние уровни возвращается половина затрат
    if (!has(BIZ, id) || !Number.isInteger(S.biz[id]) || S.biz[id] < 1) { delete S.biz[id]; continue }
    if (S.biz[id] > BIZ_MAX) { let back = 0; for (let k = BIZ_MAX; k < S.biz[id]; k++) back += BIZ[id].cost * Math.pow(1.6, k); S.gold += Math.round(back / 2); S.biz[id] = BIZ_MAX }
  }
  S.gear = S.gear.slice(0, gearCap(S))
  S.v = 2
  return S
}
const cleanDl = d => {
  const r = { d: 0, n: {} }; if (!d || typeof d !== 'object') return r
  r.d = Number.isInteger(d.d) ? d.d : 0
  if (d.n && typeof d.n === 'object') for (const k of Object.keys(d.n)) if (/^\w{1,24}$/.test(k) && Number.isInteger(d.n[k]) && d.n[k] > 0) r.n[k] = Math.min(d.n[k], 9999)
  return r
}
const cleanLcd = (c, now) => { const r = {}; if (c && typeof c === 'object') for (const k of Object.keys(c)) if (/^(spell|potion|herb)_(prac|exam)$/.test(k) && Number.isFinite(c[k]) && c[k] > now) r[k] = Math.min(c[k], now + LESSON_CD.exam); return r }
const cleanAtt = a => { const r = {}; if (a && typeof a === 'object') for (const k of Object.keys(a)) if (/^[a-z]{3,8}\d{1,3}$/.test(k) && a[k] === true) r[k] = true; return r }
// суточные счётчики (UTC): сколько уже использовано сегодня по ключу
const dayUse = (S, k) => { const d = Math.floor(NOW / 864e5); if (!S.dl || S.dl.d !== d) S.dl = { d, n: {} }; return S.dl.n[k] || 0 }
const dayAdd = (S, k, v) => { dayUse(S, k); S.dl.n[k] = (S.dl.n[k] || 0) + v }
export const dayLeft = (S, k, lim, now = NOW) => { const d = Math.floor(now / 864e5); return !S.dl || S.dl.d !== d ? lim : Math.max(0, lim - (S.dl.n[k] || 0)) }
const cleanInst = g => {
  if (!g || typeof g !== 'object' || !has(EQUIP, g.id)) return null
  const o = { id: g.id, up: Number.isInteger(g.up) ? Math.min(GEAR_MAX_UP, Math.max(0, g.up)) : 0 }
  if (Number.isInteger(g.q) && g.q > 0) o.q = Math.min(4, g.q)
  if (Array.isArray(g.m)) { const m = [], seen = new Set(); for (const x of g.m) if (Array.isArray(x) && has(MODP, x[0]) && !seen.has(x[0]) && Number.isInteger(x[1]) && x[1] > 0 && m.length < MOD_MAX) { seen.add(x[0]); m.push([x[0], Math.min(999, x[1])]) }; if (m.length) o.m = m }
  return o
}
// мастерство крафта: лучший уровень школы
// предмет по ссылке: название слота (надетый) или номер в сумке
const gearRef = (S, w) => typeof w === 'string' ? (has(SLOTS, w) ? S.equip[w] : null) : int(w, 0, S.gear.length - 1) ? S.gear[w] : null
const QUALN = ['Обычный', 'Необычный', 'Редкий', 'Эпический', 'Легендарный']
const mastery = S => Math.max(S.sk.spell.l, S.sk.potion.l, S.sk.herb.l)
const newInst = (S, id, src) => {
  const g = newGearInst(RNG, id, src, src === 'craft' ? mastery(S) + profB(S, PSLOT[EQUIP[id].slot], 'rq') : 1)
  if (src === 'craft') { if (qOf(g) >= 2) acc(S, 'craftR'); if (qOf(g) >= 3) acc(S, 'craftE') }
  return g
}
/* ---------- Башня: S.tower = {best, run, week, wbest, coins, claimed, runsToday, day} ---------- */
export const defaultTower = now => ({ best: 0, run: null, week: weekOf(now), wbest: 0, coins: 0, claimed: [], runsToday: 0, day: Math.floor(now / 864e5) })
function cleanTower(t, S, now) {
  const d = defaultTower(now); if (!t || typeof t !== 'object') return d
  const r = { best: num(t.best, 0, 1e5, 0), run: null, week: num(t.week, 0, 1e6, d.week), wbest: num(t.wbest, 0, 1e5, 0), coins: num(t.coins, 0, 1e9, 0),
    claimed: (Array.isArray(t.claimed) ? t.claimed : []).filter(x => Number.isInteger(x) && x > 0 && x <= 1e5).slice(0, 200), runsToday: num(t.runsToday, 0, 999, 0), day: num(t.day, 0, 1e6, d.day) }
  if (r.wbest > r.best) r.wbest = r.best
  const u = t.run
  if (u && typeof u === 'object' && Number.isInteger(u.floor) && u.floor >= 1 && u.floor <= 1e5) {
    const mods = (Array.isArray(u.mods) ? u.mods : []).filter(m => has(MODS, m)).slice(0, 200)
    const ch = Array.isArray(u.choice) ? u.choice.filter(m => has(MODS, m)).slice(0, 3) : []
    r.run = { floor: u.floor, sf: Number.isInteger(u.sf) && u.sf >= 1 && u.sf <= u.floor ? u.sf : u.floor, items: num(u.items, 0, 999, 0), mods, choice: ch.length ? ch : null, pc: num(u.pc, 0, 1e9, 0),
      started: num(u.started, 0, 1e15, now), exp: Number.isFinite(u.exp) ? Math.min(u.exp, now + TW.hours * 36e5) : now + TW.hours * 36e5 }
  }
  if (!r.run && S.fight && S.fight.tw && !S.fight.over) S.fight = null
  return r
}
export const defaultBoss = () => ({ slot: -1, done: false, id: '', res: '' })
function cleanBoss(b) {
  if (!b || typeof b !== 'object') return defaultBoss()
  return { slot: Number.isInteger(b.slot) ? b.slot : -1, done: b.done === true, id: has(BOSSES, b.id) ? b.id : '', res: ['win', 'lose', 'flee'].includes(b.res) ? b.res : '' }
}
export const gearCap = S => SCHOOL.bag + SCHOOL.bagStep * ((S.gb && S.gb.g_bag) || 0)
function cleanCounts(o, cat) {
  const r = {}; if (o && typeof o === 'object') for (const k of Object.keys(o)) if (has(cat, k) && Number.isInteger(o[k]) && o[k] > 0) r[k] = Math.min(o[k], 999)
  return r
}
export const defaultClicker = now => ({ e: CLICKER.max, et: now, shards: 0, week: weekOf(now), bought: {}, lc: 0 })
function cleanClicker(c, now) {
  const d = defaultClicker(now); if (!c || typeof c !== 'object') return d
  return { e: num(c.e, 0, CLICKER.max, d.e), et: num(c.et, 0, 1e15, now), shards: num(c.shards, 0, 1e9, 0), week: num(c.week, 0, 1e6, d.week), bought: cleanCounts(c.bought, CLICKER_SHOP), lc: num(c.lc, 0, 1e15, 0) }
}
// энергия кликера по времени и сгорание осколков в новой неделе
export function clickerTick(S, now) {
  if (!S.clicker || typeof S.clicker !== 'object') S.clicker = defaultClicker(now)
  const C = S.clicker
  regen1(C, 'e', CLICKER.max, 'et', CLICKER.ms, now)
  const w = weekOf(now)
  if (C.week < w) {
    if (C.shards > 0 && S.inbox) S.inbox.push('🔮 Новая неделя: ' + C.shards + ' неистраченных осколков сгорели')
    C.shards = 0; C.bought = {}; C.week = w
  }
}
function cleanEquip(e) {
  const out = {}
  for (const k of Object.keys(SLOTS)) { const g = cleanInst(e && e[k]); out[k] = g && EQUIP[g.id].slot === k ? g : null }
  return out
}
// суммарные бонусы надетого снаряжения
export function gearTotals(S) {
  const t = { sp: 0, hp: 0, mp: 0, def: 0, dodge: 0, crit: 0 }
  for (const k of Object.keys(SLOTS)) { const g = S.equip && S.equip[k]; if (g) for (const [a, v] of Object.entries(gearStats(g))) t[a] = (t[a] || 0) + v }
  const tb = talentBonus(S), pb = petBonus(S); t.def += tb.def + pb.def; t.sp += pb.sp; t.hp += pb.hp; t.crit += pb.crit; t.dodge += pb.dodge
  t.sp += encB(S, 'sp'); t.def += encB(S, 'def'); t.dodge = Math.min(CAP.dodge, t.dodge + tb.dodge); t.crit = Math.min(CAP.crit, t.crit + tb.crit)
  return t
}
export const defCut = S => { const d = gearTotals(S).def; return d / (d + 60) }   // доля поглощаемого урона
export const maxEn = S => SCHOOL.enBase + (S.lvl - 1) * SCHOOL.enPer
export const maxHp = S => { const b = SCHOOL.hpBase + (S.lvl - 1) * SCHOOL.hpPer; return b + Math.round(b * talentBonus(S).hp) + gearTotals(S).hp }
export const maxMp = S => { const b = SCHOOL.mpBase + S.sk.spell.l * SCHOOL.mpPer; return b + Math.round(b * talentBonus(S).mp) + gearTotals(S).mp }
export const regenMs = S => REGEN.en * (S.fac === 'air' ? 1 - FAC.air.regen : 1)
export const title = S => has(COS_TITLES, S.ttl) && (S.titles || []).includes(S.ttl) ? COS_TITLES[S.ttl].n : subActive(S, NOW) ? SUB.title : TITLES[Math.min(TITLES.length - 1, Math.floor((S.lvl - 1) / SCHOOL.titleStep))]
const have = (S, id) => S.inv[id] || 0
const give = (S, id, n) => { S.inv[id] = have(S, id) + n }
const take = (S, id, n) => { S.inv[id] = have(S, id) - n; if (S.inv[id] <= 0) delete S.inv[id] }
const addGold = (S, n) => { S.gold += n; if (n > 0) S.stats.earned += n }

function regen1(S, cur, max, key, ms, now) {
  if (S[cur] >= max) { S[key] = now; return }
  const g = Math.floor((now - S[key]) / ms)
  if (g > 0) { S[cur] = Math.min(max, S[cur] + g); S[key] += g * ms; if (S[cur] >= max) S[key] = now }
}
// детерминированное восстановление энергии, здоровья и маны по времени
export function regenAll(S, now) {
  dgTick(S, now)
  towerTick(S, now)
  S.hp = Math.min(S.hp, maxHp(S)); S.mp = Math.min(S.mp, maxMp(S))
  regen1(S, 'energy', maxEn(S), 'et', regenMs(S), now)
  regen1(S, 'hp', maxHp(S), 'ht', REGEN.hp, now)
  regen1(S, 'mp', maxMp(S), 'mt', REGEN.mp, now)
  arenaTick(S, now)
  clickerTick(S, now)
  winterTick(S, now)
}
export const takeInbox = S => { const m = S.inbox || []; S.inbox = []; return m }

/* ---------- вывод действия: уведомления и фазы анимации ---------- */
const toast = t => { if (OUT) OUT.toasts.push(t) }
const err = t => { if (OUT) { OUT.toasts.push(t); OUT.failed = true } return false }
let QUIET = false   // быстрая охота: бой считается без анимаций и пауз
const fx = (kind, target, value, tone) => { if (!QUIET) OUT.cur.events.push({ kind, target, value, tone }) }
const snap = S => JSON.parse(JSON.stringify(S))
function next(S, wait, withState) {
  if (QUIET) return
  OUT.cur.wait = wait; if (withState) OUT.cur.state = snap(S)
  OUT.cur = { events: [], wait: 0 }; OUT.phases.push(OUT.cur)
}

function spend(S, n) {
  if (S.energy < n) return err('Не хватает энергии')
  if (S.energy >= maxEn(S)) S.et = NOW
  S.energy -= n; return true
}
function hurt(S, n) { if (S.hp >= maxHp(S)) S.ht = NOW; S.hp = Math.max(0, S.hp - n) }
const clampVitals = S => { S.hp = Math.min(S.hp, maxHp(S)); S.mp = Math.min(S.mp, maxMp(S)) }
function useMp(S, n) { if (S.mp >= maxMp(S)) S.mt = NOW; S.mp -= n }
function addEnergy(S, n) { S.energy = Math.min(maxEn(S), S.energy + n) }
function gainXp(S, n) {
  S.xp += n
  while (S.xp >= xpNeed(S.lvl)) { S.xp -= xpNeed(S.lvl); S.lvl++; S.gems += SCHOOL.lvlGems
    // полное восстановление — на каждом 5-м уровне, иначе +25 энергии и +25% HP/MP (в бою здоровье и мана не восстанавливаются)
    const full = S.lvl % SCHOOL.lvlFull === 0, live = S.fight && !S.fight.over
    S.energy = full ? Math.max(S.energy, maxEn(S)) : Math.min(maxEn(S), S.energy + SCHOOL.lvlEnergy)
    if (!live) { S.hp = full ? maxHp(S) : Math.min(maxHp(S), S.hp + Math.round(maxHp(S) * SCHOOL.lvlHeal)); S.mp = full ? maxMp(S) : Math.min(maxMp(S), S.mp + Math.round(maxMp(S) * SCHOOL.lvlHeal)) }
    toast('🎉 Уровень ' + S.lvl + '! +' + SCHOOL.lvlGems + ' 💎' + (full ? ', полное восстановление' : '')) }
}
function gainSkill(S, k, n) {
  const bonus = k === 'spell' && S.fac === 'fire' ? 1 + FAC.fire.xp : k === 'potion' && S.fac === 'water' ? 1 + FAC.water.xp : 1
  n = Math.round(n * bonus); const s = S.sk[k]; s.xp += n
  while (s.xp >= s.l * SK[k].need) { s.xp -= s.l * SK[k].need; s.l++; toast(SK[k].e + ' ' + SK[k].n + ' — уровень ' + s.l + '!') }
  gainXp(S, n)
}

/* ---------- рынок ---------- */
export function price(id, t) {
  let h = 0; for (const c of id) h = h * 31 + c.charCodeAt(0)
  const f = 0.8 + 0.4 * (Math.sin(t / 60000 + h) * 0.5 + 0.5) + 0.1 * Math.sin(t / 17000 + h * 2)
  return Math.max(1, Math.round(ITEMS[id].base * f))
}

/* ---------- заказы ---------- */
function genOrder(S) {
  const ids = Object.keys(RECIPES).filter(k => RECIPES[k].lvl <= S.sk[RECIPES[k].skill].l + SCHOOL.ordLvlAhead)
  const id = ids[rnd(0, ids.length - 1)], qty = rnd(1, SCHOOL.ordQtyMax)
  return { id, qty, who: NPC[rnd(0, NPC.length - 1)], pay: Math.round(ITEMS[id].base * qty * (SCHOOL.ordPayMin + RNG() * SCHOOL.ordPaySpread)), exp: NOW + rnd(SCHOOL.ordExpMin, SCHOOL.ordExpMax) * 60000 }
}
export function tickOrders(S, now, rng = Math.random) {
  NOW = now; RNG = rng
  S.orders = S.orders.filter(o => o.exp > now)
  while (S.orders.length < SCHOOL.ordCount) S.orders.push(genOrder(S))
}

/* ---------- бизнес ---------- */
export const bizInc = (S, id) => (S.biz[id] || 0) * BIZ[id].inc
export const bizCost = (S, id) => Math.round(BIZ[id].cost * Math.pow(BIZ_UP, S.biz[id] || 0))
export const bizPending = (S, now) => { const m = Math.min(BIZ_HOURS, Math.max(0, now - S.bizAt) / 3600000); return Object.keys(S.biz).reduce((a, id) => a + bizInc(S, id) * m, 0) }
function collectBiz(S, silent) {
  const g = Math.floor(bizPending(S, NOW)); S.bizAt = NOW
  if (g > 0) { addGold(S, g); if (!silent) toast('+' + g + ' 🪙 с бизнеса') }
}

/* ---------- аукцион (общий мир W.lots) ---------- */
// лот: { uid, id, qty, seller, sellerId|null, bid, leaderId|null|'npc', end }
export const lotValue = (l, now) => price(l.id, now) * l.qty
export const nextBid = l => l.has ? Math.ceil(l.bid * 1.1) : l.bid
function genLot() {
  const ids = Object.keys(ITEMS), id = ids[rnd(0, ids.length - 1)], qty = has(HERBS, id) ? rnd(3, 8) : has(MATS, id) ? rnd(2, 5) : rnd(1, 3)
  const l = { uid: uid(), id, qty, seller: NPC[rnd(0, NPC.length - 1)], sellerId: null, leaderId: null, end: NOW + rnd(60, 240) * 1000 }
  l.bid = Math.round(lotValue(l, NOW) * (0.5 + RNG() * 0.2)); return l
}
function mail(id, msg) { const P = CTX.players(id); if (P) { P.inbox.push(msg); if (P.inbox.length > 20) P.inbox.shift(); CTX.touch(id) } }
function payTo(id, gold, msg) { const P = CTX.players(id); if (P) { P.gold += gold; CTX.touch(id); if (msg) mail(id, msg) } }
const isHuman = id => id !== null && id !== undefined && id !== 'npc'
// ход мира: ставки NPC и завершение торгов (вызывается раз в секунду)
export function worldTick(W, ctx) {
  NOW = ctx.now; RNG = ctx.rng || Math.random; CTX = ctx; WRL = W
  ensureArena(W)
  raidTick(W, ctx)
  if (NOW - W.arena.pr > 36e5) { W.arena.pr = NOW; for (const k of Object.keys(W.arena.snaps)) if (NOW - W.arena.snaps[k].ts > 30 * 864e5) delete W.arena.snaps[k] }
  const keep = []
  for (const l of W.lots) {
    const view = { ...l, has: !!l.leaderId }
    if (l.end > NOW) {
      const val = lotValue(l, NOW)
      if (l.sellerId) {
        if (RNG() < 0.03 && l.bid < val * 1.4) { const b = l.leaderId ? Math.ceil(l.bid * (1.08 + RNG() * 0.05)) : l.bid; if (isHuman(l.leaderId)) payTo(l.leaderId, l.bid, '📉 Вашу ставку перебили: ' + ITEMS[l.id].n); l.bid = b; l.leaderId = 'npc' }
      } else if (isHuman(l.leaderId) && RNG() < 0.03 && l.bid < val * 1.3) {
        payTo(l.leaderId, l.bid, '📉 Вашу ставку перебили: ' + ITEMS[l.id].n); l.bid = Math.ceil(l.bid * 1.12); l.leaderId = 'npc'
      }
      keep.push(l); continue
    }
    // торги завершены
    if (l.sellerId) {
      if (l.leaderId) {
        const g = Math.floor(l.bid * 0.95), P = CTX.players(l.sellerId)
        if (P) { P.gold += g; P.stats.earned += g; P.stats.sold += l.qty; CTX.touch(l.sellerId); mail(l.sellerId, '🔨 Продано: ' + ITEMS[l.id].n + ' ×' + l.qty + ' за ' + g + ' 🪙') }
        if (isHuman(l.leaderId)) { const W2 = CTX.players(l.leaderId); if (W2) { give(W2, l.id, l.qty); CTX.touch(l.leaderId); mail(l.leaderId, '🏆 Выиграли лот: ' + ITEMS[l.id].e + ' ×' + l.qty) } }
      } else { const P = CTX.players(l.sellerId); if (P) { give(P, l.id, l.qty); CTX.touch(l.sellerId); mail(l.sellerId, 'Лот не продан, возвращён: ' + ITEMS[l.id].n) } }
    } else if (isHuman(l.leaderId)) {
      const P = CTX.players(l.leaderId); if (P) { give(P, l.id, l.qty); CTX.touch(l.leaderId); mail(l.leaderId, '🏆 Выиграли лот: ' + ITEMS[l.id].e + ' ×' + l.qty) }
    }
  }
  W.lots = keep
  while (W.lots.filter(l => !l.sellerId).length < 8) W.lots.push(genLot())
}
// список лотов для конкретного игрока (без чужих идентификаторов)
export const viewLots = (W, me) => W.lots.map(l => ({ uid: l.uid, id: l.id, qty: l.qty, seller: l.seller, bid: l.bid, end: l.end, has: !!l.leaderId, mine: l.sellerId === me, lead: l.leaderId === me, own: !!l.sellerId })).sort((a, b) => a.end - b.end)

/* ---------- бой ---------- */
function applyItem(S, id, f) {
  const r = RECIPES[id], msg = []
  if (r.use) { addEnergy(S, r.use); msg.push('⚡+' + r.use) }
  if (r.hp) { S.hp = Math.min(maxHp(S), S.hp + r.hp); msg.push('❤️+' + r.hp); if (f) fx('heal', 'hero', '+' + r.hp) }
  if (r.cure && f && f.hs && Object.keys(f.hs).length) { f.hs = {}; msg.push('✨ статусы сняты') }
  if (r.mp) { S.mp = Math.min(maxMp(S), S.mp + r.mp); msg.push('🔷+' + r.mp) }
  if (r.luck) { S.luck = true; msg.push('🍀 удача на след. победу') }
  if (r.evade) { f.evade += r.evade; msg.push('👻 невидимость') }
  toast(r.e + ' ' + msg.join(' ')); if (f) f.log.push(r.e + ' ' + r.n + ': ' + msg.join(' '))
}
function startFight(S, z, ambush) {
  if (z === 'winter') return startWinter(S, false)
  const Z = ZONES[z], m = Z.mons[rnd(0, Z.mons.length - 1)]
  S.fight = { zone: z, mon: { ...m, cur: m.hp }, shield: 0, frozen: 0, evade: 0, cd: {}, over: null, reward: '', loot: null, log: [m.e + ' ' + m.n + ' нападает!'] }
  encApplySt(S, S.fight)
  if (ambush) { monsterTurn(S, S.fight); checkEnd(S, S.fight); next(S, 600, true) }
}
// удар героя: бонус силы заклинаний и шанс крита от снаряжения
function heroHit(S, f, d, label, tone, cb = 0, el = '') {
  const bl = f.mon.mech && f.mon.mech.find(x => x.t === 'blind')
  if (bl && RNG() * 100 < bl.p) { f.log.push('🌫️ ' + f.mon.n + ' сбивает прицел: промах'); fx('dodge', 'mon', 'Промах'); return 0 }
  const t = gearTotals(S), vu = f.b && f.b.vuln; d = Math.round(d * (1 + t.sp / 100) * (vu ? 1 + vu.p / 100 : 1) * (f.lights ? WINTER.lightsMult : 1) * (f.chill && f.chill.n > 0 ? f.chill.k : 1) * (f.tw ? f.tw.dmg : 1) * (f.hs && f.hs.freeze > 0 ? 1 - ELEM.heroFreeze : 1))
  d = elemMod(f, d, el)
  const ek = elKey(el); if (ek && t['ed_' + ek]) d = Math.round(d * (1 + t['ed_' + ek] / 100))
  const cr = Math.min(CAP.crit, t.crit + cb + (f.tw ? f.tw.crit : 0))
  if (cr > 0 && RNG() < cr / 100) { d = Math.round(d * 1.5); label += ' (крит!)'; fx('crit', 'mon', 'Крит!') }
  const dd = hit(f, Math.max(1, d), label, tone), m = f.mon
  if (m.mirror && dd > 0) { const r = Math.max(1, Math.round(dd * (m.mirP || 0) / 100)); hurt(S, r); f.log.push('🪞 Зеркало вернуло вам урон: −' + r + ' ❤️'); fx('hit', 'hero', r) }
  return dd
}
// удар по монстру; барьер босса поглощает урон первым. Возвращает урон, дошедший до здоровья
function hit(f, d, label, tone = 'phys') {
  const m = f.mon
  if (m.armor > 0) { const a = Math.min(m.armor, d); m.armor -= a; d -= a; f.log.push('🛡️ Барьер поглотил ' + a); fx('block', 'mon', a) }
  const was = m.cur; m.cur = Math.max(0, m.cur - d)
  if (f.raid) f.raid.d += was - m.cur
  if (d > 0) { f.log.push(label + ': −' + d); fx('hit', 'mon', d, tone) }
  return d
}
const immune = f => !!(f.mon.mech && f.mon.mech.some(x => x.t === 'freezeImmune'))
function freezeMon(f, n) {
  const ir = f.mon.mech && f.mon.mech.find(x => x.t === 'iceRes')
  if (ir && RNG() * 100 < ir.pct) { f.log.push('🧊 ' + f.mon.n + ' сопротивляется льду'); fx('buff', 'mon', 'Сопротивление'); return false }
  if (immune(f)) { f.log.push('🧊 ' + f.mon.n + ' не боится холода'); fx('buff', 'mon', 'Иммунитет'); return false }
  f.frozen = n; f.log.push('❄️ Враг заморожен'); fx('freeze', 'mon', '❄️'); return true
}
/* ---------- стихии, статусы и комбо (данные — ELEM и el/st у монстров и заклинаний в data.js) ---------- */
export const elKey = e => e === 'poison' || e === 'earth' ? 'nature' : e || ''
export const ELN = { fire: 'огонь', ice: 'лёд', lightning: 'молния', nature: 'природа', light: 'свет' }
// множитель стихии по монстру: +30% слабость, −30% сопротивление (проценты в m.el)
export const elemMult = (m, el) => { const k = elKey(el); return k && m && m.el ? 1 + (m.el[k] || 0) / 100 : 1 }
const combo = (f, txt) => { acc(CS, 'combo'); f.log.push('💥 Комбо: ' + txt); fx('crit', 'mon', 'Комбо: ' + txt); }
// стихия и комбо удара героя: el — стихия заклинания, пустая = физический удар посохом
function elemMod(f, d, el) {
  const m = f.mon, k = elKey(el), pc = k && m.el ? m.el[k] || 0 : 0, st = f.st = f.st || {}
  if (pc) { if (pc > 0) acc(CS, 'weak'); d = Math.round(d * (1 + pc / 100)); f.log.push(pc > 0 ? '🎯 Слабость: ' + ELN[k] + ' +' + pc + '%' : '🛡️ Сопротивление: ' + ELN[k] + ' ' + pc + '%'); fx('buff', 'mon', pc > 0 ? 'Слабость!' : 'Сопротивление') }
  const icy = f.frozen > 0 || st.crust > 0
  if (k === 'lightning' && st.wet > 0) { d = Math.round(d * ELEM.wetShock); st.wet = 0; st.shock = ELEM.shockTurns; combo(f, 'мокрый + молния ×' + ELEM.wetShock + ', шок') }
  else if (icy && (!el || el === 'earth')) { d = Math.round(d * (1 + ELEM.shatter)); f.frozen = 0; st.crust = 0; combo(f, 'разбивание льда +' + Math.round(ELEM.shatter * 100) + '%') }
  else if (icy && k === 'fire') { d = Math.round(d * (1 + ELEM.melt)); f.frozen = 0; st.crust = 0; st.wet = 2; combo(f, 'таяние, враг мокрый') }
  else if (k === 'nature' && f.dots && f.dots.burn) { d = Math.round(d * (1 + ELEM.spores)); delete f.dots.burn; combo(f, 'взрыв спор +' + Math.round(ELEM.spores * 100) + '%') }
  return d
}
// наложение статуса на монстра заклинанием: sp.st = [вид, шанс, ходов]; dd — нанесённый урон
function spellStatus(S, f, sp, dd) {
  const s = sp.st; if (!s || f.mon.cur <= 0 || RNG() >= s[1] + (gearTotals(S)['sc_' + s[0]] || 0) / 100) return
  const st = f.st = f.st || {}, n = s[2]; acc(S, 'stM')
  if (s[0] === 'burn') { const k = talentBonus(S).k; f.dots = f.dots || {}; f.dots.burn = { d: Math.max(1, Math.round(dd * 0.25)), n: n + (k.k_ash ? 1 : 0) }; f.log.push('🔥 Цель горит: ' + n + ' хода'); fx('buff', 'mon', '🔥') }
  else if (s[0] === 'poison') addPoison(f, Math.max(1, Math.round(dd * 0.25)), n)
  else if (s[0] === 'shock') { st.shock = n; f.log.push('⚡ ' + f.mon.n + ' поражён шоком'); fx('buff', 'mon', '⚡') }
  else if (s[0] === 'wet') { st.wet = n; f.log.push('💧 ' + f.mon.n + ' промок'); fx('buff', 'mon', '💧') }
}
// яд монстра растёт стаками: урон суммируется, пока не достигнут предел стаков
function addPoison(f, d, n) {
  f.dots = f.dots || {}; const ex = f.dots.poison, k = Math.min(ELEM.poisonMax, (ex ? ex.k || 1 : 0) + 1)
  f.dots.poison = { d: ex && (ex.k || 1) >= ELEM.poisonMax ? ex.d : (ex ? ex.d : 0) + d, n, k }; f.log.push('☠️ Цель отравлена (×' + k + '): ' + n + ' хода'); fx('buff', 'mon', '☠️')
}
// статусы героя: горение/яд в начале хода врага
function tickHero(S, f) {
  const h = f.hs; if (!h) return
  for (const kd of ['burn', 'poison']) {
    const x = h[kd]; if (!x) continue
    hurt(S, x.d); f.log.push((kd === 'burn' ? '🔥 Вы горите' : '☠️ Яд') + ': −' + x.d + ' ❤️'); fx('hit', 'hero', x.d)
    if (--x.n <= 0) delete h[kd]; if (S.hp <= 0) return
  }
}
// удар монстра может наложить статус на героя (шанс и вид — m.st)
function monStatus(S, f) {
  const m = f.mon, s = m.st; if (!s || RNG() >= s[1] * (1 - Math.min(75, (gearTotals(S)['er_' + ({ burn: 'fire', poison: 'nature', freeze: 'ice', wet: 'ice', shock: 'lightning' })[s[0]]] || 0) + petBonus(S).res) / 100)) return
  acc(S, 'stH'); const h = f.hs = f.hs || {}, avg = (m.atk[0] + m.atk[1]) / 2, d = Math.max(1, Math.round(avg * ELEM.heroDot)), n = s[2]
  if (s[0] === 'burn') { h.burn = { d, n }; f.log.push('🔥 ' + m.n + ' поджигает вас: ' + n + ' хода'); fx('buff', 'hero', '🔥') }
  else if (s[0] === 'poison') { const ex = h.poison, k = Math.min(ELEM.poisonMax, (ex ? ex.k : 0) + 1); h.poison = { d: ex ? (k > ex.k ? ex.d + d : ex.d) : d, n, k }; f.log.push('☠️ Вы отравлены (×' + k + ')'); fx('buff', 'hero', '☠️') }
  else if (s[0] === 'freeze') { h.freeze = n + 1; f.log.push('❄️ Вы замедлены холодом: ваш урон −' + Math.round(ELEM.heroFreeze * 100) + '%'); fx('buff', 'hero', '❄️') }
  else if (s[0] === 'wet') { h.wet = n + 1; f.log.push('💧 Вы промокли'); fx('buff', 'hero', '💧') }
  else if (s[0] === 'shock') {
    if (h.wet > 0) { const x = Math.max(1, Math.round(avg * (ELEM.heroWetShock - 1))); h.wet = 0; hurt(S, x); f.log.push('💥 Комбо: мокрый + шок, −' + x + ' ❤️'); fx('hit', 'hero', x) }
    h.shock = 1; f.log.push('⚡ Вы оглушены: пропустите следующий ход'); fx('buff', 'hero', '⚡')
  }
}
function monsterTurn(S, f) {
  if (f.mon.cur <= 0) return
  if (f.bleed && f.bleed.n > 0) { const d = f.bleed.d; f.bleed.n--; hurt(S, d); f.log.push('🩸 Кровотечение холодом: −' + d + ' ❤️'); fx('hit', 'hero', d); if (S.hp <= 0) return }
  tickHero(S, f); if (S.hp <= 0) return
  if (f.st) f.st.crust = 0
  if (f.frozen > 0) { f.frozen--; if (f.frozen <= 0) (f.st = f.st || {}).crust = 1; f.log.push('❄️ ' + f.mon.n + ' скован льдом'); fx('freeze', 'mon', '❄️'); return }
  if (f.st && f.st.shock > 0) { f.st.shock--; if (!f.mon.boss && RNG() < ELEM.shockSkip) { f.log.push('⚡ ' + f.mon.n + ' оглушён и пропускает ход'); fx('freeze', 'mon', '⚡'); return } }
  let mult = f.mon.boss || f.mon.tw ? bossBegin(S, f) : 1
  if (f.wind && !f.wd) { f.wd = 1; mult *= WINTER.windMult; f.log.push('🌬️ Ледяной ветер усиливает первый удар врага') }
  const dealt = monsterAttack(S, f, mult)
  if (dealt > 0 && S.hp > 0) monStatus(S, f)
  if (f.mon.boss || f.mon.tw) bossAfter(S, f, dealt)
  else if (f.mon.ev) mobAfter(S, f, dealt)
}
function monsterAttack(S, f, mult) {
  fx('lunge', 'mon'); next(S, 550, false)                 // замах врага
  if (f.evade > 0) { f.evade--; f.log.push('💨 Вы уклонились от удара'); fx('dodge', 'hero', 'Уворот!'); return 0 }
  const gt = gearTotals(S), tb = talentBonus(S), bd = Math.min(CAP.dodge, gt.dodge + (f.b && f.b.dodge ? f.b.dodge.p : 0))
  tide(S, f, tb)
  if (bd > 0 && RNG() < bd / 100) { f.log.push('💨 Вы увернулись от удара'); fx('dodge', 'hero', 'Уворот!'); return 0 }
  let d = Math.round(rnd(f.mon.atk[0], f.mon.atk[1]) * mult)
  if (gt.def > 0) d = Math.max(1, Math.round(d * (1 - defCut(S))))
  d = inMods(f, tb, d)
  if (f.tw) d = Math.max(1, Math.round(d * f.tw.inc))
  if (f.shield > 0) { const a = Math.min(f.shield, d); f.shield -= a; d -= a; f.log.push('🛡️ Щит поглотил ' + a); fx('block', 'hero', a) }
  if (d > 0) { hurt(S, d); f.log.push(f.mon.e + ' ' + f.mon.n + ' бьёт: −' + d + ' ❤️'); fx('hit', 'hero', d); if (S.hp > 0) tide(S, f, tb) }
  return d
}
/* ---------- таланты и факультетские заклинания в бою (данные — src/talents.js) ---------- */
const HERO_SIDE = ['amp', 'fire', 'vuln']   // эффекты, которые работают на ходах героя (остальные — на ходе врага)
// Прилив: раз за бой при здоровье ниже 30% щит 15% максимума здоровья
function tide(S, f, tb) {
  if (!tb.k.k_tide || f.td || S.hp <= 0 || S.hp >= maxHp(S) * 0.3) return
  f.td = 1; const v = Math.round(maxHp(S) * 0.15); f.shield += v; f.log.push('🌊 Прилив: щит ' + v); fx('buff', 'hero', '🌊 +' + v)
}
// модификаторы входящего удара: Каменная кожа, Корни (враг), ключевые Корни и Мираж
function inMods(f, tb, d) {
  const b = f.b || {}
  if (b.skin) d *= 1 - b.skin.p / 100
  if (b.weak) d *= 1 - b.weak.p / 100
  if (tb.k.k_roots && !f.rt) { f.rt = 1; d *= 0.75 }
  if (tb.k.k_mirage && !f.mg) { f.mg = 1; d *= 0.5 }
  return Math.max(1, Math.round(d))
}
// побочные эффекты заклинания: баффы/дебаффы, горение и яд (доля от нанесённого урона), ускорение
function spellFx(S, f, sp, dd = 0) {
  const k = talentBonus(S).k
  if (sp.b) { const [nm, p, n] = sp.b; f.b = f.b || {}; f.b[nm] = { p, n: n + (HERO_SIDE.includes(nm) ? 1 : 0) }; f.log.push(sp.e + ' ' + sp.n + ': ' + sp.d); fx('buff', 'hero', sp.e) }
  if (sp.dot && dd > 0) {
    const [kd, p, n] = sp.dot; f.dots = f.dots || {}
    if (kd === 'poison') addPoison(f, Math.max(1, Math.round(dd * p / 100)), n + (k.k_spore ? 1 : 0))
    else { f.dots[kd] = { d: Math.max(1, Math.round(dd * p / 100)), n: n + (k.k_ash ? 1 : 0) }; f.log.push('🔥 Цель горит: ' + f.dots[kd].n + ' хода') }
  }
  if (sp.haste) { for (const c of Object.keys(f.cd || {})) if (c !== sp.id && --f.cd[c] <= 0) delete f.cd[c]; f.log.push('⏩ Заклинания перезаряжаются быстрее'); fx('buff', 'hero', '⏩') }
}
// удар заклинанием: бонусы талантов и баффов стихии, затем побочные эффекты
function spellHit(S, f, sp) {
  const tb = talentBonus(S), k = tb.k, el = elOf(sp), b = f.b || {}
  let m = 1 + (el ? tb[el] || 0 : 0)
  if (el === 'fire' && b.fire) m += b.fire.p / 100
  if (b.amp) m += b.amp.p / 100
  if (sp.vsBurn && f.dots && f.dots.burn) m += sp.vsBurn / 100
  if (k.k_frost && (f.frozen > 0 || sp.freeze)) m += 0.1
  { const ir = sp.freeze && f.mon.mech && f.mon.mech.find(x => x.t === 'iceRes'); if (ir) m *= 1 - ir.pct / 100 }
  if (el === 'fire' && k.k_flash) { if ((f.fc || 0) >= 3) { m += 0.2; f.fc = 0 } else f.fc = (f.fc || 0) + 1 }
  if (el === 'lightning' && k.k_storm) { f.lc = (f.lc || 0) + 1; if (f.lc % 3 === 0) m += 0.2 }
  const dd = heroHit(S, f, Math.round((sp.v + sp.per * S.sk.spell.l) * m), sp.e + ' ' + sp.n, sp.id, sp.critB || 0, elOf(sp))
  spellFx(S, f, sp, dd); spellStatus(S, f, sp, dd)
}
// урон горения и яда по цели в начале хода врага
function tickDots(S, f) {
  if (!f.dots) return
  const tb = talentBonus(S)
  for (const kd of Object.keys(f.dots)) {
    if (f.mon.cur <= 0) break
    const x = f.dots[kd], d = Math.max(1, Math.round(x.d * (1 + (kd === 'burn' ? tb.burn : tb.poison))))
    hit(f, d, kd === 'burn' ? '🔥 Горение' : '☠️ Яд', kd)
    if (--x.n <= 0) delete f.dots[kd]
  }
}
// конец раунда: время баффов и Источник (+2 маны)
function endRound(S, f) {
  if (f.st && f.st.wet > 0) f.st.wet--
  if (f.hs) for (const k of ['freeze', 'wet']) if (f.hs[k] > 0 && --f.hs[k] <= 0) delete f.hs[k]
  if (f.chill && --f.chill.n <= 0) delete f.chill
  if (f.b) for (const k of Object.keys(f.b)) if (--f.b[k].n <= 0) delete f.b[k]
  if (S.hp > 0 && talentBonus(S).k.k_spring) S.mp = Math.min(maxMp(S), S.mp + 2)
}
/* ---------- боссы: особые механики (описание — BOSSES.mech в data.js) ---------- */
const mechOf = (m, t) => m.mech && m.mech.find(x => x.t === t)
// начало хода босса: самолечение, ярость, срабатывание накопленного удара; возвращает множитель урона
function bossBegin(S, f) {
  const m = f.mon; m.bt = (m.bt || 0) + 1; m.mirror = 0
  let mult = 1
  const h = mechOf(m, 'heal'); if (h && m.bt % h.every === 0 && m.cur < m.hp) { const v = Math.max(1, Math.round(m.hp * h.pct / 100)); m.cur = Math.min(m.hp, m.cur + v); f.log.push('💚 ' + m.n + ' лечится: +' + v); fx('heal', 'mon', '+' + v) }
  const en = mechOf(m, 'enrage'); if (en && !m.enr && m.cur < m.hp * en.below / 100) { m.enr = 1; f.log.push('😡 ' + m.n + ' впадает в ярость!'); fx('buff', 'mon', '🔥 Ярость!') }
  if (m.enr && en) mult *= en.mult
  const bz = mechOf(m, 'berserk'); if (bz && m.bt >= bz.from) { mult *= bz.mult; if (m.bt === bz.from) f.log.push('😡 ' + m.n + ' впадает в бешенство!') }
  if (m.chg) { mult *= m.chg; m.chg = 0; f.log.push('💥 ' + m.n + ' обрушивает накопленную силу!') }
  const cw = mechOf(m, 'callwinter'); if (cw && m.cwn) { m.cwn = 0; m.cwHit = 1; mult *= cw.mult; f.log.push('❄️ Зов зимы!') }
  const cr = mechOf(m, 'crit'); if (cr && RNG() * 100 < cr.p) { mult *= cr.mult; f.log.push('💢 Критический удар ' + m.n + '!') }
  return mult
}
// конец хода босса: вампиризм и подготовка следующих особых действий (предупреждение видно в m.warn)
function bossAfter(S, f, dealt) {
  const m = f.mon, dr = mechOf(m, 'drain')
  if (dr && dealt > 0 && m.cur > 0) { const v = Math.max(1, Math.round(dealt * dr.pct / 100)); m.cur = Math.min(m.hp, m.cur + v); f.log.push('🩸 ' + m.n + ' крадёт жизнь: +' + v); fx('heal', 'mon', '+' + v) }
  const ch = mechOf(m, 'charge'); if (ch && m.bt % ch.every === ch.every - 1) { m.chg = ch.mult; f.log.push('⚠️ ' + m.n + ' копит силу! Следующий удар ×' + ch.mult); fx('buff', 'mon', '⚠️ Зарядка!') }
  const mi = mechOf(m, 'mirror'); if (mi && m.bt % mi.every === mi.every - 1) { m.mirror = 1; m.mirP = mi.pct; f.log.push('🪞 ' + m.n + ' поднимает зеркальный щит: ' + mi.pct + '% вашего урона вернётся'); fx('buff', 'mon', '🪞 Зеркало') }
  const ar = mechOf(m, 'armor'); if (ar && m.bt % ar.every === 0) { m.armor = ar.v; f.log.push('🛡️ ' + m.n + ' закрывается барьером: ' + ar.v); fx('buff', 'mon', '🛡️ Барьер') }
  const cn = mechOf(m, 'crown'); if (cn && m.bt % cn.every === 0) { m.armor = Math.round(m.hp * cn.pct / 100); f.log.push('👑 Ледяная корона: щит ' + m.armor); fx('buff', 'mon', '👑 Щит') }
  const si = mechOf(m, 'silence'); if (si && m.bt % si.every === 0 && S.mp > 0) { const v = Math.min(S.mp, Math.round(maxMp(S) * si.pct / 100)); S.mp -= v; f.log.push('🔇 Метель безмолвия: −' + v + ' маны'); fx('buff', 'hero', '🔇 −' + v) }
  const cw = mechOf(m, 'callwinter')
  if (cw && m.cwHit) { m.cwHit = 0; if (dealt > 0) { f.chill = { n: cw.n + 1, k: cw.k }; f.log.push('🥶 Обморожение: ваш урон ×' + cw.k + ' на ' + cw.n + ' хода'); fx('buff', 'hero', '🥶') } }
  if (cw && m.bt % cw.every === cw.every - 1) { m.cwn = 1; f.log.push('❄️ ' + m.n + ' зовёт зиму! Следующий удар ×' + cw.mult + ' и обморожение'); fx('buff', 'mon', '❄️ Зов зимы') }
  m.warn = [m.cwn ? '❄️ Зов зимы: удар ×' + (cw ? cw.mult : 1) + ' и обморожение' : '', m.chg ? '⚠️ Зарядка: следующий удар ×' + m.chg : '', m.mirror ? '🪞 Зеркало: ' + m.mirP + '% урона вернётся вам' : '', m.armor > 0 ? '🛡️ Барьер: ' + m.armor : ''].filter(Boolean).join(' · ')
}
// воскрешение босса с механикой rebirth (до проверки смерти)
function reviveBoss(S, f) {
  const m = f.mon, r = m.boss && mechOf(m, 'rebirth'); if (!r || m.cur > 0 || m.reborn) return
  m.reborn = 1; m.cur = Math.round(m.hp * r.pct / 100); m.armor = 0; f.frozen = 0
  f.log.push('🔥 ' + m.n + ' возрождается из пепла!'); fx('heal', 'mon', '+' + m.cur)
}
function startBoss(S, slot) {
  const id = bossOf(slot), m = bossStats(id, S.lvl)
  S.boss = { slot, done: true, id, res: '' }
  S.fight = { zone: BOSSES[id].z, boss: true, mon: { ...m, cur: m.hp, bt: 0, armor: 0, mirror: 0, mirP: 0, chg: 0, enr: 0, reborn: 0, warn: '' }, shield: 0, frozen: 0, evade: 0, cd: {}, over: null, reward: '', loot: null, log: [m.e + ' ' + m.n + ' появляется!'] }
}
// награда за победу: общая для обычного и быстрого боя; структурированная добыча кладётся в f.loot
function winFight(S, f) {
  if (f.dg) return dgWin(S, f)
  if (f.tw) return twWin(S, f)
  const m = f.mon, pb = petBonusAll(S), g0 = petGold(pb, rnd(m.gold[0], m.gold[1])), bg = encB(S, 'gold'), g = bg ? Math.max(0, Math.round(g0 * (1 + bg / 100))) : g0, got = [], rolls = S.luck ? 2 : 1, xp = Math.round(m.xp * (1 + talentBonus(S).xp + pb.xp / 100 + encB(S, 'xp') / 100)), loot = { gold: g, xp, items: {}, gear: [], lost: 0 }
  for (let k = 0; k < rolls; k++) for (const [id, ch, a, b] of m.loot) if (RNG() < Math.min(1, (m.ev && id === 'relic' ? ch * WINTER.frost : ch) * (m.elite ? ENC.eliteLoot : 1)) * (1 + pb.drop / 100)) { const n = rnd(a, b); give(S, id, n); got.push(ITEMS[id].e + '×' + n); loot.items[id] = (loot.items[id] || 0) + n }
  for (const [id, ch] of (m.boss ? m.gear : GEAR_DROPS[m.id]) || []) if (RNG() < ch * (rolls)) {
    const inst = newInst(S, id, m.boss ? 'boss' : 'drop')
    if (S.gear.length < gearCap(S)) { S.gear.push(inst); got.push(EQUIP[id].e + ' ' + EQUIP[id].n); loot.gear.push({ id, q: qOf(inst) }) }
    else { const v = gearValue(inst); addGold(S, v); got.push(EQUIP[id].n + ' (сумка полна, продано за ' + v + ' 🪙)'); loot.gear.push({ id, q: qOf(inst), sold: v }) }
  }
  if (m.elite && RNG() < ENC.eliteGear && encOn()) { const pl = encGearPool(ZONES[f.zone] ? ZONES[f.zone].lvl : 1), inst = newGearInst(RNG, pl[rnd(0, pl.length - 1)], 'event', 1), gg = []; encGive(S, inst, gg); got.push(...gg); loot.gear.push({ id: inst.id, q: qOf(inst) }) }
  if (m.boss) {
    const gm = rnd(m.gems[0], m.gems[1]); S.gems += gm; loot.gems = gm; got.push(gm + '💎'); S.stats.bosses++
    if (m.title && has(COS_TITLES, m.title) && !S.titles.includes(m.title)) { S.titles.push(m.title); loot.title = m.title; got.push('титул «' + COS_TITLES[m.title].n + '»') }
    if (S.boss && !m.ev) S.boss.res = 'win'
  }
  if (m.ev) winterWin(S, m, loot, got)
  petEggDrop(S, m.ev ? (m.boss ? 'event' : 'hunt') : m.boss ? 'boss' : 'hunt', loot, got); petGain(S, xp)
  S.luck = false; addGold(S, g); gainXp(S, xp); S.stats.wins++; acc(S, 'kills'); if (m.boss) acc(S, 'bossK'); if (m.elite) acc(S, 'elite'); if (!m.ev) { const bk = m.boss ? 'boss_' + m.id : m.id; S.bes[bk] = (S.bes[bk] || 0) + 1 }
  encTick(S)
  f.over = 'win'; f.loot = loot; f.reward = '+' + g + ' 🪙, +' + xp + ' опыта' + (got.length ? ', ' + got.join(' ') : '')
}
function loseFight(S, f) {
  if (f.dg) return dgLose(S, f)
  if (f.tw) return twLose(S, f)
  if (f.mon.boss) {   // босс: золото не отбирают, дают малое утешение
    const g = Math.round(f.mon.gold[0] * 0.1), x = Math.round(f.mon.xp * 0.1); addGold(S, g); gainXp(S, x); S.hp = Math.ceil(maxHp(S) * 0.3)
    f.over = 'lose'; f.loot = { gold: g, xp: x, items: {}, gear: [], lost: 0 }; f.reward = 'Босс победил. Утешительно: +' + g + ' 🪙, +' + x + ' опыта'
    if (S.boss && !f.mon.ev) S.boss.res = 'lose'
    return
  }
  encTick(S)
  const lost = Math.floor(S.gold * 0.1); S.gold -= lost; S.hp = Math.ceil(maxHp(S) * 0.3)
  f.over = 'lose'; f.loot = { gold: 0, xp: 0, items: {}, gear: [], lost }; f.reward = 'Вы потеряли ' + lost + ' 🪙'
}
function checkEnd(S, f) {
  if (f.over) return
  if (f.raid) return raidRound(S, f)
  if (f.mon.cur <= 0) winFight(S, f)
  else if (S.hp <= 0) loseFight(S, f)
}
// быстрая охота: автобой до конца по правилам арены (без зелий): щит -> лучшее по мане заклинание -> атака посохом
function autoFight(S, f) {
  QUIET = true
  try {
    const sp = SPELLS.filter(s => S.sk.spell.l >= s.lvl && spellOk(S, s)), lv = S.sk.spell.l, mpMax = maxMp(S)
    const minCost = Math.min(...sp.filter(s => s.kind === 'dmg').map(s => s.mp), 99)
    let round = 0, thaw = 0, sc = 0
    while (!f.over && round < ARENA.rounds * 2) {
      round++
      S.mp = Math.min(mpMax, S.mp + Math.max(1, Math.round(mpMax * 0.04)))
      for (const k of Object.keys(f.cd)) if (--f.cd[k] <= 0) delete f.cd[k]
      const sh = sp.find(x => x.kind === 'shield'), st = sp.find(x => x.kind === 'evade'), mh = maxHp(S)
      let act = false
      if (f.hs && f.hs.shock > 0) { f.hs.shock = 0; f.log.push('⚡ Вы оглушены и пропускаете ход'); act = true }
      else if (sh && f.shield <= 0 && sc < 2 && S.mp >= sh.mp + (round === 1 ? 0 : minCost) && (round === 1 || S.hp < mh * 0.6)) { sc++; useMp(S, sh.mp); f.shield += Math.round(sh.v + sh.per * lv); S.stats.casts++; gainSkill(S, 'spell', SCHOOL.xpCast); f.log.push('🛡️ Щит: ' + f.shield); act = true }
      else if (st && f.evade <= 0 && S.mp >= st.mp && S.hp < mh * 0.5) { useMp(S, st.mp); f.evade += st.v; S.stats.casts++; gainSkill(S, 'spell', SCHOOL.xpCast); f.log.push('🌀 Вы ускользаете от ударов'); act = true }
      if (!act) {
        let best = null, bs = -1
        for (const x of sp) if (x.kind === 'dmg' && S.mp >= x.mp && !(f.cd[x.id] > 0)) { const c = (x.v + x.per * lv) * elemMult(f.mon, elOf(x)) + (x.freeze && f.frozen <= 0 && !thaw ? 10 : 0); if (c > bs) { bs = c; best = x } }
        if (best) {
          useMp(S, best.mp); if (best.cd) f.cd[best.id] = best.cd + 1
          spellHit(S, f, best)
          if (best.freeze && f.mon.cur > 0 && f.frozen <= 0 && !thaw) freezeMon(f, best.freeze)
          S.stats.casts++; gainSkill(S, 'spell', SCHOOL.xpCast)
        } else heroHit(S, f, rnd(3, 5) + S.lvl, 'Вы бьёте посохом', 'phys')
      }
      petTurn(S, f)
      tickDots(S, f)
      if (f.mon.cur > 0) { thaw = f.frozen > 0 ? 1 : 0; monsterTurn(S, f); endRound(S, f) }
      checkEnd(S, f); f.log = f.log.slice(-30)
    }
    if (!f.over) { f.over = 'flee'; f.loot = { gold: 0, xp: 0, items: {}, gear: [], lost: 0 }; f.reward = 'Бой затянулся, вы отступили'; f.log.push('🏃 Бой затянулся') }
  } finally { QUIET = false }
}
// ход боя: моё действие -> пауза -> ответ врага; результат отдаётся фазами для анимации
function fightAct(S, fn) {
  const f = S.fight; if (!f || f.over) return err('Бой не идёт')
  if (f.hs && f.hs.shock > 0) { f.hs.shock = 0; f.log.push('⚡ Вы оглушены и пропускаете ход'); fx('freeze', 'hero', '⚡') }
  else if (fn(f) === false) return false
  petTurn(S, f)
  tickDots(S, f); reviveBoss(S, f); raidRefill(f)
  if (!f.cd) f.cd = {}
  for (const k of Object.keys(f.cd)) if (--f.cd[k] <= 0) delete f.cd[k]
  f.log = f.log.slice(-30)
  if (f.mon.cur > 0) { next(S, 850, true); monsterTurn(S, f); endRound(S, f); checkEnd(S, f); f.log = f.log.slice(-30); next(S, 600, true) }
  else { next(S, 500, true); fx('die', 'mon'); next(S, 700, false); checkEnd(S, f); f.log = f.log.slice(-30) }
  return true
}
// проверки перед новой охотой из итогового окна: при отказе окно просто закрывается
function huntReady(S, z) {
  const zl = z === 'winter' ? EV().lvl : ZONES[z].lvl
  const bad = z === 'winter' && !evActive(S) ? 'Событие недоступно' : S.lvl < zl ? 'Нужен уровень ' + zl : S.hp < 1 ? 'Вы без сил — восстановитесь' : S.energy < 8 ? 'Не хватает энергии' : ''
  if (bad) { if (S.fight && S.fight.over) S.fight = null; err(bad); return false }
  return true
}
const usable = r => r && (r.use || r.hp || r.mp || r.luck || r.evade)

/* ---------- арена: снимки, подбор, симуляция дуэли ---------- */
const dayKey = t => Math.floor(t / 864e5)
const seasonOf = t => Math.floor(t / ARENA.season)
export const defaultArena = now => ({ cups: ARENA.cups0, best: ARENA.cups0, tk: ARENA.tk, tt: now, w: 0, l: 0, day: dayKey(now), vs: {}, bc: 0, cand: null, def: [], season: seasonOf(now) })
const num = (v, min, max, d) => Number.isFinite(v) ? Math.min(max, Math.max(min, Math.floor(v))) : d
const str = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f<>&"]/g, '').slice(0, n) : ''
function cleanArena(a, now) {
  const d = defaultArena(now); if (!a || typeof a !== 'object') return d
  const o = { cups: num(a.cups, 0, 1e5, d.cups), best: num(a.best, 0, 1e5, d.best), tk: num(a.tk, 0, ARENA.tk * 2, d.tk), tt: num(a.tt, 0, 1e15, now), w: num(a.w, 0, 1e9, 0), l: num(a.l, 0, 1e9, 0), day: num(a.day, 0, 1e9, d.day), season: num(a.season, 0, 1e9, d.season), bc: num(a.bc, 0, 1e5, 0), vs: {}, cand: null, def: [] }
  o.best = Math.max(o.best, o.cups)
  if (a.vs && typeof a.vs === 'object') for (const k of Object.keys(a.vs)) if (/^[bs][\w-]{0,30}$/.test(k) && Number.isInteger(a.vs[k])) o.vs[k] = Math.min(99, Math.max(0, a.vs[k]))
  if (Array.isArray(a.cand)) o.cand = a.cand.filter(c => c && typeof c.sid === 'string').slice(0, 3).map(c => ({ sid: str(c.sid, 30), name: str(c.name, 24), tt: str(c.tt, 40), fac: has(FAC, c.fac) ? c.fac : 'fire', lvl: num(c.lvl, 1, 999, 1), cups: num(c.cups, 0, 1e5, 0), bot: !!c.bot, hp: num(c.hp, 0, 1e6, 0), sp: num(c.sp, 0, 1e4, 0), def: num(c.def, 0, 1e4, 0), crit: num(c.crit, 0, 100, 0), dodge: num(c.dodge, 0, 100, 0), sl: num(c.sl, 1, 999, 1) }))
  if (Array.isArray(a.def)) o.def = a.def.filter(x => x && typeof x === 'object').slice(-10).map(x => ({ t: num(x.t, 0, 1e15, 0), who: str(x.who, 24), win: !!x.win }))
  return o
}
// билеты, сутки и сезон — по времени
function arenaTick(S, now) {
  const R = S.arena; if (!R) return
  if (R.tk >= ARENA.tk) { R.tt = now } else { const g = Math.floor((now - R.tt) / ARENA.tkMs); if (g > 0) { R.tk = Math.min(ARENA.tk, R.tk + g); R.tt = R.tk >= ARENA.tk ? now : R.tt + g * ARENA.tkMs } else if (g < 0) R.tt = now }
  if (R.day !== dayKey(now)) { R.day = dayKey(now); R.vs = {}; R.bc = 0 }
  const sn = seasonOf(now)
  if (R.season < sn) {
    const tok = LEAGUES[leagueIdx(R.cups)].tok; R.season = sn
    if (S.arenaTokens !== undefined) S.arenaTokens += tok
    R.cups = Math.max(ARENA.cups0, Math.floor(R.cups * 0.6)); R.cand = null
    if (S.inbox) S.inbox.push('🏟️ Сезон арены завершён: кубки сжаты' + (tok ? ', награда лиги ' + tok + ' жетонов' : ''))
  }
}
export const duelCups = (me, opp, win) => {
  const ex = 1 / (1 + Math.pow(10, (opp - me) / 400))
  if (win) return me - opp >= ARENA.weak ? 0 : Math.max(1, Math.round(ARENA.K * (1 - ex)))
  return -Math.max(1, Math.round(ARENA.K * ex))
}
export function duelRewards(cups, opp, win) {
  const weak = win && cups - opp.cups >= ARENA.weak
  let gold = win ? 40 + opp.lvl * 12 : 10 + opp.lvl * 2
  if (weak) gold = Math.round(gold * 0.25)
  const tok = win ? (weak ? 1 : 3 + leagueIdx(cups) + (opp.cups - cups >= 100 ? 1 : 0)) : 1
  return { gold, tok, xp: win ? 10 + opp.lvl * 3 : 5, weak }
}
// боты арены: фиксированные снимки разной силы
const BOT_NAMES = ['Стажёр Лиан', 'Охотник Рэй', 'Адепт Мирон', 'Дуэлянт Тарк', 'Чародейка Вея', 'Страж Орлан', 'Магистр Ксандр', 'Ведьма Ниара', 'Лорд Мор', 'Архонт Силен', 'Хранитель Ост', 'Тень Лунариса']
const BOT_CUPS = [90, 170, 260, 370, 500, 680, 900, 1180, 1520, 1920, 2400, 3000]
export const BOTS = BOT_NAMES.map((name, i) => {
  const lvl = 5 + Math.round(i * 1.6), sl = 3 + Math.round(i * 0.9), gear = { hp: 3 * i, mp: 2 * i }
  return { sid: 'b' + i, pid: null, bot: true, name, fac: ['fire', 'water', 'earth', 'air'][i % 4], lvl, sl, hp: 50 + (lvl - 1) * 10 + gear.hp, mp: 20 + sl * 5 + gear.mp, sp: Math.round(2.2 * i), def: Math.round(1.6 * i), dodge: Math.min(20, Math.round(1.5 * i)), crit: Math.min(30, Math.round(2.5 * i)), cups: BOT_CUPS[i], ts: 0 }
})
function ensureArena(W) {
  if (!W.arena || typeof W.arena !== 'object') W.arena = {}
  if (!W.arena.snaps || typeof W.arena.snaps !== 'object') W.arena.snaps = {}
  if (typeof W.arena.pr !== 'number') W.arena.pr = 0
}
// снимок игрока обновляется при каждом его действии (в локальной игре снимков нет — только боты)
function snapArena(S, W, id) {
  if (!S.name || !S.arena || S.lvl < ARENA.lvl || id === null || id === undefined || id === 'local') return
  ensureArena(W); const k = String(id), g = gearTotals(S), old = W.arena.snaps[k]
  W.arena.snaps[k] = { sid: old ? old.sid : 's' + uid(), pid: id, name: S.name, tt: title(S), fac: S.fac, lvl: S.lvl, sl: S.sk.spell.l, hp: maxHp(S), mp: maxMp(S), sp: g.sp, def: g.def, dodge: g.dodge, crit: g.crit, cups: S.arena.cups, ts: NOW }
}
function findSnap(W, sid) {
  ensureArena(W)
  return BOTS.find(b => b.sid === sid) || Object.values(W.arena.snaps).find(x => x.sid === sid) || null
}
const pubSnap = s => ({ sid: s.sid, name: s.name, tt: s.tt || '', fac: s.fac, lvl: s.lvl, cups: s.cups, bot: !!s.bot, hp: s.hp, sp: s.sp, def: s.def, crit: s.crit, dodge: s.dodge, sl: s.sl })
// три соперника, ближайших по кубкам (с небольшим разбросом), без исчерпавших суточный лимит
function pickCands(S, W) {
  ensureArena(W); const R = S.arena
  const pool = [...BOTS, ...Object.values(W.arena.snaps).filter(x => x.pid !== ME)].filter(x => !(has(R.vs, x.sid) && R.vs[x.sid] >= ARENA.day))
  return pool.map(x => ({ x, k: Math.abs(x.cups - R.cups) + RNG() * 80 })).sort((a, b) => a.k - b.k).slice(0, 3).map(o => pubSnap(o.x)).sort((a, b) => a.cups - b.cups)
}
const fighterOf = x => ({ n: x.name, fac: x.fac, lvl: x.lvl, sl: x.sl, hp: x.hp, max: x.hp, mp: x.mp, mpMax: x.mp, sp: x.sp || 0, def: x.def || 0, dodge: x.dodge || 0, crit: x.crit || 0, shield: 0, sc: 0, thaw: 0, frozen: 0, evade: 0, pots: [], used: [] })
const say = t => OUT.cur.events.push({ kind: 'say', target: 'arena', value: t })
const barsOf = f => [Math.max(0, f.hp), f.max, Math.max(0, f.mp), f.mpMax, f.shield, f.frozen > 0 ? 1 : 0]
const bars = (me, op) => OUT.cur.events.push({ kind: 'bars', target: 'arena', value: { me: barsOf(me), op: barsOf(op) } })
// удар: уворот, крит (сила заклинаний и крит атакующего), защита и щит цели; урон в PvP снижен множителем ARENA.dmg
function duelHit(A, D, dt, raw, label, tone) {
  if (D.evade > 0) { D.evade--; say('💨 ' + D.n + ' уклоняется'); fx('dodge', dt, 'Уворот!'); return }
  if (D.dodge > 0 && RNG() < D.dodge / 100) { say('💨 ' + D.n + ' уворачивается от «' + label + '»'); fx('dodge', dt, 'Уворот!'); return }
  let d = Math.round(raw * (1 + A.sp / 100)), crit = A.crit > 0 && RNG() < A.crit / 100
  if (crit) { d = Math.round(d * 1.5); fx('crit', dt, 'Крит!') }
  d = Math.max(1, Math.round(d * ARENA.dmg))
  if (D.def > 0) d = Math.max(1, Math.round(d * (1 - D.def / (D.def + 60))))
  let ab = 0
  if (D.shield > 0) { ab = Math.min(D.shield, d); D.shield -= ab; d -= ab; fx('block', dt, ab) }
  D.hp = Math.max(0, D.hp - d); if (d > 0) fx('hit', dt, d, tone)
  say(A.n + ': ' + label + ' −' + d + (ab ? ' (щит поглотил ' + ab + ')' : '') + (crit ? ' (крит!)' : ''))
}
// ход бойца по общим правилам: зелье при нужде -> щит -> лучшее по мане заклинание -> обычная атака
function duelTurn(A, D, mine, round) {
  const at = mine ? 'hero' : 'mon', dt = mine ? 'mon' : 'hero', sp = SPELLS.filter(s => A.sl >= s.lvl && !s.fac)
  A.mp = Math.min(A.mpMax, A.mp + Math.max(1, Math.round(A.mpMax * 0.04)))   // небольшое восстановление маны каждый ход
  if (A.frozen > 0) { A.frozen--; A.thaw = 1; say('❄️ ' + A.n + ' скован льдом'); fx('freeze', at, '❄️'); return }
  A.cd = A.cd || {}; for (const k of Object.keys(A.cd)) if (--A.cd[k] <= 0) delete A.cd[k]
  A.thaw = 0   // сразу после заморозки иммунитет: нельзя держать в вечной заморозке
  const minCost = Math.min(...sp.filter(s => s.kind === 'dmg').map(s => s.mp), 99)
  const pot = A.pots.find(p => (p.r.hp && A.hp < A.max * 0.4) || (p.r.mp && A.mp < minCost))
  if (pot) {
    A.pots.splice(A.pots.indexOf(pot), 1); A.used.push(pot.id)
    if (pot.r.hp) { const n = Math.min(pot.r.hp, A.max - A.hp); A.hp += n; fx('heal', at, '+' + n); say(pot.r.e + ' ' + A.n + ' пьёт ' + pot.r.n) }
    else { const n = Math.min(pot.r.mp, A.mpMax - A.mp); A.mp += n; fx('buff', at, '🔷 +' + n); say(pot.r.e + ' ' + A.n + ' пьёт ' + pot.r.n) }
    return
  }
  const sh = sp.find(s => s.kind === 'shield'), st = sp.find(s => s.kind === 'evade')
  if (sh && A.shield <= 0 && A.sc < 2 && A.mp >= sh.mp + (round === 1 ? 0 : minCost) && (round === 1 || A.hp < A.max * 0.6)) { A.sc++; const v = Math.round(sh.v + sh.per * A.sl); A.mp -= sh.mp; A.shield += v; fx('buff', at, '🛡️ +' + v); say('🛡️ ' + A.n + ' ставит щит: ' + v); return }
  if (st && A.evade <= 0 && A.mp >= st.mp && A.hp < A.max * 0.5) { A.mp -= st.mp; A.evade += st.v; fx('buff', at, '💨 Уклон'); say('🌀 ' + A.n + ' ускользает от ударов'); return }
  let best = null, bs = -1
  for (const s of sp) if (s.kind === 'dmg' && A.mp >= s.mp && !(A.cd && A.cd[s.id] > 0)) { const sc = s.v + s.per * A.sl + (s.freeze && D.frozen <= 0 && !D.thaw ? 10 : 0); if (sc > bs) { bs = sc; best = s } }
  if (!mine) { fx('lunge', 'mon'); next(null, 550, false) }
  if (best) {
    A.mp -= best.mp; if (best.cd) A.cd[best.id] = best.cd + 1; duelHit(A, D, dt, Math.round(best.v + best.per * A.sl), best.e + ' ' + best.n, best.id)
    if (best.freeze && D.hp > 0 && D.frozen <= 0 && !D.thaw) { D.frozen = best.freeze; fx('freeze', dt, '❄️') }
  } else duelHit(A, D, dt, rnd(5, 8) + Math.round(A.lvl * 1.5), 'удар посохом', 'phys')
}
// полная симуляция; возвращает true, если победил me. События и паузы пишутся в фазы ответа
function simDuel(me, op) {
  for (const p of me.pots.filter(p => p.r.evade)) { me.pots.splice(me.pots.indexOf(p), 1); me.used.push(p.id); me.evade += p.r.evade; fx('buff', 'hero', '👻 Невидимость'); say(p.r.e + ' ' + me.n + ' пьёт ' + p.r.n) }
  bars(me, op); next(null, 900, false)
  let round = 0
  while (me.hp > 0 && op.hp > 0 && round < ARENA.rounds) {
    round++
    duelTurn(me, op, true, round); bars(me, op); next(null, 750, false)
    if (op.hp <= 0) break
    duelTurn(op, me, false, round); bars(me, op); next(null, 650, false)
  }
  const win = op.hp <= 0 || (me.hp > 0 && me.hp / me.max > op.hp / op.max)
  say(win ? '🏆 ' + me.n + ' побеждает!' : round >= ARENA.rounds && me.hp > 0 && op.hp > 0 ? '⌛ Время вышло: победа за ' + op.n : '💀 ' + me.n + ' повержен')
  fx('die', win ? 'mon' : 'hero'); next(null, 700, false)
  return win
}

/* ---------- путеводитель ---------- */
function checkGuide(S) {
  if (!S.name || !S.guide) return
  for (const st of STEPS) {
    if (S.guide.done[st.id] || !st.done(S)) continue
    S.guide.done[st.id] = true
    const r = st.reward || {}; if (r.gold) addGold(S, r.gold); if (r.gems) S.gems += r.gems
    toast('📖 Задание выполнено: ' + st.title + (r.gold ? ' · +' + r.gold + ' 🪙' : '') + (r.gems ? ' · +' + r.gems + ' 💎' : ''))
  }
  for (const u of UNLOCKS) if (!S.guide.seen[u.id] && unlocked(S, u)) { S.guide.seen[u.id] = true; S.guide.news.push(u.id) }
}

// награды магазинов (алмазы и кликер): проверка и выдача
function grantCheck(S, g) {
  if (g.gear && S.gear.length >= gearCap(S)) return 'Сумка снаряжения полна'
  if (g.plot && S.plots.length >= SCHOOL.plotsMax) return 'Достигнут максимум грядок'
  if (g.title && S.titles.includes(g.title)) return 'Титул уже есть'
  if (g.luck && S.luck) return 'Удача уже действует'
  if (g.energy && S.energy >= maxEn(S)) return 'Энергия уже полная'
  if (g.tk) { if (!S.arena || S.lvl < ARENA.lvl) return 'Арена открывается с ' + ARENA.lvl + ' уровня'; if (S.arena.tk >= ARENA.tk * 2) return 'Слишком много билетов' }
  return ''
}
function grant(S, g) {
  if (g.items) for (const [id, n] of Object.entries(g.items)) give(S, id, n)
  if (g.gems) S.gems += g.gems
  if (g.luck) S.luck = true
  if (g.energy) S.energy = maxEn(S)
  if (g.tk) S.arena.tk = Math.min(ARENA.tk * 2, S.arena.tk + g.tk)
  if (g.gear) S.gear.push(newInst(S, g.gear, 'clicker'))
  if (g.title) { S.titles.push(g.title); S.ttl = g.title }
  if (g.plot) S.plots.push(null)
}

/* ---------- действия ---------- */
const A = {
  create(S, W, name, fac) {
    if (S.name) return err('Герой уже создан')
    if (!has(FAC, fac) || typeof name !== 'string') return err('Неверные данные')
    const n = name.replace(/[\u0000-\u001f<>&"]/g, '').trim().slice(0, 16) || 'Волшебник'
    Object.assign(S, newState(n, fac, NOW), { ach: S.ach || {}, bes: S.bes || {}, ac: S.ac || defaultAc(), ads: S.ads || defaultAds(), sub: S.sub || defaultSub(), pass: S.pass || defaultPass(), ev: S.ev || defaultEv(NOW), cos: S.cos || defaultCos(), back: S.back || defaultBack(NOW), ...(S.pay ? { pay: S.pay } : {}) }); tickOrders(S, NOW, RNG); S.guide.news.push('intro')
  },
  ackNews(S, W, id) { if (typeof id !== 'string') return err('Неверные данные'); S.guide.news = S.guide.news.filter(x => x !== id) },
  reset(S) { const { ach, bes, ev, ac, ads, sub, cos, back, pass, pay } = S; for (const k of Object.keys(S)) delete S[k]; Object.assign(S, newState('', 'fire', NOW), { ach, bes, ev, ac, ads, sub, cos, back, ...(pass ? { pass } : {}), ...(pay ? { pay } : {}) }) },
  lesson(S, W, k, t) {
    if (!has(SK, k) || !has(LESSONS, t)) return err('Неверные данные')
    const c = LESSONS[t], l = S.sk[k].l, ck = k + '_' + t
    if (LESSON_CD[t] && (S.lcd[ck] || 0) > NOW) return err('Ещё нельзя: ' + (t === 'exam' ? 'экзамен' : 'практика') + ' будет доступна позже')
    if (S.gold < c[1]) return err('Не хватает золота')
    if (!spend(S, c[0])) return
    evAdd(S, 'study', c[0])
    S.gold -= c[1]; S.stats.lessons++
    if (LESSON_CD[t]) S.lcd[ck] = NOW + LESSON_CD[t]
    if (t === 'exam') {
      if (RNG() < examChance(l)) {
        gainSkill(S, k, c[2]); const al = Math.floor(l / SCHOOL.attStep) * SCHOOL.attStep, ak = k + al   // аттестация — за высшую кратную 5 отметку, которую навык уже прошёл
        if (al >= SCHOOL.attStep && !S.att[ak]) { S.att[ak] = true; S.gems += SCHOOL.attGems; addGold(S, SCHOOL.attGold * al); toast('🎓 Аттестация пройдена! +' + c[2] + ' опыта, +' + SCHOOL.attGems + ' 💎, +' + SCHOOL.attGold * al + ' 🪙') }
        else toast('🎓 Экзамен сдан! +' + c[2] + ' опыта')
      }
      else { gainSkill(S, k, SCHOOL.examFail); toast('Экзамен провален… +' + SCHOOL.examFail + ' опыта') }
    } else { gainSkill(S, k, c[2]); toast('+' + c[2] + ' опыта') }
  },
  plant(S, W, i, h) {
    if (!int(i, 0, S.plots.length - 1) || !has(HERBS, h) || S.plots[i]) return err('Неверные данные')
    const H = HERBS[h]; if (H.lvl > S.sk.herb.l) return err('Нужен уровень травничества ' + H.lvl)
    if (S.gold < H.seed) return err('Не хватает золота')
    if (!spend(S, 2)) return; S.gold -= H.seed
    const t = H.grow * 1000 * Math.pow(0.97, S.sk.herb.l) * (S.fac === 'earth' ? 1 - FAC.earth.grow : 1) * (1 - profB(S, 'herb', 'grow')) * subGrow(S, NOW)
    S.plots[i] = { h, ready: NOW + t, t }; S.stats.planted++; addProf(S, 'herb', PF.xp.plant)
  },
  harvest(S, W, i) {
    if (!int(i, 0, S.plots.length - 1)) return err('Неверные данные')
    const p = S.plots[i]; if (!p || p.ready > NOW) return err('Ещё не созрело')
    let n = rnd(2, 3) + Math.floor(S.sk.herb.l / 4); if (chance(profB(S, 'herb', 'dbl'))) n *= 2; give(S, p.h, n); addProf(S, 'herb', PF.xp.harvest + HERBS[p.h].lvl); S.plots[i] = null; S.stats.harvested++; evAdd(S, 'harvest', 1)
    gainSkill(S, 'herb', Math.round((SCHOOL.xpHarvest + HERBS[p.h].lvl * SCHOOL.xpHarvestLvl) * (S.fac === 'earth' ? 1 + FAC.earth.herbXp : 1))); toast(HERBS[p.h].e + ' +' + n)
  },
  buyPlot(S) {
    if (S.plots.length >= SCHOOL.plotsGold) return err('Достигнут максимум грядок')
    const c = 100 * Math.pow(2.5, S.plots.length - 2)
    if (S.gold < c) return err('Не хватает золота'); S.gold -= c; S.plots.push(null)
  },
  fast(S, W, w, i) {
    if (w !== 'plot' && w !== 'q') return err('Неверные данные')
    const arr = w === 'plot' ? S.plots : S.queue
    if (!int(i, 0, arr.length - 1) || !arr[i]) return err('Неверные данные')
    if (S.gems < 1) return err('Не хватает 💎')
    arr[i].ready = 0; S.gems--
  },
  brew(S, W, id) {
    if (!has(RECIPES, id)) return err('Неверные данные')
    const r = RECIPES[id], sl = S.sk[r.skill]
    if (sl.l < r.lvl) return err('Нужен уровень ' + r.lvl)
    if (S.queue.length >= 1 + Math.floor(S.sk.potion.l / 3)) return err('Все котлы заняты')
    for (const [k, n] of Object.entries(r.ing)) if (have(S, k) < n) return err('Не хватает ингредиентов')
    if (!spend(S, 5)) return
    for (const [k, n] of Object.entries(matUse(S, 'alch', r.ing))) take(S, k, n)
    S.queue.push({ r: id, ready: NOW + r.time * 1000 * Math.pow(0.97, sl.l) * (1 - talentBonus(S).craft) })
  },
  collect(S, W, i) {
    if (!int(i, 0, S.queue.length - 1)) return err('Неверные данные')
    const q = S.queue[i]; if (q.ready > NOW) return err('Ещё варится')
    const r = RECIPES[q.r], bonus = RNG() < 0.1 + S.sk[r.skill].l * 0.01 + profB(S, 'alch', 'dbl') ? 2 : 1
    give(S, q.r, bonus); S.queue.splice(i, 1); S.stats.crafted += bonus; if (r.skill === 'potion') evAdd(S, 'brew', bonus)
    gainSkill(S, r.skill, SCHOOL.xpBrew + r.lvl * SCHOOL.xpBrewLvl); addProf(S, 'alch', PF.xp.brew + r.lvl * PF.xp.brewLvl); toast(r.e + ' ' + r.n + (bonus > 1 ? ' ×2 (удача!)' : ''))
  },
  deliver(S, W, i) {
    if (!int(i, 0, S.orders.length - 1)) return err('Неверные данные')
    const o = S.orders[i]; if (have(S, o.id) < o.qty) return err('Не хватает предметов')
    take(S, o.id, o.qty); addGold(S, o.pay); S.rep += SCHOOL.ordRep; S.stats.orders++; S.orders.splice(i, 1)
    gainXp(S, SCHOOL.ordXpBase + o.qty * SCHOOL.ordXpQty); toast('✅ Заказ выполнен: +' + o.pay + ' 🪙')
  },
  reroll(S) { if (S.gems < SCHOOL.rerollGems) return err('Не хватает 💎'); S.gems -= SCHOOL.rerollGems; S.orders = [] },
  sell(S, W, id, all) {
    if (!has(ITEMS, id) || !have(S, id)) return err('Нет предмета')
    const n = all ? have(S, id) : 1, g = price(id, NOW) * n; take(S, id, n); addGold(S, g); S.stats.sold += n; toast('+' + g + ' 🪙')
  },
  buy(S, W, id) {
    if (!has(HERBS, id)) return err('Неверные данные')
    const p = Math.round(price(id, NOW) * 1.35); if (S.gold < p) return err('Не хватает золота')
    S.gold -= p; give(S, id, 1)
  },
  use(S, W, id) {
    if (!has(RECIPES, id) || !have(S, id)) return err('Нет предмета')
    const r = RECIPES[id]; if (!usable(r) || r.evade) return err('Это нельзя выпить вне боя')
    if (S.tower && S.tower.run && (r.hp || r.mp)) return err('В башне лечебные зелья — только в бою')
    applyItem(S, id); take(S, id, 1)
  },
  hunt(S, W, z) {
    if (!has(ZONES, z)) return err('Неверные данные')
    const Z = ZONES[z]; if (S.fight) return err('Сначала закончите бой')
    if (S.lvl < Z.lvl) return err('Нужен уровень ' + Z.lvl)
    if (S.hp < 1) return err('Вы без сил — восстановитесь')
    if (S.enc && S.enc.ev && encOn()) return err('Сначала завершите событие')
    if (!spend(S, 8)) return
    if (encTry(S, z)) return
    startFight(S, z, false)
  },
  // босс текущего 4-часового окна (глобальное расписание, слот считается по времени сервера); одна попытка на слот
  fightBoss(S, W, ...extra) {
    if (extra.length) return err('Неверные данные')
    if (S.fight) return err('Сначала закончите бой')
    if (S.lvl < BOSS_LVL) return err('Боссы доступны с ' + BOSS_LVL + ' уровня')
    const slot = bossSlot(NOW), B = S.boss && typeof S.boss === 'object' ? S.boss : null
    if (B && B.slot === slot && B.done) return err('Попытка на этого босса уже использована')
    if (S.hp < maxHp(S) * 0.5) return err('Восстановите здоровье: нужно хотя бы половина')
    startBoss(S, slot)
  },
  /* рейд: общий босс (W.raid); одна попытка = один бой, урон идёт в общий пул и личный вклад */
  raidFight(S, W, ...extra) {
    if (extra.length) return err('Неверные данные')
    const R = raidLive(W); if (!R) return err('Рейд сейчас не идёт')
    if (S.fight) return err('Сначала закончите бой')
    if (S.lvl < RAID.lvl) return err('Рейды доступны с ' + RAID.lvl + ' уровня')
    if (S.hp < maxHp(S) * 0.5) return err('Восстановите здоровье: нужно хотя бы половина')
    const rec = raidRec(R, ME, S); if (RAID.perDay + rec.x - rec.u < 1) return err('Попытки на сегодня закончились')
    if (!spend(S, RAID.energy)) return
    rec.u++; rec.f++
    const m = raidMonster(R.boss, S.lvl), b = RAID_BOSSES[R.boss]
    S.fight = { zone: b.z, boss: true, raid: { id: R.id, d: 0, rd: 0, max: RAID.rounds }, mon: { ...m, cur: m.hp, bt: 0, armor: 0, mirror: 0, mirP: 0, chg: 0, enr: 0, reborn: 0, warn: '' }, shield: 0, frozen: 0, evade: 0, cd: {}, over: null, reward: '', loot: null, log: [m.e + ' ' + m.n + ': рейд! Бой длится ' + RAID.rounds + ' раундов или до вашей гибели.'] }
  },
  raidBuy(S, W, ...extra) {
    if (extra.length) return err('Неверные данные')
    const R = raidLive(W); if (!R) return err('Рейд сейчас не идёт')
    if (S.lvl < RAID.lvl) return err('Рейды доступны с ' + RAID.lvl + ' уровня')
    const rec = raidRec(R, ME, S); if (rec.x >= RAID.extraMax) return err('Дополнительных попыток на сегодня не больше ' + RAID.extraMax)
    if (S.gems < RAID.extraGems) return err('Не хватает 💎')
    S.gems -= RAID.extraGems; rec.x++; toast('➕ Попытка в рейде куплена за ' + RAID.extraGems + ' 💎')
  },
  raidClaim(S, W, ...extra) {
    if (extra.length) return err('Неверные данные')
    const R = W.raid; if (!R) return err('Рейда нет')
    const keys = raidDue(R, ME); if (!keys.length) return err('Нет наград к получению')
    toast(raidPay(S, R, ME, keys))
  },
  gather(S, W, z) {
    if (!has(ZONES, z)) return err('Неверные данные')
    const Z = ZONES[z]; if (S.fight) return err('Сначала закончите бой')
    if (S.lvl < Z.lvl) return err('Нужен уровень ' + Z.lvl)
    if (!spend(S, 6)) return
    const r = RNG()
    if (r < 0.2) { toast('⚠️ Засада!'); return startFight(S, z, true) }
    if (r < 0.75) {
      const got = []; Z.gather.slice().sort(() => RNG() - .5).slice(0, rnd(1, 2)).forEach(([id, a, b]) => { const n = rnd(a, b); give(S, id, n); got.push(ITEMS[id].e + '×' + n) })
      gainSkill(S, 'herb', SCHOOL.xpGather); addProf(S, 'herb', PF.xp.gather); toast('⛏️ Добыто: ' + got.join(' '))
    } else { const g = rnd(5, 15) * Z.lvl; addGold(S, g); toast('Нашли немного золота: +' + g + ' 🪙') }
  },
  // быстрая охота: автобой; можно запускать и из итогового окна прошлого боя (оно закрывается)
  quickHunt(S, W, z) {
    if (!has(ZONES, z) && z !== 'winter') return err('Неверные данные')
    if (S.fight && !S.fight.over) return err('Сначала закончите бой')
    if (S.fight && (S.fight.boss || S.fight.tw)) return err('После босса быстрая охота недоступна')
    if (!huntReady(S, z)) return
    if (S.enc && S.enc.ev && encOn()) return err('Сначала завершите событие')
    if (S.enc && S.enc.safe > 0 && z !== 'winter') S.enc.safe--
    S.fight = null; spend(S, 8); startFight(S, z, false); autoFight(S, S.fight)
  },
  continueHunt(S, W, z) {
    if (!has(ZONES, z) && z !== 'winter') return err('Неверные данные')
    if (!S.fight || !S.fight.over) return err('Бой не окончен')
    if (S.fight.boss || S.fight.tw) return err('После босса охота из окна итога недоступна')
    if (!huntReady(S, z)) return
    S.fight = null; spend(S, 8)
    if (z !== 'winter' && encTry(S, z)) return
    startFight(S, z, false)
  },
  attack(S) { return fightAct(S, f => { heroHit(S, f, rnd(3, 5) + S.lvl, 'Вы бьёте посохом', 'phys'); return true }) },
  cast(S, W, id, scroll) {
    const sp = SPELLS.find(x => x.id === id); if (!sp) return err('Неверные данные')
    return fightAct(S, f => {
      if (!spellOk(S, sp)) return err('Это заклинание другого факультета')
      if (scroll === true) { if (!sp.scroll || !have(S, sp.scroll)) return err('Нет свитка'); if (!fightItem(S, f)) return false }
      else {
        if (S.sk.spell.l < sp.lvl) return err('Нужен уровень ' + sp.lvl)
        if (S.mp < spMp(S, sp)) return err('🔷 Не хватает маны')
        if (f.cd && f.cd[id] > 0) return err('Заклинание перезаряжается, ходов: ' + f.cd[id])
      }
      if (scroll === true) take(S, sp.scroll, 1); else { useMp(S, spMp(S, sp)); if (sp.cd) (f.cd = f.cd || {})[id] = sp.cd + 1 }
      const lv = S.sk.spell.l
      if (sp.kind === 'dmg') { spellHit(S, f, sp); if (sp.freeze) freezeMon(f, sp.freeze) }
      else if (sp.kind === 'heal') { const v = Math.min(maxHp(S) - S.hp, Math.round((sp.v + sp.per * lv) * (1 + talentBonus(S).heal))); S.hp += v; f.log.push(sp.e + ' ' + sp.n + ': +' + v + ' ❤️'); fx('heal', 'hero', '+' + v) }
      else if (sp.kind === 'buff') spellFx(S, f, sp)
      else if (sp.kind === 'shield') { const v = Math.round((sp.v + sp.per * lv) * (1 + talentBonus(S).shield)); f.shield += v; f.log.push('🛡️ Щит: ' + f.shield); fx('buff', 'hero', '🛡️ +' + v) }
      else if (sp.kind === 'evade') { f.evade += sp.v; f.log.push('🌀 Вы ускользаете от ударов'); fx('buff', 'hero', '💨 Уклон') }
      gainSkill(S, 'spell', SCHOOL.xpCast); S.stats.casts++; return true
    })
  },
  item(S, W, id) {
    if (!has(RECIPES, id) || !usable(RECIPES[id])) return err('Неверные данные')
    return fightAct(S, f => { if (!have(S, id)) return err('Нет предмета'); if (!fightItem(S, f)) return false; applyItem(S, id, f); take(S, id, 1); return true })
  },
  flee(S) {
    const f = S.fight; if (!f || f.over) return err('Бой не идёт')
    if (f.dg) return err('Из подземелья не сбежать')
    if (f.raid) return err('Из рейда не сбежать: бой идёт до конца раундов или до гибели')
    if (f.tw) return err('Из башни не сбежать: победите или погибните')
    if (f.evade > 0 || RNG() < 0.7 + talentBonus(S).flee / 100) { encTick(S); f.over = 'flee'; if (f.boss && S.boss) S.boss.res = 'flee'; f.loot = { gold: 0, xp: 0, items: {}, gear: [], lost: 0 }; f.log.push('🏃 Вы сбежали') }
    else { f.log.push('Не удалось сбежать!'); monsterTurn(S, f); checkEnd(S, f); next(S, 600, true) }
  },
  closeFight(S) { if (S.fight && S.fight.over) S.fight = null },
  /* таланты (src/talents.js): изучение, сброс, смена факультета — только вне боя */
  learnTalent(S, W, id) {
    if (S.fight && !S.fight.over) return err('Сначала закончите бой')
    const why = talBlock(S, id); if (why) return err(why)
    S.tal[id] = talRank(S, id) + 1; toast(TALENTS[id].e + ' ' + TALENTS[id].n + ': ранг ' + S.tal[id]); clampVitals(S)
  },
  resetTalents(S) {
    if (S.fight && !S.fight.over) return err('Сначала закончите бой')
    if (!talSpent(S)) return err('Нет изученных талантов')
    const c = resetCost(S); if (S.gold < c) return err('Не хватает золота: ' + c)
    S.gold -= c; S.tal = {}; S.tf.r++; clampVitals(S); toast('Таланты сброшены, очки возвращены')
  },
  changeFaculty(S, W, fac) {
    if (S.fight && !S.fight.over) return err('Сначала закончите бой')
    if (!has(FAC, fac)) return err('Неверные данные')
    const why = facBlock(S, fac); if (why) return err(why)
    const c = facCost(S), at = facReadyAt(S)
    if (NOW < at) return err('Смена факультета будет доступна через ' + Math.ceil((at - NOW) / 36e5) + ' ч')
    if (S.gold < c) return err('Не хватает золота: ' + c)
    S.gold -= c; S.fac = fac; S.tal = {}; S.tf.n++; S.tf.t = NOW; clampVitals(S); toast(FAC[fac].e + ' Вы перешли на факультет «' + FAC[fac].n + '»')
  },
  bid(S, W, u) {
    const l = W.lots.find(x => x.uid === u); if (!l || l.end <= NOW) return err('Лот недоступен')
    if (l.leaderId === ME) return err('Ваша ставка уже лидирует')
    if (l.sellerId === ME) return err('Нельзя ставить на свой лот')
    const b = l.leaderId ? Math.ceil(l.bid * 1.1) : l.bid; if (S.gold < b) return err('Не хватает золота')
    if (isHuman(l.leaderId)) payTo(l.leaderId, l.bid, '📉 Вашу ставку перебили: ' + ITEMS[l.id].n)
    S.stats.bids++; S.gold -= b; l.bid = b; l.leaderId = ME; if (l.end - NOW < 15000) l.end += 15000
  },
  cancelLot(S, W, u) {
    const l = W.lots.find(x => x.uid === u)
    if (!l || l.sellerId !== ME || l.leaderId) return err('Нельзя снять лот')
    give(S, l.id, l.qty); W.lots = W.lots.filter(x => x !== l)
  },
  addLot(S, W, id, qty, p, sec) {
    if (!has(ITEMS, id) || !int(qty, 1, 9999) || !int(p, 1, 1e9) || ![60, 120, 240].includes(sec)) return err('Неверные данные')
    if (qty > have(S, id)) return err('Нет столько предметов')
    if (W.lots.filter(x => x.sellerId === ME).length >= 5) return err('Не больше 5 своих лотов')
    take(S, id, qty)
    W.lots.push({ uid: uid(), id, qty, seller: S.name, sellerId: ME, bid: p, leaderId: null, end: NOW + sec * 1000 }); S.stats.lots++
    toast('Лот выставлен')
  },
  buyBiz(S, W, id) {
    if (!has(BIZ, id)) return err('Неверные данные')
    const b = BIZ[id]; if (S.lvl < b.lvl) return err('Нужен уровень ' + b.lvl)
    if ((S.biz[id] || 0) >= BIZ_MAX) return err('Максимальный уровень')
    const c = bizCost(S, id); if (S.gold < c) return err('Не хватает золота')
    S.gold -= c; collectBiz(S, true); S.biz[id] = (S.biz[id] || 0) + 1; toast(b.e + ' ' + b.n + ' — ур. ' + S.biz[id])
  },
  collectBiz(S) { collectBiz(S) },
  daily(S) {
    const d = new Date(NOW).toDateString(); if (S.daily === d) return err('Уже получено сегодня')
    S.streak = S.daily === new Date(NOW - 864e5).toDateString() ? S.streak + 1 : 1; S.daily = d
    const g = SCHOOL.dailyGold + S.streak * SCHOOL.dailyStreak; addGold(S, g); S.gems += SCHOOL.dailyGems; S.energy = maxEn(S)
    toast('🎁 +' + g + ' 🪙, +' + SCHOOL.dailyGems + ' 💎, энергия полная')
  },
  craftGear(S, W, id) {
    if (!has(EQUIP, id)) return err('Неверные данные')
    const it = EQUIP[id]; if (it.arena) return err('Это снаряжение продаётся в магазине арены')
    if (it.clicker) return err('Это снаряжение продаётся в магазине кликера')
    if (it.boss) return err('Это снаряжение выпадает только с боссов')
    if (it.tower) return err('Это снаряжение продаётся в магазине башни')
    if (S.lvl < it.lvl) return err('Нужен уровень героя ' + it.lvl)
    if (it.pf && profLv(S, it.pf[0]) < it.pf[1]) return err('Нужна профессия «' + PROF[it.pf[0]].n + '» ' + it.pf[1] + ' ур.')
    if (S.gear.length >= gearCap(S)) return err('Сумка снаряжения полна')
    for (const [k, n] of Object.entries(it.mat)) if (have(S, k) < n) return err('Не хватает материалов')
    if (S.gold < it.gold) return err('Не хватает золота')
    for (const [k, n] of Object.entries(matUse(S, PSLOT[it.slot], it.mat))) take(S, k, n)
    S.gold -= it.gold; const inst = newInst(S, id, 'craft'); S.gear.push(inst); S.stats.gcrafted++; addProf(S, PSLOT[it.slot], PF.xp.gear + it.lvl * PF.xp.gearLvl); toast(it.e + ' ' + (qOf(inst) ? QUALN[qOf(inst)] + ' ' : '') + it.n + ' создан')
  },
  equip(S, W, i) {
    if (S.fight) return err('Нельзя менять снаряжение в бою')
    if (!int(i, 0, S.gear.length - 1)) return err('Неверные данные')
    const g = S.gear[i], it = EQUIP[g.id]; if (S.lvl < it.lvl) return err('Нужен уровень героя ' + it.lvl)
    const old = S.equip[it.slot]; S.gear.splice(i, 1); if (old) S.gear.push(old)
    S.equip[it.slot] = g; S.stats.equipped++; clampVitals(S); toast(it.e + ' ' + it.n + ' надет')
  },
  unequip(S, W, slot) {
    if (S.fight) return err('Нельзя менять снаряжение в бою')
    if (!has(SLOTS, slot) || !S.equip[slot]) return err('Неверные данные')
    if (S.gear.length >= gearCap(S)) return err('Сумка снаряжения полна')
    S.gear.push(S.equip[slot]); S.equip[slot] = null; clampVitals(S)
  },
  // w — номер в сумке или название слота (надетый предмет)
  upgradeGear(S, W, w) {
    const g = gearRef(S, w)
    if (!g) return err('Неверные данные')
    if (g.up >= GEAR_MAX_UP) return err('Максимальное улучшение')
    const c = discCost(upCost(g), profB(S, 'smith', 'up')), [k, n] = Object.entries(c.mat)[0]
    if (S.gold < c.gold) return err('Не хватает золота')
    if (have(S, k) < n) return err('Не хватает материалов')
    S.gold -= c.gold; take(S, k, n); g.up++; addProf(S, 'smith', PF.xp.up); clampVitals(S)
    toast(EQUIP[g.id].e + ' ' + EQUIP[g.id].n + ' +' + g.up)
  },
  // перековка: новые моды той же редкости за золото и кристаллы; pin — номер закреплённого мода (остаётся как есть)
  reforgeGear(S, W, w, pin) {
    const g = gearRef(S, w); if (!g) return err('Неверные данные')
    if (!modsOf(g).length) return err('Нет модов для перековки')
    const hasPin = pin !== undefined && pin !== null && pin !== -1
    if (hasPin && !int(pin, 0, modsOf(g).length - 1)) return err('Неверные данные')
    const c = discCost(reforgeCost(g, hasPin), profB(S, 'ench', 'rf')), [k, n] = Object.entries(c.mat)[0]
    if (S.gold < c.gold) return err('Не хватает золота')
    if (have(S, k) < n) return err('Не хватает материалов')
    const it = EQUIP[g.id], q = qOf(g), keep = hasPin ? [modsOf(g)[pin]] : [], cnt = modsOf(g).length
    const m = keep.map(x => [x[0], x[1]])
    while (m.length < cnt) { const x = rollMod(RNG, it, q, m.map(y => y[0])); if (!x) break; m.push(modUp(S, x)) }
    S.gold -= c.gold; take(S, k, n); g.m = m; clampVitals(S); addProf(S, 'ench', PF.xp.reforge); acc(S, 'mods')
    toast(it.e + ' ' + it.n + ': моды перекованы')
  },
  enchantGear(S, W, w) {
    const g = gearRef(S, w); if (!g) return err('Неверные данные')
    if (!canEnchant(g)) return err('Достигнут предел модов для этой редкости')
    const c = discCost(enchantCost(g), profB(S, 'ench', 'rf')), [k, n] = Object.entries(c.mat)[0]
    if (S.gold < c.gold) return err('Не хватает золота')
    if (have(S, k) < n) return err('Не хватает материалов')
    const it = EQUIP[g.id], added = rollMod(RNG, it, qOf(g), modsOf(g).map(y => y[0])); if (!added) return err('Нет подходящих модов')
    S.gold -= c.gold; take(S, k, n); g.m = [...modsOf(g), modUp(S, added)]; clampVitals(S); addProf(S, 'ench', PF.xp.enchant); acc(S, 'mods')
    toast(it.e + ' ' + it.n + ': добавлен мод')
  },
  sellGear(S, W, i) {
    if (!int(i, 0, S.gear.length - 1)) return err('Неверные данные')
    const g = S.gear[i], v = gearValue(g); S.gear.splice(i, 1); addGold(S, v); toast('+' + v + ' 🪙')
  },
  arenaFind(S, W) {
    if (!S.arena || S.lvl < ARENA.lvl) return err('Арена открывается с ' + ARENA.lvl + ' уровня')
    S.arena.cand = pickCands(S, W)
    if (!S.arena.cand.length) toast('Соперников пока нет')
  },
  // sid — соперник из текущего списка, a/b — до двух расходников из запаса (зелья лечения/маны/невидимости)
  arenaFight(S, W, sid, a, b) {
    const R = S.arena; if (!R || S.lvl < ARENA.lvl) return err('Арена открывается с ' + ARENA.lvl + ' уровня')
    if (S.fight) return err('Сначала закончите бой')
    if (typeof sid !== 'string') return err('Неверные данные')
    const c = (R.cand || []).find(x => x.sid === sid); if (!c) return err('Выберите соперника из списка')
    if (R.tk < 1) return err('Нет билетов')
    if (has(R.vs, sid) && R.vs[sid] >= ARENA.day) return err('С этим соперником больше ' + ARENA.day + ' боёв в сутки нельзя')
    const ids = [a, b].filter(x => x !== null && x !== undefined && x !== '')
    for (const id of ids) if (typeof id !== 'string' || !has(RECIPES, id) || !(RECIPES[id].hp || RECIPES[id].mp || RECIPES[id].evade)) return err('Это нельзя взять на арену')
    for (const id of new Set(ids)) if (have(S, id) < ids.filter(x => x === id).length) return err('Нет предмета')
    const opp = findSnap(W, sid); if (!opp) { R.cand = null; return err('Соперник недоступен — обновите список') }
    // билет
    if (R.tk >= ARENA.tk) R.tt = NOW
    R.tk--; R.vs[sid] = (has(R.vs, sid) ? R.vs[sid] : 0) + 1
    const me = fighterOf({ ...gearTotals(S), name: S.name, fac: S.fac, lvl: S.lvl, sl: S.sk.spell.l, hp: maxHp(S), mp: maxMp(S) }), op = fighterOf(opp)
    me.pots = ids.map(id => ({ id, r: RECIPES[id] }))
    fx('duel', 'arena', { me: { n: me.n, fac: me.fac, lvl: me.lvl }, op: { n: op.n, fac: op.fac, lvl: op.lvl, bot: !!opp.bot, bi: opp.bot ? Number(String(opp.sid).slice(1)) : -1, cups: opp.cups } })
    const win = simDuel(me, op)
    for (const id of me.used) take(S, id, 1)
    const cups0 = R.cups; let dc = duelCups(cups0, opp.cups, win); if (opp.bot && dc > 0) { dc = Math.min(dc, Math.max(0, ARENA.botCups - (R.bc || 0))); R.bc = (R.bc || 0) + dc }
    const rw = duelRewards(R.cups, opp, win)
    R.cups = Math.max(0, R.cups + dc); R.best = Math.max(R.best, R.cups); win ? R.w++ : R.l++
    addGold(S, rw.gold); S.arenaTokens += rw.tok; gainXp(S, rw.xp); S.stats.duels++; if (win) { S.stats.wins++; acc(S, 'arW') }
    winterDuel(S, win)
    const l0 = leagueIdx(cups0), l1 = leagueIdx(R.cups)
    fx('result', 'arena', { win, dc, cups: R.cups, gold: rw.gold, tok: rw.tok, xp: rw.xp, weak: rw.weak, used: me.used.length, league: l1, up: l1 > l0 ? 1 : l1 < l0 ? -1 : 0 })
    next(null, 0, false)
    if (l1 > l0) toast(LEAGUES[l1].e + ' Новая лига: ' + LEAGUES[l1].n + '!')
    if (opp.pid !== null && opp.pid !== undefined) {
      const P = CTX.players(opp.pid)
      if (P && P.arena) { P.arena.def.push({ t: NOW, who: S.name, win: !win }); if (P.arena.def.length > 10) P.arena.def.shift(); CTX.touch(opp.pid); mail(opp.pid, '🛡️ ' + S.name + (win ? ' победил вас на арене (кубки целы)' : ' проиграл вам на арене') ) }
    }
    R.cand = pickCands(S, W)
  },
  arenaBuy(S, W, id) {
    if (!S.arena || typeof id !== 'string') return err('Неверные данные')
    if (has(EQUIP, id) && EQUIP[id].arena) {
      const it = EQUIP[id]; if (S.gear.length >= gearCap(S)) return err('Сумка снаряжения полна')
      if (S.arenaTokens < it.tok) return err('Не хватает жетонов арены')
      S.arenaTokens -= it.tok; S.gear.push(newInst(S, id, 'arena')); toast(it.e + ' ' + it.n + ' куплен')
    } else if (has(ARENA_SHOP, id)) {
      const o = ARENA_SHOP[id]; if (S.arenaTokens < o.tok) return err('Не хватает жетонов арены')
      S.arenaTokens -= o.tok; give(S, o.item, o.qty); toast(ITEMS[o.item].e + ' ' + ITEMS[o.item].n + ' ×' + o.qty)
    } else return err('Неверные данные')
  },
  // ---- магазин алмазов ----
  buyGem(S, W, id) {
    if (typeof id !== 'string' || !has(GEM_SHOP, id)) return err('Неверные данные')
    const o = GEM_SHOP[id], n = has(S.gb, id) ? S.gb[id] : 0
    if (o.max && n >= o.max) return err('Больше купить нельзя')
    if (o.day && dayLeft(S, id, o.day) < 1) return err('Лимит на сегодня исчерпан')
    const c = gemCost(o, n); if (S.gems < c) return err('Не хватает 💎')
    const bad = grantCheck(S, o.g); if (bad) return err(bad)
    S.gems -= c; if (o.max) S.gb[id] = n + 1
    if (o.day) dayAdd(S, id, 1)
    grant(S, o.g); toast(o.e + ' ' + o.n)
  },
  gemsToGold(S, W, n) {
    if (!GEM_SWAP.includes(n)) return err('Неверные данные')
    if (S.gems < n) return err('Не хватает 💎')
    if (dayLeft(S, 'gemsToGold', DAY_LIM.gemsToGold) < n) return err('Лимит обмена на сегодня: ' + DAY_LIM.gemsToGold + ' 💎')
    dayAdd(S, 'gemsToGold', n)
    const g = n * gemRate(); S.gems -= n; addGold(S, g); toast('💎 ×' + n + ' → +' + g + ' 🪙')
  },
  // профиль: смена ника (первая бесплатно, дальше NAME_COST алмазов); звание выбирается действием setTitle
  editProfile(S, W, name) {
    if (typeof name !== 'string') return err('Неверные данные')
    const n = name.replace(/[\u0000-\u001f<>&"]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16)
    if (n.length < 2) return err('Ник слишком короткий')
    if (n === S.name) return err('Это уже ваш ник')
    const paid = (S.nameN || 0) > 0
    if (paid && S.gems < NAME_COST) return err('Не хватает 💎: смена ника стоит ' + NAME_COST)
    if (paid) S.gems -= NAME_COST
    S.name = n; S.nameN = (S.nameN || 0) + 1; toast('Ник изменён: ' + n + (paid ? ' (−' + NAME_COST + ' 💎)' : ''))
  },
  setTitle(S, W, id) {
    if (id === '' || id === null) { S.ttl = ''; return }
    if (typeof id !== 'string' || !has(COS_TITLES, id) || !S.titles.includes(id)) return err('Неверные данные')
    S.ttl = id
  },
  // ---- кликер ----
  click(S, W, n) {
    const C = S.clicker
    if (!int(n, 1, CLICKER.max)) return err('Неверные данные')
    if (n > C.e) return err('Не хватает энергии кристалла')
    const dt = Math.max(0, Math.min(NOW - C.lc, 120000))
    if (C.lc && n > Math.floor(dt / 1000 * CLICKER.perSec) + CLICKER.slack) return err('Слишком быстро')
    if (C.e >= CLICKER.max) C.et = NOW
    C.e -= n; C.lc = NOW
    const g = n * clickPower(S.lvl); C.shards += g; S.stats.clicks += n
  },
  clickBuy(S, W, id) {
    if (typeof id !== 'string' || !has(CLICKER_SHOP, id) || !clickerSet(S.clicker.week).includes(id)) return err('Нет в магазине этой недели')
    const o = CLICKER_SHOP[id], n = has(S.clicker.bought, id) ? S.clicker.bought[id] : 0
    if (n >= o.max) return err('Лимит на эту неделю исчерпан')
    if (S.clicker.shards < o.sh) return err('Не хватает осколков')
    const bad = grantCheck(S, o.g); if (bad) return err(bad)
    S.clicker.shards -= o.sh; S.clicker.bought[id] = n + 1
    grant(S, o.g); toast(o.e + ' ' + o.n)
  },
  buyEnergy(S) {
    if (S.gems < SCHOOL.energyGems) return err('Не хватает 💎')
    if (dayLeft(S, 'buyEnergy', DAY_LIM.buyEnergy) < 1) return err('Лимит на сегодня исчерпан')
    dayAdd(S, 'buyEnergy', 1); S.gems -= SCHOOL.energyGems; addEnergy(S, SCHOOL.energyAmt)
  }
}

// Выполнить действие игрока. ctx: { now, rng?, me, players(id)->S|null, touch(id) }
export function act(S, W, name, args, ctx) {
  CS = S; NOW = ctx.now; RNG = ctx.rng || Math.random; ME = ctx.me; CTX = ctx; WRL = W
  OUT = { toasts: [], phases: [], failed: false }
  OUT.cur = { events: [], wait: 0 }; OUT.phases.push(OUT.cur)
  try {
    if (!has(A, name) || !Array.isArray(args) || args.length > 6 || args.some(a => a !== null && !['string', 'number', 'boolean'].includes(typeof a))) err('Неизвестное действие')
    else if (name !== 'create' && !S.name) err('Сначала создайте героя')
    else {
      if (S.name) { regenAll(S, NOW); tickOrders(S, NOW, RNG); backTick(S, NOW) }
      A[name](S, W, ...args)
      questSync(S, NOW); winterSync(S, NOW)
      checkGuide(S); checkAch(S); acSync(S)
      snapArena(S, W, ME)
    }
  } catch (e) { OUT.failed = true; OUT.toasts.push('Ошибка действия'); console.error('act', name, e) }
  const last = OUT.phases[OUT.phases.length - 1]
  if (OUT.phases.length > 1 && !last.events.length && !last.wait && !last.state) OUT.phases.pop()
  const out = { ok: !OUT.failed, toasts: OUT.toasts, phases: OUT.phases.map(({ events, wait, state }) => ({ events, wait, ...(state ? { state } : {}) })), state: snap(S) }
  OUT = null
  return out
}

/* ---------- задания: ежедневные и еженедельные (данные — src/quests.js) ----------
   S.q = { day, wk, last, dp, wp, dd, wd }: day/wk — текущие сутки и неделя (UTC), last — снимок S.stats на прошлую синхронизацию,
   dp/wp — прогресс по видам счётчиков за сутки/неделю, dd/wd — id выполненных (награждённых) заданий.
   Прогресс считается на сервере по приросту S.stats после каждого действия, поэтому повторное клиентское событие ничего не даёт. */
const QSTATS = ['lessons', 'wins', 'crafted', 'orders', 'duels', 'bosses', 'harvested', 'planted']
export const defaultQuests = now => ({ day: dayOfQ(now), wk: weekOfQ(now), last: {}, dp: {}, wp: {}, dd: [], wd: [] })
function cleanQuests(q, stats, now) {
  const r = defaultQuests(now); r.last = {}; for (const k of QSTATS) r.last[k] = Number.isFinite(stats[k]) ? stats[k] : 0
  if (!q || typeof q !== 'object') return r   // сохранение до заданий: отсчёт с текущих счётчиков
  for (const k of QSTATS) r.last[k] = 0
  const cnt = o => { const x = {}; if (o && typeof o === 'object') for (const k of ['lesson', 'hunt', 'brew', 'order', 'duel', 'boss', 'harvest', 'plant']) if (Number.isInteger(o[k]) && o[k] > 0) x[k] = Math.min(o[k], 99999); return x }
  const ids = (a, re) => [...new Set((Array.isArray(a) ? a : []).filter(i => typeof i === 'string' && re.test(i)))].slice(0, 5)
  if (Number.isInteger(q.day)) r.day = q.day; if (Number.isInteger(q.wk)) r.wk = q.wk
  r.dp = cnt(q.dp); r.wp = cnt(q.wp); r.dd = ids(q.dd, /^d_\w+$/); r.wd = ids(q.wd, /^w_\w+$/)
  if (q.last && typeof q.last === 'object') for (const k of QSTATS) if (Number.isInteger(q.last[k]) && q.last[k] >= 0) r.last[k] = q.last[k]
  return r
}
// сброс по смене суток/недели, учёт прироста счётчиков, автоматическая выдача наград
function questSync(S, now) {
  if (!S.name || !S.stats) return
  const q = S.q = cleanQuests(S.q, S.stats, now), st = S.stats
  const d = k => Math.max(0, (st[k] || 0) - (q.last[k] || 0))
  const dD = d('duels'), dB = d('bosses'), inc = {
    lesson: d('lessons'), brew: d('crafted') > 0 ? 1 : 0, order: d('orders'), duel: dD, boss: dB, harvest: d('harvested'), plant: d('planted'),
    hunt: dD > 0 ? 0 : Math.max(0, d('wins') - dB)   // победа на арене тоже растит wins, но это не охота; босс — отдельный счётчик
  }
  for (const k of QSTATS) q.last[k] = st[k] || 0
  const day = dayOfQ(now), wk = weekOfQ(now)
  if (day > q.day) { q.day = day; q.dp = {}; q.dd = [] }
  if (wk > q.wk) { q.wk = wk; q.wp = {}; q.wd = [] }
  if (day < q.day) return   // часы ушли назад: не трогаем
  for (const k of Object.keys(inc)) if (inc[k] > 0) { q.dp[k] = (q.dp[k] || 0) + inc[k]; q.wp[k] = (q.wp[k] || 0) + inc[k] }
  questPay(S, q.dp, q.dd, dailyList(S.lvl), dailyReward, dailyBonus, 'Задание дня')
  questPay(S, q.wp, q.wd, weeklyList(S.lvl), weeklyReward, weeklyBonus, 'Задание недели')
}
// награждает выполненные задания, пока не набралось Q_DONE; на третьем — бонус
function questPay(S, prog, done, list, rw, bonus, label) {
  for (const t of list) {
    if (done.length >= Q_DONE) return
    if (done.includes(t.id) || (prog[t.kind] || 0) < t.need) continue
    done.push(t.id)
    const L = S.lvl, r = rw(L); addGold(S, r.gold); gainXp(S, r.xp)
    toast('🏅 ' + label + ': ' + t.t + ' (' + done.length + '/' + Q_DONE + ') +' + r.gold + ' 🪙, +' + r.xp + ' опыта')
    if (done.length >= Q_DONE) {
      const b = bonus(S.lvl); let s = ''
      if (b.gold) { addGold(S, b.gold); s += ' +' + b.gold + ' 🪙' }
      if (b.gems) { S.gems += b.gems; s += ' +' + b.gems + ' 💎' }
      if (b.dust) { give(S, 'dust', b.dust); s += ' +' + b.dust + ' ✨' }
      toast('🎁 Все ' + Q_DONE + ' задания выполнены!' + s)
    }
  }
}

/* ---------- достижения и бестиарий ---------- */
// S.ach: { категория: ранг 0..5, b_<монстр>: 1 (награда за 25 побед) | 2 (титул за 50) }; S.bes: { монстр: побед }. Не сбрасываются при новом герое.
function cleanAch(S) {
  const a = {}, bes = {}, keys = new Set(besList().map(m => m.key))
  if (S.ach && typeof S.ach === 'object') for (const k of Object.keys(S.ach)) {
    const v = S.ach[k]
    if (ACH.some(x => x.id === k)) { if (Number.isInteger(v) && v > 0) a[k] = Math.min(5, v) }
    else if (k.startsWith('b_') && keys.has(k.slice(2)) && (v === 1 || v === 2)) a[k] = v
  }
  if (S.bes && typeof S.bes === 'object') for (const k of Object.keys(S.bes)) if (keys.has(k) && Number.isInteger(S.bes[k]) && S.bes[k] > 0) bes[k] = Math.min(S.bes[k], 1e6)
  S.ach = a; S.bes = bes
}
function addTitle(S, id) { if (has(COS_TITLES, id) && !S.titles.includes(id)) S.titles.push(id) }
// выдача ещё не полученных рангов; каждый ранг один раз, у старых игроков — при первом пересчёте (сводным тостом)
function checkAch(S) {
  if (!S.name || !S.ach) return
  const msgs = []
  for (const a of ACH) {
    const r = achRank(S, a), had = S.ach[a.id] || 0
    for (let k = had + 1; k <= r; k++) {
      S.ach[a.id] = k; S.gold += achGold(k); const gm = achGems(k); if (gm) S.gems += gm
      if (k === 5) addTitle(S, 'ta_' + a.id)
      msgs.push(a.e + ' ' + a.n + ', ранг ' + k + ': +' + achGold(k) + ' 🪙' + (gm ? ' +' + gm + ' 💎' : '') + (k === 5 ? ', титул «' + a.t + '»' : ''))
    }
  }
  for (const m of besList()) {
    const n = S.bes[m.key] || 0, key = 'b_' + m.key
    if (n >= 25 && !S.ach[key]) { S.ach[key] = 1; S.gold += BES_GOLD; msgs.push(m.e + ' Бестиарий «' + m.n + '»: +' + BES_GOLD + ' 🪙') }
    if (n >= 50 && S.ach[key] < 2) { S.ach[key] = 2; addTitle(S, 'tm_' + m.key); msgs.push(m.e + ' Бестиарий «' + m.n + '»: титул «' + COS_TITLES['tm_' + m.key].n + '»') }
  }
  if (msgs.length > 3) toast('🏅 Получено достижений: ' + msgs.length + ', награды начислены')
  else for (const t of msgs) toast('🏅 ' + t)
}

/* ---------- подземелья (данные — src/dungeons.js) ----------
   S.dg = { run, day, runs, chest: {day}, first: {} }. HP/MP забега лежат в run, на время боя подменяют S.hp/S.mp
   (настоящие значения героя в run.save), фоновой регенерации в бою нет. Бой — обычный S.fight с флагом f.dg. */
function defaultDg() { return { run: null, day: -1, runs: 0, chest: { day: -1 }, first: {} } }
const dgNum = (v, max) => Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0
function cleanDg(S, now) {
  const d = S.dg, r = defaultDg()
  if (d && typeof d === 'object') {
    r.day = Number.isInteger(d.day) ? d.day : -1; r.runs = dgNum(d.runs, 99)
    if (d.chest && Number.isInteger(d.chest.day)) r.chest.day = d.chest.day
    if (d.first && typeof d.first === 'object') for (const k of Object.keys(d.first)) { const [a, b] = k.split(':'); if (d.first[k] === true && has(DUNGEONS, a) && has(DIFFS, b)) r.first[k] = true }
    const u = d.run
    if (u && typeof u === 'object' && has(DUNGEONS, u.id) && has(DIFFS, u.diff) && Number.isInteger(u.stage) && u.stage >= 0 && u.stage < DIFFS[u.diff].stages) {
      const sv = u.save && typeof u.save === 'object' && Number.isFinite(u.save.hp) && Number.isFinite(u.save.mp) ? { hp: dgNum(u.save.hp, 1e7), mp: dgNum(u.save.mp, 1e7) } : null
      const live = S.fight && S.fight.dg && !S.fight.over
      r.run = { id: u.id, diff: u.diff, stage: u.stage, hp: dgNum(u.hp, 1e7), mp: dgNum(u.mp, 1e7), items: dgNum(u.items, DG.items), ev: u.ev === true,
        started: Number.isFinite(u.started) ? u.started : now, exp: Number.isFinite(u.exp) ? Math.min(u.exp, now + DG.hours * 36e5) : now + DG.hours * 36e5,
        sig: typeof u.sig === 'string' ? u.sig.slice(0, 300) : '', save: live ? sv : null }
      if (live && !sv) { S.fight = null; r.run.save = null }
      if (!live && sv) { S.hp = sv.hp; S.mp = sv.mp }
    }
  }
  if (!r.run && S.fight && S.fight.dg && !S.fight.over) S.fight = null
  return r
}
// сутки по UTC: сброс счётчика забегов; истечение забега через 24 ч без боя; заморозка регенерации в бою подземелья
function dgTick(S, now) {
  const D = S.dg; if (!D) return
  const day = dayKey(now); if (D.day !== day) { D.day = day; D.runs = 0 }
  const f = S.fight
  if (f && f.dg && !f.over) { S.ht = now; S.mt = now; return }
  if (D.run && now > D.run.exp) D.run = null
}
const dgBuild = S => Object.keys(SLOTS).map(k => { const g = S.equip[k]; return g ? g.id + ':' + g.up : '' }).join('|')
// расходник в бою подземелья: не больше DG.items за забег
function dgItem(S) {
  const R = S.dg.run; if (!R) return err('Забег не найден')
  if (R.items >= DG.items) return err('В подземелье не больше ' + DG.items + ' расходников за забег')
  R.items++; return true
}
// бой закончен: HP/MP забега запоминаются, настоящие значения героя возвращаются
function dgSettle(S) {
  const R = S.dg.run; if (!R || !R.save) return
  R.hp = S.hp; R.mp = S.mp; S.hp = Math.min(R.save.hp, maxHp(S)); S.mp = Math.min(R.save.mp, maxMp(S)); S.ht = NOW; S.mt = NOW; R.save = null
}
function dgBegin(S) {
  const R = S.dg.run, plan = dgPlan(R.diff), type = plan[R.stage], mon = dgMonster(R.id, R.diff, type, RNG()), Z = DUNGEONS[R.id]
  R.save = { hp: S.hp, mp: S.mp }; if (!R.sig) R.sig = dgBuild(S)
  S.hp = Math.min(R.hp, maxHp(S)); S.mp = Math.min(R.mp, maxMp(S))
  S.fight = { zone: Z.z, dg: { id: R.id, diff: R.diff, stage: R.stage, total: plan.length, type, done: false }, mon: { ...mon, cur: mon.hp }, shield: 0, frozen: 0, evade: 0, cd: {}, over: null, reward: '', loot: null, log: [mon.e + ' ' + mon.n + ' нападает!'] }
}
// награда за комнату: 30% золота и опыта врага и добыча с шансом ×0.3, без экипировки
function dgWin(S, f) {
  const m = f.mon, R = S.dg.run, D = f.dg
  const g = Math.max(1, Math.round(rnd(m.gold[0], m.gold[1]) * DG.room)), x = Math.max(1, Math.round(m.xp * DG.room)), loot = { gold: g, xp: x, items: {}, gear: [], lost: 0 }
  for (const [id, ch, a, b] of m.loot) if (RNG() < ch * DG.room) { const n = rnd(a, b); give(S, id, n); loot.items[id] = (loot.items[id] || 0) + n }
  addGold(S, g); S.stats.wins++
  f.loot = loot; gainXp(S, x); f.over = 'win'
  dgSettle(S)
  R.stage++; R.exp = NOW + DG.hours * 36e5
  const mx = maxMp(S); R.mp = Math.min(mx, R.mp + Math.round(mx * DG.mpBonus))
  if (D.type === 'elite') R.ev = true
  f.reward = 'Этап ' + (D.stage + 1) + '/' + D.total + ': +' + g + ' 🪙, +' + x + ' опыта'
  if (R.stage >= D.total) dgChest(S, f, R)
}
function dgChest(S, f, R) {
  const T = DUNGEONS[R.id], Df = DIFFS[R.diff], L = f.loot, day = dayKey(NOW), first = S.dg.chest.day !== day, key = R.id + ':' + R.diff
  const k = Df.chest * (first ? 1 : DG.repeat), gold = Math.round(T.gold * k), xp = Math.round(T.xp * k), res = Math.round(T.res[1] * Df.chest)
  addGold(S, gold); L.gold += gold; L.xp += xp
  give(S, T.res[0], res); L.items[T.res[0]] = (L.items[T.res[0]] || 0) + res
  if (first) {
    const pool = []; for (const m of ZONES[T.z].mons) for (const [id] of GEAR_DROPS[m.id] || []) if (!pool.includes(id)) pool.push(id)
    if (pool.length && RNG() < Df.gear) {
      const id = pool[rnd(0, pool.length - 1)], inst = newInst(S, id, 'drop')
      if (S.gear.length < gearCap(S)) { S.gear.push(inst); L.gear.push({ id, q: qOf(inst) }) } else { const v = gearValue(inst); addGold(S, v); L.gold += v; L.gear.push({ id, q: qOf(inst), sold: v }) }
    }
    give(S, 'dust', Df.dust); L.items.dust = (L.items.dust || 0) + Df.dust
  }
  let gems = 0
  if (!S.dg.first[key]) { S.dg.first[key] = true; gems = DG.firstGems; S.gems += gems; L.gems = gems }
  S.dg.chest.day = day; S.dg.run = null
  f.dg.done = true; f.dg.first = first; f.dg.firstClear = gems > 0
  f.reward += '. Сундук: +' + gold + ' 🪙, +' + xp + ' опыта' + (first ? '' : ' (повторный, 50%)')
  gainXp(S, xp)
}
function dgLose(S, f) {
  dgSettle(S); S.dg.run = null
  f.over = 'lose'; f.loot = { gold: 0, xp: 0, items: {}, gear: [], lost: 0 }; f.reward = 'Забег провален: сундука нет, награды за пройденные комнаты остаются'
}
/* ---------- Башня: бесконечные этажи (данные и генерация — src/tower.js, числа — TW в data.js) ----------
   Забег: S.tower.run = {floor, sf, items, mods[], choice, pc, started, exp}. Здоровье и мана — настоящие, пока забег идёт, естественное восстановление стоит.
   Между этажами +TW.heal здоровья; монеты башни копятся в pc и зачисляются на чекпоинте (босс), при выходе или (частично) при гибели. */
function towerTick(S, now) {
  if (!S.tower) S.tower = defaultTower(now)
  const T = S.tower, day = dayKey(now), w = weekOf(now)
  if (T.day !== day) { T.day = day; T.runsToday = 0 }
  if (T.week < w) { T.week = w; T.wbest = 0 }
  const R = T.run; if (!R) return
  const live = S.fight && S.fight.tw && !S.fight.over
  if (!live && now > R.exp) { T.coins += R.pc; T.run = null; if (S.inbox) S.inbox.push('🗼 Забег в башне прервался: монеты за пройденные этажи зачислены'); return }
  S.ht = now; S.mt = now
}
function twItem(S, f) {
  const R = S.tower.run; if (!R) return err('Забег не найден')
  if (R.items >= TW.items + (f.tw ? f.tw.pot : 0)) return err('В башне не больше ' + (TW.items + f.tw.pot) + ' расходников за забег')
  R.items++; return true
}
const fightItem = (S, f) => f.dg ? dgItem(S) : f.tw ? twItem(S, f) : true
function twBegin(S) {
  const R = S.tower.run, fx = modFx(R.mods), m = towerMonster(R.floor, fx.ehp)
  const nm = m.aff.length ? m.n + ' ' + m.aff.map(a => AFFIXES_E[a]).join('') : m.n
  S.fight = { zone: m.z, boss: m.boss, tw: { floor: R.floor, dmg: 1 + fx.dmg / 100, crit: fx.crit, inc: (1 + fx.inc / 100) * (1 - fx.cut / 100), pot: fx.pot, coin: fx.coin },
    mon: { ...m, n: nm, cur: m.hp, bt: 0, armor: 0, mirror: 0, mirP: 0, chg: 0, enr: 0, reborn: 0, warn: '' }, shield: fx.shield > 0 ? Math.round(maxHp(S) * fx.shield / 100) : 0, frozen: 0, evade: 0, cd: {}, over: null, reward: '', loot: null,
    log: ['🗼 Этаж ' + R.floor + ': ' + m.e + ' ' + nm + (m.boss ? ' — босс башни!' : ' нападает!')] }
}
function twWin(S, f) {
  const m = f.mon, T = S.tower, R = T.run, N = f.tw.floor, boss = isBossFloor(N)
  const pb = petBonusAll(S), g = petGold(pb, rnd(m.gold[0], m.gold[1])), xp = Math.round(m.xp * (1 + talentBonus(S).xp + pb.xp / 100)), loot = { gold: g, xp, items: {}, gear: [], lost: 0, floor: N }
  const lk = TW.lootK * (boss ? 2 : 1)
  for (const [id, ch, a, b] of m.loot) if (RNG() < ch * lk * (1 + pb.drop / 100)) { const n = rnd(a, b); give(S, id, n); loot.items[id] = (loot.items[id] || 0) + n }
  addGold(S, g); gainXp(S, xp); S.stats.wins++; acc(S, 'kills'); acc(S, 'twK'); if (boss) acc(S, 'bossK'); petGain(S, xp); if (boss) petEggDrop(S, 'tower', loot)
  const tc = Math.max(1, Math.round(floorCoins(N) * (1 + f.tw.coin / 100))); R.pc += tc; loot.tc = tc
  if (N > T.best) {
    const ms = milestone(N)
    if (ms) {
      S.gems += ms.gems; loot.gems = ms.gems; loot.ms = N
      for (const [id, n] of Object.entries(ms.items)) { give(S, id, n); loot.items[id] = (loot.items[id] || 0) + n }
      if (ms.title && has(COS_TITLES, ms.title) && !S.titles.includes(ms.title)) { S.titles.push(ms.title); loot.title = ms.title }
      if (N % 25 === 0 && !T.claimed.includes(N) && T.claimed.length < 200) T.claimed.push(N)
    }
    T.best = N
  }
  if (N > T.wbest) T.wbest = N
  if (boss) { T.coins += R.pc; loot.bank = R.pc; R.pc = 0 }
  const mh = maxHp(S), mm = maxMp(S); S.hp = Math.min(mh, S.hp + Math.round(mh * TW.heal)); S.mp = Math.min(mm, S.mp + Math.round(mm * TW.healMp))
  R.floor = N + 1; R.exp = NOW + TW.hours * 36e5
  if (isPickFloor(N)) R.choice = pickMods(RNG)
  f.over = 'win'; f.loot = loot
  f.reward = 'Этаж ' + N + ' пройден: +' + g + ' 🪙, +' + xp + ' опыта, +' + tc + ' монет башни' + (boss ? '. Чекпоинт: монеты зачислены' : '')
}
function twLose(S, f) {
  const T = S.tower, R = T.run, N = f.tw.floor, kept = R ? Math.floor(R.pc * TW.deathKeep) : 0
  T.coins += kept; T.run = null; S.hp = Math.ceil(maxHp(S) * 0.3)
  f.over = 'lose'; f.loot = { gold: 0, xp: 0, items: {}, gear: [], lost: 0, tc: kept, floor: N }
  f.reward = 'Вы погибли на этаже ' + N + '. Забег окончен, лучший этаж: ' + T.best + (kept ? '. Монеты башни: +' + kept : '')
}
const AFFIXES_E = Object.fromEntries(Object.entries(AFFIXES).map(([k, v]) => [k, v.e]))
Object.assign(A, {
  towerStart(S, W, floor) {
    const T = S.tower
    if (!int(floor, 1, 1e5) || (floor - 1) % TW_STEP !== 0 || floor > startMax(T.best)) return err('Неверные данные')
    if (S.lvl < TW.lvl) return err('Башня открывается с ' + TW.lvl + ' уровня')
    if (S.fight) return err('Сначала закончите бой')
    if (T.run) return err('Забег уже идёт')
    if (S.hp < 1) return err('Вы без сил — восстановитесь')
    if (T.runsToday >= TW.perDay + subTower(S, NOW)) return err('Лимит забегов на сегодня: ' + (TW.perDay + subTower(S, NOW)))
    if (!spend(S, TW.energy)) return
    T.runsToday++
    T.run = { floor, sf: floor, items: 0, mods: [], choice: null, pc: 0, started: NOW, exp: NOW + TW.hours * 36e5 }
    toast('🗼 Забег начался с этажа ' + floor)
  },
  towerFight(S, W, ...extra) {
    const R = S.tower.run
    if (extra.length || !R) return err(R ? 'Неверные данные' : 'Забег не начат')
    if (S.fight && !(S.fight.tw && S.fight.over)) return err('Сначала закончите бой')
    if (R.choice) return err('Сначала выберите благословение')
    if (S.hp < 1) return err('Вы без сил')
    S.fight = null; twBegin(S)
  },
  towerPick(S, W, id) {
    const R = S.tower.run
    if (!R || !R.choice || typeof id !== 'string' || !R.choice.includes(id)) return err('Неверные данные')
    if (S.fight && !(S.fight.tw && S.fight.over)) return err('Сначала закончите бой')
    S.fight = null
    const m = MODS[id]; R.mods.push(id); R.choice = null
    if (m.heal) S.hp = Math.min(maxHp(S), S.hp + Math.round(maxHp(S) * m.heal / 100))
    if (m.mana) S.mp = Math.min(maxMp(S), S.mp + Math.round(maxMp(S) * m.mana / 100))
    toast(m.e + ' ' + m.n)
  },
  towerLeave(S, W, ...extra) {
    const T = S.tower, R = T.run
    if (extra.length || !R) return err(R ? 'Неверные данные' : 'Забег не начат')
    if (S.fight && !S.fight.over) return err('Сначала закончите бой')
    if (S.fight && S.fight.tw) S.fight = null
    T.coins += R.pc; T.run = null; toast('🗼 Забег завершён' + (R.pc ? ': +' + R.pc + ' монет башни' : ''))
  },
  towerBuy(S, W, id) {
    const T = S.tower; if (typeof id !== 'string') return err('Неверные данные')
    if (has(EQUIP, id) && EQUIP[id].tower) {
      const it = EQUIP[id]; if (S.gear.length >= gearCap(S)) return err('Сумка снаряжения полна')
      if (T.coins < it.tc) return err('Не хватает монет башни')
      T.coins -= it.tc; S.gear.push(newInst(S, id, 'tower')); toast(it.e + ' ' + it.n + ' куплен')
    } else if (has(TOWER_SHOP, id)) {
      const o = TOWER_SHOP[id]; if (T.coins < o.tc) return err('Не хватает монет башни')
      T.coins -= o.tc; give(S, o.item, o.qty); toast(ITEMS[o.item].e + ' ' + ITEMS[o.item].n + ' ×' + o.qty)
    } else return err('Неверные данные')
  }
})
Object.assign(A, {
  dgStart(S, W, id, diff) {
    if (!has(DUNGEONS, id) || !has(DIFFS, diff)) return err('Неверные данные')
    if (S.fight) return err('Сначала закончите бой')
    if (S.dg.run) return err('Сначала завершите текущий забег')
    if (S.lvl < dgLevel(id, diff)) return err('Нужен уровень ' + dgLevel(id, diff))
    if (S.hp < 1) return err('Вы без сил — восстановитесь')
    dgTick(S, NOW)
    if (S.dg.runs >= DG.perDay) return err('Лимит забегов на сегодня: ' + DG.perDay)
    if (!spend(S, DG.energy)) return
    S.dg.runs++
    S.dg.run = { id, diff, stage: 0, hp: S.hp, mp: S.mp, items: 0, ev: false, started: NOW, exp: NOW + DG.hours * 36e5, sig: '', save: null }
    toast(DUNGEONS[id].e + ' ' + DUNGEONS[id].n + ': забег начался')
  },
  dgFight(S, W, ...extra) {
    const R = S.dg.run
    if (extra.length || !R) return err(R ? 'Неверные данные' : 'Забег не начат')
    if (S.fight) return err('Сначала закончите бой')
    if (R.ev) return err('Сначала выберите награду события')
    if (R.stage > 0 && R.sig !== dgBuild(S)) return err('Снаряжение изменилось: верните прежнее, билд фиксируется на забег')
    if (R.hp < 1) return err('Нет здоровья')
    dgBegin(S)
  },
  dgEvent(S, W, choice) {
    const R = S.dg.run
    if (!R || !R.ev) return err('Сейчас нет события')
    if (choice !== 'hp' && choice !== 'res') return err('Неверные данные')
    if (choice === 'hp') { const v = Math.round(maxHp(S) * DG.eventHp); R.hp = Math.min(maxHp(S), R.hp + v); toast('❤️ Здоровье забега +' + v) }
    else { const r = DUNGEONS[R.id].res[0]; give(S, r, DG.eventRes); toast(ITEMS[r].e + ' ×' + DG.eventRes + ' ' + ITEMS[r].n) }
    R.ev = false; R.exp = NOW + DG.hours * 36e5
  },
  dgLeave(S, W, ...extra) {
    const R = S.dg.run
    if (extra.length || !R) return err(R ? 'Неверные данные' : 'Забег не начат')
    if (S.fight && !S.fight.over) return err('Сначала закончите бой')
    if (S.fight && S.fight.dg) S.fight = null
    R.exp = NOW + DG.hours * 36e5; toast('Забег можно продолжить в течение ' + DG.hours + ' ч')
  },
  dgAbandon(S, W, ...extra) {
    const R = S.dg.run
    if (extra.length || !R) return err(R ? 'Неверные данные' : 'Забег не начат')
    dgSettle(S); S.dg.run = null; if (S.fight && S.fight.dg) S.fight = null
    toast('Забег брошен')
  }
})

/* ---------- зимнее событие (данные — WINTER и др. в src/data.js) ----------
   S.ev = { in, sf (снежинки), tsf (всего получено), fs (осколки инея), up (улучшения кликера), e/et/lc/cb/gt (энергия, время, последний клик, серия, сияние),
   c (счётчики с входа в событие), story, dq/dd/dp (ежедневные: выданные, выполненные, прогресс), wp/wd (еженедельные), ach, ms (контрольные награды),
   shop (покупки), lim (дневные пределы снежинок, сутки UTC), bd (сутки первой победы над боссом), own (рамка, сова, корона, облики), opt (выбор оформления) }.
   Прогресс считается на сервере по событиям (победы, клики, варка…), награды выдаются автоматически в winterSync после каждого действия. */
const EVK = ['in', 'kills', 'spirit', 'wolf', 'guard', 'boss', 'tot', 'brew', 'duel', 'aw', 'buys', 'dailyDone', 'conv', 'harvest', 'study']
const EV_OWN = ['frame', 'owl', 'crown', 'sk_heart', 'sk_rime']
const MOBK = { snow_spirit: 'spirit', ice_wolf: 'wolf', frost_guard: 'guard' }
const winterOn = () => !(CTX && CTX.winter === false)
// параметры запуска события: ctx.evc (сервер, из админки) или WINTER (дефолты, локальный режим, клиент)
const EV = () => (CTX && CTX.evc) || WINTER
export function useCtx(ctx) { NOW = ctx.now; RNG = ctx.rng || Math.random; ME = ctx.me; CTX = ctx }
function defaultEv(now) {
  return { id: WINTER.id, in: 0, sf: 0, tsf: 0, fs: 0, up: {}, e: WCLICK.max, et: now, lc: 0, cb: 0, gt: now, c: {}, story: [], day: -1, dq: [], dd: [], dp: {}, wk: -1, wp: {}, wd: [],
    ach: {}, ms: [], shop: {}, lim: { d: -1, battle: 0, clicker: 0, arena: 0 }, bd: -1, own: {}, opt: { frame: 1, crown: 1, skin: 'base' } }
}
function cleanEv(e, now) {
  const r = defaultEv(now); if (!e || typeof e !== 'object') return r
  const cnt = (o, keys, max = 1e9) => { const x = {}; if (o && typeof o === 'object') for (const k of keys) if (Number.isInteger(o[k]) && o[k] > 0) x[k] = Math.min(o[k], max); return x }
  const ids = (a, list, n) => [...new Set((Array.isArray(a) ? a : []).filter(i => list.includes(i)))].slice(0, n)
  const dIds = WDAILY.map(x => x.id)
  r.in = e.in ? 1 : 0; r.sf = num(e.sf, 0, 1e9, 0); r.tsf = num(e.tsf, 0, 1e9, 0); r.fs = num(e.fs, 0, 1e9, 0)
  r.up = cnt(e.up, Object.keys(WUP), WCLICK.maxLvl); r.e = num(e.e, 0, 1e4, r.e); r.et = num(e.et, 0, 1e15, now); r.lc = num(e.lc, 0, 1e15, 0); r.cb = num(e.cb, 0, 1e6, 0); r.gt = num(e.gt, 0, 1e15, now)
  r.c = cnt(e.c, EVK); r.story = ids(e.story, WSTORY.map(x => x.id), 20)
  r.day = Number.isInteger(e.day) ? e.day : -1; r.wk = Number.isInteger(e.wk) ? e.wk : -1
  r.dq = ids(e.dq, dIds, 5); r.dd = ids(e.dd, r.dq, 5); r.dp = cnt(e.dp, EVK); r.wp = cnt(e.wp, EVK); r.wd = ids(e.wd, WWEEKLY.map(x => x.id), 10)
  r.ach = {}; if (e.ach && typeof e.ach === 'object') for (const a of WACH) if (e.ach[a.id]) r.ach[a.id] = 1
  r.ms = (Array.isArray(e.ms) ? e.ms : []).filter(a => WMILES.some(m => m.at === a)).slice(0, 10)
  r.shop = cnt(e.shop, Object.keys(WSHOP), 99)
  if (e.lim && typeof e.lim === 'object') r.lim = { d: Number.isInteger(e.lim.d) ? e.lim.d : -1, battle: num(e.lim.battle, 0, 1e5, 0), clicker: num(e.lim.clicker, 0, 1e5, 0), arena: num(e.lim.arena, 0, 1e5, 0) }
  r.bd = Number.isInteger(e.bd) ? e.bd : -1
  r.own = {}; if (e.own && typeof e.own === 'object') for (const k of EV_OWN) if (e.own[k]) r.own[k] = 1
  if (e.opt && typeof e.opt === 'object') r.opt = { frame: e.opt.frame === 0 ? 0 : 1, crown: e.opt.crown === 0 ? 0 : 1, skin: has(WSKINS, e.opt.skin) && (e.opt.skin === 'base' || r.own['sk_' + e.opt.skin]) ? e.opt.skin : 'base' }
  return r
}
export const winterMax = S => WCLICK.max + WCLICK.heartStep * ((S.ev && S.ev.up && S.ev.up.heart) || 0)
export const winterCrit = S => WCLICK.crit + WCLICK.critStep * ((S.ev && S.ev.up && S.ev.up.crit) || 0)
export const winterPower = S => WCLICK.base + ((S.ev && S.ev.up && S.ev.up.power) || 0)
export const winterGlow = S => { const l = (S.ev && S.ev.up && S.ev.up.glow) || 0; return l ? WUP.glow.hour[l - 1] : 0 }
// суточные и недельные счётчики: переход суток/недели (UTC), набор ежедневных заданий дня
export function evRoll(V, now) {
  const day = Math.floor(now / 864e5), wk = weekOf(now)
  if (day > V.day) { V.day = day; V.dq = winterDaily(day); V.dd = []; V.dp = {} }
  else if (!V.dq.length) V.dq = winterDaily(Math.max(0, V.day))
  if (wk > V.wk) { V.wk = wk; V.wp = {}; V.wd = [] }
  if (day > V.lim.d) V.lim = { d: day, battle: 0, clicker: 0, arena: 0 }
}
const evActive = (S, now = NOW) => !!(S.ev && S.ev.in && winterPhase(now, EV()) === 'active' && winterOn())
const evAddV = (V, k, n) => { V.c[k] = Math.min(1e9, (V.c[k] || 0) + n); V.dp[k] = (V.dp[k] || 0) + n; V.wp[k] = (V.wp[k] || 0) + n }
function evAdd(S, k, n) { if (!(n > 0) || !evActive(S)) return; evRoll(S.ev, NOW); evAddV(S.ev, k, n) }
// выдача снежинок; cap — ключ дневного предела (battle, clicker, arena): сверх предела не начисляется
function evSf(S, n, cap) {
  const V = S.ev; evRoll(V, NOW)
  if (cap) { n = Math.min(n, Math.max(0, EV().cap[cap] - V.lim[cap])); V.lim[cap] += n }
  V.sf += n; V.tsf += n; return n
}
export const winterLeft = (S, cap, now = NOW) => { const V = S.ev; return !V || V.lim.d !== Math.floor(now / 864e5) ? EV().cap[cap] : Math.max(0, EV().cap[cap] - V.lim[cap]) }
// энергия кликера события и «Тихое сияние» (до 8 часов без игры); работает и у клиента для плавного показа
function winterTick(S, now) {
  const V = S.ev; if (!V || typeof V !== 'object' || !V.in || winterPhase(now, EV()) !== 'active') return
  evRoll(V, now)
  regen1(V, 'e', winterMax(S), 'et', WCLICK.regenMs, now)
  const rate = winterGlow(S); if (!rate) { V.gt = now; return }
  const H = 36e5, hrs = Math.floor((now - V.gt) / H)
  if (hrs <= 0) return
  const n = Math.min(hrs, WCLICK.glowHours) * rate
  V.gt = hrs > WCLICK.glowHours ? now : V.gt + hrs * H
  V.fs += n; evAddV(V, 'tot', n)
  if (S.inbox) S.inbox.push('✨ Тихое сияние принесло ' + n + ' осколков инея')
}
function startWinter(S, boss) {
  let mon
  if (boss) { const b = winterBossStats(S.lvl); mon = { ...b, cur: b.hp, bt: 0, armor: 0, mirror: 0, mirP: 0, chg: 0, enr: 0, reborn: 0, warn: '', cwn: 0, cwHit: 0 } }
  else { const pool = WZONE.mons.filter(x => S.lvl >= x.min), m = pool[rnd(0, pool.length - 1)]; mon = { ...m, ev: true, cur: m.hp, bt: 0, armor: 0 } }
  const f = S.fight = { zone: 'winter', ev: true, boss: !!boss, mon, shield: 0, frozen: 0, evade: 0, cd: {}, over: null, reward: '', loot: null, log: [mon.e + ' ' + mon.n + (boss ? ' появляется!' : ' нападает!')] }
  if (RNG() < WINTER.wind) { f.wind = 1; f.log.push('🌬️ Задул ледяной ветер') }
  if (RNG() < WINTER.lights) { f.lights = 1; f.log.push('🎄 Праздничные огни: +5% к урону') }
}
// эффекты сезонных монстров после их удара: холод, кровотечение, щит льда
function mobAfter(S, f, dealt) {
  const m = f.mon; m.bt = (m.bt || 0) + 1
  for (const x of m.mech || []) {
    if (x.t === 'chill' && dealt > 0 && RNG() * 100 < x.p) { f.chill = { n: x.n + 1, k: x.k }; f.log.push('🥶 ' + m.n + ' замедляет вас: ваш урон ×' + x.k); fx('buff', 'hero', '🥶') }
    if (x.t === 'bleed' && dealt > 0 && RNG() * 100 < x.p) { f.bleed = { d: Math.max(1, Math.round((m.atk[0] + m.atk[1]) / 2 * x.pct / 100)), n: x.n }; f.log.push('🩸 Холодное кровотечение на ' + x.n + ' хода'); fx('buff', 'hero', '🩸') }
    if (x.t === 'armor' && m.bt % x.every === 0) { m.armor = x.v; f.log.push('🛡️ ' + m.n + ' закрывается щитом льда: ' + x.v); fx('buff', 'mon', '🛡️ Лёд') }
  }
  m.warn = m.armor > 0 ? '🛡️ Щит льда: ' + m.armor : ''
}
// победа в бою события: снежинки (с дневным пределом) и счётчики
function winterWin(S, m, loot, got) {
  const V = S.ev; evRoll(V, NOW); const day = Math.floor(NOW / 864e5)
  let n
  if (m.boss) { n = V.bd !== day ? WINTER.bossFirst : WINTER.bossRepeat; V.bd = day; evAdd(S, 'boss', 1) }
  else { n = rnd(WINTER.mob[0], WINTER.mob[1]); evAdd(S, 'kills', 1); if (MOBK[m.id]) evAdd(S, MOBK[m.id], 1) }
  const g = evSf(S, n, 'battle'); loot.sf = g; if (g < n) loot.capped = n - g
  passBattle(S, m.boss, n)
  got.push(g + '❄️')
}
function winterDuel(S, win) {
  if (!evActive(S)) return
  evAdd(S, 'duel', 1)
  if (win) { evAdd(S, 'aw', 1); const g = evSf(S, WINTER.arenaWin, 'arena'); toast(g ? '❄️ Победа на арене: +' + g + ' снежинок' : '❄️ Предел снежинок с арены на сегодня исчерпан') }
}
const WEV_GEAR = ['staff_frost', 'ring_aurora', 'robe_archmage', 'amu_frostheart']
// праздничный сундук: fest — за осколки, legend — из магазина
function openChest(S, kind) {
  const L = kind === 'legend', parts = [], g = L ? rnd(600, 1000) : rnd(150, 300), gm = L ? rnd(3, 5) : rnd(1, 2)
  addGold(S, g); S.gems += gm; parts.push(g + ' 🪙', gm + ' 💎')
  const items = L ? { dust: rnd(2, 3), scale: 2, crystal: 3 } : { crystal: rnd(2, 3), dust: 1 }
  for (const [id, n] of Object.entries(items)) { give(S, id, n); parts.push(ITEMS[id].e + '×' + n) }
  if (L && RNG() < 0.25) {
    const id = WEV_GEAR[rnd(0, WEV_GEAR.length - 1)], inst = newInst(S, id, 'event')
    if (S.gear.length < gearCap(S)) { S.gear.push(inst); parts.push(EQUIP[id].e + ' ' + EQUIP[id].n) } else { const v = gearValue(inst); addGold(S, v); parts.push(EQUIP[id].n + ' (сумка полна: ' + v + ' 🪙)') }
  }
  toast('🎁 Сундук: ' + parts.join(' '))
}
const evTitle = (S, id) => { if (has(COS_TITLES, id) && !S.titles.includes(id)) S.titles.push(id) }
// автоматические награды: сюжет, ежедневные и еженедельные задания, контрольные награды кликера, достижения события
function winterSync(S, now) {
  const V = S.ev; if (!S.name || !V || !V.in || !winterOn()) return
  const ph = winterPhase(now, EV()); if (ph !== 'active' && ph !== 'shop') return
  const act = ph === 'active', msgs = []
  if (act) evRoll(V, now)
  const pay = n => { V.sf += n; V.tsf += n }
  const prog = k => k === 'story' ? V.story.length : k === 'owl' ? (V.own.owl ? 1 : 0) : V.c[k] || 0
  for (const t of WSTORY) if (!V.story.includes(t.id) && prog(t.k) >= t.need) {
    V.story.push(t.id); pay(t.sf); if (t.frame) V.own.frame = 1
    msgs.push('📜 Сюжет «' + t.n + '»: +' + t.sf + ' ❄️' + (t.frame ? ' и зимняя рамка' : ''))
  }
  if (act) {
    for (const id of V.dq) {
      const t = WDAILY.find(x => x.id === id); if (!t || V.dd.includes(id) || (V.dp[t.k] || 0) < t.need) continue
      V.dd.push(id); pay(WINTER.daily); evAddV(V, 'dailyDone', 1)
      passAdd(S, PASS.pts.daily)
      let s = ' ' + V.dd.length + '/' + V.dq.length + ' +' + WINTER.daily + ' ❄️'
      if (V.dd.length >= V.dq.length) { pay(WINTER.dailyAll); passAdd(S, PASS.pts.dailyAll); s += ', за все +' + WINTER.dailyAll + ' ❄️' }
      msgs.push('🗓️ Задание события: ' + t.t + ' —' + s)
    }
    for (const t of WWEEKLY) if (!V.wd.includes(t.id) && (V.wp[t.k] || 0) >= t.need) { V.wd.push(t.id); pay(t.sf); passAdd(S, PASS.pts.weekly); msgs.push('📅 Недельное задание события: ' + t.t + ' — +' + t.sf + ' ❄️') }
    for (const m of WMILES) if (!V.ms.includes(m.at) && (V.c.tot || 0) >= m.at) {
      V.ms.push(m.at); let s = ''
      if (m.sf) { pay(m.sf); s = '+' + m.sf + ' ❄️' }
      if (m.chest) { openChest(S, m.chest); s = 'праздничный сундук' }
      if (m.title) { evTitle(S, m.title); s = 'титул «' + COS_TITLES[m.title].n + '»' }
      if (m.skin) { V.own['sk_' + m.skin] = 1; if (V.opt.skin === 'base') V.opt.skin = m.skin; s = 'облик кристалла «' + WSKINS[m.skin].n + '»' }
      msgs.push('🔮 Собрано ' + m.at + ' осколков: ' + s)
    }
  }
  for (const a of WACH) {
    if (V.ach[a.id]) continue
    const ok = a.k === 'all' ? WACH.filter(x => x.id !== a.id && V.ach[x.id]).length >= a.need : prog(a.k) >= a.need
    if (!ok) continue
    V.ach[a.id] = 1; let s = ''
    if (a.sf) { pay(a.sf); s = '+' + a.sf + ' ❄️' }
    if (a.title) { evTitle(S, a.title); s = 'титул «' + COS_TITLES[a.title].n + '»' }
    if (a.frame) { V.own.frame = 1; s = 'зимняя рамка профиля' }
    msgs.push('🏅 Достижение события «' + a.n + '»: ' + s)
  }
  if (msgs.length > 4) toast('❄️ Наград события получено: ' + msgs.length) ; else for (const t of msgs) toast(t)
}
Object.assign(A, {
  winterEnter(S) {
    if (!winterOn() || winterPhase(NOW, EV()) !== 'active') return err('Событие сейчас недоступно')
    if (S.lvl < EV().lvl) return err('Событие открывается с ' + EV().lvl + ' уровня')
    const V = S.ev; if (V.in) return
    V.in = 1; V.e = winterMax(S); V.et = NOW; V.gt = NOW; evRoll(V, NOW); evAddV(V, 'in', 1)
    toast('❄️ Добро пожаловать на Праздник Лунариса!')
  },
  winterHunt(S) {
    if (!evActive(S)) return err('Событие недоступно')
    if (S.fight) return err('Сначала закончите бой')
    if (S.lvl < EV().lvl) return err('Нужен уровень ' + EV().lvl)
    if (S.hp < 1) return err('Вы без сил — восстановитесь')
    if (!spend(S, WINTER.huntEn)) return
    startWinter(S, false)
  },
  winterBoss(S) {
    if (!evActive(S)) return err('Событие недоступно')
    if (S.fight) return err('Сначала закончите бой')
    if (S.lvl < WINTER.bossLvl) return err('Король Вечной Зимы — с ' + WINTER.bossLvl + ' уровня')
    if (S.hp < maxHp(S) * 0.5) return err('Восстановите здоровье: нужно хотя бы половина')
    if (!spend(S, WINTER.bossEn)) return
    startWinter(S, true)
  },
  // пачка кликов по кристаллу события: серия — по серверному времени (пауза > окна сбрасывает), крит и награда считаются здесь
  winterClick(S, W, n) {
    const V = S.ev, mx = winterMax(S)
    if (!evActive(S)) return err('Событие недоступно')
    if (!int(n, 1, mx)) return err('Неверные данные')
    if (n > V.e) return err('Не хватает энергии кристалла')
    const dt = Math.max(0, Math.min(NOW - V.lc, 120000))
    if (V.lc && n > Math.floor(dt / 1000 * WCLICK.perSec) + WCLICK.slack) return err('Слишком быстро')
    if (V.e >= mx) V.et = NOW
    V.e -= n
    if (!V.lc || NOW - V.lc > WCLICK.comboMs) V.cb = 0
    const base = winterPower(S), cc = winterCrit(S); let sum = 0, crits = 0
    for (let i = 0; i < n; i++) {
      V.cb++; const crit = RNG() < cc; if (crit) crits++
      sum += Math.max(1, Math.round(base * winterCombo(V.cb) * (crit ? WCLICK.critX : 1)))
    }
    V.lc = NOW; V.fs += sum; evAdd(S, 'tot', sum)
    if (crits) toast('💥 Критов: ' + crits)
  },
  winterUp(S, W, id) {
    if (!evActive(S)) return err('Событие недоступно')
    if (typeof id !== 'string' || !has(WUP, id)) return err('Неверные данные')
    const V = S.ev, L = V.up[id] || 0; if (L >= WCLICK.maxLvl) return err('Максимальный уровень')
    const c = WUP[id].cost[L]; if (V.fs < c) return err('Не хватает осколков инея')
    V.fs -= c; V.up[id] = L + 1
    if (id === 'glow' && L === 0) V.gt = NOW
    toast(WUP[id].e + ' ' + WUP[id].n + ': уровень ' + (L + 1))
  },
  // осколки -> снежинки: k снежинок, курс WCLICK.rate, не больше дневного предела
  winterConvert(S, W, k) {
    if (!evActive(S)) return err('Событие недоступно')
    if (!int(k, 1, EV().cap.clicker)) return err('Неверные данные')
    const V = S.ev; evRoll(V, NOW)
    if (V.fs < k * WCLICK.rate) return err('Не хватает осколков инея')
    if (winterLeft(S, 'clicker') < k) return err('Лимит конвертации на сегодня: ' + EV().cap.clicker + ' ❄️')
    V.fs -= k * WCLICK.rate; evSf(S, k, 'clicker'); evAdd(S, 'conv', k)
    toast('❄️ +' + k + ' снежинок за ' + k * WCLICK.rate + ' осколков')
  },
  winterBuy(S, W, id) {
    const V = S.ev, ph = winterPhase(NOW, EV())
    if (!winterOn() || !V.in || (ph !== 'active' && ph !== 'shop')) return err('Магазин события закрыт')
    if (typeof id !== 'string' || !has(WSHOP, id)) return err('Неверные данные')
    const o = WSHOP[id], n = V.shop[id] || 0
    if (n >= o.max) return err('Больше купить нельзя')
    if (V.sf < o.cost) return err('Не хватает снежинок')
    if (o.g) { const bad = grantCheck(S, o.g); if (bad) return err(bad) }
    V.sf -= o.cost; V.shop[id] = n + 1
    if (o.own) V.own[o.own] = 1
    if (o.skin) { V.own['sk_' + o.skin] = 1; V.opt.skin = o.skin }
    if (o.chest) openChest(S, o.chest)
    if (o.g) grant(S, o.g)
    V.c.buys = Math.min(1e9, (V.c.buys || 0) + 1); if (ph === 'active') { evRoll(V, NOW); V.wp.buys = (V.wp.buys || 0) + 1 }
    toast(o.e + ' ' + o.n)
  },
  // оформление: frame / crown — 1 или 0, skin — id облика кристалла
  winterSet(S, W, kind, val) {
    const V = S.ev
    if (kind === 'frame' || kind === 'crown') { if (!V.own[kind]) return err('Этого нет'); if (val !== 0 && val !== 1) return err('Неверные данные'); V.opt[kind] = val }
    else if (kind === 'skin') { if (typeof val !== 'string' || !has(WSKINS, val) || (val !== 'base' && !V.own['sk_' + val])) return err('Неверные данные'); V.opt.skin = val }
    else return err('Неверные данные')
  }
})

/* ---------- Фамильяры и питомцы (данные — PETS/PT/PET_SHOP в data.js) ----------
   S.pets = { own:[{u,s,lv,xp}], act:[u], eggs:[{r,el}], inc:[{r,el,at}], is, as, n }
   own — питомцы (u — номер), act — активные, eggs — яйца в сумке, inc — яйца в инкубаторе (at — когда вылупится по времени сервера),
   is/as — купленные за алмазы слоты инкубатора и активных, n — счётчик номеров. Скрещивание: родители расходуются, новое яйцо. */
const petsOn = () => !(CTX && CTX.pets === false)
export const defaultPets = () => ({ own: [], act: [], eggs: [], inc: [], is: 0, as: 0, n: 1 })
export const incSlots = S => PT.inc + ((S.pets && S.pets.is) || 0)
export const actSlots = S => Math.min(PT.actMax, 1 + (S.lvl >= PT.actLvl ? 1 : 0) + ((S.pets && S.pets.as) || 0))
const cleanEgg = e => e && typeof e === 'object' && int(e.r, 0, 4) ? { r: e.r, el: typeof e.el === 'string' && /^[a-z]{0,12}$/.test(e.el) ? e.el : '' } : null
function cleanPets(p, S, now) {
  const r = defaultPets(); if (!p || typeof p !== 'object') return r
  const seen = new Set()
  for (const x of Array.isArray(p.own) ? p.own.slice(0, PT.ownCap) : []) {
    if (!x || typeof x !== 'object' || !has(PETS, x.s) || !Number.isInteger(x.u) || x.u < 1 || seen.has(x.u)) continue
    seen.add(x.u); const lv = num(x.lv, 1, PT.maxLv, 1); r.own.push({ u: x.u, s: x.s, lv, xp: lv >= PT.maxLv ? 0 : num(x.xp, 0, petNeed(lv) - 1, 0) })
  }
  r.is = num(p.is, 0, PT.incMax - PT.inc, 0); r.as = num(p.as, 0, PT.actMax - 1, 0)
  r.n = Math.max(num(p.n, 1, 1e9, 1), ...r.own.map(x => x.u + 1))
  r.eggs = (Array.isArray(p.eggs) ? p.eggs : []).map(cleanEgg).filter(Boolean).slice(0, PT.eggCap)
  r.inc = (Array.isArray(p.inc) ? p.inc : []).map(e => { const c = cleanEgg(e); return c && Number.isFinite(e.at) ? { ...c, at: Math.min(e.at, (now || Date.now()) + eggMs(c.r)) } : null }).filter(Boolean).slice(0, incSlots({ pets: r }))
  r.act = (Array.isArray(p.act) ? p.act : []).filter((u, i, a) => seen.has(u) && a.indexOf(u) === i).slice(0, actSlots({ lvl: S ? S.lvl : 1, pets: r }))
  return r
}
const petOf = (S, u) => S.pets.own.find(x => x.u === u)
// суммарные пассивы активных питомцев
export function petBonus(S) {
  const t = { sp: 0, hp: 0, def: 0, crit: 0, dodge: 0, gold: 0, xp: 0, drop: 0, res: 0 }, P = S.pets
  if (!P || !P.act || !P.act.length) return t
  for (const u of P.act) { const p = P.own.find(x => x.u === u); if (p && has(PETS, p.s)) for (const k of Object.keys(PETS[p.s].p)) t[k] += petStat(p.s, k, p.lv) }
  return t
}
const petGold = (pb, g) => pb.gold ? Math.round(g * (1 + pb.gold / 100)) : g
// опыт активным питомцам от боя героя
function petGain(S, heroXp) {
  const P = S.pets; if (!P || !P.act.length) return
  const x = Math.max(1, Math.round(heroXp * PT.share))
  for (const u of P.act) { const p = petOf(S, u); if (p) petAddXp(S, p, x) }
}
function petAddXp(S, p, x) {
  const cap = Math.min(PT.maxLv, S.lvl)
  p.xp += x
  while (p.lv < cap && p.xp >= petNeed(p.lv)) { p.xp -= petNeed(p.lv); p.lv++; toast(PETS[p.s].e + ' ' + PETS[p.s].n + ' — уровень ' + p.lv + '!') }
  if (p.lv >= cap) p.xp = Math.min(p.xp, petNeed(p.lv) - 1)
}
// яйцо за победу: источник hunt | boss | tower | event
function petEggDrop(S, src, loot, got) {
  const P = S.pets, d = PT_DROP[src]; if (!P || !d || !petsOn() || S.lvl < PT.lvl) return
  if (RNG() >= d.ch) return
  const r = pickWeighted(d.w); if (P.eggs.length >= PT.eggCap) { toast('🥚 Нашлось яйцо, но сумка яиц полна'); return }
  P.eggs.push({ r, el: '' }); if (loot) loot.egg = r; if (got) got.push('🥚 яйцо'); toast('🥚 Найдено яйцо питомца!')
}
function pickWeighted(w) {
  const t = w.reduce((a, b) => a + b, 0); let x = RNG() * t
  for (let i = 0; i < w.length; i++) { if (x < w[i]) return i; x -= w[i] }
  return Math.max(0, w.findIndex(v => v > 0))
}
// вид из яйца: редкость и стихия; нет такой стихии в редкости — любой вид этой редкости
function petSpecies(egg) {
  let ids = Object.keys(PETS).filter(k => PETS[k].r === egg.r)
  const byEl = ids.filter(k => PETS[k].el === egg.el); if (byEl.length) ids = byEl
  return ids[Math.floor(RNG() * ids.length) % ids.length]
}
// умение питомца в бою: раз в cd ходов после действия героя
function petTurn(S, f) {
  const P = S.pets; if (!P || !P.act.length || f.over) return
  f.pt = f.pt || {}
  for (const u of P.act) {
    const p = petOf(S, u); if (!p || f.mon.cur <= 0) continue
    const sp = PETS[p.s], ab = sp.ab; f.pt[u] = (f.pt[u] || 0) + 1; if (f.pt[u] % ab.cd) continue
    const v = petPower(p.s, p.lv), lab = sp.e + ' ' + sp.n
    if (ab.k === 'dmg') {
      const d = Math.max(1, elemMod(f, v, sp.el)); f.log.push(lab + ' атакует'); fx('lunge', 'hero'); hit(f, d, lab, sp.el)
      if (ab.st) spellStatus(S, f, { st: ab.st }, d)
      if (ab.freeze && f.mon.cur > 0) freezeMon(f, ab.freeze)
    } else if (ab.k === 'heal') { const h = Math.min(maxHp(S) - S.hp, v); S.hp += Math.max(0, h); f.log.push(lab + ' лечит: +' + h + ' ❤️'); fx('heal', 'hero', '+' + h) }
    else { f.shield += v; f.log.push(lab + ' ставит щит: +' + v); fx('buff', 'hero', '🛡️ +' + v) }
  }
}
const petIdle = S => { if (S.fight && !S.fight.over) { err('Сначала закончите бой'); return true } return false }
Object.assign(A, {
  // яйцо из сумки (по номеру) в инкубатор
  petStart(S, W, i) {
    const P = S.pets; if (!int(i, 0, P.eggs.length - 1)) return err('Нет такого яйца')
    if (P.inc.length >= incSlots(S)) return err('Инкубатор занят')
    const e = P.eggs.splice(i, 1)[0]; P.inc.push({ ...e, at: NOW + eggMs(e.r) }); toast('🥚 Яйцо в инкубаторе: вылупится через ' + PT.hatchH[e.r] + ' ч')
  },
  petHatch(S, W, i) {
    const P = S.pets; if (!int(i, 0, P.inc.length - 1)) return err('Нет такого яйца')
    const e = P.inc[i]; if (e.at > NOW) return err('Ещё не вылупилось')
    if (P.own.length >= PT.ownCap) return err('Слишком много питомцев')
    P.inc.splice(i, 1); const s = petSpecies(e), p = { u: P.n++, s, lv: 1, xp: 0 }; P.own.push(p); acc(S, 'hatch')
    if (!P.act.length) P.act.push(p.u)
    toast('🐣 Вылупился питомец: ' + PETS[s].e + ' ' + PETS[s].n)
  },
  petSpeed(S, W, i) {
    const P = S.pets; if (!int(i, 0, P.inc.length - 1)) return err('Нет такого яйца')
    const e = P.inc[i], left = e.at - NOW; if (left <= 0) return err('Уже готово')
    const c = speedCost(left); if (S.gems < c) return err('Не хватает 💎')
    S.gems -= c; e.at = NOW; toast('⏩ Яйцо готово за ' + c + ' 💎')
  },
  // кормление травами и материалами: опыт питомцу
  petFeed(S, W, u, id, n) {
    const p = Number.isInteger(u) ? petOf(S, u) : null; if (!p) return err('Нет такого питомца')
    if (typeof id !== 'string' || !(has(HERBS, id) || has(MATS, id))) return err('Это не корм')
    if (!int(n, 1, 99)) return err('Неверные данные')
    if (p.lv >= Math.min(PT.maxLv, S.lvl)) return err('Питомец достиг предела уровня')
    if (have(S, id) < n) return err('Не хватает предмета')
    take(S, id, n); const x = Math.max(1, Math.round(ITEMS[id].base * PT.feedK)) * n; petAddXp(S, p, x); toast(PETS[p.s].e + ' +' + x + ' опыта')
  },
  // включить/выключить активного питомца; при полных слотах заменяется первый
  petActive(S, W, u) {
    if (petIdle(S)) return false
    const P = S.pets, p = Number.isInteger(u) ? petOf(S, u) : null; if (!p) return err('Нет такого питомца')
    if (P.act.includes(u)) { P.act = P.act.filter(x => x !== u); return }
    if (P.act.length >= actSlots(S)) P.act.shift()
    P.act.push(u); clampVitals(S)
  },
  petBuyEgg(S, W, id) {
    if (typeof id !== 'string' || !has(PET_SHOP, id)) return err('Неверные данные')
    const o = PET_SHOP[id], P = S.pets
    if (S.lvl < PT.lvl) return err('Питомцы с ' + PT.lvl + ' уровня')
    if (P.eggs.length >= PT.eggCap) return err('Сумка яиц полна')
    if (dayLeft(S, 'petEgg', PT.shopDay) < 1) return err('Лимит покупок яиц на сегодня исчерпан')
    if (o.gems) { if (S.gems < o.gems) return err('Не хватает 💎'); S.gems -= o.gems } else { if (S.tower.coins < o.tc) return err('Не хватает монет башни'); S.tower.coins -= o.tc }
    dayAdd(S, 'petEgg', 1); P.eggs.push({ r: o.r, el: '' }); toast('🥚 Яйцо куплено')
  },
  // доп. слот: kind 'inc' — инкубатор, 'act' — активный питомец
  petBuySlot(S, W, kind) {
    const P = S.pets
    if (kind === 'inc') { if (P.is >= PT.incMax - PT.inc) return err('Больше слотов нет'); const c = PT.incGems * (P.is + 1); if (S.gems < c) return err('Не хватает 💎'); S.gems -= c; P.is++; toast('🥚 Слотов инкубатора: ' + incSlots(S)) }
    else if (kind === 'act') { if (actSlots(S) >= PT.actMax) return err('Больше слотов нет'); if (S.gems < PT.actGems) return err('Не хватает 💎'); S.gems -= PT.actGems; P.as++; toast('🐾 Активных питомцев: ' + actSlots(S)) }
    else return err('Неверные данные')
  },
  // скрещивание: оба питомца расходуются, получается яйцо (редкость не ниже старшего, шанс выше; стихия — от случайного родителя)
  petBreed(S, W, a, b) {
    if (petIdle(S)) return false
    const P = S.pets, A1 = Number.isInteger(a) ? petOf(S, a) : null, B1 = Number.isInteger(b) ? petOf(S, b) : null
    if (!A1 || !B1 || a === b) return err('Выберите двух разных питомцев')
    if (A1.lv < PT.breedLvl || B1.lv < PT.breedLvl) return err('Родителям нужен ' + PT.breedLvl + ' уровень')
    if (P.eggs.length >= PT.eggCap) return err('Сумка яиц полна')
    const ra = PETS[A1.s].r, rb = PETS[B1.s].r, c = breedCost(ra, rb); if (S.gold < c) return err('Не хватает золота')
    S.gold -= c; let r = Math.max(ra, rb)
    if (r < 4 && RNG() < PT.up + (ra === rb ? PT.upSame : 0)) r++
    const el = PETS[(RNG() < 0.5 ? A1 : B1).s].el
    P.own = P.own.filter(x => x.u !== a && x.u !== b); P.act = P.act.filter(x => x !== a && x !== b); P.eggs.push({ r, el }); acc(S, 'breed'); toast('🥚 Получено яйцо: ' + ['обычное', 'необычное', 'редкое', 'эпическое', 'легендарное'][r])
  }
})

/* ---------- Профессии: S.prof = { p:{alch,smith,ench,herb:{l,xp}}, main, sub, at, n } ----------
   Опыт даёт крафт, посадка, сбор, улучшение, перековка. Бонусы действуют только у основной (×mainMul) и второстепенной (×subMul) профессии;
   без выбора специализации (и на первом уровне) все бонусы нулевые — поведение прежнее. Функция 'prof': ctx.prof === false отключает опыт и бонусы. */
const profOn = () => !(CTX && CTX.prof === false)
export const defaultProf = () => ({ p: Object.fromEntries(Object.keys(PROF).map(k => [k, { l: 1, xp: 0 }])), main: '', sub: '', at: 0, n: 0 })
export const profLv = (S, id) => (S.prof && S.prof.p[id] ? S.prof.p[id].l : 1)
export const profB = (S, id, key) => (id && S.prof && profOn() ? profBonus(id, key, profLv(S, id), profMul(S.prof, id)) : 0)
const chance = p => p > 0 && RNG() < p
// материалы к списанию с учётом экономии (шанс на каждый вид, где больше одного)
const matUse = (S, pid, mats) => { const sv = profB(S, pid, 'sv'), o = {}; for (const [k, n] of Object.entries(mats)) o[k] = sv > 0 && n > 1 && RNG() < sv ? n - 1 : n; return o }
// цена со скидкой d (доля); материала не меньше 1
export const discCost = (c, d) => d > 0 ? { gold: Math.round(c.gold * (1 - d)), mat: Object.fromEntries(Object.entries(c.mat).map(([k, n]) => [k, Math.max(1, Math.round(n * (1 - d)))])) } : c
const modUp = (S, x) => { const q = profB(S, 'ench', 'mq'); if (x && chance(q)) x[1] = Math.max(1, Math.round(x[1] * 1.3)); return x }
function addProf(S, id, n, quiet) {
  const P = S.prof; if (!P || !P.p[id] || !(n > 0) || (!quiet && !profOn())) return
  const s = P.p[id]; if (s.l >= PF.max) return
  s.xp += Math.round(n)
  while (s.l < PF.max && s.xp >= profNeed(s.l)) { s.xp -= profNeed(s.l); s.l++; if (!quiet) toast(PROF[id].e + ' ' + PROF[id].n + ' — уровень ' + s.l + '!') }
  if (s.l >= PF.max) s.xp = 0
}
function cleanProf(p, S) {
  const r = defaultProf()
  if (p && typeof p === 'object') {
    for (const k of Object.keys(PROF)) { const q = p.p && p.p[k]; if (q && typeof q === 'object') { const l = num(q.l, 1, PF.max, 1); r.p[k] = { l, xp: l >= PF.max ? 0 : num(q.xp, 0, profNeed(l) - 1, 0) } } }
    r.main = has(PROF, p.main) ? p.main : ''; r.sub = has(PROF, p.sub) && p.sub !== r.main && r.main ? p.sub : ''
    r.at = Number.isFinite(p.at) && p.at > 0 ? Math.min(p.at, 4e12) : 0; r.n = num(p.n, 0, 1e9, 0)
  } else if (S && S.name) {   // старое сохранение: стартовый опыт по уже сделанному
    const st = S.stats || {}, t = { prof: r }
    addProf(t, 'alch', (st.crafted || 0) * PF.xp.brew, true); addProf(t, 'herb', (st.planted || 0) * PF.xp.plant + (st.harvested || 0) * PF.xp.harvest, true)
    addProf(t, 'smith', Math.floor((st.gcrafted || 0) / 2) * PF.xp.gear, true); addProf(t, 'ench', Math.ceil((st.gcrafted || 0) / 2) * PF.xp.gear, true)
  }
  return r
}
Object.assign(A, {
  // компонент профессии (мгновенно): нужен уровень этой профессии, любая специализация
  profCraft(S, W, id) {
    if (!has(MATS, id) || !MATS[id].pc) return err('Неверные данные')
    const c = MATS[id].pc
    if (S.lvl < PF.lvl) return err('Профессии открываются с ' + PF.lvl + ' уровня')
    if (profLv(S, c.prof) < c.pl) return err('Нужна профессия «' + PROF[c.prof].n + '» ' + c.pl + ' ур.')
    for (const [k, n] of Object.entries(c.ing)) if (have(S, k) < n) return err('Не хватает материалов')
    if (S.gold < c.gold) return err('Не хватает золота')
    for (const [k, n] of Object.entries(matUse(S, c.prof, c.ing))) take(S, k, n)
    S.gold -= c.gold; const n = chance(profB(S, c.prof, 'dbl')) ? 2 : 1
    give(S, id, n); S.prof.n += n; addProf(S, c.prof, PF.xp.comp + c.pl * PF.xp.compLvl); toast(MATS[id].e + ' ' + MATS[id].n + (n > 1 ? ' ×2 (двойной выход!)' : ''))
  },
  // специализация: основная (бонусы ×2) и второстепенная; первый выбор бесплатный, смена — за золото или алмазы с кулдауном (смена только второстепенной — дешевле)
  profSet(S, W, main, sub, pay) {
    const P = S.prof, subv = sub || ''
    if (S.lvl < PF.lvl) return err('Профессии открываются с ' + PF.lvl + ' уровня')
    if (!has(PROF, main) || (subv && (!has(PROF, subv) || subv === main))) return err('Неверные данные')
    if (main === P.main && subv === P.sub) return err('Специализация уже выбрана')
    if (P.main) {
      if (P.at + PF.chg.hours * 36e5 > NOW) return err('Смена специализации будет доступна через ' + Math.ceil((P.at + PF.chg.hours * 36e5 - NOW) / 36e5) + ' ч')
      const k = main === P.main ? PF.chg.subK : 1
      if (pay === 'gems') { const c = Math.ceil(PF.chg.gems * k); if (S.gems < c) return err('Не хватает 💎'); S.gems -= c }
      else { const c = Math.round(PF.chg.gold * k); if (S.gold < c) return err('Не хватает золота'); S.gold -= c }
    }
    P.main = main; P.sub = subv; P.at = NOW; toast(PROF[main].e + ' Основная профессия: ' + PROF[main].n)
  }
})

/* ---------- События охоты (данные — src/encounters.js) ----------
   S.enc = { cnt, safe, n, ev, buffs, st, seen }: cnt — счётчик бросков, safe — сколько охот ещё без событий, ev — текущее событие,
   buffs — баффы и проклятия на N боёв [{k, v, n}], st — статусы героя на старт следующего боя, seen — сколько раз встречено по видам.
   Бросок шанса и все исходы считаются на сервере по хэшу (соль сервера, игрок, счётчик, время, метка): клиент их не знает и не выбирает. */
const encOn = () => !(CTX && CTX.encounters === false)
export const defaultEnc = () => ({ cnt: 0, safe: 0, n: 0, ev: null, buffs: [], st: [], seen: {} })
const ENC_KINDS = new Set(Object.keys(BUFF_N)), ENC_ST = new Set(Object.keys(ST_N))
const cleanOffer = (o, id) => {
  const r = {}; if (!o || typeof o !== 'object') return r
  if (id === 'trader') {
    if (o.gear && typeof o.gear === 'object') { const g = cleanInst(o.gear.inst); if (g && Number.isFinite(o.gear.price)) r.gear = { inst: g, price: num(o.gear.price, 0, 1e9, 0) } }
    if (o.egg && Number.isInteger(o.egg.r) && o.egg.r >= 0 && o.egg.r <= 4) r.egg = { r: o.egg.r, price: num(o.egg.price, 0, 1e9, 0) }
  } else if (id === 'casket') { if (Number.isFinite(o.price)) r.price = num(o.price, 0, 1e9, 0) }
  else if (id === 'sphinx') { if (Number.isInteger(o.q) && o.q >= 0 && o.q < RIDDLES.length && Array.isArray(o.a)) { const a = o.a.filter(x => typeof x === 'string').slice(0, 3); if (a.length === 3) { r.q = o.q; r.a = a } } }
  else if (id === 'altar' || id === 'well') { if (Number.isFinite(o.price)) r.price = num(o.price, 0, 1e9, 0) }
  return r
}
export function cleanEnc(e) {
  const d = defaultEnc(); if (!e || typeof e !== 'object') return d
  const r = { cnt: num(e.cnt, 0, 1e9, 0), safe: num(e.safe, 0, 99, 0), n: num(e.n, 0, 1e9, 0), ev: null, buffs: [], st: [], seen: {} }
  if (Array.isArray(e.buffs)) for (const b of e.buffs.slice(0, 8)) if (b && ENC_KINDS.has(b.k) && Number.isFinite(b.v) && Number.isInteger(b.n) && b.n > 0) r.buffs.push({ k: b.k, v: Math.max(-90, Math.min(500, Math.round(b.v))), n: Math.min(b.n, 99) })
  if (Array.isArray(e.st)) for (const k of e.st) if (ENC_ST.has(k) && !r.st.includes(k) && r.st.length < 3) r.st.push(k)
  if (e.seen && typeof e.seen === 'object') for (const k of Object.keys(e.seen)) if (has(EVENTS, k) && Number.isInteger(e.seen[k]) && e.seen[k] > 0) r.seen[k] = Math.min(e.seen[k], 1e6)
  const v = e.ev
  if (v && typeof v === 'object' && has(EVENTS, v.id) && has(ZONES, v.z)) {
    const res = v.res && typeof v.res === 'object' && typeof v.res.t === 'string' ? { t: v.res.t.slice(0, 300), g: (Array.isArray(v.res.g) ? v.res.g : []).filter(x => typeof x === 'string').slice(0, 8).map(x => x.slice(0, 60)) } : null
    r.ev = { id: v.id, z: v.z, lv: ZONES[v.z].lvl, k: num(v.k, 0, 1e9, 0), off: cleanOffer(v.off, v.id), res }
  }
  return r
}
const encB = (S, k) => { let v = 0; for (const b of (S.enc && S.enc.buffs) || []) if (b.k === k) v += b.v; return v }
// после боя: у баффов и проклятий уходит один бой
function encTick(S) {
  const E = S.enc; if (!E || !E.buffs.length) return
  for (const b of E.buffs) b.n--
  E.buffs = E.buffs.filter(b => b.n > 0)
}
// статусы героя на старте боя (после неудачного события)
function encApplySt(S, f) {
  const E = S.enc; if (!E || !E.st.length) return
  const h = f.hs = f.hs || {}, m = f.mon, avg = (m.atk[0] + m.atk[1]) / 2, d = Math.max(1, Math.round(avg * ELEM.heroDot))
  for (const k of E.st) {
    if (k === 'burn') h.burn = { d, n: 3 }; else if (k === 'poison') h.poison = { d, n: 3, k: 1 }
    else if (k === 'freeze') h.freeze = 3; else if (k === 'wet') h.wet = 3; else if (k === 'shock') h.shock = 1
    f.log.push(ST_N[k][0] + ' Последствия события: ' + ST_N[k][1])
  }
  E.st = []
}
const encKey = (S, tag) => ((CTX && CTX.salt) || '') + '|' + ME + '|' + S.enc.cnt + '|' + NOW + '|' + tag
// доля 0..1 для броска шанса события (экспорт для тестов)
export const encRoll = (S, now, me, salt = '') => encRng(salt + '|' + me + '|' + S.enc.cnt + '|' + now + '|roll')()
const encPick = (R, w) => { const t = w.reduce((a, b) => a + b, 0); let x = R() * t; for (let i = 0; i < w.length; i++) { if (x < w[i]) return i; x -= w[i] }; return w.length - 1 }
// следующая охота: есть ли событие вместо боя
function encTry(S, z) {
  const E = S.enc; if (!E || !encOn() || S.lvl < ENC.lvl || !has(ZPOOL, z) || E.ev) return false
  const roll = encRoll(S, NOW, ME, (CTX && CTX.salt) || '')
  E.cnt++
  if (E.safe > 0) { E.safe--; return false }
  if (roll >= ENC.chance) return false
  const R = encRng(encKey(S, 'pick')), pool = ZPOOL[z], ids = Object.keys(pool).filter(id => has(EVENTS, id) && !(id === 'stray' && !encPets(S)))
  const id = ids[encPick(R, ids.map(k => pool[k]))], lv = ZONES[z].lvl, sc = encScale(lv)
  const ev = { id, z, lv, k: E.cnt, off: {}, res: null }
  if (id === 'trader') {
    const pool2 = encGearPool(lv), gid = pool2[Math.floor(R() * pool2.length)], inst = newGearInst(R, gid, 'event', 1)
    ev.off.gear = { inst, price: Math.max(1, Math.round(gearValue(inst) * ENC.traderDisc * 4)) }
    if (encPets(S)) { const r = encPick(R, [0, 40, 40, 15, 5]); ev.off.egg = { r, price: Math.round(ENC.traderEgg * (r + 1) * sc ** 0.5) } }
  } else if (id === 'sphinx') { const q = Math.floor(R() * RIDDLES.length), a = RIDDLES[q].slice(1); for (let i = 2; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }; ev.off = { q, a } }
  else if (id === 'altar') ev.off.price = Math.round(ENC.altarGold * sc)
  else if (id === 'casket') ev.off.price = Math.round(ENC.casketGold * sc)
  else if (id === 'well') ev.off.price = Math.round(ENC.wellGold * sc)
  E.ev = ev; E.safe = ENC.safe; E.n++; E.seen[id] = (E.seen[id] || 0) + 1
  toast(EVENTS[id].e + ' ' + EVENTS[id].n)
  return true
}
const encPets = S => petsOn() && S.lvl >= PT.lvl
// предметы, которые торговец и ларец могут предложить: обычное снаряжение рядом с уровнем зоны (не эксклюзивы)
export function encGearPool(lv) {
  const all = Object.keys(EQUIP).filter(k => { const q = EQUIP[k]; return !q.arena && !q.boss && !q.tower && !q.clicker && !q.ev && !q.pf })
  const near = all.filter(k => EQUIP[k].lvl <= lv + 1 && EQUIP[k].lvl >= lv - 3)
  return near.length ? near : all.filter(k => EQUIP[k].lvl <= lv)
}
// выдача снаряжения из события: при полной сумке продаётся
function encGive(S, inst, g) {
  const nm = (inst.q ? QUAL[inst.q].n + ' ' : '') + EQUIP[inst.id].n
  if (S.gear.length < gearCap(S)) { S.gear.push(inst); g.push(EQUIP[inst.id].e + ' ' + nm) }
  else { const v = gearValue(inst); addGold(S, v); g.push(nm + ' (сумка полна, продано за ' + v + ' 🪙)') }
}
function encBuff(S, g, k, v, n) {
  const E = S.enc; E.buffs.push({ k, v, n }); if (E.buffs.length > 8) E.buffs.shift()
  g.push(BUFF_N[k][0] + ' ' + (v > 0 ? '+' : '') + v + BUFF_N[k][2] + ' ' + BUFF_N[k][1] + ', ' + n + ' ' + (n === 1 ? 'бой' : 'боёв'))
}
const encCurse = (S, g, R, n = ENC.curseFights) => encBuff(S, g, R() < 0.5 ? 'sp' : 'gold', -ENC.curse, n)
const encGold = (S, g, n) => { addGold(S, n); g.push('+' + n + ' 🪙') }
const encXp = (S, g, n) => { gainXp(S, n); g.push('+' + n + ' ★') }
function encHurt(S, g, frac) { const d = Math.min(Math.max(1, Math.round(maxHp(S) * frac)), Math.max(0, S.hp - 1)); if (d > 0) hurt(S, d); g.push('−' + d + ' ❤️') }
const encStatus = (S, g, k) => { if (!S.enc.st.includes(k)) S.enc.st.push(k); g.push(ST_N[k][0] + ' ' + ST_N[k][1] + ' в следующем бою') }
function encEgg(S, g, r) {
  const P = S.pets; if (!P || !encPets(S)) return false
  if (P.eggs.length >= PT.eggCap) { g.push('🥚 яйцо не поместилось: сумка яиц полна'); return false }
  P.eggs.push({ r, el: '' }); g.push('🥚 яйцо (' + QUAL[r].n.toLowerCase() + ')'); return true
}
// золото события: по уровню зоны
const encG = (lv, m = 1) => Math.max(1, Math.round(ENC.gold * encScale(lv) * m))
const encX = (lv, m = 1) => Math.max(1, Math.round(ENC.xp * encScale(lv) * m))
function encBuffRand(S, g, R, lv, fights = ENC.buffFights) {
  const k = ['sp', 'def', 'xp', 'gold'][Math.floor(R() * 4)]
  encBuff(S, g, k, k === 'sp' ? ENC.buffSp : k === 'xp' ? ENC.buffXp : k === 'gold' ? ENC.buffGold : Math.round(ENC.buffDef * encScale(lv)), fights)
}
function encMon(S, z, R) { const mons = ZONES[z].mons; return mons[Math.floor(R() * mons.length)] }
function encFight(S, z, m, tag, opt = {}) {
  S.fight = { zone: z, mon: { ...m, cur: m.hp }, shield: 0, frozen: 0, evade: 0, cd: {}, over: null, reward: '', loot: null, enc: { e: tag[0], n: tag[1] }, log: [m.e + ' ' + m.n + (opt.ambush ? ' нападает из засады!' : ' перед вами!')] }
  encApplySt(S, S.fight)
  if (opt.ambush) { monsterTurn(S, S.fight); checkEnd(S, S.fight); next(S, 600, true) }
}
const encEliteMon = (m) => ({ ...m, id: m.id, n: 'Свирепый ' + m.n.charAt(0).toLowerCase() + m.n.slice(1), hp: Math.round(m.hp * ENC.eliteHp), atk: [Math.max(1, Math.round(m.atk[0] * ENC.eliteAtk)), Math.max(1, Math.round(m.atk[1] * ENC.eliteAtk))], gold: [Math.round(m.gold[0] * ENC.eliteRew), Math.round(m.gold[1] * ENC.eliteRew)], xp: Math.round(m.xp * ENC.eliteRew), elite: true })
const encEnd = (S, ev, t, g) => { ev.res = { t, g: g || [] }; return true }
// исходы: функция(S, ev, выбор, R, g) -> текст | false (нельзя, уже вывели ошибку) | null (началась схватка)
const ENC_OUT = {
  trader(S, ev, i, R, g) {
    const o = ev.off
    if (i === 0 && o.gear) {
      if (S.gold < o.gear.price) return err('Не хватает золота: нужно ' + o.gear.price + ' 🪙')
      if (S.gear.length >= gearCap(S)) return err('Сумка снаряжения полна')
      S.gold -= o.gear.price; encGive(S, o.gear.inst, g); return 'Торговец с поклоном вручает покупку.'
    }
    if (i === 1 && o.egg) {
      if (S.gold < o.egg.price) return err('Не хватает золота: нужно ' + o.egg.price + ' 🪙')
      if (S.pets.eggs.length >= PT.eggCap) return err('Сумка яиц полна')
      S.gold -= o.egg.price; encEgg(S, g, o.egg.r); return 'Яйцо тёплое: оно скоро запросится в инкубатор.'
    }
    if (i === 2) {
      const st = Object.keys(S.inv).filter(k => (has(HERBS, k) || has(MATS, k)) && S.inv[k] > 0).sort((a, b) => ITEMS[b].base * S.inv[b] - ITEMS[a].base * S.inv[a])
      if (!st.length) return err('Нечего продать')
      let left = ENC.sellN, sum = 0
      for (const k of st) { if (left <= 0) break; const n = Math.min(left, S.inv[k]); take(S, k, n); left -= n; sum += Math.round(ITEMS[k].base * ENC.sellK * n) }
      encGold(S, g, sum); return 'Торговец быстро пересчитывает товар и платит наличными.'
    }
    return err('Неверные данные')
  },
  chest(S, ev, i, R, g) {
    const lv = ev.lv
    if (i === 0) {
      const r = R()
      if (r < ENC.chestTrap) { encHurt(S, g, ENC.trapDmg); encStatus(S, g, ['burn', 'poison', 'shock'][Math.floor(R() * 3)]); return 'Замок щёлкнул, и из сундука вырвалось облако. Ловушка!' }
      if (r < ENC.chestTrap + ENC.chestMimic) { encFight(S, ev.z, encEliteMon(encMon(S, ev.z, R)), ['🧰', 'Мимик'], { ambush: true }); return null }
      encGold(S, g, encG(lv, ENC.chestMul)); if (R() < 0.6) { const k = ZONES[ev.z].gather[Math.floor(R() * ZONES[ev.z].gather.length)][0]; give(S, k, 2); g.push(ITEMS[k].e + '×2 ' + ITEMS[k].n) }
      return 'Крышка поддалась. Внутри — припасы прежних путников.'
    }
    if (i === 1) {
      if (!spend(S, ENC.pryEn)) return false
      if (R() < ENC.pryFail) return 'Отмычка сломалась, замок так и не поддался.'
      encGold(S, g, encG(lv, 1)); return 'Вы осторожно вскрыли замок. Добыча скромная, зато без сюрпризов.'
    }
    return err('Неверные данные')
  },
  trap(S, ev, i, R, g) {
    const lv = ev.lv
    if (i === 0) { if (!spend(S, ENC.trapEn)) return false; return 'Вы долго обходили механизм по краю. Потрачено время и силы.' }
    if (i === 1) {
      encHurt(S, g, ENC.trapDmg)
      if (R() < ENC.trapCache) { encGold(S, g, encG(lv, 1.2)); return 'Вы пробежали сквозь ловушку, но под плитой нашёлся чей-то тайник.' }
      return 'Вы прошли сквозь ловушку и отделались ссадинами.'
    }
    if (i === 2) {
      const ch = Math.min(ENC.disarmMax, ENC.disarmBase + ENC.disarmPer * S.sk.spell.l)
      if (R() * 100 < ch) { encGold(S, g, encG(lv, 0.8)); encXp(S, g, encX(lv, 0.5)); return 'Механизм обезврежен: внутри даже нашлись детали.' }
      encHurt(S, g, ENC.trapDmg / 2); return 'Не вышло: механизм сработал, но вполсилы.'
    }
    return err('Неверные данные')
  },
  altar(S, ev, i, R, g) {
    if (i === 0) {
      if (S.gold < ev.off.price) return err('Не хватает золота: нужно ' + ev.off.price + ' 🪙')
      S.gold -= ev.off.price; g.push('−' + ev.off.price + ' 🪙')
      if (R() < 0.75) { encBuffRand(S, g, R, ev.lv); return 'Алтарь вспыхнул тёплым светом: дар принят.' }
      encCurse(S, g, R); return 'Свет алтаря погас, а по плечам пробежал холод. Дар отвергнут.'
    }
    if (i === 1) {
      const r = R()
      if (r < ENC.prayBuff) { encBuffRand(S, g, R, ev.lv, 2); return 'Тихая молитва услышана.' }
      if (r < ENC.prayBuff + ENC.prayCurse) { encCurse(S, g, R, 2); return 'Алтарь недоволен бедной молитвой.' }
      return 'Ничего не произошло, но на душе спокойнее.'
    }
    return err('Неверные данные')
  },
  traveler(S, ev, i, R, g) {
    const lv = ev.lv, pot = have(S, 'heal') > 0 ? 'heal' : have(S, 'hp_big') > 0 ? 'hp_big' : ''
    if (i === 0) {
      if (pot) { take(S, pot, 1); g.push('−1 ' + ITEMS[pot].e + ' ' + ITEMS[pot].n); encGold(S, g, encG(lv, ENC.travMul)); S.rep += ENC.travRep; g.push('+' + ENC.travRep + ' репутации'); if (R() < 0.3) { give(S, 'mana', 1); g.push('💙 Зелье маны') }; return 'Путник встал на ноги и щедро благодарит: он оказался торговым агентом.' }
      encGold(S, g, encG(lv, 0.4)); S.rep += 1; g.push('+1 репутации'); return 'Вы перевязали раны, как смогли. Путник благодарит и дарит что есть.'
    }
    if (i === 1) {
      encGold(S, g, encG(lv, ENC.robMul)); S.rep = Math.max(0, S.rep - ENC.travRep * 2); g.push('−' + ENC.travRep * 2 + ' репутации'); encBuff(S, g, 'gold', -ENC.curse, 3)
      if (R() < ENC.robHit) { encHurt(S, g, ENC.robHp); return 'Путник оказался не так слаб и отбился. Дурная слава пойдёт впереди вас.' }
      return 'Вы обобрали беднягу. Дурная слава пойдёт впереди вас.'
    }
    return err('Неверные данные')
  },
  sphinx(S, ev, i, R, g) {
    const o = ev.off; if (!o.a || !int(i, 0, 2)) return err('Неверные данные')
    if (o.a[i] === RIDDLES[o.q][1]) {
      encGold(S, g, encG(ev.lv, ENC.riddleMul)); encXp(S, g, encX(ev.lv, 1.5))
      if (R() < 0.2) encBuff(S, g, 'xp', ENC.buffXp, ENC.buffFights)
      return 'Сфинкс склоняет голову: «Верно». Камень расступается.'
    }
    encHurt(S, g, ENC.riddleHp); return 'Сфинкс усмехается: «Неверно». Лапа оставила на вас синяк.'
  },
  spring(S, ev, i, R, g) {
    if (i === 0) {
      if (R() < ENC.springBad) { encHurt(S, g, ENC.springHp); encStatus(S, g, 'poison'); return 'Вода оказалась гнилой.' }
      const h = Math.min(maxHp(S) - S.hp, Math.round(maxHp(S) * ENC.springHeal)), m = Math.min(maxMp(S) - S.mp, Math.round(maxMp(S) * ENC.springMp))
      S.hp += h; S.mp += m; g.push('+' + h + ' ❤️', '+' + m + ' 🔷'); return 'Вода холодна и чиста. Силы возвращаются.'
    }
    if (i === 1) { give(S, 'heal', 1); g.push('🧪 Зелье лечения'); if (R() < 0.2) { give(S, 'mana', 1); g.push('💙 Зелье маны') }; return 'Вы набрали целебной воды во фляги.' }
    return err('Неверные данные')
  },
  elite(S, ev, i, R, g) {
    const m = encEliteMon(encMon(S, ev.z, R)), tag = ['👹', 'Свирепый зверь']
    if (i === 0) { encFight(S, ev.z, m, tag); return null }
    if (i === 1) {
      if (R() < ENC.sneakOk) { encFight(S, ev.z, m, tag); S.fight.mon.cur = Math.max(1, Math.round(m.hp * (1 - ENC.sneakHp))); S.fight.log.push('🗡️ Вы нанесли первый удар из засады!') }
      else encFight(S, ev.z, m, tag, { ambush: true })
      return null
    }
    return err('Неверные данные')
  },
  stray(S, ev, i, R, g) {
    const w = [50, 35, 12, 3, 0]
    if (i === 0) {
      const food = Object.keys(S.inv).filter(k => has(HERBS, k) && S.inv[k] > 0).sort((a, b) => ITEMS[a].base - ITEMS[b].base)[0]
      if (!food) return err('Нужна трава для приманки')
      take(S, food, 1); g.push('−1 ' + ITEMS[food].e + ' ' + ITEMS[food].n)
      if (R() < ENC.strayFeed) { encEgg(S, g, encPick(R, w)); return 'Зверёк доверчиво подошёл, а потом оставил вам яйцо.' }
      encXp(S, g, encX(ev.lv, 0.3)); return 'Зверёк съел приманку и убежал.'
    }
    if (i === 1) {
      if (R() < ENC.strayCatch) { encEgg(S, g, encPick(R, w)); return 'Вам удалось схватить зверька. Он оставил на память яйцо и сбежал.' }
      encHurt(S, g, ENC.strayHp); return 'Зверёк укусил вас и скрылся.'
    }
    return err('Неверные данные')
  },
  casket(S, ev, i, R, g) {
    const lv = ev.lv, pool = encGearPool(lv), pick = () => pool[Math.floor(R() * pool.length)]
    if (i === 0) {
      if (R() < ENC.casketOk) { encGive(S, newGearInst(R, pick(), 'event', 1), g); return 'Замок поддался: внутри лежит реликвия.' }
      encGold(S, g, encG(lv, 0.8)); return 'Замок заклинило, но удалось выломать дно и достать пару монет.'
    }
    if (i === 1) {
      if (S.gold < ev.off.price) return err('Не хватает золота: нужно ' + ev.off.price + ' 🪙')
      S.gold -= ev.off.price; g.push('−' + ev.off.price + ' 🪙')
      const a = newGearInst(R, pick(), 'tower', 1), b = newGearInst(R, pick(), 'tower', 1); encGive(S, (b.q || 0) > (a.q || 0) ? b : a, g)
      return 'Мастер вскрыл ларец без единой царапины и выбрал лучшее.'
    }
    return err('Неверные данные')
  },
  camp(S, ev, i, R, g) {
    if (i === 0) {
      if (R() < ENC.campAmbush) { encFight(S, ev.z, encMon(S, ev.z, R), ['🏕️', 'Засада'], { ambush: true }); return null }
      const h = Math.min(maxHp(S) - S.hp, Math.round(maxHp(S) * ENC.campHeal)), m = Math.min(maxMp(S) - S.mp, Math.round(maxMp(S) * ENC.campHeal)); S.hp += h; S.mp += m; g.push('+' + h + ' ❤️', '+' + m + ' 🔷')
      return 'Вы отдохнули у чужого костра.'
    }
    if (i === 1) {
      if (!spend(S, ENC.campEn)) return false
      const gat = ZONES[ev.z].gather, k = gat[Math.floor(R() * gat.length)]; const n = rnd2(R, k[1], k[2]) + 1; give(S, k[0], n); g.push(ITEMS[k[0]].e + '×' + n + ' ' + ITEMS[k[0]].n)
      if (R() < 0.3) encGold(S, g, encG(ev.lv, 0.6))
      if (R() < 0.12) { encHurt(S, g, ENC.campHurt); return 'В вещах была припрятана ловушка, но кое-что добыть удалось.' }
      return 'Среди брошенных вещей нашлось полезное.'
    }
    return err('Неверные данные')
  },
  well(S, ev, i, R, g) {
    if (i === 0) {
      if (S.gold < ev.off.price) return err('Не хватает золота: нужно ' + ev.off.price + ' 🪙')
      S.gold -= ev.off.price; g.push('−' + ev.off.price + ' 🪙')
      const r = R()
      if (r < ENC.wellXp) { encXp(S, g, encX(ev.lv, 2)); return 'Колодец отозвался эхом, и вы почувствовали прилив знаний.' }
      if (r < ENC.wellXp + ENC.wellBuff) { encBuffRand(S, g, R, ev.lv); return 'Монета блеснула, и желание исполнилось.' }
      if (r < 1 - ENC.wellNone) { encGold(S, g, Math.round(ev.off.price * 1.5)); return 'Из колодца выкатилась пригоршня старых монет.' }
      return 'Колодец промолчал.'
    }
    if (i === 1) {
      if (S.gems < 1) return err('Нужен 1 💎')
      S.gems -= 1; g.push('−1 💎')
      const r = R()
      if (r < ENC.wellGemBuff) { encBuffRand(S, g, R, ev.lv, ENC.buffFights * 2); return 'Алмаз засиял на дне, желание сбылось надолго.' }
      if (r < ENC.wellGemBuff + ENC.wellGemEgg) { if (encEgg(S, g, encPick(R, [0, 30, 45, 20, 5]))) return 'Из воды всплыло яйцо.'; encGold(S, g, encG(ev.lv, 3)); return 'Колодец вернул золото.' }
      return 'Алмаз утонул без следа.'
    }
    return err('Неверные данные')
  }
}
const rnd2 = (R, a, b) => a + Math.floor(R() * (b - a + 1))
Object.assign(A, {
  // выбор в событии: исход считает сервер
  encChoose(S, W, i) {
    const E = S.enc, ev = E && E.ev; if (!ev || ev.res) return err('Нет события')
    if (!Number.isInteger(i) || i < 0 || i > 3) return err('Неверные данные')
    const def = EVENTS[ev.id]; if (def.ch.length && (i >= def.ch.length || (def.ch[i].need && !ev.off[def.ch[i].need]))) return err('Недоступно')
    const g = [], R = encRng(encKey(S, 'c' + ev.k + ':' + i)), t = ENC_OUT[ev.id](S, ev, i, R, g)
    if (t === false) return
    if (t === null) { E.ev = null; return }
    encEnd(S, ev, t, g); clampVitals(S); acc(S, 'enc')
  },
  // закрыть событие; z — сразу продолжить охоту в зоне
  encClose(S, W, z) {
    const E = S.enc; if (!E || !E.ev) return err('Нет события')
    E.ev = null
    if (typeof z === 'string' && z) {
      if (!has(ZONES, z)) return err('Неверные данные')
      if (!huntReady(S, z)) return
      spend(S, 8); if (!encTry(S, z)) startFight(S, z, false)
    }
  }
})

/* ---------- Рейды на боссов ----------
   Общее состояние — W.raid (мир сервера, не S игрока): {id, sid, boss, start, end, hp, mul, act, dmg, v, pl, fin, cur, dd}.
   pl[id] = {d (вклад), nm, dy, u (попыток за сутки), x (платных), f (боёв), cl (выданные награды: p25.., me)}.
   Урон считает движок в бою (f.raid.d); награды выдаются один раз: ключ попадает в pl[id].cl до выдачи. */
const raidLive = (W, t = NOW) => { const R = W && W.raid; return R && !R.fin && t >= R.start && t < R.end ? R : null }
const RK = new WeakMap()
// рейтинг вкладов: ids (по убыванию урона, затем по id) и место по id; кэш по версии v
function raidRanks(R) {
  let c = RK.get(R); if (c && c.v === R.v && c.n === R.fin) return c
  const ids = Object.keys(R.pl).filter(k => R.pl[k].d > 0).sort((a, b) => R.pl[b].d - R.pl[a].d || a - b)
  c = { v: R.v, n: R.fin, ids, m: new Map(ids.map((id, i) => [id, i + 1])) }; RK.set(R, c); return c
}
function raidRec(R, id, S) {
  const rec = R.pl[id] || (R.pl[id] = { d: 0, nm: '', dy: 0, u: 0, x: 0, f: 0, cl: [] })
  rec.nm = String(S.name || '').slice(0, 24)
  const day = raidDay(NOW); if (rec.dy !== day) { rec.dy = day; rec.u = 0; rec.x = 0 }
  return rec
}
// награды, доступные игроку сейчас: достигнутые пороги и (после конца рейда) личная
function raidDue(R, id) {
  const rec = R.pl[id]; if (!rec || !(rec.d > 0) || !Array.isArray(rec.cl)) return []
  const out = []
  for (const t of RAID_TH) { const k = 'p' + t.p; if (R.dmg >= R.hp * t.p / 100 && !rec.cl.includes(k)) out.push(k) }
  if (R.fin && !rec.cl.includes('me')) out.push('me')
  return out
}
// выдача наград игроку P; возвращает текст письма
function raidPay(P, R, id, keys) {
  const rec = R.pl[id], rk = raidRanks(R), got = { gold: 0, gems: 0, items: {}, gear: [], eggs: [], titles: [] }; let place = ''
  for (const k of keys) {
    if (rec.cl.includes(k)) continue
    let r
    if (k === 'me') { const rank = rk.m.get(String(id)) || rk.ids.length, tier = raidTier(rank, rk.ids.length); r = RAID_PERS[tier]; place = r.n + ', место ' + rank + ' из ' + rk.ids.length }
    else r = RAID_TH.find(t => 'p' + t.p === k)
    if (!r) continue
    rec.cl.push(k)
    if (r.gold) { addGold(P, r.gold); got.gold += r.gold }
    if (r.gems) { P.gems += r.gems; got.gems += r.gems }
    for (const [it, n] of Object.entries(r.items || {})) { give(P, it, n); got.items[it] = (got.items[it] || 0) + n }
    if (r.gear) {
      const gid = RAID_BOSSES[R.boss] && RAID_BOSSES[R.boss].gear
      if (gid && EQUIP[gid]) { const inst = newGearInst(RNG, gid, 'boss', 1); if (P.gear.length < gearCap(P)) { P.gear.push(inst); got.gear.push(EQUIP[gid].e + ' ' + EQUIP[gid].n) } else { const v = gearValue(inst); addGold(P, v); got.gold += v; got.gear.push(EQUIP[gid].n + ' (сумка полна, продано за ' + v + ' 🪙)') } }
    }
    if (r.egg !== undefined) {
      const E = P.pets
      if (E && Array.isArray(E.eggs) && E.eggs.length < PT.eggCap) { E.eggs.push({ r: r.egg, el: '' }); got.eggs.push(r.egg) } else { const g = 2 * (r.egg + 1); P.gems += g; got.gems += g }
    }
    if (r.title && has(COS_TITLES, r.title) && !P.titles.includes(r.title)) { P.titles.push(r.title); got.titles.push(COS_TITLES[r.title].n) }
  }
  const parts = []
  if (got.gold) parts.push(got.gold + ' 🪙'); if (got.gems) parts.push(got.gems + ' 💎')
  for (const [it, n] of Object.entries(got.items)) parts.push(ITEMS[it].e + '×' + n)
  parts.push(...got.gear); if (got.eggs.length) parts.push('🥚 яйцо ×' + got.eggs.length); if (got.titles.length) parts.push('титул «' + got.titles.join('», «') + '»')
  return '🐲 Рейд «' + (RAID_BOSSES[R.boss] ? RAID_BOSSES[R.boss].n : R.boss) + '»' + (place ? ': ' + place : '') + '. Награда: ' + (parts.join(', ') || '—')
}
function raidNew(W, ctx, o) {
  const c = ctx.raidc || {}, n = o.active ?? (ctx.raidN ? ctx.raidN() : c.active) ?? 0, mul = o.mul > 0 ? o.mul : c.hpMul > 0 ? c.hpMul : 1
  const wx = raidNext(o.start, c); if (wx && wx.start <= o.start) W.raidWin = wx.start   // окно расписания считается использованным
  W.raid = { id: 'r' + o.start, sid: o.sid, boss: o.boss, start: o.start, end: o.end, hp: raidHp(n, mul), mul, act: n, dmg: 0, v: 0, pl: {}, fin: 0, cur: 0, dd: 0 }
  return W.raid
}
function raidFreeze(R) { R.fin = NOW; R.cur = 0; R.v++; if (!raidRanks(R).ids.length) R.dd = 1 }
// выдача по окончании: порциями, чтобы не нагружать сервер; по письму каждому
function raidDeliver(R, n) {
  const ids = raidRanks(R).ids
  for (let i = 0; i < n && R.cur < ids.length; i++, R.cur++) {
    const id = ids[R.cur], P = CTX && CTX.players ? CTX.players(Number(id)) : null
    if (!P || !P.name) continue
    const keys = raidDue(R, id); if (!keys.length) continue
    P.inbox.push(raidPay(P, R, id, keys)); if (P.inbox.length > 20) P.inbox.shift(); if (CTX.touch) CTX.touch(Number(id))
  }
  if (R.cur >= ids.length) R.dd = 1
}
// ход мира: старт по расписанию, окончание, выдача наград
function raidTick(W, ctx) {
  const c = ctx.raidc || {}, R = W.raid
  if (R && !R.fin && NOW >= R.end) raidFreeze(R)
  if (R && R.fin && !R.dd) raidDeliver(R, 40)
  if (c.auto === false || (W.raid && !W.raid.dd)) return
  const x = raidNext(NOW, c)
  if (!x || NOW < x.start || W.raidWin === x.start) return
  raidNew(W, ctx, { start: x.start, end: x.end, boss: x.boss, sid: x.start })
}
function raidRound(S, f) {
  const r = f.raid; r.rd++
  if (S.hp > 0 && r.rd < r.max) return
  raidEnd(S, f)
}
// босс в рейдовом бою не умирает: «выиграть» нельзя, считается суммарный урон
function raidRefill(f) { if (f.raid && !f.over && f.mon.cur <= 0) { f.mon.cur = f.mon.hp; f.log.push('♻️ ' + f.mon.n + ' огромен: раны затягиваются') } }
function raidEnd(S, f) {
  const r = f.raid; if (r.done) return
  r.done = 1; f.over = 'raid'
  const d = Math.max(0, Math.min(Math.floor(r.d), RAID.capFight)), R = WRL && WRL.raid
  f.loot = { gold: 0, xp: 0, items: {}, gear: [], lost: 0, rd: d }
  if (R && R.id === r.id && raidLive(WRL)) {
    const rec = raidRec(R, ME, S); rec.d += d; R.dmg += d; R.v++; acc(S, 'rdD', d); acc(S, 'rdF')
    f.loot.rt = rec.d; f.reward = 'Нанесено урона: ' + d + '. Ваш вклад: ' + rec.d
  } else f.reward = 'Рейд уже завершился: урон не засчитан'
  if (S.hp <= 0) S.hp = Math.ceil(maxHp(S) * 0.3)
  f.log.push('⚔️ Бой окончен: нанесено ' + d)
}
// вид рейда для клиента: общий босс, прогресс, топ вкладов и состояние игрока
export function viewRaid(W, me, ctx) {
  const now = ctx.now, c = ctx.raidc || {}, R = W.raid, nx = c.auto === false ? null : raidNext(now, c)
  const out = { next: nx ? { start: nx.start, end: nx.end, boss: nx.boss } : null, raid: null }
  if (!R) return out
  const rk = raidRanks(R), rec = R.pl[me], day = raidDay(now), same = rec && rec.dy === day, rank = rec && rec.d > 0 ? rk.m.get(String(me)) : 0
  out.raid = { id: R.id, boss: R.boss, start: R.start, end: R.end, hp: R.hp, dmg: R.dmg, n: rk.ids.length, live: !R.fin && now >= R.start && now < R.end, fin: !!R.fin,
    used: same ? rec.u : 0, x: same ? rec.x : 0, att: RAID.perDay + (same ? rec.x - rec.u : 0), me: { d: rec ? rec.d : 0, rank, f: rec ? rec.f : 0 },
    th: RAID_TH.map(t => ({ p: t.p, hit: R.dmg >= R.hp * t.p / 100, cl: !!(rec && rec.cl.includes('p' + t.p)) })), due: raidDue(R, me), pers: R.fin && rec && rec.d > 0 ? { tier: raidTier(rank, rk.ids.length), cl: rec.cl.includes('me') } : null,
    top: rk.ids.slice(0, RAID.top).map(id => ({ n: R.pl[id].nm, d: R.pl[id].d, me: Number(id) === me })) }
  return out
}
// ---- управление рейдом (админ-API) ----
export function raidSummary(W, ctx) {
  const R = W.raid, c = ctx.raidc || {}, nx = raidNext(ctx.now, c)
  const sum = R ? (NOW = ctx.now, { id: R.id, sid: R.sid, boss: R.boss, start: R.start, end: R.end, hp: R.hp, mul: R.mul, active: R.act, dmg: R.dmg, pct: Math.round(R.dmg / R.hp * 1000) / 10, participants: raidRanks(R).ids.length, fights: R.v, live: !!raidLive(W, ctx.now), fin: !!R.fin, delivered: R.dd ? 1 : 0, cursor: R.cur,
    top: raidRanks(R).ids.slice(0, 10).map(id => ({ id: Number(id), n: R.pl[id].nm, d: R.pl[id].d })) }) : null
  return { raid: sum, next: nx ? { start: nx.start, end: nx.end, boss: nx.boss } : null, bosses: RAID_IDS.map(id => ({ id, n: RAID_BOSSES[id].n, e: RAID_BOSSES[id].e })) }
}
export function raidStart(W, ctx, o = {}) {
  NOW = ctx.now; CTX = ctx; RNG = ctx.rng || Math.random
  if (W.raid && !W.raid.fin) throw new Error('Рейд уже идёт: сначала завершите его')
  if (W.raid && !W.raid.dd) throw new Error('Выдаются награды прошлого рейда, повторите через несколько секунд')
  const c = ctx.raidc || {}, nx = raidNext(NOW, c), boss = o.boss || (nx && nx.boss) || RAID_IDS[0]
  if (!has(RAID_BOSSES, boss)) throw new Error('Неизвестный рейд-босс')
  const hours = o.hours > 0 ? o.hours : c.hours > 0 ? c.hours : RAID.hours
  raidNew(W, ctx, { start: NOW, end: NOW + hours * 36e5, boss, mul: o.mul, sid: 'm' + NOW, active: o.active })
  return raidSummary(W, ctx)
}
export function raidStop(W, ctx) {
  NOW = ctx.now; CTX = ctx
  if (!W.raid || W.raid.fin) throw new Error('Рейд не идёт')
  W.raid.end = Math.min(W.raid.end, NOW); raidFreeze(W.raid)
  return raidSummary(W, ctx)
}
export function raidReset(W, ctx) { NOW = ctx.now; delete W.raid; return raidSummary(W, ctx) }

/* ---------- Достижения и коллекции (данные — src/ach.js, числа — AC; tuning ach.*) ----------
   S.ac = { c: счётчики, k: взятые ступени, n: объявленные ступени, it: получено хоть раз, cc/cn: рубежи коллекций }. Не сбрасывается новым героем.
   Счётчики растут от действий (acc), коллекции и ступени пересчитываются после каждого действия (acSync); награды — вручную (achClaim/colClaim). */
const AC_KEYS = ['kills', 'bossK', 'elite', 'combo', 'weak', 'stM', 'stH', 'twK', 'rdD', 'rdF', 'hatch', 'breed', 'craftR', 'craftE', 'mods', 'enc', 'arW']
const acc = (S, k, n = 1) => { if (S && S.ac && n > 0) S.ac.c[k] = Math.min(1e12, (S.ac.c[k] || 0) + Math.floor(n)) }
const achOn = () => !(CTX && CTX.ach === false)
// бонусы питомцев плюс постоянные бонусы достижений и коллекций (золото, опыт, шанс добычи)
function petBonusAll(S) {
  const t = petBonus(S); if (!achOn()) return t
  const b = achBonus(S); t.gold += b.gold; t.xp += b.xp; t.drop += b.drop
  return t
}
const AC_IT = new Set(); for (const c of COLS) if (!['mon', 'bos', 'ttl'].includes(c.id)) for (const e of colEntries(c.id)) AC_IT.add(e.id)
function cleanAc(r, S) {
  const d = defaultAc(), had = r && typeof r === 'object'
  if (!had) {   // старое сохранение: счётчики по уже накопленному
    const bes = Object.entries(S.bes || {}), P = S.pets, gears = [...(S.gear || []), ...Object.values(S.equip || {})].filter(Boolean)
    d.c.kills = bes.reduce((a, [, v]) => a + v, 0); d.c.bossK = bes.filter(([k]) => k.startsWith('boss_')).reduce((a, [, v]) => a + v, 0)
    d.c.arW = (S.arena && S.arena.w) || 0; d.c.twK = (S.tower && S.tower.best) || 0; d.c.hatch = P ? P.own.length : 0
    d.c.enc = (S.enc && Number.isInteger(S.enc.n) ? S.enc.n : 0); d.c.craftR = gears.filter(g => qOf(g) >= 2).length; d.c.craftE = gears.filter(g => qOf(g) >= 3).length
    for (const k of Object.keys(d.c)) d.c[k] = num(d.c[k], 0, 1e12, 0)
    return d
  }
  for (const k of AC_KEYS) d.c[k] = num(r.c && r.c[k], 0, 1e12, 0)
  for (const a of ACHS) { const k = num(r.k && r.k[a.id], 0, 3, 0), n = num(r.n && r.n[a.id], 0, 3, 0); if (k) d.k[a.id] = k; if (n) d.n[a.id] = n }
  for (const c of COLS) { const k = num(r.cc && r.cc[c.id], 0, 2, 0), n = num(r.cn && r.cn[c.id], 0, 2, 0); if (k) d.cc[c.id] = k; if (n) d.cn[c.id] = n }
  if (r.it && typeof r.it === 'object') for (const k of Object.keys(r.it)) if (AC_IT.has(k) && r.it[k]) d.it[k] = 1
  return d
}
// отметить полученное и объявить достигнутые ступени и рубежи (награды не выдаёт)
function acSync(S) {
  if (!S.name || !S.ac) return
  const A = S.ac
  for (const id of Object.keys(S.inv)) if (has(ITEMS, id)) A.it[id] = 1
  for (const g of [...S.gear, ...Object.values(S.equip)]) if (g && has(EQUIP, g.id)) A.it['g' + qOf(g) + EQUIP[g.id].slot] = 1
  if (S.pets) for (const p of S.pets.own) A.it['p_' + p.s] = 1
  if (!achOn()) return
  const msgs = []
  for (const a of ACHS) { const r = achTier(S, a), had = A.n[a.id] || 0; for (let t = had; t < r; t++) msgs.push(a.e + ' ' + a.n + ': ' + AC.tiers[t]); if (r > had) A.n[a.id] = r }
  for (const c of COLS) { const r = colStage(S, c), had = A.cn[c.id] || 0; for (let t = had; t < r; t++) msgs.push(c.e + ' Коллекция «' + c.n + '»: ' + (t ? 'собрана' : 'половина')); if (r > had) A.cn[c.id] = r }
  if (msgs.length > 3) toast('🏅 Новых достижений: ' + msgs.length + '. Награды — в «Профиль → Достижения»')
  else for (const t of msgs) toast('🏅 ' + t + '. Заберите награду в Профиле')
}
// выдача набора наград одним тостом; false — не хватило места под яйцо
function acPay(S, rw, sum) {
  S.gold += rw.gold || 0; S.gems += rw.gems || 0; sum.gold += rw.gold || 0; sum.gems += rw.gems || 0
  if (rw.title && has(COS_TITLES, rw.title) && !S.titles.includes(rw.title)) { S.titles.push(rw.title); sum.titles++ }
  if (rw.egg >= 0 && S.pets) { S.pets.eggs.push({ r: rw.egg, el: '' }); sum.eggs++ }
}
const acEggRoom = (S, rw, sum) => rw.egg < 0 || !S.pets || S.pets.eggs.length + sum.eggs < PT.eggCap
const acSumTxt = sum => '🎁 Получено: ' + [sum.gold ? '+' + sum.gold + ' 🪙' : '', sum.gems ? '+' + sum.gems + ' 💎' : '', sum.eggs ? sum.eggs + ' 🥚' : '', sum.titles ? 'титулов: ' + sum.titles : ''].filter(Boolean).join(' ')
Object.assign(A, {
  // забрать награды достижений: id линии или 'all'
  achClaim(S, W, id) {
    const list = id === 'all' ? ACHS : ACHS.filter(a => a.id === id); if (!list.length || typeof id !== 'string') return err('Неверные данные')
    const sum = { gold: 0, gems: 0, eggs: 0, titles: 0 }; let blocked = false, n = 0
    for (const a of list) for (let t = achTaken(S, a); t < achTier(S, a); t++) {
      const rw = achReward(a, t); if (!acEggRoom(S, rw, sum)) { blocked = true; break }
      acPay(S, rw, sum); S.ac.k[a.id] = t + 1; n++
    }
    if (!n) return err(blocked ? 'Сумка яиц полна: освободите место' : 'Нет наград к получению')
    toast(acSumTxt(sum) + (blocked ? ' (часть ждёт места под яйцо)' : ''))
  },
  // забрать награды коллекций: id коллекции или 'all'
  colClaim(S, W, id) {
    const list = id === 'all' ? COLS : COLS.filter(c => c.id === id); if (!list.length || typeof id !== 'string') return err('Неверные данные')
    const sum = { gold: 0, gems: 0, eggs: 0, titles: 0 }; let n = 0
    for (const c of list) for (let t = colTaken(S, c); t < colStage(S, c); t++) { acPay(S, { ...colReward(t + 1), egg: -1 }, sum); S.ac.cc[c.id] = t + 1; n++ }
    if (!n) return err('Нет наград к получению')
    toast(acSumTxt(sum))
  }
})

/* ---------- реклама за награду (числа — src/ads.js, tuning ads.*) ----------
   S.ads = { day, n, last, tk }. Награду выдаёт только adClaim по билету tk = { k, at }, выданному сервером в adStart:
   не раньше ADS.min секунд после выдачи и не позже ADS.ttl; билет одноразовый, лимит в сутки и пауза считаются по часам сервера.
   Сам ролик клиент показывает через src/adsProvider.js; сервер ему не доверяет — только времени между adStart и adClaim. */
export function cleanAds(a) {
  const d = defaultAds(); if (!a || typeof a !== 'object') return d
  const tk = a.tk && typeof a.tk === 'object' && has(ADS_KINDS, a.tk.k) && Number.isFinite(a.tk.at) ? { k: a.tk.k, at: a.tk.at } : null
  return { day: Number.isInteger(a.day) ? a.day : -1, n: num(a.n, 0, 1e6, 0), last: num(a.last, 0, 1e15, 0), tk }
}
const adsDay = S => { const d = Math.floor(NOW / 864e5); if (!S.ads || S.ads.day !== d) S.ads = { day: d, n: 0, last: S.ads ? S.ads.last : 0, tk: S.ads ? S.ads.tk : null } ; return S.ads }
// сколько ещё можно сегодня и через сколько секунд пауза закончится (для интерфейса и проверок)
export function adsLeft(S, now) {
  const d = Math.floor(now / 864e5), A = S.ads && S.ads.day === d ? S.ads : null
  return { left: Math.max(0, ADS.daily - (A ? A.n : 0)), wait: S.ads && S.ads.last ? Math.max(0, Math.ceil((S.ads.last + ADS.cd * 1000 - now) / 1000)) : 0 }
}
const adsBad = (S, k) => {
  if (CTX && CTX.ads === false) return 'Реклама сейчас недоступна'
  if (typeof k !== 'string' || !has(ADS_KINDS, k)) return 'Неверные данные'
  if (k === 'energy' && S.energy >= maxEn(S)) return 'Энергия уже полная'
  if (k === 'crystal' && S.clicker.e >= CLICKER.max) return 'Энергия кристалла уже полная'
  if (k === 'loot' && S.enc.buffs.some(b => b.k === 'gold' && b.v >= ADS.mul)) return 'Двойная добыча уже действует'
  return ''
}
Object.assign(A, {
  // получить билет на просмотр: проверяет лимит, паузу и пользу награды; повторный вызов возвращает тот же билет (время не сдвигается)
  adStart(S, W, k) {
    const bad = adsBad(S, k); if (bad) return err(bad)
    const a = adsDay(S)
    if (a.n >= ADS.daily) return err('Лимит просмотров на сегодня исчерпан')
    const w = Math.ceil((a.last + ADS.cd * 1000 - NOW) / 1000); if (a.last && w > 0) return err('Следующий ролик через ' + w + ' с')
    if (a.tk && a.tk.k === k && NOW >= a.tk.at && NOW - a.tk.at <= ADS.ttl * 1000) return
    a.tk = { k, at: NOW }
  },
  // забрать награду: нужен свежий билет того же вида, прошедший не меньше ADS.min секунд
  adClaim(S, W, k) {
    const bad = adsBad(S, k); if (bad) return err(bad)
    const a = adsDay(S), t = a.tk
    if (!t || t.k !== k) return err('Сначала запустите просмотр')
    const dt = NOW - t.at
    if (dt < 0 || dt > ADS.ttl * 1000) { a.tk = null; return err('Просмотр устарел: начните заново') }
    if (dt < ADS.min * 1000) return err('Ролик ещё не досмотрен')
    if (a.n >= ADS.daily) return err('Лимит просмотров на сегодня исчерпан')
    if (a.last && NOW - a.last < ADS.cd * 1000) return err('Следующий ролик через ' + Math.ceil((a.last + ADS.cd * 1000 - NOW) / 1000) + ' с')
    a.tk = null; a.n++; a.last = NOW
    if (k === 'energy') { addEnergy(S, ADS.energy); toast('📺 +' + ADS.energy + ' энергии') }
    else if (k === 'crystal') { S.clicker.e = Math.min(CLICKER.max, S.clicker.e + ADS.click); toast('📺 +' + ADS.click + ' энергии кристалла') }
    else { for (const x of ['gold', 'xp']) { S.enc.buffs.push({ k: x, v: ADS.mul, n: 1 }); if (S.enc.buffs.length > 8) S.enc.buffs.shift() } toast('📺 Следующий бой: x' + (1 + ADS.mul / 100) + ' золото и опыт') }
  }
})

/* ---------- Лунный абонемент: S.sub = {until, claimed} (данные и числа — src/sub.js, срок начисляет server/pay.js) ---------- */
Object.assign(A, {
  // ежедневный забор: алмазы и билет арены, раз в сутки по UTC
  subClaim(S) {
    if (!subActive(S, NOW)) return err('Абонемент не действует')
    if (!subCanClaim(S, NOW)) return err('Сегодня награда уже получена')
    const tk = SUB.tickets > 0 && S.arena && S.lvl >= ARENA.lvl
    S.sub.claimed = subDay(NOW); S.gems += SUB.gems
    if (tk) S.arena.tk = Math.min(ARENA.tk * 2, S.arena.tk + SUB.tickets)
    toast(SUB.e + ' Абонемент: +' + SUB.gems + ' 💎' + (tk ? ' и +' + SUB.tickets + ' 🎟️' : ''))
  }
})

/* ---------- косметика за Stars и набор возвращения (src/cosmetics.js) ----------
   S.cos = { own:{id:1}, act:{frame,title,bg} } — купленное и надетое (только внешний вид, на силу не влияет).
   S.back = { at, off, used, n }: at — последняя активность, off — до какого времени открыт набор возвращения,
   used — набор за это возвращение куплен, n — сколько раз выдан подарок. Выдача покупок — cosGrant (server/pay.js). */
export const defaultCos = () => ({ own: {}, act: { frame: '', title: '', bg: '' } })
export const defaultBack = now => ({ at: now, off: 0, used: false, n: 0 })
function cleanCos(r, S) {
  const d = defaultCos()
  if (r && typeof r === 'object') {
    if (r.own && typeof r.own === 'object') for (const id of Object.keys(r.own)) if (cosOf(id) && r.own[id]) d.own[id] = 1
    for (const k of ['frame', 'title', 'bg']) { const id = r.act && r.act[k]; if (typeof id === 'string' && d.own[id] && cosOf(id).k === k) d.act[k] = id }
  }
  for (const id of Object.keys(d.own)) if (COS[id].k === 'title' && S.titles && !S.titles.includes(cosTitleKey(id))) S.titles.push(cosTitleKey(id))
  if (d.act.title && S.ttl !== cosTitleKey(d.act.title)) d.act.title = ''
  return d
}
function cleanBack(r, now) {
  const d = defaultBack(now)
  if (r && typeof r === 'object') {
    d.at = num(r.at, 0, now + 864e5, now); d.off = num(r.off, 0, now + 30 * 864e5, 0); d.used = !!r.used; d.n = num(r.n, 0, 999, 0)
  }
  return d
}
// выдать косметику (идемпотентно); для титула — сразу в список доступных титулов
export function cosGrant(S, id) {
  const c = cosOf(id); if (!c) return false
  if (!S.cos) S.cos = defaultCos()
  S.cos.own[id] = 1
  if (c.k === 'title' && S.titles && !S.titles.includes(cosTitleKey(id))) S.titles.push(cosTitleKey(id))
  return true
}
// возвращение после BACK.days дней без действий: разовый подарок и окно скидочного набора
function backTick(S, now) {
  const B = S.back || (S.back = defaultBack(now))
  if (now - B.at >= BACK.days * 864e5) {
    B.n++; B.used = false; B.off = now + BACK.offerHours * 36e5
    S.gold += BACK.gift.gold; S.gems += BACK.gift.gems
    if (S.inbox) { S.inbox.push('🧭 С возвращением! Подарок: +' + BACK.gift.gold + ' 🪙 и +' + BACK.gift.gems + ' 💎. Набор возвращения в магазине — ' + BACK.offerHours + ' ч.'); if (S.inbox.length > 20) S.inbox.shift() }
  }
  if (now > B.at) B.at = now
}
Object.assign(A, {
  cosEquip(S, W, id) {
    const c = cosOf(id)
    if (!c || !S.cos.own[id]) return err('Это не куплено')
    S.cos.act[c.k] = id
    if (c.k === 'title') S.ttl = cosTitleKey(id)
  },
  cosUnequip(S, W, kind) {
    if (!['frame', 'title', 'bg'].includes(kind)) return err('Неверные данные')
    if (kind === 'title' && S.cos.act.title && S.ttl === cosTitleKey(S.cos.act.title)) S.ttl = ''
    S.cos.act[kind] = ''
  }
})

/* ---------- Лунный пропуск (данные — src/pass.js, числа — PASS; tuning pass.*) ----------
   S.pass = { id, pts, paid, claimedF, claimedP, d: {d, n} }: очки за ежедневные и недельные задания события и бои двора (winterSync, winterWin),
   уровень = floor(pts / per), награды берутся вручную (passClaim): бесплатная ветка всем, платная — после покупки набора за Stars (pay.js -> passPaid). */
const defaultPass = () => ({ id: PASS.id, pts: 0, paid: 0, claimedF: [], claimedP: [], d: { d: -1, n: 0 } })
function cleanPass(r) {
  const d = defaultPass(); if (!r || typeof r !== 'object' || r.id !== PASS.id) return d
  const lv = a => [...new Set((Array.isArray(a) ? a : []).filter(x => Number.isInteger(x) && x >= 1 && x <= PASS.max))].sort((a, b) => a - b)
  d.pts = num(r.pts, 0, PASS.max * PASS.per, 0); d.paid = r.paid ? 1 : 0; d.claimedF = lv(r.claimedF); d.claimedP = lv(r.claimedP)
  if (r.d && typeof r.d === 'object') d.d = { d: Number.isInteger(r.d.d) ? r.d.d : -1, n: num(r.d.n, 0, 1e6, 0) }
  return d
}
const passOf = S => (S.pass && typeof S.pass === 'object' && S.pass.id === PASS.id && Array.isArray(S.pass.claimedF) ? S.pass : (S.pass = cleanPass(S.pass)))
export const passPaid = S => { passOf(S).paid = 1 }
// '' — можно купить платную ветку, иначе причина отказа (проверка при оплате Stars)
export function passCanBuy(S, now = NOW) {
  if (!winterOn()) return 'Пропуск сейчас недоступен'
  if (winterPhase(now, EV()) !== 'active') return 'Пропуск доступен только во время события'
  if (!S.ev || !S.ev.in) return 'Сначала войдите в событие'
  if (passOf(S).paid) return 'Пропуск уже куплен'
  return ''
}
function passAdd(S, n) {
  if (!(n > 0) || !evActive(S)) return
  const P = passOf(S), mx = PASS.max * PASS.per, was = passLevel(S)
  P.pts = Math.min(mx, P.pts + Math.floor(n))
  const now = passLevel(S); if (now > was) toast('🌙 Лунный пропуск: уровень ' + now)
}
// очки за победу в бою двора (монстр или босс), не больше battleCap за сутки UTC
function passBattle(S, boss, n) {
  if (!evActive(S)) return
  const P = passOf(S), day = Math.floor(NOW / 864e5)
  if (P.d.d !== day) P.d = { d: day, n: 0 }
  const k = Math.min(boss ? (n >= WINTER.bossFirst ? PASS.pts.boss : PASS.pts.bossRepeat) : PASS.pts.mob, Math.max(0, PASS.battleCap - P.d.n))
  if (k > 0) { P.d.n += k; passAdd(S, k) }
}
// выдача награды уровня; '' — выдано, иначе причина (сумка снаряжения / яиц полна)
function passGive(S, r) {
  if (r.gear && S.gear.length >= gearCap(S)) return 'Сумка снаряжения полна'
  if (r.egg !== undefined && (!S.pets || S.pets.eggs.length >= PT.eggCap)) return 'Сумка яиц полна'
  if (r.gold) addGold(S, r.gold)
  if (r.gems) S.gems += r.gems
  if (r.items) for (const [id, n] of Object.entries(r.items)) give(S, id, n)
  if (r.egg !== undefined) S.pets.eggs.push({ r: r.egg, el: '' })
  if (r.gear && has(EQUIP, r.gear.id)) {
    const it = EQUIP[r.gear.id], q = Math.min(4, Math.max(0, r.gear.q | 0)), inst = { id: r.gear.id, up: 0 }
    if (q > 0) { inst.q = q; const m = []; for (let i = 0; i < QR.mods[q]; i++) { const x = rollMod(RNG, it, q, m.map(y => y[0])); if (x) m.push(x) } if (m.length) inst.m = m }
    S.gear.push(inst)
  }
  if (r.title && has(COS_TITLES, r.title) && !S.titles.includes(r.title)) S.titles.push(r.title)
  if (r.frame && S.ev) S.ev.own.frame = 1
  return ''
}
Object.assign(A, {
  // забрать награды пропуска: passClaim(уровень, 'f' | 'p') или passClaim(0) — все доступные
  passClaim(S, W, lvl = 0, br = '') {
    const P = passOf(S), ph = winterPhase(NOW, EV())
    if (!winterOn() || (ph !== 'active' && ph !== 'shop')) return err('Пропуск сейчас недоступен')
    if (!Number.isInteger(lvl) || lvl < 0 || lvl > PASS.max || (lvl > 0 && br !== 'f' && br !== 'p')) return err('Неверные данные')
    const cur = passLevel(S); let n = 0, why = ''
    for (let l = lvl || 1; l <= (lvl || cur); l++) for (const b of lvl ? [br] : ['f', 'p']) {
      const paid = b === 'p', done = paid ? P.claimedP : P.claimedF
      if (l > cur || done.includes(l) || (paid && !P.paid)) { if (lvl && l <= cur && paid && !P.paid) why = 'Нужна платная ветка'; continue }
      const r = passReward(l, paid); if (!r) continue
      const bad = passGive(S, r); if (bad) { why = bad; continue }
      done.push(l); n++
    }
    if (!n) return err(why || (lvl > cur ? 'Уровень ещё не достигнут' : 'Нет наград к получению'))
    toast('🌙 Награды пропуска получены: ' + n + (why ? ' (' + why + ')' : ''))
  },
  // докупка n уровней пропуска за алмазы
  passBuy(S, W, n = 1) {
    const P = passOf(S)
    if (!winterOn() || winterPhase(NOW, EV()) !== 'active' || !S.ev || !S.ev.in) return err('Пропуск сейчас недоступен')
    if (!Number.isInteger(n) || n < 1 || n > PASS.max) return err('Неверные данные')
    const cur = passLevel(S); if (cur + n > PASS.max) return err('Выше ' + PASS.max + ' уровня нельзя')
    const c = n * PASS.gems; if (S.gems < c) return err('Не хватает 💎')
    S.gems -= c; P.pts = Math.max(P.pts, (cur + n) * PASS.per); toast('🌙 Пропуск: уровень ' + (cur + n))
  }
})
