// Снимок ключевых действий школы/прогрессии на фиксированном rng (для сравнения «до/после»). node server/test/golden-school.mjs
import * as E from '../../src/engine/engine.js'
const T0 = Date.UTC(2026, 11, 20, 12)
let seed = 12345
const rng = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296 }
const W = { lots: [] }
const ctx = t => ({ now: t, rng, me: 1, players: () => null, touch() {}, mail() {} })
const out = []
for (const fac of ['fire', 'water', 'earth', 'air']) {
  seed = 777
  const S = E.newState('Тест', fac, T0); let t = T0
  E.act(S, W, 'create', ['Тест', fac], ctx(t)); const rec = (tag, r) => out.push({ fac, tag, r })
  rec('new', JSON.stringify(S, (k, v) => (k === 'q' && v && v.dp) || (k === 'dg' && v && 'run' in v) || k === 'tal' || k === 'tower' || k === 'pets' || k === 'prof' || k === 'enc' || k === 'ac' || k === 'sub' || k === 'pass' || k === 'cos' || k === 'back' || k === 'tf' || k === 'nameN' || k === 'ev' || k === 'ads' ? undefined : v))
  S.gold = 1e6; S.gems = 100
  for (let i = 0; i < 160; i++) {
    t += 5 * 36e5 + 1000 * (i % 7)
    S.energy = 500
    const k = ['spell', 'potion', 'herb'][i % 3], ty = ['lec', 'prac', 'exam'][i % 3 === 0 ? (i % 9 === 0 ? 2 : 1) : 0]
    const r = E.act(S, W, 'lesson', [k, ty], ctx(t)); E.act(S, W, 'lesson', [k, 'lec'], ctx(t))
    if (i % 4 === 0) { E.act(S, W, 'daily', [], ctx(t)); E.act(S, W, 'buyEnergy', [], ctx(t)); E.act(S, W, 'gemsToGold', [5], ctx(t)); E.act(S, W, 'reroll', [], ctx(t)) }
    if (i % 5 === 0) { E.regenAll(S, t); E.tickOrders(S, t, rng); const o = S.orders[0]; if (o) { S.inv[o.id] = 9; E.act(S, W, 'deliver', [0], ctx(t)) } }
    if (i % 6 === 0) { E.act(S, W, 'plant', [0, 'moon'], ctx(t)); E.act(S, W, 'harvest', [0], ctx(t + 1e9)); E.act(S, W, 'buyPlot', [], ctx(t)) }
    if (i % 20 === 0) rec('step' + i, JSON.stringify({ lvl: S.lvl, xp: S.xp, sk: S.sk, gold: S.gold, gems: S.gems, energy: S.energy, hp: S.hp, mp: S.mp, att: S.att, lcd: S.lcd, rep: S.rep, streak: S.streak, orders: S.orders, plots: S.plots.length, title: E.title(S), mx: [E.maxEn(S), E.maxHp(S), E.maxMp(S), E.regenMs(S), E.gearCap(S)], guide: S.guide.done }))
  }
  for (const lv of [1, 2, 3, 4, 5, 10, 31, 100]) { S.lvl = lv; out.push({ fac, lv, a: [E.maxEn(S), E.maxHp(S), E.maxMp(S), E.title(S)] }) }
  S.energy = 1; S.hp = 1; S.mp = 1; S.et = S.ht = S.mt = t; E.regenAll(S, t + 1234567); out.push({ fac, regen: [S.energy, S.hp, S.mp, S.et - t, S.ht - t, S.mt - t] })
}
console.log(JSON.stringify(out))
