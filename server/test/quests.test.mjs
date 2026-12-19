// Тест заданий (движок без сервера). Запуск: node server/test/quests.test.mjs
import assert from 'node:assert/strict'
import * as E from '../../src/engine/engine.js'
import * as Q from '../../src/quests.js'
import { STEPS } from '../../src/guide.js'

let n = 0; const ok = (c, m) => { assert.ok(c, m); console.log('ok', ++n, m) }
const T0 = Date.UTC(2026, 11, 21, 12)   // понедельник 12:00 UTC
const DAY = 864e5
const mk = (over = {}) => { const S = E.newState('Тест', 'fire', T0); Object.assign(S, over); for (const st of STEPS) S.guide.done[st.id] = true; return S }   // путеводитель закрыт, чтобы его награды не мешали
const run = (S, name, args = [], t = T0) => E.act(S, { lots: [] }, name, args, { now: t, rng: () => 0.5, me: 1, players: () => null, touch() {}, mail() {} })
// имитация серверных событий: растим счётчики и вызываем любое безобидное действие
const ev = (S, o, t = T0) => { for (const k of Object.keys(o)) S.stats[k] += o[k]; run(S, 'ackNews', ['x'], t) }

/* каталог */
ok(Q.dailyList(1).length === 5 && Q.weeklyList(1).length === 5, '5 + 5 заданий')
ok(Q.dailyList(1).some(q => q.kind === 'harvest') && !Q.dailyList(1).some(q => q.kind === 'duel'), 'на низком уровне дуэль заменена на сборы')
ok(Q.dailyList(10).some(q => q.kind === 'duel'), 'с уровня арены дуэль есть')
ok(Q.weeklyList(6).some(q => q.kind === 'duel') && !Q.weeklyList(6).some(q => q.kind === 'boss'), 'босс недоступен ниже порога')

/* награды и лимит 3 */
{ const S = mk({ lvl: 10 }); const g0 = S.gold, gm = S.gems
  ev(S, { lessons: 5 }); ok(S.q.dd.length === 1 && S.gold === g0 + 120, 'первое задание: 20+10*L золота')
  ok(S.xp >= 0 && S.q.dp.lesson === 5, 'прогресс занятий записан')
  ev(S, { lessons: 5 }); ok(S.q.dd.length === 1, 'без новых событий повторной награды нет (лишь прирост)')
  const g1 = S.gold; ev(S, { wins: 5 }); ok(S.q.dd.length === 2 && S.gold === g1 + 120, 'победы в охоте засчитаны')
  const g2 = S.gold; ev(S, { crafted: 1 }); ev(S, { crafted: 2 }); ev(S, { crafted: 1 })
  ok(S.q.dd.length === 3 && S.gems === gm + 1 && S.gold === g2 + 120 + 140, 'третье: +1 алмаз и 40+10*L золота')
  const g3 = S.gold, gm3 = S.gems; ev(S, { orders: 2 }); ev(S, { duels: 1 })
  ok(S.q.dd.length === 3 && S.gold === g3 && S.gems === gm3, 'четвёртое и пятое сверх лимита не награждаются') }

/* победа на арене и босс не считаются охотой */
{ const S = mk({ lvl: 10 }); ev(S, { duels: 1, wins: 1 }); ok(!S.q.dp.hunt && S.q.dp.duel === 1 && S.q.dd.includes('d_duel'), 'дуэль: победа арены не идёт в охоту, победа не нужна')
  const T = mk({ lvl: 10 }); ev(T, { bosses: 1, wins: 1 }); ok(!T.q.dp.hunt && T.q.wp.boss === 1, 'босс считается отдельно') }

/* идемпотентность: действия без прироста счётчиков и повторный вызов не дают ничего */
{ const S = mk({ lvl: 10 }); ev(S, { lessons: 5 }); const g = S.gold
  for (let i = 0; i < 5; i++) run(S, 'ackNews', ['x']); run(S, 'lesson', ['spell', 'nope']); run(S, 'deliver', [99]); run(S, 'harvest', [-1])
  ok(S.gold === g && S.q.dp.lesson === 5, 'повтор и некорректные действия прогресс не двигают') }

/* сброс суток и недели */
{ const S = mk({ lvl: 10 }); ev(S, { lessons: 5, wins: 5 }); ev(S, { crafted: 1 }); ev(S, { orders: 2 })
  ok(S.q.dd.length === 3, 'за сутки взято 3')
  const g = S.gold; ev(S, { lessons: 5 }, T0 + DAY)
  ok(S.q.dd.length === 1 && S.q.dp.lesson === 5 && S.gold > g, 'на следующие сутки список и прогресс обнулены, новая награда')
  ok(S.q.wp.lesson === 10 && S.q.wp.hunt === 5 && S.q.wp.order === 2, 'недельный прогресс сохраняется внутри недели')
  ev(S, { wins: 25 }, T0 + 7 * DAY)
  ok(S.q.wd.length === 1 && S.q.wp.hunt === 25, 'в новую неделю недельный прогресс обнулён') }

/* еженедельные: награда и бонус пыль + алмазы */
{ const S = mk({ lvl: 10 }); S.q.dd = ['d_a', 'd_b', 'd_c']; const gm = S.gems, du = S.inv.dust || 0
  ev(S, { wins: 25, crafted: 0 }); ev(S, { orders: 8 }); ev(S, { bosses: 2 })
  ok(S.q.wd.length === 3 && S.gems === gm + 3 && S.inv.dust === du + 2, 'за 3 недельных: +3 алмаза и 2 звёздной пыли')
  ok(S.q.wd.includes('w_hunt') && S.q.wd.includes('w_order'), 'выданы нужные задания')
  const g = S.gold; ev(S, { bosses: 2 }); ok(S.gold === g, 'сверх 3 ничего') }

/* низкий уровень: замена на сборы урожая */
{ const S = mk({ lvl: 1 }); const g = S.gold; ev(S, { harvested: 5 }); ok(S.q.dd.includes('d_harvest') && S.gold === g + 30, 'сборы заменяют дуэль на низком уровне') }

/* миграция */
{ const old = mk({ lvl: 3 }); old.stats.lessons = 40; const raw = JSON.parse(JSON.stringify(old)); delete raw.q
  const S = E.migrate(raw, T0); ok(S.q && S.q.last.lessons === 40 && !Object.keys(S.q.dp).length, 'старое сохранение: отсчёт с текущих счётчиков, без задним числом')
  run(S, 'ackNews', ['x']); const g = S.gold; run(S, 'ackNews', ['x']); ok(S.gold === g && !S.q.dd.length, 'после миграции награды за задания не выдаются (достижения за старые счётчики — разово)')
  const M = E.migrate(JSON.parse(JSON.stringify(S)), T0); ok(JSON.stringify(M.q) === JSON.stringify(S.q), 'миграция повторно безопасна')
  const bad = E.migrate({ ...JSON.parse(JSON.stringify(S)), q: { day: 'x', wk: null, dp: { lesson: -5, hack: 9, brew: 1e12 }, wp: [], dd: ['d_a', 'd_a', 5, '<b>', 'd_b', 'd_c', 'd_d', 'd_e', 'd_f', 'd_g'], wd: 'oops', last: { lessons: -1, wins: 'a' } } }, T0)
  ok(bad.q.day === Q.dayOfQ(T0) && bad.q.dp.lesson === undefined && bad.q.dp.hack === undefined && bad.q.dp.brew === 99999, 'мусорные счётчики вычищены')
  ok(bad.q.dd.length <= 5 && new Set(bad.q.dd).size === bad.q.dd.length && Array.isArray(bad.q.wd) && bad.q.wd.length === 0 && bad.q.last.lessons >= 0, 'мусорные списки и снимок очищены') }

/* новый герой и сброс не наследуют прогресс; часы назад не ломают */
{ const S = mk({ lvl: 10 }); ev(S, { lessons: 5 }); run(S, 'reset'); ok(S.q.dd.length === 0 && !S.q.dp.lesson, 'сброс героя обнуляет задания')
  const T = mk({ lvl: 10 }); ev(T, { lessons: 5 }, T0 + DAY); const g = T.gold; ev(T, { lessons: 1 }, T0); ok(T.gold === g, 'время назад: без награды и без падения') }

console.log('quests: все проверки пройдены')
