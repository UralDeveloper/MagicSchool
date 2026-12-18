// Игровой движок Lunaris Academy: чистая логика без Vue и браузера.
// Один и тот же код работает на сервере (источник истины) и локально в браузере (режим без Telegram).
import { FAC, SK, HERBS, MATS, RECIPES, ITEMS, BIZ, TITLES, NPC, REGEN, LESSONS, SPELLS, ZONES, SLOTS, EQUIP, GEAR_DROPS, GEAR_MAX_UP, GEAR_BAG, CAP, gearStats, upCost, gearValue } from '../data.js'
import { STEPS, UNLOCKS, unlocked, guideState } from '../guide.js'

const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k)
const int = (v, min, max) => Number.isInteger(v) && v >= min && v <= max
let NOW = Date.now(), RNG = Math.random, OUT = null, ME = null, CTX = null
const rnd = (a, b) => a + Math.floor(RNG() * (b - a + 1))
const uid = () => NOW.toString(36) + Math.floor(RNG() * 1e9).toString(36)

/* ---------- состояние игрока ---------- */
export const newState = (name = '', fac = 'fire', now = Date.now()) => ({
  v: 2, name, fac, lvl: 1, xp: 0, gold: 120, gems: 20, energy: 60, et: now, rep: 0,
  sk: { spell: { l: 1, xp: 0 }, potion: { l: 1, xp: 0 }, herb: { l: 1, xp: 0 } },
  inv: { moon: 2, dew: 2 }, plots: [null, null], queue: [], orders: [], biz: {}, bizAt: now,
  hp: 50, mp: 25, equip: { weapon: null, robe: null, amulet: null, ring: null }, gear: [], ht: now, mt: now, fight: null, luck: false, inbox: [], guide: guideState(),
  daily: '', streak: 0, stats: { sold: 0, earned: 0, crafted: 0, orders: 0, lessons: 0, planted: 0, harvested: 0, wins: 0, casts: 0, lots: 0, bids: 0, gcrafted: 0, equipped: 0 }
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
  S.equip = cleanEquip(S.equip); S.gear = (Array.isArray(S.gear) ? S.gear : []).map(cleanInst).filter(Boolean).slice(0, GEAR_BAG)
  if (!(raw && raw.equip)) for (const u of UNLOCKS) if (u.id.startsWith('gear:') && unlocked(S, u)) S.guide.seen[u.id] = true   // старичкам не показываем уже доступное снаряжение
  S.v = 2
  return S
}
const cleanInst = g => g && typeof g === 'object' && has(EQUIP, g.id) ? { id: g.id, up: Number.isInteger(g.up) ? Math.min(GEAR_MAX_UP, Math.max(0, g.up)) : 0 } : null
function cleanEquip(e) {
  const out = {}
  for (const k of Object.keys(SLOTS)) { const g = cleanInst(e && e[k]); out[k] = g && EQUIP[g.id].slot === k ? g : null }
  return out
}
// суммарные бонусы надетого снаряжения
export function gearTotals(S) {
  const t = { sp: 0, hp: 0, mp: 0, def: 0, dodge: 0, crit: 0 }
  for (const k of Object.keys(SLOTS)) { const g = S.equip && S.equip[k]; if (g) for (const [a, v] of Object.entries(gearStats(g))) t[a] += v }
  t.dodge = Math.min(CAP.dodge, t.dodge); t.crit = Math.min(CAP.crit, t.crit)
  return t
}
export const defCut = S => { const d = gearTotals(S).def; return d / (d + 60) }   // доля поглощаемого урона
export const maxEn = S => 100 + (S.lvl - 1) * 5
export const maxHp = S => 50 + (S.lvl - 1) * 10 + gearTotals(S).hp
export const maxMp = S => 20 + S.sk.spell.l * 5 + gearTotals(S).mp
export const regenMs = S => REGEN * (S.fac === 'air' ? 0.75 : 1)
export const title = S => TITLES[Math.min(TITLES.length - 1, Math.floor((S.lvl - 1) / 3))]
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
  S.hp = Math.min(S.hp, maxHp(S)); S.mp = Math.min(S.mp, maxMp(S))
  regen1(S, 'energy', maxEn(S), 'et', regenMs(S), now)
  regen1(S, 'hp', maxHp(S), 'ht', 8000, now)
  regen1(S, 'mp', maxMp(S), 'mt', 5000, now)
}
export const takeInbox = S => { const m = S.inbox || []; S.inbox = []; return m }

/* ---------- вывод действия: уведомления и фазы анимации ---------- */
const toast = t => { if (OUT) OUT.toasts.push(t) }
const err = t => { if (OUT) { OUT.toasts.push(t); OUT.failed = true } return false }
const fx = (kind, target, value, tone) => OUT.cur.events.push({ kind, target, value, tone })
const snap = S => JSON.parse(JSON.stringify(S))
function next(S, wait, withState) {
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
  while (S.xp >= S.lvl * 100) { S.xp -= S.lvl * 100; S.lvl++; S.gems += 2; S.energy = maxEn(S); S.hp = maxHp(S); S.mp = maxMp(S); toast('🎉 Уровень ' + S.lvl + '! +2 💎') }
}
function gainSkill(S, k, n) {
  const bonus = (k === 'spell' && S.fac === 'fire') || (k === 'potion' && S.fac === 'water') ? 1.1 : 1
  n = Math.round(n * bonus); const s = S.sk[k]; s.xp += n
  while (s.xp >= s.l * 40) { s.xp -= s.l * 40; s.l++; toast(SK[k].e + ' ' + SK[k].n + ' — уровень ' + s.l + '!') }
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
  const ids = Object.keys(RECIPES).filter(k => RECIPES[k].lvl <= S.sk[RECIPES[k].skill].l + 1)
  const id = ids[rnd(0, ids.length - 1)], qty = rnd(1, 3)
  return { id, qty, who: NPC[rnd(0, NPC.length - 1)], pay: Math.round(ITEMS[id].base * qty * (1.3 + RNG() * 0.4)), exp: NOW + rnd(4, 10) * 60000 }
}
export function tickOrders(S, now, rng = Math.random) {
  NOW = now; RNG = rng
  S.orders = S.orders.filter(o => o.exp > now)
  while (S.orders.length < 4) S.orders.push(genOrder(S))
}

/* ---------- бизнес ---------- */
export const bizInc = (S, id) => (S.biz[id] || 0) * BIZ[id].inc
export const bizCost = (S, id) => Math.round(BIZ[id].cost * Math.pow(1.6, S.biz[id] || 0))
export const bizPending = (S, now) => { const m = Math.min(120, Math.max(0, now - S.bizAt) / 60000); return Object.keys(S.biz).reduce((a, id) => a + bizInc(S, id) * m, 0) }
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
  NOW = ctx.now; RNG = ctx.rng || Math.random; CTX = ctx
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
  if (r.mp) { S.mp = Math.min(maxMp(S), S.mp + r.mp); msg.push('🔷+' + r.mp) }
  if (r.luck) { S.luck = true; msg.push('🍀 удача на след. победу') }
  if (r.evade) { f.evade += r.evade; msg.push('👻 невидимость') }
  toast(r.e + ' ' + msg.join(' ')); if (f) f.log.push(r.e + ' ' + r.n + ': ' + msg.join(' '))
}
function startFight(S, z, ambush) {
  const Z = ZONES[z], m = Z.mons[rnd(0, Z.mons.length - 1)]
  S.fight = { zone: z, mon: { ...m, cur: m.hp }, shield: 0, frozen: 0, evade: 0, over: null, reward: '', log: [m.e + ' ' + m.n + ' нападает!'] }
  if (ambush) { monsterTurn(S, S.fight); checkEnd(S, S.fight); next(S, 600, true) }
}
// удар героя: бонус силы заклинаний и шанс крита от снаряжения
function heroHit(S, f, d, label, tone) {
  const t = gearTotals(S); d = Math.round(d * (1 + t.sp / 100))
  if (t.crit > 0 && RNG() < t.crit / 100) { d = Math.round(d * 1.5); label += ' (крит!)'; fx('crit', 'mon', 'Крит!') }
  hit(f, Math.max(1, d), label, tone)
}
function hit(f, d, label, tone = 'phys') { f.mon.cur = Math.max(0, f.mon.cur - d); f.log.push(label + ': −' + d); fx('hit', 'mon', d, tone) }
function monsterTurn(S, f) {
  if (f.mon.cur <= 0) return
  if (f.frozen > 0) { f.frozen--; f.log.push('❄️ ' + f.mon.n + ' скован льдом'); fx('freeze', 'mon', '❄️'); return }
  fx('lunge', 'mon'); next(S, 550, false)                 // замах врага
  if (f.evade > 0) { f.evade--; f.log.push('💨 Вы уклонились от удара'); fx('dodge', 'hero', 'Уворот!'); return }
  const gt = gearTotals(S)
  if (gt.dodge > 0 && RNG() < gt.dodge / 100) { f.log.push('💨 Вы увернулись от удара'); fx('dodge', 'hero', 'Уворот!'); return }
  let d = rnd(f.mon.atk[0], f.mon.atk[1])
  if (gt.def > 0) d = Math.max(1, Math.round(d * (1 - defCut(S))))
  if (f.shield > 0) { const a = Math.min(f.shield, d); f.shield -= a; d -= a; f.log.push('🛡️ Щит поглотил ' + a); fx('block', 'hero', a) }
  if (d > 0) { hurt(S, d); f.log.push(f.mon.e + ' ' + f.mon.n + ' бьёт: −' + d + ' ❤️'); fx('hit', 'hero', d) }
}
function checkEnd(S, f) {
  if (f.over) return
  if (f.mon.cur <= 0) {
    const m = f.mon, g = rnd(m.gold[0], m.gold[1]), got = [], rolls = S.luck ? 2 : 1
    for (let k = 0; k < rolls; k++) for (const [id, ch, a, b] of m.loot) if (RNG() < ch) { const n = rnd(a, b); give(S, id, n); got.push(ITEMS[id].e + '×' + n) }
    for (const [id, ch] of GEAR_DROPS[m.id] || []) if (RNG() < ch * (rolls)) {
      const inst = { id, up: 0 }
      if (S.gear.length < GEAR_BAG) { S.gear.push(inst); got.push(EQUIP[id].e + ' ' + EQUIP[id].n) } else { const v = gearValue(inst); addGold(S, v); got.push(EQUIP[id].n + ' (сумка полна, продано за ' + v + ' 🪙)') }
    }
    S.luck = false; addGold(S, g); gainXp(S, m.xp); S.stats.wins++
    f.over = 'win'; f.reward = '+' + g + ' 🪙, +' + m.xp + ' опыта' + (got.length ? ', ' + got.join(' ') : '')
  } else if (S.hp <= 0) {
    const lost = Math.floor(S.gold * 0.1); S.gold -= lost; S.hp = Math.ceil(maxHp(S) * 0.3)
    f.over = 'lose'; f.reward = 'Вы потеряли ' + lost + ' 🪙'
  }
}
// ход боя: моё действие -> пауза -> ответ врага; результат отдаётся фазами для анимации
function fightAct(S, fn) {
  const f = S.fight; if (!f || f.over) return err('Бой не идёт')
  if (fn(f) === false) return false
  f.log = f.log.slice(-30)
  if (f.mon.cur > 0) { next(S, 850, true); monsterTurn(S, f); checkEnd(S, f); f.log = f.log.slice(-30); next(S, 600, true) }
  else { next(S, 500, true); fx('die', 'mon'); next(S, 700, false); checkEnd(S, f); f.log = f.log.slice(-30) }
  return true
}
const usable = r => r && (r.use || r.hp || r.mp || r.luck || r.evade)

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

/* ---------- действия ---------- */
const A = {
  create(S, W, name, fac) {
    if (S.name) return err('Герой уже создан')
    if (!has(FAC, fac) || typeof name !== 'string') return err('Неверные данные')
    const n = name.replace(/[\u0000-\u001f<>&"]/g, '').trim().slice(0, 16) || 'Волшебник'
    Object.assign(S, newState(n, fac, NOW)); tickOrders(S, NOW, RNG); S.guide.news.push('intro')
  },
  ackNews(S, W, id) { if (typeof id !== 'string') return err('Неверные данные'); S.guide.news = S.guide.news.filter(x => x !== id) },
  reset(S) { for (const k of Object.keys(S)) delete S[k]; Object.assign(S, newState('', 'fire', NOW)) },
  lesson(S, W, k, t) {
    if (!has(SK, k) || !has(LESSONS, t)) return err('Неверные данные')
    const c = LESSONS[t], l = S.sk[k].l
    if (S.gold < c[1]) return err('Не хватает золота')
    if (!spend(S, c[0])) return
    S.gold -= c[1]; S.stats.lessons++
    if (t === 'exam') {
      if (RNG() < Math.min(0.95, 0.5 + l * 0.05)) { gainSkill(S, k, c[2]); S.gems += 1; toast('🎓 Экзамен сдан! +' + c[2] + ' опыта, +1 💎') }
      else { gainSkill(S, k, 10); toast('Экзамен провален… +10 опыта') }
    } else { gainSkill(S, k, c[2]); toast('+' + c[2] + ' опыта') }
  },
  plant(S, W, i, h) {
    if (!int(i, 0, S.plots.length - 1) || !has(HERBS, h) || S.plots[i]) return err('Неверные данные')
    const H = HERBS[h]; if (H.lvl > S.sk.herb.l) return err('Нужен уровень травничества ' + H.lvl)
    if (S.gold < H.seed) return err('Не хватает золота')
    if (!spend(S, 2)) return; S.gold -= H.seed
    const t = H.grow * 1000 * Math.pow(0.97, S.sk.herb.l) * (S.fac === 'earth' ? 0.9 : 1)
    S.plots[i] = { h, ready: NOW + t, t }; S.stats.planted++
  },
  harvest(S, W, i) {
    if (!int(i, 0, S.plots.length - 1)) return err('Неверные данные')
    const p = S.plots[i]; if (!p || p.ready > NOW) return err('Ещё не созрело')
    const n = rnd(2, 3) + Math.floor(S.sk.herb.l / 4); give(S, p.h, n); S.plots[i] = null; S.stats.harvested++
    gainSkill(S, 'herb', Math.round((6 + HERBS[p.h].lvl * 3) * (S.fac === 'earth' ? 1.1 : 1))); toast(HERBS[p.h].e + ' +' + n)
  },
  buyPlot(S) {
    if (S.plots.length >= 8) return err('Достигнут максимум грядок')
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
    for (const [k, n] of Object.entries(r.ing)) take(S, k, n)
    S.queue.push({ r: id, ready: NOW + r.time * 1000 * Math.pow(0.97, sl.l) })
  },
  collect(S, W, i) {
    if (!int(i, 0, S.queue.length - 1)) return err('Неверные данные')
    const q = S.queue[i]; if (q.ready > NOW) return err('Ещё варится')
    const r = RECIPES[q.r], bonus = RNG() < 0.1 + S.sk[r.skill].l * 0.01 ? 2 : 1
    give(S, q.r, bonus); S.queue.splice(i, 1); S.stats.crafted += bonus
    gainSkill(S, r.skill, 10 + r.lvl * 5); toast(r.e + ' ' + r.n + (bonus > 1 ? ' ×2 (удача!)' : ''))
  },
  deliver(S, W, i) {
    if (!int(i, 0, S.orders.length - 1)) return err('Неверные данные')
    const o = S.orders[i]; if (have(S, o.id) < o.qty) return err('Не хватает предметов')
    take(S, o.id, o.qty); addGold(S, o.pay); S.rep++; S.stats.orders++; S.orders.splice(i, 1)
    gainXp(S, 8 + o.qty * 3); toast('✅ Заказ выполнен: +' + o.pay + ' 🪙')
  },
  reroll(S) { if (S.gems < 1) return err('Не хватает 💎'); S.gems--; S.orders = [] },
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
    applyItem(S, id); take(S, id, 1)
  },
  hunt(S, W, z) {
    if (!has(ZONES, z)) return err('Неверные данные')
    const Z = ZONES[z]; if (S.fight) return err('Сначала закончите бой')
    if (S.lvl < Z.lvl) return err('Нужен уровень ' + Z.lvl)
    if (S.hp < 1) return err('Вы без сил — восстановитесь')
    if (!spend(S, 8)) return
    startFight(S, z, false)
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
      gainSkill(S, 'herb', 4); toast('⛏️ Добыто: ' + got.join(' '))
    } else { const g = rnd(5, 15) * Z.lvl; addGold(S, g); toast('Нашли немного золота: +' + g + ' 🪙') }
  },
  attack(S) { return fightAct(S, f => { heroHit(S, f, rnd(3, 5) + S.lvl, 'Вы бьёте посохом', 'phys'); return true }) },
  cast(S, W, id, scroll) {
    const sp = SPELLS.find(x => x.id === id); if (!sp) return err('Неверные данные')
    return fightAct(S, f => {
      if (scroll === true) { if (!sp.scroll || !have(S, sp.scroll)) return err('Нет свитка') }
      else {
        if (S.sk.spell.l < sp.lvl) return err('Нужен уровень ' + sp.lvl)
        if (S.mp < sp.mp) return err('🔷 Не хватает маны')
      }
      if (scroll === true) take(S, sp.scroll, 1); else useMp(S, sp.mp)
      const lv = S.sk.spell.l
      if (sp.kind === 'dmg') { heroHit(S, f, Math.round(sp.v + sp.per * lv), sp.e + ' ' + sp.n, sp.id); if (sp.freeze) { f.frozen = sp.freeze; f.log.push('❄️ Враг заморожен'); fx('freeze', 'mon', '❄️') } }
      else if (sp.kind === 'shield') { const v = Math.round(sp.v + sp.per * lv); f.shield += v; f.log.push('🛡️ Щит: ' + f.shield); fx('buff', 'hero', '🛡️ +' + v) }
      else if (sp.kind === 'evade') { f.evade += sp.v; f.log.push('🌀 Вы ускользаете от ударов'); fx('buff', 'hero', '💨 Уклон') }
      gainSkill(S, 'spell', 3); S.stats.casts++; return true
    })
  },
  item(S, W, id) {
    if (!has(RECIPES, id) || !usable(RECIPES[id])) return err('Неверные данные')
    return fightAct(S, f => { if (!have(S, id)) return err('Нет предмета'); applyItem(S, id, f); take(S, id, 1); return true })
  },
  flee(S) {
    const f = S.fight; if (!f || f.over) return err('Бой не идёт')
    if (f.evade > 0 || RNG() < 0.7) { f.over = 'flee'; f.log.push('🏃 Вы сбежали') }
    else { f.log.push('Не удалось сбежать!'); monsterTurn(S, f); checkEnd(S, f); next(S, 600, true) }
  },
  closeFight(S) { if (S.fight && S.fight.over) S.fight = null },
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
    const c = bizCost(S, id); if (S.gold < c) return err('Не хватает золота')
    S.gold -= c; collectBiz(S, true); S.biz[id] = (S.biz[id] || 0) + 1; toast(b.e + ' ' + b.n + ' — ур. ' + S.biz[id])
  },
  collectBiz(S) { collectBiz(S) },
  daily(S) {
    const d = new Date(NOW).toDateString(); if (S.daily === d) return err('Уже получено сегодня')
    S.streak = S.daily === new Date(NOW - 864e5).toDateString() ? S.streak + 1 : 1; S.daily = d
    const g = 50 + S.streak * 10; addGold(S, g); S.gems += 3; S.energy = maxEn(S)
    toast('🎁 +' + g + ' 🪙, +3 💎, энергия полная')
  },
  craftGear(S, W, id) {
    if (!has(EQUIP, id)) return err('Неверные данные')
    const it = EQUIP[id]; if (S.lvl < it.lvl) return err('Нужен уровень героя ' + it.lvl)
    if (S.gear.length >= GEAR_BAG) return err('Сумка снаряжения полна')
    for (const [k, n] of Object.entries(it.mat)) if (have(S, k) < n) return err('Не хватает материалов')
    if (S.gold < it.gold) return err('Не хватает золота')
    for (const [k, n] of Object.entries(it.mat)) take(S, k, n)
    S.gold -= it.gold; S.gear.push({ id, up: 0 }); S.stats.gcrafted++; toast(it.e + ' ' + it.n + ' создан')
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
    if (S.gear.length >= GEAR_BAG) return err('Сумка снаряжения полна')
    S.gear.push(S.equip[slot]); S.equip[slot] = null; clampVitals(S)
  },
  // w — номер в сумке или название слота (надетый предмет)
  upgradeGear(S, W, w) {
    const g = typeof w === 'string' ? (has(SLOTS, w) ? S.equip[w] : null) : int(w, 0, S.gear.length - 1) ? S.gear[w] : null
    if (!g) return err('Неверные данные')
    if (g.up >= GEAR_MAX_UP) return err('Максимальное улучшение')
    const c = upCost(g), [k, n] = Object.entries(c.mat)[0]
    if (S.gold < c.gold) return err('Не хватает золота')
    if (have(S, k) < n) return err('Не хватает материалов')
    S.gold -= c.gold; take(S, k, n); g.up++; clampVitals(S)
    toast(EQUIP[g.id].e + ' ' + EQUIP[g.id].n + ' +' + g.up)
  },
  sellGear(S, W, i) {
    if (!int(i, 0, S.gear.length - 1)) return err('Неверные данные')
    const g = S.gear[i], v = gearValue(g); S.gear.splice(i, 1); addGold(S, v); toast('+' + v + ' 🪙')
  },
  buyEnergy(S) { if (S.gems < 3) return err('Не хватает 💎'); S.gems -= 3; addEnergy(S, 50) }
}

// Выполнить действие игрока. ctx: { now, rng?, me, players(id)->S|null, touch(id) }
export function act(S, W, name, args, ctx) {
  NOW = ctx.now; RNG = ctx.rng || Math.random; ME = ctx.me; CTX = ctx
  OUT = { toasts: [], phases: [], failed: false }
  OUT.cur = { events: [], wait: 0 }; OUT.phases.push(OUT.cur)
  try {
    if (!has(A, name) || !Array.isArray(args) || args.length > 6 || args.some(a => a !== null && !['string', 'number', 'boolean'].includes(typeof a))) err('Неизвестное действие')
    else if (name !== 'create' && !S.name) err('Сначала создайте героя')
    else {
      if (S.name) { regenAll(S, NOW); tickOrders(S, NOW, RNG) }
      A[name](S, W, ...args)
      checkGuide(S)
    }
  } catch (e) { OUT.failed = true; OUT.toasts.push('Ошибка действия'); console.error('act', name, e) }
  const last = OUT.phases[OUT.phases.length - 1]
  if (OUT.phases.length > 1 && !last.events.length && !last.wait && !last.state) OUT.phases.pop()
  const out = { ok: !OUT.failed, toasts: OUT.toasts, phases: OUT.phases.map(({ events, wait, state }) => ({ events, wait, ...(state ? { state } : {}) })), state: snap(S) }
  OUT = null
  return out
}
