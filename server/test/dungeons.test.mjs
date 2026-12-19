// Тест подземелий (движок без сервера). Запуск: node server/test/dungeons.test.mjs
import assert from 'node:assert/strict'
import * as E from '../../src/engine/engine.js'
import { DUNGEONS, dgLevel, dgPlan, dgMonster } from '../../src/dungeons.js'

let n = 0; const ok = (c, m) => { assert.ok(c, m); console.log('ok', ++n, m) }
const T0 = Date.UTC(2026, 11, 20, 12), H = 36e5, DAY = 864e5
const mk = (over = {}) => { const S = E.newState('Тест', 'fire', T0); S.lvl = 30; S.energy = 500; Object.assign(S, over); S.hp = E.maxHp(S); S.mp = E.maxMp(S); return S }
const run = (S, name, args = [], t = T0, rng = () => 0.5) => E.act(S, { lots: [] }, name, args, { now: t, rng, me: 1, players: () => null, touch() {}, mail() {} })
// победа в текущем бою одним ударом
const kill = (S, t = T0) => { S.fight.mon.cur = 1; S.fight.mon.atk = [0, 0]; return run(S, 'attack', [], t) }
// один этап целиком: бой, закрытие окна, при событии — выбор
const stage = (S, t = T0, ev = 'res') => { run(S, 'dgFight', [], t); kill(S, t); const L = S.fight.loot; run(S, 'closeFight', [], t); if (S.dg.run && S.dg.run.ev) run(S, 'dgEvent', [ev], t); return L }
const full = (S, id, diff, t = T0) => { run(S, 'dgStart', [id, diff], t); let L; while (S.dg.run) L = stage(S, t); return L }

/* данные */
ok(Object.keys(DUNGEONS).length === 5 && dgLevel('roots', 'night') === 15 && dgLevel('observ', 'night') === 25, 'пять подземелий, входные уровни L/L+5/L+10')
ok(dgPlan('normal').join() === 'mob,elite,boss' && dgPlan('hero').length === 5 && dgPlan('night').length === 7 && dgPlan('night').filter(x => x === 'elite').length === 1, 'этапы 3/5/7, один элитный, финал — босс')
{ const m = dgMonster('roots', 'normal', 'boss', 0), b = dgMonster('roots', 'night', 'boss', 0)
  ok(m.hp === 64 && m.atk[0] === Math.round(4 * 1.25), 'финал обычной: ×2.0 HP, ×1.25 урона эталона зоны')
  ok(b.hp === Math.round(32 * 2 * 2.2) && dgMonster('roots', 'normal', 'mob', 0).hp === Math.round(24 * 1.1), 'кошмар ×2.2 HP, обычный враг ×1.1') }

/* вход, энергия, некорректные аргументы */
{ const S = mk({ lvl: 5 })
  run(S, 'dgStart', ['nope', 'normal']); run(S, 'dgStart', ['roots', 'x']); run(S, 'dgStart', [1, 2]); run(S, 'dgStart', ['__proto__', 'normal']); run(S, 'dgStart', ['roots'])
  ok(!S.dg.run && S.energy === 500, 'некорректные аргументы отклонены')
  run(S, 'dgStart', ['roots', 'hero']); ok(!S.dg.run, 'героическая требует уровень L+5')
  S.energy = 10; run(S, 'dgStart', ['roots', 'normal']); ok(!S.dg.run && S.dg.runs === 0, 'без энергии не входит')
  S.energy = 100; run(S, 'dgStart', ['roots', 'normal']); ok(S.dg.run && S.energy === 80 && S.dg.runs === 1, 'вход: −20 энергии, забег №1')
  run(S, 'dgStart', ['roots', 'normal']); ok(S.energy === 80, 'второй забег одновременно нельзя')
  ok(run(S, 'dgEvent', ['hp']).ok === false && run(S, 'dgFight', [1]).ok === false, 'событие вне момента и лишние аргументы отклонены')
  const lv = mk({ lvl: 4 }); run(lv, 'dgStart', ['roots', 'normal']); ok(!lv.dg.run, 'ниже входного уровня нельзя') }

/* перенос HP/MP, бегство, награда за комнату */
{ const S = mk(); run(S, 'dgStart', ['roots', 'normal']); S.hp = 50
  run(S, 'dgFight'); ok(S.fight && S.fight.dg && S.fight.dg.stage === 0, 'бой этапа 1 запущен')
  ok(S.hp === E.maxHp(S) && S.dg.run.save.hp === 50, 'в бою — HP забега, настоящее HP героя сохранено')
  S.hp -= 30; S.mp -= 7; const hpIn = S.hp, mpIn = S.mp
  run(S, 'flee'); ok(S.fight && !S.fight.over, 'сбежать из подземелья нельзя')
  kill(S); ok(S.fight.over === 'win', 'этап 1 пройден')
  ok(S.hp === 50, 'после боя возвращено настоящее HP героя')
  const R = S.dg.run, mx = E.maxMp(S)
  ok(R.stage === 1 && R.hp === hpIn && R.mp === Math.min(mx, mpIn + Math.round(mx * 0.1)), 'HP перенесено без лечения, MP +10% maxMP')
  ok(S.fight.loot.gold > 0 && S.fight.loot.gear.length === 0, 'награда за комнату: золото, без экипировки') }

/* лимит расходников: 5 на забег */
{ const S = mk(); S.inv.heal = 10; run(S, 'dgStart', ['roots', 'normal']); run(S, 'dgFight'); S.fight.mon.atk = [0, 0]; S.fight.mon.cur = 99999
  for (let i = 0; i < 8; i++) run(S, 'item', ['heal'])
  ok(S.dg.run.items === 5 && S.inv.heal === 5, 'не больше 5 расходников за забег') }

/* провал: сундука нет, забег закрыт, награды за комнаты остаются */
{ const S = mk(); run(S, 'dgStart', ['roots', 'normal']); stage(S)
  const gold = S.gold, gems = S.gems
  run(S, 'dgFight'); S.fight.mon.atk = [999, 999]; S.fight.mon.cur = 99999; S.dg.run.hp = 1; S.hp = 1
  run(S, 'attack'); ok(S.fight.over === 'lose' && S.dg.run === null, 'провал закрывает забег')
  ok(S.gold === gold && S.dg.chest.day === -1 && S.gems === gems, 'сундука нет, золото за комнаты не отнято, алмазов нет')
  ok(S.hp === E.maxHp(S), 'настоящее HP героя возвращено') }

/* прохождение, сундук, первое прохождение */
{ const S = mk(), g0 = S.gold
  run(S, 'dgStart', ['roots', 'normal']); stage(S); run(S, 'dgFight'); kill(S); run(S, 'closeFight'); ok(S.dg.run.ev === true, 'после элитного — событие')
  run(S, 'dgFight'); ok(!S.fight, 'без выбора события в бой не пустит')
  run(S, 'dgEvent', ['hp']); ok(!S.dg.run.ev, 'событие разрешено')
  run(S, 'dgFight'); kill(S)
  ok(S.fight.over === 'win' && S.dg.run === null && S.fight.dg.done, 'финал: забег завершён')
  ok(S.dg.chest.day === Math.floor(T0 / DAY) && S.fight.loot.gems === 2 && S.dg.first['roots:normal'] && S.fight.dg.firstClear, 'сундук выдан, первое прохождение +2 алмаза')
  ok(S.fight.loot.items.wood >= 5 && S.fight.loot.items.dust >= 1 && S.gold - g0 >= 150, 'сундук: золото, дерево ×5, пыль')
  run(S, 'closeFight')
  const dust = S.inv.dust, gold = S.gold
  run(S, 'dgStart', ['roots', 'normal']); stage(S); stage(S)
  const g2 = S.gold, d2 = S.inv.dust || 0; run(S, 'dgFight'); kill(S)
  ok(!S.fight.loot.gems && S.fight.dg.first === false && (S.inv.dust || 0) === d2 && gold > g0, 'повтор в тот же день: без алмазов и уникального дропа')
  const got = S.gold - g2; ok(got >= 75 && got < 120, 'повторный сундук — 50% золота (получено ' + got + ')')
  run(S, 'closeFight'); void dust
  ok(!full(S, 'roots', 'normal', T0 + DAY).gems, 'алмазы за первое прохождение — один раз на пару подземелье+сложность')
  ok(full(S, 'temple', 'normal', T0 + DAY).gems === 2, 'новая пара — снова +2 алмаза')
  ok(full(S, 'roots', 'hero', T0 + 2 * DAY).gems === 2, 'героическая сложность — отдельное первое прохождение') }

/* лимит 3 забега в сутки (UTC) */
{ const S = mk({ lvl: 40 })
  for (let i = 0; i < 3; i++) { run(S, 'dgStart', ['roots', 'normal']); ok(!!S.dg.run, 'забег ' + (i + 1)); run(S, 'dgAbandon') }
  const e = S.energy; run(S, 'dgStart', ['roots', 'normal']); ok(!S.dg.run && S.energy === e && S.dg.runs === 3, 'четвёртый забег за сутки отклонён')
  run(S, 'dgStart', ['roots', 'normal'], T0 + DAY); ok(!!S.dg.run && S.dg.runs === 1, 'на следующие сутки счётчик сброшен') }

/* продолжение и истечение 24 часов, фиксация билда */
{ const S = mk(); run(S, 'dgStart', ['roots', 'hero']); ok(S.dg.run && S.dg.run.diff === 'hero', 'героическая: вход на ур. 30')
  stage(S); const hp = S.dg.run.hp
  run(S, 'dgLeave', [], T0 + 10 * H); ok(S.dg.run && S.dg.run.exp === T0 + 34 * H, 'выход: забег сохранён, срок 24 ч заново')
  run(S, 'dgFight', [], T0 + 33 * H); ok(S.fight && S.dg.run, 'через 23 ч забег продолжается')
  ok(S.hp === hp, 'без фоновой регенерации: HP забега не растёт со временем')
  kill(S, T0 + 33 * H); run(S, 'closeFight', [], T0 + 33 * H)
  run(S, 'dgLeave', [], T0 + 33 * H); run(S, 'attack', [], T0 + 58 * H); ok(S.dg.run === null, 'через 24 ч забег истёк')
  const B = mk(); B.gear.push({ id: 'staff_fang', up: 0 }); run(B, 'dgStart', ['roots', 'normal']); stage(B)
  B.equip.weapon = { id: 'staff_fang', up: 0 }; const r = run(B, 'dgFight'); ok(r.ok === false && !B.fight, 'смена снаряжения после первого этапа запрещена (билд фиксируется)') }

/* миграция */
{ const M = E.migrate({ name: 'x' }, T0); ok(M.dg && M.dg.run === null && M.dg.runs === 0 && M.dg.chest.day === -1, 'старое сохранение получает S.dg')
  const bad = E.migrate({ name: 'x', dg: { run: { id: 'zzz', diff: 'normal', stage: 0 }, runs: 'a', first: { 'roots:normal': true, 'x:y': true, z: 1 }, chest: 5 } }, T0)
  ok(bad.dg.run === null && bad.dg.runs === 0 && bad.dg.first['roots:normal'] && !bad.dg.first['x:y'], 'мусор в S.dg вычищается')
  const odd = E.migrate({ name: 'x', dg: { run: { id: 'roots', diff: 'night', stage: 99, hp: 5, mp: 5 } } }, T0); ok(odd.dg.run === null, 'этап вне плана — забег сброшен')
  const f = E.migrate({ name: 'x', fight: { dg: { id: 'roots' }, over: null, mon: {} } }, T0); ok(f.fight === null, 'бой подземелья без забега удалён')
  const S = mk(); run(S, 'dgStart', ['roots', 'normal']); run(S, 'dgFight'); const copy = E.migrate(JSON.parse(JSON.stringify(S)), T0)
  ok(copy.dg.run && copy.dg.run.save && copy.fight && copy.fight.dg, 'забег с боем переживает миграцию')
  const c2 = E.migrate({ name: 'x', hp: 5, dg: { run: { id: 'roots', diff: 'normal', stage: 0, hp: 9, mp: 9, save: { hp: 40, mp: 4 }, exp: T0 + 1 } } }, T0)
  ok(c2.hp === 40 && c2.dg.run.save === null, 'save без боя: настоящее HP возвращено') }

console.log('dungeons: все проверки пройдены (' + n + ')')
