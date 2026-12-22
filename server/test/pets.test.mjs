// Тест фамильяров и питомцев (движок без сервера). Запуск: node server/test/pets.test.mjs
import assert from 'node:assert/strict'
import * as E from '../../src/engine/engine.js'
import { PT, PETS, PET_SHOP, petStat, eggMs } from '../../src/data.js'
import { ACTION_FEATURE } from '../../src/features.js'
import * as T from '../../src/tuning.js'

let n = 0; const ok = (c, m) => { assert.ok(c, m); console.log('ok', ++n, m) }
const T0 = Date.UTC(2026, 11, 22, 12), H = 36e5
const mk = (over = {}) => { const S = E.newState('Тест', 'fire', T0); S.lvl = 20; S.energy = 900; S.gems = 1000; S.gold = 1e6; Object.assign(S, over); S.hp = E.maxHp(S); S.mp = E.maxMp(S); return S }
const run = (S, name, args = [], t = T0, rng = () => 0.5, extra = {}) => E.act(S, { lots: [] }, name, args, { now: t, rng, me: 1, players: () => null, touch() {}, ...extra })
const win = (S, t = T0, rng = () => 0.5) => { S.fight.mon.cur = 1; S.fight.mon.atk = [0, 0]; return run(S, 'attack', [], t, rng) }
const give = (S, id) => { const p = { u: S.pets.n++, s: id, lv: 1, xp: 0 }; S.pets.own.push(p); return p }

ok(['petStart', 'petHatch', 'petSpeed', 'petFeed', 'petActive', 'petBuyEgg', 'petBuySlot', 'petBreed'].every(a => ACTION_FEATURE[a] === 'pets'), 'действия привязаны к функции pets')
ok(Object.keys(PETS).length >= 10 && [0, 1, 2, 3, 4].every(r => Object.values(PETS).some(p => p.r === r)) && ['fire', 'ice', 'lightning', 'nature', 'light'].every(e => Object.values(PETS).some(p => p.el === e)), 'каталог: все редкости и стихии')

/* дроп яйца */
{ const S = mk(); run(S, 'hunt', ['forest']); const z = S.fight.zone; win(S, T0, () => 0)
  ok(S.pets.eggs.length === 1 && S.fight.loot.egg === 0, 'охота: яйцо падает при удаче (редкость по весам)')
  const B = mk(); B.fight = null; run(B, 'fightBoss'); win(B, T0, () => 0); ok(B.pets.eggs.length === 1 && B.fight.loot.egg >= 1, 'босс: яйцо не ниже необычного')
  const N = mk(); run(N, 'hunt', ['forest']); win(N, T0, () => 0.99); ok(N.pets.eggs.length === 0, 'без удачи яйца нет')
  const L = mk({ lvl: 3 }); run(L, 'hunt', ['forest']); win(L, T0, () => 0); ok(L.pets.eggs.length === 0, 'до открытия питомцев яйца не падают')
  const O = mk(); run(O, 'hunt', ['forest']); O.pets.eggs = Array(PT.eggCap).fill({ r: 0, el: '' }); win(O, T0, () => 0); ok(O.pets.eggs.length === PT.eggCap, 'сумка яиц не переполняется')
}
{ const F = mk(); run(F, 'hunt', ['forest'], T0, () => 0.5, { pets: false }); F.fight.mon.cur = 1; F.fight.mon.atk = [0, 0]; run(F, 'attack', [], T0, () => 0, { pets: false }); ok(F.pets.eggs.length === 0, 'функция выключена — яйца не падают') }

/* инкубатор и вылупление */
{ const S = mk(); S.pets.eggs.push({ r: 2, el: 'ice' }, { r: 0, el: '' })
  run(S, 'petStart', [0], T0); ok(S.pets.inc.length === 1 && S.pets.inc[0].at === T0 + eggMs(2) && S.pets.eggs.length === 1, 'яйцо в инкубаторе, таймер по редкости')
  ok(!run(S, 'petStart', [0], T0).ok && S.pets.inc.length === 1, 'один слот инкубатора')
  ok(!run(S, 'petHatch', [0], T0 + 3 * H).ok && S.pets.own.length === 0, 'раньше срока не вылупляется')
  const g = S.gems; run(S, 'petSpeed', [0], T0 + 3 * H); ok(S.gems < g && S.pets.inc[0].at === T0 + 3 * H, 'ускорение за алмазы')
  run(S, 'petHatch', [0], T0 + 3 * H); const p = S.pets.own[0]; ok(p && PETS[p.s].r === 2 && PETS[p.s].el === 'ice' && p.lv === 1 && S.pets.act[0] === p.u && !S.pets.inc.length, 'вылупился питомец нужной редкости и стихии, стал активным')
  run(S, 'petBuySlot', ['inc']); ok(E.incSlots(S) === 2 && S.gems < g, 'слот инкубатора за алмазы')
  const R = mk(); R.pets.eggs.push({ r: 4, el: '' }); run(R, 'petStart', [0], T0); run(R, 'petHatch', [0], T0 + 8 * H); ok(R.pets.own.length === 1 && PETS[R.pets.own[0].s].r === 4, 'легендарное яйцо вылупляется за 8 ч') }

/* покупка яиц */
{ const S = mk(); const g = S.gems; run(S, 'petBuyEgg', ['egg_g1']); ok(S.pets.eggs.length === 1 && S.pets.eggs[0].r === 1 && g - S.gems >= PET_SHOP.egg_g1.gems - 20, 'яйцо за алмазы')
  S.tower.coins = 700; run(S, 'petBuyEgg', ['egg_t3']); ok(S.pets.eggs[1].r === 3 && S.tower.coins === 700 - PET_SHOP.egg_t3.tc, 'яйцо за монеты башни')
  S.tower.coins = 0; ok(!run(S, 'petBuyEgg', ['egg_t2']).ok, 'без монет не купить')
  for (let i = 0; i < 6; i++) run(S, 'petBuyEgg', ['egg_g0']); ok(S.pets.eggs.length === 2 + PT.shopDay - 2, 'суточный лимит покупок яиц') }

/* рост и кормление */
{ const S = mk(); const p = give(S, 'flame_fox'); S.pets.act = [p.u]
  run(S, 'hunt', ['forest']); const xp0 = S.fight.mon.xp; win(S, T0, () => 0.99)
  ok(p.xp === Math.max(1, Math.round(S.fight.loot.xp * PT.share)) || p.lv > 1, 'опыт от боя героя идёт активному питомцу')
  const q = give(S, 'moss_toad'); ok(q.xp === 0, 'неактивный не растёт')
  S.inv.star = 5; const l0 = p.lv; run(S, 'petFeed', [p.u, 'star', 5]); ok(p.lv > l0 && !S.inv.star, 'кормление травами даёт уровни')
  ok(!run(S, 'petFeed', [p.u, 'heal', 1]).ok && !run(S, 'petFeed', [999, 'moon', 1]).ok, 'корм только травы и материалы')
  const L = mk({ lvl: 6 }); const x = give(L, 'cinder_pup'); L.inv.dust = 99; run(L, 'petFeed', [x.u, 'dust', 40]); ok(x.lv <= 6 && x.lv === 6, 'уровень питомца не выше уровня героя'); ok(!run(L, 'petFeed', [x.u, 'dust', 1]).ok, 'на пределе кормить нельзя') }

/* пассивы */
{ const S = mk(); const base = E.gearTotals(S), hp0 = E.maxHp(S), p = give(S, 'phoenix'); S.pets.act = [p.u]
  const t = E.gearTotals(S); ok(t.sp === base.sp + PETS.phoenix.p.sp && E.maxHp(S) === hp0 + PETS.phoenix.p.hp, 'пассив: сила и здоровье')
  p.lv = 11; ok(petStat('phoenix', 'sp', 11) > PETS.phoenix.p.sp && E.gearTotals(S).sp > t.sp, 'пассив растёт с уровнем')
  const pb = E.petBonus(S); ok(pb.gold === petStat('phoenix', 'gold', 11) && pb.xp > 0, 'бонусы золота и опыта')
  const A = mk(), B = mk(), q = give(B, 'phoenix'); B.pets.act = [q.u]; q.lv = 11
  run(A, 'hunt', ['forest']); run(B, 'hunt', ['forest']); const gA = A.gold, gB = B.gold; win(A); win(B); ok(B.gold - gB > A.gold - gA, 'золото с боя выше с питомцем')
  const S2 = mk(); const s = give(S2, 'ice_penguin'); S2.pets.act = [s.u]; ok(E.petBonus(S2).res === PETS.ice_penguin.p.res, 'стойкость к статусам')
  const n0 = give(S2, 'cinder_pup'); run(S2, 'petActive', [n0.u]); ok(S2.pets.act.length === 1 && S2.pets.act[0] === n0.u, 'активный заменяется при одном слоте')
  S2.lvl = PT.actLvl; run(S2, 'petActive', [s.u]); ok(S2.pets.act.length === 2, 'со 25 уровня два активных') }

/* умение в бою */
{ const S = mk(); const p = give(S, 'ash_drake'); S.pets.act = [p.u]; p.lv = 5
  run(S, 'hunt', ['forest']); const f = S.fight; f.mon.hp = f.mon.cur = 9999; f.mon.atk = [0, 0]; f.mon.el = {}
  for (let i = 0; i < 2; i++) run(S, 'attack', [], T0, () => 0.99); const c2 = f.mon.cur
  const c0 = c2
  ok(!f.log.some(l => l.includes('Пепельный')), 'до срока умение молчит')
  run(S, 'attack', [], T0, () => 0.99); ok(f.log.some(l => l.includes('Пепельный дракончик атакует')) && f.mon.cur < c2, 'умение срабатывает на 3-м ходу')
  const H = mk(); const h = give(H, 'lumi_moth'); H.pets.act = [h.u]; run(H, 'hunt', ['forest']); H.fight.mon.hp = H.fight.mon.cur = 9999; H.fight.mon.atk = [0, 0]; H.hp = 10
  for (let i = 0; i < 4; i++) run(H, 'attack', [], T0, () => 0.99); ok(H.hp > 10, 'лечащее умение')
  const W = mk(); const w = give(W, 'ice_penguin'); W.pets.act = [w.u]; run(W, 'hunt', ['forest']); W.fight.mon.hp = W.fight.mon.cur = 9999; W.fight.mon.atk = [0, 0]
  for (let i = 0; i < 4; i++) run(W, 'attack', [], T0, () => 0.99); ok(W.fight.shield > 0, 'щит питомца')
  const Z = mk(); const z = give(Z, 'snow_wolf'); Z.pets.act = [z.u]; run(Z, 'hunt', ['forest']); Z.fight.mon.hp = Z.fight.mon.cur = 9999; Z.fight.mon.atk = [0, 0]; Z.fight.mon.mech = []
  for (let i = 0; i < 3; i++) run(Z, 'attack', [], T0, () => 0.99); ok(Z.fight.frozen > 0 || Z.fight.log.some(l => l.includes('заморож') || l.includes('скован')), 'заморозка')
  const Q = mk(); const qq = give(Q, 'phoenix'); Q.pets.act = [qq.u]; const r = run(Q, 'quickHunt', ['forest'], T0, Math.random); ok(r.ok && Q.fight.over, 'автобой учитывает питомца без ошибок')
  const B = mk(); const bb = give(B, 'thunder_wyrm'); B.pets.act = [bb.u]; run(B, 'fightBoss'); ok(B.fight && B.fight.boss && (run(B, 'attack').ok), 'босс с питомцем') }

/* скрещивание */
{ const S = mk(); const a = give(S, 'cinder_pup'), b = give(S, 'ice_penguin'); a.lv = b.lv = 10; S.pets.act = [a.u]
  const g = S.gold; run(S, 'petBreed', [a.u, b.u], T0, () => 0.99)
  ok(S.pets.own.length === 0 && S.pets.act.length === 0 && S.pets.eggs.length === 1 && S.pets.eggs[0].r === 0 && S.gold < g, 'родители расходуются, яйцо без повышения при неудаче')
  const U = mk(); const c = give(U, 'flame_fox'), d = give(U, 'storm_owl'); c.lv = d.lv = 10; run(U, 'petBreed', [c.u, d.u], T0, () => 0); ok(U.pets.eggs[0].r === 3 && U.pets.eggs[0].el === 'fire', 'шанс повышения редкости и наследование стихии')
  const V = mk(); const e = give(V, 'phoenix'), h = give(V, 'phoenix'); e.lv = h.lv = 10; run(V, 'petBreed', [e.u, h.u], T0, () => 0); ok(V.pets.eggs[0].r === 4, 'выше легендарного не поднимается')
  const X = mk(); const k = give(X, 'cinder_pup'), l = give(X, 'cinder_pup'); ok(!run(X, 'petBreed', [k.u, l.u]).ok && X.pets.own.length === 2, 'нужен 10 уровень родителей'); ok(!run(X, 'petBreed', [k.u, k.u]).ok, 'нельзя с самим собой')
  const Y = mk({ gold: 5 }); const m = give(Y, 'cinder_pup'), o = give(Y, 'cinder_pup'); m.lv = o.lv = 10; ok(!run(Y, 'petBreed', [m.u, o.u]).ok && Y.pets.own.length === 2, 'без золота нельзя') }

/* миграция и очистка */
{ const raw = JSON.parse(JSON.stringify(mk())); delete raw.pets
  const S = E.migrate(raw, T0); ok(S.pets && Array.isArray(S.pets.own) && S.pets.eggs.length === 0 && S.pets.n === 1, 'старое сохранение получает пустые данные питомцев')
  const bad = JSON.parse(JSON.stringify(mk())); bad.pets = { own: [{ u: 1, s: 'nope', lv: 5 }, { u: 2, s: 'phoenix', lv: 999, xp: 1e9 }, { u: 2, s: 'phoenix', lv: 1 }], act: [1, 2, 2, 7], eggs: [{ r: 9 }, { r: 2, el: '<x>' }, null], inc: [{ r: 1, at: 'x' }], is: 99, as: -4, n: 0 }
  const C = E.migrate(bad, T0); ok(C.pets.own.length === 1 && C.pets.own[0].lv === PT.maxLv && C.pets.act.length === 1 && C.pets.eggs.length === 1 && C.pets.eggs[0].el === '' && C.pets.inc.length === 0 && C.pets.is === PT.incMax - PT.inc && C.pets.as === 0 && C.pets.n > 2, 'мусор в сохранении очищается')
  const P = E.migrate(JSON.parse(JSON.stringify(mk())), T0); P.pets.eggs.push({ r: 1, el: '' }); run(P, 'petStart', [0], T0); const Z = E.migrate(JSON.parse(JSON.stringify(P)), T0 + H); ok(Z.pets.inc.length === 1 && Z.pets.inc[0].at === P.pets.inc[0].at, 'инкубатор переживает сохранение') }

/* tuning */
{ T.applyTuning({ 'pets.phoenix.p.sp': 20, 'pets.hatchH.0': 1 }); ok(PETS.phoenix.p.sp === 20 && eggMs(0) === H, 'tuning меняет питомцев и время'); T.resetTuning(); ok(PETS.phoenix.p.sp === 9 && eggMs(0) === 2 * H, 'сброс возвращает значения') }
console.log('pets: все проверки пройдены (' + n + ')')
