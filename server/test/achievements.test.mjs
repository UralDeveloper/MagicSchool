// Тест достижений и бестиария (движок без сервера). Запуск: node server/test/achievements.test.mjs
import assert from 'node:assert/strict'
import * as E from '../../src/engine/engine.js'
import * as D from '../../src/data.js'
import { ACH, besList } from '../../src/achievements.js'

let n = 0; const ok = (c, m) => { assert.ok(c, m); console.log('ok', ++n, m) }
const T0 = Date.UTC(2026, 11, 20, 12)
const mk = (over = {}) => { const S = E.newState('Тест', 'fire', T0); Object.assign(S, over); return S }
const run = (S, name, args = [], t = T0) => E.act(S, { lots: [] }, name, args, { now: t, rng: () => 0.5, me: 1, players: () => null, touch() {}, mail() {} })

/* выдача рангов один раз */
{ const S = mk(); S.stats.sold = 10
  const g0 = S.gold, r = run(S, 'daily')
  ok(S.ach.sold === 1 && S.gold >= g0 + 50, 'ранг 1: +50 золота')
  ok(r.toasts.some(t => t.includes('Торговец')), 'тост о получении ранга')
  const g1 = S.gold; run(S, 'daily'); ok(S.gold === g1 && S.ach.sold === 1, 'повторно не выдаётся')
  S.stats.sold = 100; const gems = S.gems; const g2 = S.gold; run(S, 'daily')
  ok(S.ach.sold === 3 && S.gold === g2 + 200 + 450 && S.gems === gems + 1, 'ранги 2 и 3: 200+450 золота, 1 алмаз за 3-й')
  S.stats.sold = 1000; const gm = S.gems; run(S, 'daily')
  ok(S.ach.sold === 5 && S.gems === gm + 1 && S.titles.includes('ta_sold'), 'ранг 5: алмаз и титул')
  run(S, 'setTitle', ['ta_sold']); ok(S.ttl === 'ta_sold' && E.title(S) === D.COS_TITLES.ta_sold.n, 'титул надевается') }

/* боссы: 1/5/15/30/50 */
{ const S = mk(); S.stats.bosses = 5; run(S, 'daily'); ok(S.ach.bosses === 2, 'боссы: 5 побед = ранг 2') }

/* миграция старого сохранения: награды один раз, без дублей */
{ const raw = JSON.parse(JSON.stringify(mk())); delete raw.ach; delete raw.bes; raw.stats.wins = 60; raw.stats.sold = 12
  const S = E.migrate(raw, T0); ok(S.ach && Object.keys(S.ach).length === 0 && S.bes && Object.keys(S.bes).length === 0, 'у старого сохранения пустые ach/bes')
  const g0 = S.gold; run(S, 'daily'); const g1 = S.gold
  ok(S.ach.wins === 2 && S.ach.sold === 1 && g1 > g0, 'пороги старого игрока выданы при первом пересчёте')
  const S2 = E.migrate(JSON.parse(JSON.stringify(S)), T0); const g2 = S2.gold; run(S2, 'daily'); ok(S2.gold === g2 && S2.ach.wins === 2, 'повторная миграция и пересчёт не дублируют')
  S.ach.wins = 99; S.ach.zzz = 3; ok(E.migrate(JSON.parse(JSON.stringify(S)), T0).ach.wins === 5 && !('zzz' in E.migrate(JSON.parse(JSON.stringify(S)), T0).ach), 'мусор в ach чистится') }

/* сброс героя не обнуляет достижения */
{ const S = mk(); S.stats.sold = 50; run(S, 'daily'); const a = S.ach.sold; run(S, 'reset'); ok(S.ach.sold === a && !S.name, 'reset сохраняет ach')
  run(S, 'create', ['Новый', 'fire']); const g = S.gold; run(S, 'daily'); ok(S.ach.sold === a && S.gold >= g, 'у нового героя ранги не начисляются повторно') }

/* бестиарий: победа увеличивает счётчик */
{ const S = mk({ lvl: 20, hp: 1e4, mp: 1e4, energy: 500 }); S.sk.spell.l = 10; let won = false
  for (let i = 0; i < 10 && !won; i++) { S.energy = 500; S.hp = E.maxHp(S); run(S, 'quickHunt', ['forest']); won = S.fight && S.fight.over === 'win' }
  ok(won, 'быстрая охота выиграна')
  const id = S.fight.mon.id; ok(S.bes[id] >= 1 && Object.values(S.bes).reduce((a, b) => a + b, 0) === S.stats.wins, 'победа увеличила счётчик бестиария') }
/* бестиарий: пороги наград */
{ const S = mk(); const m = D.ZONES.forest.mons[0]; run(S, 'daily'); S.bes = { [m.id]: 25 }; const g0 = S.gold; run(S, 'buyEnergy')
  ok(S.ach['b_' + m.id] === 1 && S.gold === g0 + 100, 'бестиарий 25: +100 золота')
  const g1 = S.gold; run(S, 'daily'); ok(S.gold === g1, '100 золота только один раз')
  S.bes[m.id] = 50; run(S, 'daily'); ok(S.ach['b_' + m.id] === 2 && S.titles.includes('tm_' + m.id), 'бестиарий 50: титул')
  const boss = Object.keys(D.BOSSES)[0]; S.bes['boss_' + boss] = 25; const g2 = S.gold; run(S, 'daily'); ok(S.gold === g2 + 100, 'босс в бестиарии учитывается') }

ok(ACH.length >= 10 && ACH.every(a => a.th.length === 5) && besList().length > 8, 'каталог достижений и бестиария')
console.log('Все тесты достижений пройдены:', n)
