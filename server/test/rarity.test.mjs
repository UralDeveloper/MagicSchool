// Тест качества и редкости снаряжения (движок без сервера). Запуск: node server/test/rarity.test.mjs
import assert from 'node:assert/strict'
import * as E from '../../src/engine/engine.js'
import { EQUIP, QR, QUAL, MODP, gearStats, gearValue, reforgeCost, enchantCost, rollQuality, newGearInst } from '../../src/data.js'
import { applyTuning, resetTuning } from '../../src/tuning.js'
import { ACTION_FEATURE } from '../../src/features.js'

let n = 0; const ok = (c, m) => { assert.ok(c, m); console.log('ok', ++n, m) }
const T0 = Date.UTC(2026, 11, 22, 12)
const mk = (over = {}) => { const S = E.newState('Тест', 'fire', T0); S.lvl = 20; S.gold = 1e6; S.inv = { ...S.inv, crystal: 99, dust: 99, hide: 99, wood: 99, ore: 99 }; Object.assign(S, over); S.hp = E.maxHp(S); S.mp = E.maxMp(S); return S }
const run = (S, name, args = [], rng = () => 0.5) => E.act(S, { lots: [] }, name, args, { now: T0, rng, me: 1, players: () => null, touch() {} })
const seq = (...v) => { let i = 0; return () => v[i++ % v.length] }
const lcg = (seed = 7) => () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296

/* миграция: старые вещи без редкости — обычные, без потерь */
{ const raw = { name: 'Старик', fac: 'fire', gear: [{ id: 'staff_oak', up: 2 }, { id: 'ring_ore', up: 0 }, { id: 'нет', up: 1 }], equip: { weapon: { id: 'staff_fang', up: 1 }, robe: null, amulet: null, ring: null } }
  const S = E.migrate(raw, T0)
  ok(S.gear.length === 2 && S.gear[0].up === 2 && !S.gear[0].q && !S.gear[0].m, 'старые вещи остались, поля редкости нет')
  ok(JSON.stringify(gearStats(S.gear[0])) === JSON.stringify({ sp: Math.round(6 * 1 * 1.24) }), 'статы старой вещи как раньше')
  ok(gearValue({ id: 'staff_oak', up: 0 }) === gearValue({ id: 'staff_oak', up: 0, q: 0 }), 'цена обычной как раньше')
  ok(S.equip.weapon.id === 'staff_fang' && E.gearTotals(S).sp === gearStats(S.equip.weapon).sp && E.gearTotals(S).crit === gearStats(S.equip.weapon).crit, 'gearTotals надетой старой вещи')
  const bad = E.migrate({ name: 'x', gear: [{ id: 'staff_oak', up: 0, q: 9, m: [['sp', 3], ['sp', 4], ['xx', 2], ['hp', -1], ['crit', 2.5], ['hp', 5]] }] }, T0)
  ok(bad.gear[0].q === 4 && JSON.stringify(bad.gear[0].m) === JSON.stringify([['sp', 3], ['hp', 5]]), 'мусорные моды чистятся, редкость ограничивается')
  const again = E.migrate(JSON.parse(JSON.stringify(bad)), T0); ok(JSON.stringify(again.gear) === JSON.stringify(bad.gear), 'повторная миграция идемпотентна')
  ok(E.migrate({ name: 'x' }, T0).gear.length === 0, 'пустая сумка не ломается') }

/* шансы и моды */
{ const cnt = [0, 0, 0, 0, 0], r = lcg(); for (let i = 0; i < 20000; i++) cnt[rollQuality(r, 'craft', 1)]++
  ok(cnt[0] > cnt[1] && cnt[1] > cnt[2] && cnt[2] > cnt[3] && cnt[3] > cnt[4] && cnt[4] > 0, 'крафт: убывающие шансы редкости')
  const hi = [0, 0, 0, 0, 0], r2 = lcg(3); for (let i = 0; i < 20000; i++) hi[rollQuality(r2, 'craft', 30)]++
  ok(hi[3] + hi[4] > (cnt[3] + cnt[4]) * 1.3, 'мастерство повышает шанс высокой редкости')
  for (const src of ['boss', 'arena', 'tower', 'clicker', 'event']) { const r3 = lcg(5); let low = 0; for (let i = 0; i < 3000; i++) if (rollQuality(r3, src) < 2) low++; ok(low === 0, src + ': минимум редкое') }
  const rb = lcg(9); let b = 0, d = 0; for (let i = 0; i < 6000; i++) { if (rollQuality(rb, 'boss') >= 3) b++; if (rollQuality(rb, 'drop') >= 3) d++ }
  ok(b > d * 3, 'боссы дают лучше обычного дропа')
  const r4 = lcg(11)
  for (let i = 0; i < 300; i++) { const inst = newGearInst(r4, 'staff_star', 'craft', 5), q = inst.q || 0, m = inst.m || []
    assert.equal(m.length, QR.mods[q]); assert.equal(new Set(m.map(x => x[0])).size, m.length); for (const [k, v] of m) { assert.ok(k in MODP && Number.isInteger(v) && v >= 1) } }
  ok(true, 'число модов соответствует редкости, ключи уникальны')
  const mLow = newGearInst(() => 0.5, 'staff_oak', 'craft'), mHigh = newGearInst(() => 0.99, 'staff_star', 'boss')
  ok(!mLow.q && !mLow.m, 'rng 0.5 на крафте — обычная без модов')
  ok(mHigh.q === 4 && mHigh.m.length === 4, 'самое редкое — 4 мода')
  const v1 = newGearInst(seq(0.99, 0, 0, 0), 'staff_oak', 'boss'), v2 = newGearInst(seq(0.99, 0, 0, 0), 'staff_star', 'boss')
  ok(v1.m[0][0] === v2.m[0][0] && v2.m[0][1] > v1.m[0][1], 'значения модов растут с уровнем предмета') }

/* крафт кладёт предмет с качеством */
{ const S = mk(); run(S, 'craftGear', ['staff_oak'], () => 0.999)
  ok(S.gear.length === 1 && S.gear[0].q === 4 && S.gear[0].m.length === 4, 'craftGear: легендарный экземпляр с модами')
  const S2 = mk(); run(S2, 'craftGear', ['staff_oak'], () => 0.5); ok(!S2.gear[0].q && S2.stats.gcrafted === 1, 'craftGear: обычный без изменений') }

/* gearTotals с модами и улучшение */
{ const S = mk(); S.equip.weapon = { id: 'staff_oak', up: 0, q: 2, m: [['sp', 4], ['crit', 3], ['ed_fire', 7], ['er_ice', 5]] }
  const t = E.gearTotals(S); ok(t.sp === 6 + 4 && t.crit === 3 && t.ed_fire === 7 && t.er_ice === 5, 'gearTotals считает моды и новые статы')
  const ui = mk(); ui.inv.wood = 99; ui.gear.push({ id: 'staff_oak', up: 0, q: 1, m: [['hp', 10]] }); run(ui, 'upgradeGear', [0])
  ok(ui.gear[0].up === 1 && ui.gear[0].m[0][1] === 10 && gearStats(ui.gear[0]).hp === 11 && gearStats(ui.gear[0]).sp === 7, 'upgradeGear сохраняет моды и усиливает их') }

/* перековка */
{ const S = mk(); S.gear.push({ id: 'staff_fang', up: 1, q: 3, m: [['sp', 5], ['hp', 9], ['crit', 2]] })
  const g0 = S.gold, c0 = S.inv.crystal, c = reforgeCost(S.gear[0], true)
  run(S, 'reforgeGear', [0, 1], lcg(21))
  const g = S.gear[0]; ok(g.m.length === 3 && g.m[0][0] === 'hp' && g.m[0][1] === 9 && g.q === 3 && g.up === 1, 'перековка: закреплённый мод остался, число модов то же')
  ok(new Set(g.m.map(x => x[0])).size === 3 && JSON.stringify(g.m.slice(1)) !== JSON.stringify([['sp', 5], ['crit', 2]]), 'перековка: остальные моды перекатаны, без дублей')
  ok(g0 - S.gold === c.gold && c0 - S.inv.crystal === c.mat.crystal && c.gold > reforgeCost(S.gear[0], false).gold, 'перековка списывает золото и материал, закрепление дороже')
  const gl = S.gold; run(S, 'reforgeGear', [0, 9]); ok(S.gold === gl, 'неверный номер закреплённого мода отклонён')
  const S2 = mk(); S2.gear.push({ id: 'staff_oak', up: 0 }); const r = run(S2, 'reforgeGear', [0]); ok(S2.gold === 1e6 && !S2.gear[0].m, 'обычную без модов не перековать')
  const S3 = mk({ gold: 0 }); S3.gear.push({ id: 'staff_fang', up: 0, q: 1, m: [['sp', 2]] }); run(S3, 'reforgeGear', [0]); ok(S3.gear[0].m[0][1] === 2, 'без золота не перековать')
  const S4 = mk(); S4.equip.weapon = { id: 'staff_fang', up: 0, q: 1, m: [['sp', 2]] }; run(S4, 'reforgeGear', ['weapon']); ok(S4.gold < 1e6 && S4.equip.weapon.m.length === 1, 'перековка надетого по слоту') }

/* зачарование */
{ const S = mk(); S.gear.push({ id: 'staff_fang', up: 0, q: 1, m: [['sp', 2]] })
  run(S, 'enchantGear', [0], lcg(4)); ok(S.gear[0].m.length === 2 && S.gear[0].m[0][1] === 2, 'зачарование добавляет мод')
  const gl = S.gold; run(S, 'enchantGear', [0]); ok(S.gear[0].m.length === 2 && S.gold === gl, 'сверх предела по редкости нельзя')
  const S2 = mk(); S2.gear.push({ id: 'staff_oak', up: 0 }); run(S2, 'enchantGear', [0], lcg(2)); ok(S2.gear[0].m.length === 1 && !S2.gear[0].q, 'обычную можно зачаровать на 1 мод')
  const S3 = mk(); S3.gear.push({ id: 'staff_oak', up: 0, q: 4, m: [['sp', 1], ['hp', 1], ['mp', 1], ['def', 1]] }); run(S3, 'enchantGear', [0], lcg(2)); ok(S3.gear[0].m.length === 5, 'легендарную до 5 модов')
  ok(enchantCost(S3.gear[0]).gold > enchantCost({ id: 'staff_oak', up: 0 }).gold, 'цена зачарования растёт с числом модов') }

/* продажа */
{ const base = gearValue({ id: 'ring_ore', up: 0 }), v = [1, 2, 3, 4].map(q => gearValue({ id: 'ring_ore', up: 0, q, m: [['sp', 1]] }))
  ok(v[0] > base && v[1] > v[0] && v[2] > v[1] && v[3] > v[2], 'цена растёт с редкостью')
  const S = mk({ gold: 0 }); S.gear.push({ id: 'ring_ore', up: 0, q: 3, m: [['sp', 1]] }); run(S, 'sellGear', [0]); ok(S.gold === v[2] && !S.gear.length, 'sellGear платит с учётом редкости') }

/* бой: моды влияют */
{ const S = mk(); S.equip.ring = { id: 'ring_fang', up: 0, q: 1, m: [['ed_fire', 50]] }; ok(E.gearTotals(S).ed_fire === 50, 'стихийный урон в итогах')
  const S1 = mk(); S1.equip.ring = { id: 'ring_fang', up: 0, q: 1, m: [['hp', 10]] }; ok(E.maxHp(S1) === E.maxHp(mk()) + 10, 'моды hp входят в максимум здоровья') }

/* tuning и функция */
ok(ACTION_FEATURE.reforgeGear === 'gear' && ACTION_FEATURE.enchantGear === 'gear', 'действия привязаны к функции gear')
{ applyTuning({ 'rarity.mods.1': 2, 'rarity.w.craft.0': 0 })
  ok(QR.mods[1] === 2 && QR.w.craft[0] === 0, 'tuning меняет моды и шансы')
  const r = newGearInst(() => 0.3, 'staff_oak', 'craft'); ok(r.q > 0, 'без веса обычной качество всегда выше')
  resetTuning(); ok(QR.mods[1] === 1 && QR.w.craft[0] === 60, 'сброс tuning возвращает значения') }
ok(QUAL.length === 5 && QR.price.length === 5 && QR.mods.length === 5, 'пять ступеней качества')
console.log('rarity: все проверки пройдены (' + n + ')')
