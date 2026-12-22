// Тест Башни (движок без сервера). Запуск: node server/test/tower.test.mjs
import assert from 'node:assert/strict'
import * as E from '../../src/engine/engine.js'
import { TW, EQUIP, TOWER_SHOP, weekOf, COS_TITLES } from '../../src/data.js'
import { towerMonster, startMax, modFx, MODS, milestone } from '../../src/tower.js'
import { ACTION_FEATURE } from '../../src/features.js'

let n = 0; const ok = (c, m) => { assert.ok(c, m); console.log('ok', ++n, m) }
const T0 = Date.UTC(2026, 11, 22, 12), DAY = 864e5
const mk = (over = {}) => { const S = E.newState('Тест', 'fire', T0); S.lvl = 20; S.energy = 900; Object.assign(S, over); S.hp = E.maxHp(S); S.mp = E.maxMp(S); return S }
const run = (S, name, args = [], t = T0, rng = () => 0.5, extra = {}) => E.act(S, { lots: [] }, name, args, { now: t, rng, me: 1, players: () => null, touch() {}, ...extra })
// добить врага одним ударом (враг не бьёт в ответ)
const win = (S, t = T0) => { S.fight.mon.cur = 1; S.fight.mon.atk = [0, 0]; return run(S, 'attack', [], t, () => 0.99) }
const floorUp = (S, t = T0) => { run(S, 'towerFight', [], t); return win(S, t) }

/* данные и функции */
ok(Object.values(ACTION_FEATURE).includes('tower') && ['towerStart', 'towerFight', 'towerPick', 'towerLeave', 'towerBuy'].every(a => ACTION_FEATURE[a] === 'tower'), 'действия башни привязаны к функции tower')
{ const a = towerMonster(7), b = towerMonster(7); ok(JSON.stringify(a) === JSON.stringify(b), 'этаж детерминирован')
  ok(towerMonster(40).hp > towerMonster(20).hp && towerMonster(20).hp > towerMonster(5).hp && towerMonster(90).atk[0] > towerMonster(30).atk[0], 'здоровье и урон растут без предела')
  ok(towerMonster(10).boss && towerMonster(10).mech.length >= 2 && towerMonster(20).id !== towerMonster(10).id && !towerMonster(9).boss, 'каждый 10-й этаж — босс с механиками')
  let aff = 0, max = 0; for (let i = 1; i < 200; i++) { if (i % 10) { const m = towerMonster(i); aff += m.aff.length; max = Math.max(max, m.aff.length); assert.equal(m.mech.length, m.aff.length) } }
  ok(aff > 50 && max === 2 && towerMonster(2).aff.length <= 1, 'у врагов 0–2 аффикса')
  ok(startMax(0) === 1 && startMax(9) === 1 && startMax(10) === 1 && startMax(19) === 1 && startMax(20) === 11 && startMax(47) === 31, 'максимальный стартовый этаж по лучшему')
  ok(milestone(5).gems === 1 && milestone(10).gems === 3 && milestone(25).title && milestone(50).title && !milestone(7), 'вехи') }

/* старт забега */
{ const S = mk({ lvl: 9 }); run(S, 'towerStart', [1]); ok(!S.tower.run, 'ниже 10 уровня башня закрыта')
  const A = mk(); const e0 = A.energy
  ok(!run(A, 'towerStart', [2]).ok && !run(A, 'towerStart', [11]).ok && !A.tower.run, 'старт только с допустимого этажа')
  run(A, 'towerStart', [1], T0, undefined, { }); ok(A.tower.run && A.tower.run.floor === 1 && A.energy === e0 - TW.energy && A.tower.runsToday === 1, 'забег: энергия и счётчик')
  ok(!run(A, 'towerStart', [1]).ok, 'второй забег поверх нельзя')
}

/* бой этажа, награды, восстановление */
{ const S = mk(); run(S, 'towerStart', [1]); const g0 = S.gold
  run(S, 'towerFight'); ok(S.fight && S.fight.tw && S.fight.tw.floor === 1 && S.fight.mon.tw && S.fight.mon.hp === towerMonster(1).hp, 'бой первого этажа')
  ok(!run(S, 'flee').ok && S.fight && !S.fight.over, 'из башни не сбежать')
  S.hp = Math.round(E.maxHp(S) * 0.5); const h = S.hp
  win(S)
  ok(S.fight.over === 'win' && S.tower.run.floor === 2 && S.tower.best === 1 && S.tower.wbest === 1 && S.gold > g0 && S.fight.loot.tc >= 1, 'победа: этаж 2, лучший 1, золото и монеты')
  ok(S.hp === Math.min(E.maxHp(S), h + Math.round(E.maxHp(S) * TW.heal)) && S.tower.run.pc === S.fight.loot.tc && S.tower.coins === 0, 'между этажами +20% здоровья, монеты копятся до чекпоинта')
  ok(!run(S, 'use', ['hp_big']).ok || !S.inv.hp_big, 'лечение зельем вне боя в забеге закрыто')
  const t1 = S.hp; for (let k = 0; k < 4; k++) { run(S, 'towerFight'); win(S) }
  ok(S.tower.run.floor === 6 || S.tower.run.choice, 'идём вверх по этажам'); }

/* выбор благословения каждые 5 этажей, боевое действие */
{ const S = mk(); run(S, 'towerStart', [1]); for (let k = 0; k < 5; k++) { run(S, 'towerFight'); win(S) }
  const R = S.tower.run; ok(R.floor === 6 && R.choice && R.choice.length === 3 && new Set(R.choice).size === 3, 'после 5 этажа — выбор 1 из 3')
  ok(!run(S, 'towerFight').ok && S.fight.over, 'пока не выбрано, бой нельзя начать')
  ok(!run(S, 'towerPick', ['m_nope']).ok, 'неверное благословение отклонено')
  const id = R.choice[0]; run(S, 'towerPick', [id]); ok(R.mods.length === 1 && R.mods[0] === id && !R.choice && !S.fight, 'благословение выбрано и закрыло окно боя')
  R.mods = ['m_glass']; run(S, 'towerFight'); ok(S.fight.tw.dmg === 1.3 && Math.abs(S.fight.tw.inc - 1.25) < 1e-9, 'модификаторы применены к бою')
  const f = S.fight; f.mon.cur = f.mon.hp = 1000; f.mon.armor = 0; f.mon.mech = []; f.mon.atk = [0, 0]
  const before = f.mon.cur; run(S, 'attack', [], T0, () => 0.99); const base = before - f.mon.cur
  ok(base >= Math.round(4 * 1.3) - 1, 'урон героя учитывает благословение')
  const fx = modFx(['m_fury', 'm_eye', 'm_ward']); ok(fx.dmg === 15 && fx.crit === 12 && fx.ehp === 20 && fx.shield === 20, 'суммарное действие благословений')
  const P = mk(); run(P, 'towerStart', [1]); P.tower.run.choice = ['m_spring', 'm_bag', 'm_well']; P.tower.run.floor = 6; P.hp = 5; run(P, 'towerPick', ['m_spring']); ok(P.hp > 5 + E.maxHp(P) * 0.2, 'родник восстанавливает здоровье')
  ok(Object.keys(MODS).every(k => MODS[k].n && MODS[k].d), 'у благословений есть названия и описания') }

/* аффиксы работают в бою */
{ const S = mk(); run(S, 'towerStart', [1]); S.tower.run.floor = 3
  let id = 0; for (let i = 3; i < 200; i++) if (i % 10 && towerMonster(i).aff.includes('armor')) { id = i; break }
  S.tower.run.floor = id; run(S, 'towerFight'); const m = S.fight.mon; ok(m.mech.some(x => x.t === 'armor') && m.aff.includes('armor') && /🛡️/.test(m.n), 'аффикс брони у врага')
  m.mech = [{ t: 'armor', every: 1, v: 30 }]; m.cur = m.hp = 1e5; m.atk = [0, 0]; run(S, 'attack', [], T0, () => 0.99); ok(m.armor === 30 || m.cur < m.hp, 'барьер ставится как у боссов') }

/* босс, чекпоинт и вехи */
{ const S = mk(); S.hp = S.hp; run(S, 'towerStart', [1]); const g0 = S.gems
  for (let k = 1; k <= 9; k++) { run(S, 'towerFight'); win(S); if (S.tower.run.choice) run(S, 'towerPick', [S.tower.run.choice[0]]) }
  const pc = S.tower.run.pc; ok(S.tower.coins === 0 && pc > 0 && S.tower.best === 9, '9 этажей: монеты ещё не зачислены')
  run(S, 'towerFight'); ok(S.fight.boss && S.fight.tw.floor === 10 && S.fight.mon.mech.length >= 2, 'этаж 10 — босс башни')
  win(S); ok(S.fight.over === 'win' && S.tower.best === 10 && S.tower.coins === pc + S.fight.loot.tc && S.tower.run.pc === 0 && S.fight.loot.bank === pc + S.fight.loot.tc, 'чекпоинт: монеты зачислены на босса')
  ok(S.gems >= g0 + 4 && S.fight.loot.ms === 10, 'веха 5 и 10: алмазы')
  const gems = S.gems; run(S, 'towerLeave'); ok(!S.tower.run && !S.fight, 'выход из забега')
  run(S, 'towerStart', [1]); ok(S.tower.run.floor === 1 && !run(S, 'towerStart', [11]).ok, 'после 10 этажа старт доступен только с 1 (по формуле)')
  S.tower.run = null; S.tower.best = 20; run(S, 'towerStart', [11]); ok(S.tower.run && S.tower.run.floor === 11, 'при лучшем 20 можно стартовать с 11')
  S.tower.run.exp = T0 + 1; S.tower.run.pc = 7; const c = S.tower.coins; run(S, 'closeFight', [], T0 + 2 * 36e5 * 25); ok(!S.tower.run && S.tower.coins === c + 7, 'простаивающий забег сгорает, монеты зачисляются')
  // повторное прохождение уже пройденных этажей наград вех не даёт
  const R = mk(); R.tower.best = 20; run(R, 'towerStart', [11]); const g1 = R.gems; run(R, 'towerFight'); win(R); ok(!R.fight.loot.gems && !R.fight.loot.ms && R.tower.best === 20 && R.tower.wbest === 11, 'старые этажи: вех нет, неделя считает этаж') }

/* веха 25 и титул */
{ const S = mk(); S.tower.best = 24; S.tower.run = { floor: 25, sf: 21, items: 0, mods: [], choice: null, pc: 0, started: T0, exp: T0 + DAY }
  S.hp = E.maxHp(S); run(S, 'towerFight'); const g0 = S.gems; win(S); ok(S.fight.loot.gems === 8 && S.gems >= g0 + 8 && S.titles.includes('twr_f25') && S.fight.loot.title === 'twr_f25' && S.tower.claimed.includes(25) && COS_TITLES.twr_f25, 'веха 25 этажей: алмазы и титул') }

/* смерть */
{ const S = mk(); run(S, 'towerStart', [1]); for (let k = 0; k < 3; k++) { run(S, 'towerFight'); win(S) }
  const pc = S.tower.run.pc, best = S.tower.best, coins = S.tower.coins; run(S, 'towerFight'); S.fight.mon.atk = [9999, 9999]; S.hp = 1
  run(S, 'attack', [], T0, () => 0.01)
  ok(S.fight.over === 'lose' && !S.tower.run && S.tower.best === best && S.tower.coins === coins + Math.floor(pc * TW.deathKeep) && S.hp === Math.ceil(E.maxHp(S) * 0.3), 'смерть: забег окончен, лучший этаж сохранён, часть монет выдана')
  ok(S.fight.loot.tc === Math.floor(pc * TW.deathKeep), 'итог боя показывает монеты') }

/* лимит забегов в сутки, неделя */
{ const S = mk(); for (let i = 0; i < TW.perDay; i++) { run(S, 'towerStart', [1]); ok(S.tower.run, 'забег ' + (i + 1)); run(S, 'towerLeave') }
  run(S, 'towerStart', [1]); ok(!S.tower.run && S.tower.runsToday === TW.perDay, 'лимит забегов в сутки')
  run(S, 'towerStart', [1], T0 + DAY); ok(S.tower.run && S.tower.runsToday === 1, 'новые сутки: лимит сброшен')
  const W = mk(); W.tower.best = 12; W.tower.wbest = 12; W.tower.week = weekOf(T0)
  run(W, 'closeFight', [], T0 + 3 * DAY); ok(W.tower.wbest === 12 || weekOf(T0 + 3 * DAY) !== weekOf(T0), 'в пределах недели результат сохраняется')
  run(W, 'closeFight', [], T0 + 8 * DAY); ok(W.tower.wbest === 0 && W.tower.best === 12 && W.tower.week === weekOf(T0 + 8 * DAY), 'новая неделя: рейтинг обнулён, лучший этаж остался') }

/* расходники в бою и магазин */
{ const S = mk(); run(S, 'towerStart', [1]); run(S, 'towerFight'); S.inv.hp_big = 20; S.fight.mon.atk = [0, 0]
  let used = 0; for (let i = 0; i < TW.items + 2; i++) if (run(S, 'item', ['hp_big']).ok) used++
  ok(used === TW.items && S.tower.run.items === TW.items, 'лимит расходников за забег: ' + TW.items)
  const T = mk(); T.tower.coins = 1000; T.hp = E.maxHp(T)
  run(T, 'towerBuy', ['tw_staff']); ok(T.gear.some(g => g.id === 'tw_staff') && T.tower.coins === 1000 - EQUIP.tw_staff.tc, 'покупка снаряжения башни')
  run(T, 'towerBuy', ['tw_hp']); ok(T.inv.hp_big === TOWER_SHOP.tw_hp.qty && T.tower.coins === 1000 - EQUIP.tw_staff.tc - TOWER_SHOP.tw_hp.tc, 'покупка расходников')
  const P = mk(); P.tower.coins = 5; run(P, 'towerBuy', ['tw_amu']); ok(!P.gear.length && P.tower.coins === 5, 'не хватает монет')
  ok(!run(P, 'towerBuy', ['staff_oak']).ok && !run(P, 'craftGear', ['tw_ring']).ok, 'чужое снаряжение не купить, башенное не скрафтить') }

/* миграция и очистка */
{ const S = mk(); run(S, 'towerStart', [1]); run(S, 'towerFight'); const raw = JSON.parse(JSON.stringify(S)); raw.tower.run.floor = -4; raw.tower.coins = 'x'; raw.tower.best = 1e12; raw.tower.claimed = ['a', 5]
  const M = E.migrate(raw, T0); ok(!M.tower.run && !M.fight && M.tower.coins === 0 && M.tower.best === 1e5 && M.tower.claimed.length === 1, 'кривой забег очищается, бой без забега снимается')
  const old = E.migrate({ name: 'Старый', lvl: 12 }, T0); ok(old.tower && old.tower.best === 0 && old.tower.run === null, 'старое сохранение получает пустую башню')
  const S2 = mk(); run(S2, 'towerStart', [1]); run(S2, 'towerFight'); const M2 = E.migrate(JSON.parse(JSON.stringify(S2)), T0); ok(M2.fight && M2.fight.tw && M2.tower.run, 'забег с боем переживает миграцию') }
console.log('tower: все проверки пройдены (' + n + ')')
