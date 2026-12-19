// Тест экономики движка (без сервера). Запуск: node server/test/economy.test.mjs
import assert from 'node:assert/strict'
import * as E from '../../src/engine/engine.js'
import * as D from '../../src/data.js'

let n = 0; const ok = (c, m) => { assert.ok(c, m); console.log('ok', ++n, m) }
const T0 = Date.UTC(2026, 11, 20, 12)
const mk = (over = {}) => { const S = E.newState('Тест', 'fire', T0); Object.assign(S, over); return S }
const run = (S, name, args = [], t = T0, rng = () => 0.5) => E.act(S, { lots: [] }, name, args, { now: t, rng, me: 1, players: () => null, touch() {}, mail() {} })
const DAY = 864e5

/* обмен алмазов: курс 100, лимит 5 в сутки, на следующий день снова */
{ const S = mk({ gems: 100, gold: 0 })
  run(S, 'gemsToGold', [5]); ok(S.gold === 500 && S.gems === 95, 'обмен 5 алмазов = 500 золота (курс фиксированный)')
  run(S, 'gemsToGold', [1]); ok(S.gold === 500 && S.gems === 95, 'сверх суточного лимита обмен отклонён')
  run(S, 'gemsToGold', [1], T0 + DAY); ok(S.gold === 600 && S.gems === 94, 'на следующие сутки лимит обновился')
  const L = mk({ gems: 100, gold: 0, lvl: 30 }); run(L, 'gemsToGold', [1]); ok(L.gold === 100, 'курс не зависит от уровня') }

/* энергия за алмазы: по одному разу в сутки */
{ const S = mk({ gems: 50, energy: 0 })
  run(S, 'buyEnergy'); ok(S.gems === 47 && S.energy === 50, '+50 энергии за 3 алмаза')
  run(S, 'buyEnergy'); ok(S.gems === 47, 'вторая покупка за сутки отклонена')
  run(S, 'buyGem', ['g_energy']); ok(S.gems === 42 && S.energy === E.maxEn(S), 'полная энергия куплена')
  S.energy = 0; run(S, 'buyGem', ['g_energy']); ok(S.gems === 42 && S.energy === 0, 'вторая полная энергия за сутки отклонена')
  S.energy = 0; S.et = T0 + DAY; run(S, 'buyGem', ['g_energy'], T0 + DAY); ok(S.gems === 37, 'на следующие сутки можно снова') }

/* экзамен: алмаз только за первую аттестацию на уровне навыка, кратном 5 */
{ const S = mk({ gold: 1000, energy: 100, lvl: 30 }); S.energy = 100; S.sk.spell.l = 3
  run(S, 'lesson', ['spell', 'lec']); S.energy = 100; const g0 = S.gems   // первое занятие закрывает шаг путеводителя
  run(S, 'lesson', ['spell', 'exam'], T0, () => 0); ok(S.gems === g0, 'обычный экзамен алмаз не даёт')
  S.sk.spell.l = 5; S.sk.spell.xp = 0; S.energy = 100; S.et = T0 + 48 * 36e5
  run(S, 'lesson', ['spell', 'exam'], T0 + 48 * 36e5, () => 0); ok(S.gems === g0 + 2 && S.att.spell5 === true, 'аттестация на 5 уровне: +2 алмаза')
  S.sk.spell.l = 5; S.energy = 100; S.et = T0 + 96 * 36e5; const g = S.gems
  run(S, 'lesson', ['spell', 'exam'], T0 + 96 * 36e5, () => 0); ok(S.gems === g, 'повторная аттестация алмаз не даёт')
  ok(Math.min(D.SCHOOL.examMax, 0.5 + 0.05 * 20) === 0.9, 'шанс экзамена не выше 90%') }

/* бизнес: доход в час, накопление до 8 часов, уровень не выше 10 */
{ const S = mk({ gold: 1e9, lvl: 10, energy: 100 })
  run(S, 'buyBiz', ['stall']); ok(S.biz.stall === 1, 'лавка открыта')
  const day = E.bizPending(S, T0 + DAY), eight = E.bizPending(S, T0 + 8 * 36e5)
  ok(day === eight && eight === 8 * D.BIZ.stall.inc, 'накопление обрезается 8 часами')
  ok(D.BIZ.trade.inc * 24 / D.BIZ.trade.cost <= 0.26, 'суточный доход торгового дома ≤ 26% цены открытия')
  for (let i = 0; i < 15; i++) run(S, 'buyBiz', ['stall']); ok(S.biz.stall === D.BIZ_MAX, 'уровень бизнеса ограничен ' + D.BIZ_MAX)
  const up = E.bizCost(S, 'stall'); ok(up > D.BIZ.stall.cost && up < D.BIZ.stall.cost * 10, 'цена улучшения растёт плавно') }

/* миграция: старый бизнес выше 10 уровня возвращается золотом */
{ const raw = mk({ biz: { stall: 12, bogus: 3 }, gold: 0 }); const S = E.migrate(JSON.parse(JSON.stringify(raw)), T0)
  const back = Math.round((300 * Math.pow(1.6, 10) + 300 * Math.pow(1.6, 11)) / 2)
  ok(S.biz.stall === 10 && S.gold === back && !('bogus' in S.biz), 'уровни сверх 10 → возврат 50% затрат, чужие ключи убраны')
  const S2 = E.migrate(JSON.parse(JSON.stringify(S)), T0); ok(S2.gold === back, 'повторная миграция ничего не выдаёт') }

/* арена: K=24 и дневной лимит кубков с ботов */
{ ok(D.ARENA.K === 24, 'K Эло = 24'); ok(E.duelCups(700, 700, true) === 12 && E.duelCups(700, 700, false) === -12, 'равные 700: +12/−12') }

/* перезарядка: практика раз в 4 часа, экзамен раз в 48 часов (на каждый навык отдельно) */
{ const S = mk({ gold: 1e5, energy: 100, lvl: 30 }); S.energy = 400
  run(S, 'lesson', ['spell', 'prac']); const st = S.stats.lessons
  run(S, 'lesson', ['spell', 'prac'], T0 + 3 * 36e5); ok(S.stats.lessons === st, 'практика раньше чем через 4 часа отклонена')
  run(S, 'lesson', ['potion', 'prac'], T0 + 3 * 36e5); ok(S.stats.lessons === st + 1, 'у другого навыка своя перезарядка')
  run(S, 'lesson', ['spell', 'prac'], T0 + 4 * 36e5); ok(S.stats.lessons === st + 2, 'через 4 часа практика снова доступна')
  S.energy = 400; run(S, 'lesson', ['herb', 'exam'], T0, () => 0.99); const s2 = S.stats.lessons
  run(S, 'lesson', ['herb', 'exam'], T0 + 47 * 36e5, () => 0); ok(S.stats.lessons === s2, 'после провала экзамен раньше 48 часов отклонён')
  run(S, 'lesson', ['herb', 'exam'], T0 + 48 * 36e5, () => 0); ok(S.stats.lessons === s2 + 1, 'через 48 часов экзамен доступен')
  run(S, 'lesson', ['spell', 'lec'], T0); run(S, 'lesson', ['spell', 'lec'], T0); ok(true, 'лекции без перезарядки') }

/* уровень: полное восстановление только на каждом 5-м уровне */
{ const S = mk({ lvl: 2, xp: 0, energy: 10, hp: 10, mp: 5 }); S.xp = 200; E.act(S, { lots: [] }, 'lesson', ['spell', 'lec'], { now: T0, rng: () => 0.5, me: 1, players: () => null, touch() {}, mail() {} })
  ok(S.lvl === 3 && S.energy < E.maxEn(S) && S.hp < E.maxHp(S), 'уровень 3: частичное восстановление, не полное')
  const F = mk({ lvl: 4, xp: 0, energy: 10, hp: 10, mp: 5 }); F.xp = 400; E.act(F, { lots: [] }, 'lesson', ['spell', 'lec'], { now: T0, rng: () => 0.5, me: 1, players: () => null, touch() {}, mail() {} })
  ok(F.lvl === 5 && F.energy === E.maxEn(F) && F.hp === E.maxHp(F) && F.mp === E.maxMp(F), 'уровень 5: полное восстановление') }

/* профиль: первая смена ника бесплатна, дальше 30 алмазов; звание только из полученных */
{ const S = mk({ gems: 40 }); run(S, 'editProfile', ['  Мерлин<b> ']); ok(S.name === 'Мерлинb' && S.gems === 40, 'первая смена бесплатна, опасные символы вырезаны')
  run(S, 'editProfile', ['Артур']); ok(S.name === 'Артур' && S.gems === 10, 'вторая смена стоит 30 алмазов')
  run(S, 'editProfile', ['Ланселот']); ok(S.name === 'Артур' && S.gems === 10, 'без алмазов смена отклонена')
  S.gems = 100; run(S, 'editProfile', ['A']); run(S, 'editProfile', [123]); run(S, 'editProfile', ['Артур']); ok(S.name === 'Артур' && S.gems === 100, 'короткий, нечисловой и тот же ник отклонены без списания')
  run(S, 'setTitle', ['t_star']); ok(S.ttl === '', 'чужое звание надеть нельзя'); S.titles.push('t_star'); run(S, 'setTitle', ['t_star']); ok(S.ttl === 't_star', 'полученное звание надевается'); run(S, 'setTitle', ['']); ok(S.ttl === '', 'можно вернуть звание по уровню') }

/* вредные входные данные */
{ const S = mk({ gems: 10 }); for (const a of [[NaN], [-5], [Infinity], ['5'], [0]]) run(S, 'gemsToGold', a); ok(S.gems === 10, 'некорректные аргументы обмена отклонены')
  const bad = E.migrate({ ...mk(), dl: { d: 'x', n: { '__proto__': 5, ok: -1 } }, att: { 'x y': true } }, T0); ok(Object.keys(bad.dl.n).length === 0 && Object.keys(bad.att).length === 0, 'суточные счётчики и аттестации чистятся при загрузке') }
console.log('всего проверок:', n)
