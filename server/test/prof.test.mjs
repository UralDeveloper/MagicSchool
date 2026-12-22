// Тест профессий и специализаций (движок без сервера). Запуск: node server/test/prof.test.mjs
import assert from 'node:assert/strict'
import * as E from '../../src/engine/engine.js'
import { PROF, PF, MATS, ITEMS, EQUIP, PSLOT, profNeed, reforgeCost } from '../../src/data.js'
import { ACTION_FEATURE, FEATURES } from '../../src/features.js'
import * as T from '../../src/tuning.js'

let n = 0; const ok = (c, m) => { assert.ok(c, m); console.log('ok', ++n, m) }
const T0 = Date.UTC(2026, 11, 22, 12), H = 36e5
const mk = (over = {}) => { const S = E.newState('Тест', 'fire', T0); S.lvl = 20; S.energy = 900; S.gems = 1000; S.gold = 1e6; Object.assign(S, over); S.hp = E.maxHp(S); S.mp = E.maxMp(S); return S }
const run = (S, name, args = [], t = T0, rng = () => 0.5, extra = {}) => E.act(S, { lots: [] }, name, args, { now: t, rng, me: 1, players: () => null, touch() {}, ...extra })
const setLv = (S, id, l) => { S.prof.p[id] = { l, xp: 0 } }
const give = (S, o) => { for (const [k, v] of Object.entries(o)) S.inv[k] = (S.inv[k] || 0) + v }

ok(['profCraft', 'profSet'].every(a => ACTION_FEATURE[a] === 'prof') && FEATURES.prof, 'действия привязаны к функции prof')
ok(Object.keys(PROF).length === 4 && Object.values(MATS).filter(m => m.pc).length >= 6 && Object.values(EQUIP).filter(i => i.pf).length >= 3, 'каталог: 4 профессии, компоненты и снаряжение')
{ const S = mk(); ok(Object.keys(S.prof.p).length === 4 && S.prof.p.alch.l === 1 && S.prof.main === '', 'новый герой: профессии 1 ур., специализации нет') }

/* опыт и уровни */
{ const S = mk(); run(S, 'plant', [0, 'moon']); ok(S.prof.p.herb.xp === PF.xp.plant, 'посадка даёт опыт травника')
  run(S, 'harvest', [0], T0 + 1e9); ok(S.prof.p.herb.xp > PF.xp.plant, 'сбор даёт опыт травника')
  const B = mk(); give(B, { moon: 4, dew: 4 }); run(B, 'brew', ['heal']); run(B, 'collect', [0], T0 + 1e9); ok(B.prof.p.alch.xp >= PF.xp.brew, 'варка даёт опыт алхимика')
  const G = mk(); give(G, { wood: 10, hide: 10, fang: 10 }); run(G, 'craftGear', ['staff_oak']); run(G, 'craftGear', ['amu_fang']); ok(G.prof.p.smith.xp > 0 && G.prof.p.ench.xp > 0, 'оружие — кузнец, амулет — зачарователь')
  run(G, 'upgradeGear', [0]); const x = G.prof.p.smith.xp; ok(x >= PF.xp.up, 'улучшение даёт опыт кузнеца')
  const L = mk(); L.prof.p.herb.xp = profNeed(1) - 1; run(L, 'plant', [0, 'moon']); ok(L.prof.p.herb.l === 2 && L.prof.p.herb.xp === PF.xp.plant - 1, 'уровень растёт, остаток опыта переносится')
  const M = mk(); M.prof.p.herb = { l: PF.max, xp: 0 }; run(M, 'plant', [0, 'moon']); ok(M.prof.p.herb.l === PF.max && M.prof.p.herb.xp === 0, 'предел уровня') }
{ const S = mk(); const r = run(S, 'plant', [0, 'moon'], T0, () => 0.5, { prof: false }); ok(S.prof.p.herb.xp === 0 && r.ok, 'функция выключена — опыта нет') }

/* специализация */
{ const S = mk({ lvl: 2 }); ok(!run(S, 'profSet', ['alch', '']).ok && S.prof.main === '', 'до 3 уровня профессии закрыты')
  const A = mk(); ok(!run(A, 'profSet', ['x', '']).ok && !run(A, 'profSet', ['alch', 'alch']).ok && !run(A, 'profSet', ['alch', 'zzz']).ok, 'неверные данные отклонены')
  const g0 = A.gold, d0 = A.gems; run(A, 'profSet', ['alch', 'herb']); ok(A.prof.main === 'alch' && A.prof.sub === 'herb' && A.gold === g0 && A.gems === d0, 'первый выбор бесплатный')
  ok(!run(A, 'profSet', ['alch', 'herb']).ok, 'тот же выбор — ошибка')
  ok(!run(A, 'profSet', ['smith', ''], T0 + H).ok && A.prof.main === 'alch', 'смена до конца кулдауна отклонена')
  const t1 = T0 + PF.chg.hours * H + 1; run(A, 'profSet', ['smith', 'herb'], t1); ok(A.prof.main === 'smith' && A.gold === g0 - PF.chg.gold, 'смена основной за золото')
  ok(!run(A, 'profSet', ['ench', 'herb'], t1 + H).ok, 'новый кулдаун после смены')
  const t2 = t1 + PF.chg.hours * H + 1, gs = A.gold; run(A, 'profSet', ['smith', ''], t2); ok(A.prof.sub === '' && gs - A.gold === Math.round(PF.chg.gold * PF.chg.subK), 'смена только второстепенной дешевле')
  const B = mk({ gold: 0 }); run(B, 'profSet', ['alch', '']); ok(!run(B, 'profSet', ['smith', ''], T0 + 100 * H).ok && B.prof.main === 'alch', 'без золота смена отклонена')
  const C = mk({ gold: 0 }); run(C, 'profSet', ['alch', '']); run(C, 'profSet', ['smith', '', 'gems'], T0 + 100 * H); ok(C.prof.main === 'smith' && C.gems < 1000 + 50 - PF.chg.gems + 1 && C.gems >= 1000 - PF.chg.gems, 'смена за алмазы') }

/* бонусы */
{ const S = mk(); setLv(S, 'herb', 11); run(S, 'plant', [0, 'moon']); const t0 = S.plots[0].t
  const A = mk(); setLv(A, 'herb', 11); A.prof.main = 'herb'; run(A, 'plant', [0, 'moon']); ok(S.plots[0].t === t0 && A.plots[0].t < t0 * (1 - 0.1) && Math.abs(A.plots[0].t / t0 - (1 - PF.per.herb.grow * 10 * PF.mainMul)) < 1e-9, 'рост трав быстрее только у выбранной профессии (основная ×2)')
  const B = mk(); setLv(B, 'herb', 11); B.prof.sub = 'herb'; B.prof.main = 'alch'; run(B, 'plant', [0, 'moon']); ok(Math.abs(B.plots[0].t / t0 - (1 - PF.per.herb.grow * 10)) < 1e-9, 'второстепенная ×1')
  const D = mk(); setLv(D, 'herb', 21 > PF.max ? PF.max : 21); D.prof.main = 'herb'; ok(E.profB(D, 'herb', 'grow') <= 0.5 + 1e-9, 'бонус упирается в предел') }
{ const S = mk(); setLv(S, 'herb', PF.max); S.prof.main = 'herb'; S.plots[0] = { h: 'moon', ready: 0, t: 1 }; run(S, 'harvest', [0], T0, () => 0.0); const D = mk(); D.plots[0] = { h: 'moon', ready: 0, t: 1 }; run(D, 'harvest', [0], T0, () => 0.0)
  const m0 = mk().inv.moon || 0; ok(S.inv.moon - m0 === 2 * (D.inv.moon - m0), 'двойной выход при сборе') }
{ const S = mk(); setLv(S, 'alch', PF.max); S.prof.main = 'alch'; S.inv = {}; give(S, { moon: 2, dew: 1 }); run(S, 'brew', ['heal'], T0, () => 0.0); ok(S.inv.moon === 1 && !S.inv.dew, 'экономия материалов: вид с количеством >1 экономит 1')
  run(S, 'collect', [0], T0 + 1e9, () => 0.0); ok(S.inv.heal === 2, 'двойной выход зелья') }
{ const S = mk(); setLv(S, 'ench', PF.max); S.prof.main = 'ench'; const Q = mk(); const cnt = (St, id) => { let q = 0; for (let i = 0; i < 400; i++) { St.gear = []; give(St, { fang: 5, hide: 5 }); let k = 0; const rr = () => ((k = (k * 1664525 + 1013904223 + i * 7919) % 4294967296) / 4294967296); run(St, 'craftGear', [id], T0, rr); const g = St.gear[0]; if (g) q += g.q || 0 } return q }
  ok(cnt(S, 'amu_fang') > cnt(Q, 'amu_fang'), 'зачарователь: редкость амулетов выше при том же rng')
  const W = mk(); W.prof.main = 'smith'; setLv(W, 'smith', PF.max); const base = mk(); ok(E.profB(W, 'smith', 'rq') > 0 && E.profB(base, 'smith', 'rq') === 0, 'бонус редкости только у выбранной') }
{ const S = mk(); setLv(S, 'ench', 11); S.prof.main = 'ench'; const g = { id: 'staff_fang', up: 0, q: 2, m: [['sp', 3]] }; S.gear.push(g); give(S, { crystal: 99 })
  const c0 = reforgeCost(g), d = E.profB(S, 'ench', 'rf'); const gold0 = S.gold; run(S, 'reforgeGear', [0, -1]); ok(d > 0 && gold0 - S.gold === E.discCost(c0, d).gold && gold0 - S.gold < c0.gold, 'скидка на перековку у зачарователя')
  const U = mk(); setLv(U, 'smith', 11); U.prof.main = 'smith'; U.gear.push({ id: 'staff_oak', up: 0 }); give(U, { wood: 99 }); const u0 = U.gold; run(U, 'upgradeGear', [0]); const V = mk(); V.gear.push({ id: 'staff_oak', up: 0 }); give(V, { wood: 99 }); run(V, 'upgradeGear', [0]); ok(u0 - U.gold < 1e6 - V.gold, 'скидка на улучшение у кузнеца') }

/* взаимозависимость и аукцион */
{ const S = mk(); give(S, { ore: 20, fire: 20, ember: 20, crystal: 20, storm: 20, star: 20, dust: 20, moon: 20, dew: 20, sun: 20, scale: 20, hide: 20 })
  ok(!run(S, 'profCraft', ['flux']).ok, 'катализатор: нужен уровень алхимика')
  setLv(S, 'alch', 2); ok(run(S, 'profCraft', ['flux']).ok && S.inv.flux === 1 && S.prof.n === 1 && S.prof.p.alch.xp > 0, 'алхимик создаёт катализатор, получает опыт')
  ok(!run(S, 'profCraft', ['blank_ring']).ok, 'заготовка кольца: нужен уровень кузнеца')
  setLv(S, 'smith', 3); ok(run(S, 'profCraft', ['blank_ring']).ok && !S.inv.flux && S.inv.blank_ring === 1, 'кузнец тратит катализатор алхимика')
  ok(!run(S, 'profCraft', ['rune']).ok, 'руна: нужен уровень зачарователя и экстракт травника')
  setLv(S, 'ench', 4); ok(!run(S, 'profCraft', ['rune']).ok, 'руна без лунного экстракта невозможна')
  setLv(S, 'herb', 2); ok(run(S, 'profCraft', ['extract']).ok && S.inv.extract === 1, 'травник создаёт экстракт'); give(S, { flux: 1 }); run(S, 'profCraft', ['blank_ring'])
  ok(run(S, 'profCraft', ['rune']).ok && S.inv.rune === 1, 'зачарователь делает руну из заготовки кузнеца и экстракта травника')
  ok(!run(S, 'profCraft', ['oops']).ok && !run(S, 'profCraft', ['ore']).ok, 'неверные компоненты отклонены')
  const Z = mk(); give(Z, { ore: 9, flux: 9 }); ok(!run(Z, 'craftGear', ['staff_forge']).ok, 'посох горна: нужен кузнец 4 ур.'); setLv(Z, 'smith', 4); ok(run(Z, 'craftGear', ['staff_forge']).ok && Z.inv.flux === 7 && Z.gear.length === 1, 'посох горна из катализаторов алхимика')
  const Y = mk(); give(Y, { ore: 9, scale: 9, hide: 9, crystal: 9, dust: 9, blank_ring: 1, arcane: 1, blank_amu: 1, rune: 1 }); setLv(Y, 'ench', 5); ok(run(Y, 'craftGear', ['amu_rune']).ok, 'рунный амулет: заготовка кузнеца и руна'); ok(!run(Y, 'craftGear', ['ring_arcane']).ok, 'кольцо арканума требует зачарователя 8 ур.'); setLv(Y, 'ench', 8); ok(run(Y, 'craftGear', ['ring_arcane']).ok, 'кольцо арканума создано') }
{ const ids = Object.keys(MATS).filter(k => MATS[k].pc); const S = mk(); ids.forEach(i => give(S, { [i]: 3 }))
  const W = { lots: [] }; const r = E.act(S, W, 'addLot', ['flux', 2, 100, 60], { now: T0, rng: () => 0.5, me: 1, players: () => null, touch() {} })
  ok(r.ok && W.lots.length === 1 && S.inv.flux === 1 && ids.every(i => ITEMS[i]) && ids.length >= 6, 'компоненты есть в ITEMS и выставляются на аукцион') }

/* миграция */
{ const S = E.migrate({ name: 'Старый', lvl: 9, stats: { crafted: 20, planted: 10, harvested: 10, gcrafted: 8 } }, T0); ok(S.prof && S.prof.p.alch.l > 1 && S.prof.p.herb.l > 1 && S.prof.main === '', 'старое сохранение: профессии с начальным опытом')
  const N = E.migrate({ name: 'Новый', lvl: 1 }, T0); ok(Object.values(N.prof.p).every(p => p.l === 1 && p.xp === 0), 'новый герой без опыта')
  const R = E.migrate({ name: 'Т', lvl: 9, prof: { p: { alch: { l: 999, xp: 5 }, smith: { l: 4, xp: -9 }, herb: 5 }, main: 'smith', sub: 'smith', at: 'x', n: -1 } }, T0)
  ok(R.prof.p.alch.l === PF.max && R.prof.p.alch.xp === 0 && R.prof.p.smith.xp === 0 && R.prof.p.herb.l === 1 && R.prof.main === 'smith' && R.prof.sub === '' && R.prof.at === 0 && R.prof.n === 0, 'мусор в profile чистится')
  const Q = E.migrate({ name: 'Т', lvl: 9, prof: { p: { alch: { l: 6, xp: 10 } }, main: 'alch', sub: 'herb', at: T0, n: 3 } }, T0); ok(Q.prof.p.alch.l === 6 && Q.prof.sub === 'herb' && Q.prof.at === T0 && Q.prof.n === 3, 'корректные данные сохраняются') }

/* tuning */
{ const before = PF.xp.plant; T.applyTuning({ 'prof.xp.plant': 50 }); const S = mk(); run(S, 'plant', [0, 'moon']); ok(S.prof.p.herb.xp === 50, 'tuning меняет опыт профессии')
  T.resetTuning(); ok(PF.xp.plant === before, 'сброс возвращает значение') }
console.log('prof: все проверки пройдены (' + n + ')')
