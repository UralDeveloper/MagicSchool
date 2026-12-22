// Тест стихий, статусов и комбо в бою (движок без сервера). Запуск: node server/test/elements.test.mjs
import assert from 'node:assert/strict'
import * as E from '../../src/engine/engine.js'
import { ZONES, BOSSES, WZONE, WBOSS, ELEM, bossStats } from '../../src/data.js'
import { towerMonster } from '../../src/tower.js'
import { elTags, monStatuses, heroStatuses } from '../../src/elements.js'
import * as T from '../../src/tuning.js'

let n = 0; const ok = (c, m) => { assert.ok(c, m); console.log('ok', ++n, m) }
const T0 = Date.UTC(2026, 11, 22, 12)
const mk = (fac = 'fire') => { const S = E.newState('Тест', fac, T0); S.lvl = 20; S.energy = 900; S.sk.spell.l = 20; S.hp = E.maxHp(S); S.mp = E.maxMp(S); return S }
const run = (S, name, args = [], rng = () => 0.99) => E.act(S, { lots: [] }, name, args, { now: T0, rng, me: 1, players: () => null, touch() {}, mail() {} })
// бой с «чистым» монстром: без стихий, HP много, враг не бьёт; over — поля поверх
const fight = (S, mon = {}) => { S.fight = { zone: 'forest', mon: { id: 'dummy', n: 'Манекен', e: '🎯', hp: 5000, cur: 5000, atk: [0, 0], gold: [1, 1], xp: 1, loot: [], ...mon }, shield: 0, frozen: 0, evade: 0, cd: {}, over: null, reward: '', loot: null, log: [] }; return S.fight }
const dealt = (S, f, name, args, rng) => { const c = f.mon.cur; run(S, name, args, rng); return c - f.mon.cur }
const EL0 = { fire: 0, ice: 0, lightning: 0, nature: 0, light: 0 }
const near = (a, b, m) => ok(Math.abs(a - b) <= Math.max(2, b * 0.03), m + ' (' + a + ' ≈ ' + b + ')')

/* данные: у каждого монстра и босса слабость +30 и сопротивление −30, у заклинаний есть стихия */
{ const all = [...Object.values(ZONES).flatMap(z => z.mons), ...WZONE.mons, WBOSS, ...Object.values(BOSSES)]
  ok(all.every(m => m.el && Object.values(m.el).filter(v => v === 30).length === 1 && Object.values(m.el).filter(v => v === -30).length === 1), 'монстры, боссы и события: одна слабость и одно сопротивление')
  ok(towerMonster(3).el && towerMonster(10).el && bossStats('dragon', 20).el && elTags(ZONES.forest.mons[0]).weak[0].k === 'fire', 'башня и босс-статы несут стихии') }

/* множители стихий */
{ const S = mk(), base = fight(S, { el: EL0 }), d0 = dealt(S, base, 'cast', ['fireball', false])
  const f1 = fight(S, { el: { ...EL0, fire: 30 } }); near(dealt(S, f1, 'cast', ['fireball', false]), d0 * 1.3, 'слабость к огню +30%')
  const f2 = fight(S, { el: { ...EL0, fire: -30 } }); near(dealt(S, f2, 'cast', ['fireball', false]), d0 * 0.7, 'сопротивление огню −30%')
  const f3 = fight(S, { el: { ...EL0, ice: 30 } }); near(dealt(S, f3, 'cast', ['fireball', false]), d0, 'чужая стихия не влияет')
  const A = mk(), a0 = dealt(A, fight(A, { el: EL0 }), 'attack'); const fa = fight(A, { el: { ...EL0, fire: 30 } }); near(dealt(A, fa, 'attack'), a0, 'посох не зависит от стихий') }

/* наложение статусов и иммунитеты */
{ const S = mk(), f = fight(S, { el: EL0 }); run(S, 'cast', ['fireball', false], () => 0)
  ok(f.dots && f.dots.burn && f.dots.burn.n >= 1 && monStatuses(f).some(x => x.e === '🔥'), 'огненный шар поджигает (шанс сработал)')
  const g = fight(S, { el: EL0 }); S.mp = E.maxMp(S); run(S, 'cast', ['fireball', false], () => 0.99); ok(!g.dots, 'при неудачном броске статуса нет')
  const h = fight(S, { el: EL0 }); S.mp = E.maxMp(S); run(S, 'cast', ['frost', false], () => 0.99)
  ok(h.st && h.st.crust === 1 && monStatuses(h).some(x => x.e === '❄️'), 'заморозка: враг пропустил ход, лёд ещё держится')
  const b = bossStats('hydra', 20), im = fight(S, { ...b, cur: b.hp, atk: [0, 0], bt: 0, armor: 0, mirror: 0, mirP: 0, chg: 0, enr: 0, reborn: 0, warn: '' }); S.mp = E.maxMp(S); run(S, 'cast', ['frost', false], () => 0.99)
  ok(!im.frozen && !(im.st && im.st.crust), 'freezeImmune: заморозка не действует')
  const w = fight(S, { el: EL0 }); S.mp = E.maxMp(S); run(S, 'cast', ['frost', false], () => 0); ok(w.st && w.st.wet > 0, 'ледяная стрела мочит цель')
  const P = mk('earth'), p = fight(P, { el: EL0 }); run(P, 'cast', ['e_thorns', false]); P.mp = E.maxMp(P); p.cd = {}; run(P, 'cast', ['e_thorns', false]); ok(p.dots.poison.k === 2, 'яд растёт стаками')
  p.cd = {}; for (let i = 0; i < 8; i++) { P.mp = E.maxMp(P); p.cd = {}; run(P, 'cast', ['e_thorns', false]) } ok(p.dots.poison.k === ELEM.poisonMax, 'стаки яда ограничены')
  ok(elTags({ el: { ...EL0, light: -30 } }).res[0].k === 'light', 'теги сопротивления') }

/* три комбо + таяние */
{ const A = mk('air'), base = dealt(A, fight(A, { el: EL0 }), 'cast', ['a_chain', false])
  const f = fight(A, { el: EL0 }); f.st = { wet: 3 }; const d = dealt(A, f, 'cast', ['a_chain', false])
  near(d, base * ELEM.wetShock, 'комбо «мокрый + молния» ×1.5'); ok(f.st.wet === 0 && f.st.shock >= 1 && f.log.some(x => x.includes('Комбо: мокрый + молния')), 'мокрый снят, враг в шоке, текст комбо в логе')
  const S = mk(), b0 = dealt(S, fight(S, { el: EL0 }), 'attack'), g = fight(S, { el: EL0 }); g.frozen = 1
  near(dealt(S, g, 'attack'), b0 * (1 + ELEM.shatter), 'комбо «разбивание»: +60% посохом'); ok(g.frozen === 0 && g.log.some(x => x.includes('Комбо: разбивание')), 'заморозка снята, текст комбо')
  const E1 = mk('earth'), s0 = dealt(E1, fight(E1, { el: EL0 }), 'cast', ['e_roots', false]), s = fight(E1, { el: EL0 }); s.dots = { burn: { d: 5, n: 3 } }
  near(dealt(E1, s, 'cast', ['e_roots', false]), s0 * (1 + ELEM.spores), 'комбо «взрыв спор»'); ok(!s.dots.burn && s.log.some(x => x.includes('Комбо: взрыв спор')), 'горение снято')
  const F = mk(), m0 = dealt(F, fight(F, { el: EL0 }), 'cast', ['fireball', false]), m = fight(F, { el: EL0 }); m.frozen = 1; F.mp = E.maxMp(F)
  near(dealt(F, m, 'cast', ['fireball', false]), m0 * (1 + ELEM.melt), 'огонь по замороженному: таяние'); ok(m.frozen === 0 && m.st.wet > 0 && m.log.some(x => x.includes('Комбо: таяние')), 'таяние: враг мокрый') }

/* статусы героя */
{ const S = mk(), f = fight(S, { el: EL0, atk: [5, 5], st: ['burn', 1, 3] }); run(S, 'attack', [], () => 0.5)
  ok(f.hs && f.hs.burn && f.hs.burn.n === 3 && heroStatuses(f).some(x => x.e === '🔥'), 'монстр поджигает героя'); const h0 = S.hp; f.mon.atk = [0, 0]; f.mon.st = null; run(S, 'attack', [], () => 0.5); ok(S.hp < h0 && f.hs.burn.n === 2, 'горение бьёт героя каждый ход')
  const T = mk(), t = fight(T, { el: EL0, st: ['shock', 1, 1] }); t.mon.atk = [3, 3]; run(T, 'attack', [], () => 0.5); ok(t.hs.shock === 1, 'шок героя наложен')
  const c = t.mon.cur; t.mon.atk = [0, 0]; t.mon.st = null; run(T, 'attack', [], () => 0.5); ok(t.mon.cur === c && !t.hs.shock && t.log.some(x => x.includes('оглушены')), 'оглушённый герой пропускает ход')
  const Z = mk(), z = fight(Z, { el: EL0 }); z.hs = { burn: { d: 3, n: 3 }, poison: { d: 2, n: 2, k: 1 } }; Z.inv.heal = 1; run(Z, 'item', ['heal']); ok(!z.hs.burn && !z.hs.poison, 'лечебное зелье снимает статусы')
  const Q = mk(), q = fight(Q, { el: EL0 }); q.hs = { freeze: 2 }; const slow = dealt(Q, q, 'attack'); const Q2 = mk(), full = dealt(Q2, fight(Q2, { el: EL0 }), 'attack'); ok(slow < full, 'заморозка героя режет его урон') }

/* автобой, охота, босс, башня, зимний двор без ошибок */
{ const S = mk('fire'); let done = 0
  for (const z of [...Object.keys(ZONES), 'winter']) for (let i = 0; i < 6; i++) { S.hp = E.maxHp(S); S.mp = E.maxMp(S); S.energy = 900; S.fight = null; const r = run(S, 'quickHunt', [z], Math.random); if (S.fight && S.fight.over) done++ }
  ok(done >= 30, 'quickHunt по всем зонам и зимнему двору заканчивается (' + done + ')')
  const A = mk('air'), B = mk('water'); for (const X of [A, B]) { X.fight = null; run(X, 'quickHunt', ['forest'], Math.random) } ok(A.fight.over && B.fight.over, 'автобой за воздух и воду')
  const L = mk(); run(L, 'towerStart', [1]); let fl = 0; for (let i = 0; i < 15 && L.tower.run; i++) { L.hp = E.maxHp(L); L.mp = E.maxMp(L); run(L, 'towerFight', [], Math.random); const f = L.fight; if (!f) break; for (let j = 0; j < 30 && !f.over; j++) run(L, 'cast', ['fireball', false], Math.random) ; fl++; if (L.fight && L.fight.over && L.tower.run && L.tower.run.pick) break }
  ok(fl >= 1, 'бои башни идут со стихиями без ошибок')
  const W = mk(); const bs = bossStats('lich', 20); fight(W, { ...bs, cur: bs.hp, bt: 0, armor: 0, mirror: 0, mirP: 0, chg: 0, enr: 0, reborn: 0, warn: '' }); for (let i = 0; i < 40 && !W.fight.over; i++) { W.mp = E.maxMp(W); W.hp = E.maxHp(W); run(W, 'cast', ['fireball', false], Math.random) } ok(true, 'бой с боссом проходит') }

/* настройки через tuning */
{ const wolf = ZONES.forest.mons[0]; ok(wolf.el.fire === 30, 'по умолчанию слабость 30'); T.applyTuning({ 'monsters.wolf.el.fire': 50, 'elem.wetShock': 2 }); ok(wolf.el.fire === 50 && ELEM.wetShock === 2, 'tuning меняет стихии и комбо')
  T.resetTuning(); ok(wolf.el.fire === 30 && ELEM.wetShock === 1.5, 'сброс возвращает прежние значения') }
console.log('elements: все проверки пройдены (' + n + ')')
