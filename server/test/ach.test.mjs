// Тест достижений со ступенями и коллекций (движок без сервера). Запуск: node server/test/ach.test.mjs
import assert from 'node:assert/strict'
import * as E from '../../src/engine/engine.js'
import { HERBS, MATS, EQUIP, PT, PETS } from '../../src/data.js'
import { ACHS, AC, AC_BONUS, COLS, colEntries, achBonus, achPoints, achReady, achMaxPoints } from '../../src/ach.js'
import { ACTION_FEATURE, FEATURES } from '../../src/features.js'
import * as T from '../../src/tuning.js'

let n = 0; const ok = (c, m) => { assert.ok(c, m); console.log('ok', ++n, m) }
const T0 = Date.UTC(2026, 11, 22, 12), H = 36e5
const mk = (over = {}) => { const S = E.newState('Тест', 'fire', T0); S.lvl = 20; S.energy = 900; S.gems = 100; S.gold = 1000; Object.assign(S, over); S.hp = E.maxHp(S); S.mp = E.maxMp(S); return S }
const run = (S, name, args = [], t = T0, rng = () => 0.5, extra = {}) => E.act(S, { lots: [] }, name, args, { now: t, rng, me: 1, players: () => null, touch() {}, mail() {}, ...extra })
const win = (S, rng = () => 0.5) => { S.fight.mon.cur = 1; S.fight.mon.atk = [0, 0]; return run(S, 'attack', [], T0, rng) }

ok(FEATURES.ach && ACTION_FEATURE.achClaim === 'ach' && ACTION_FEATURE.colClaim === 'ach', 'функция ach и действия привязаны')
ok(ACHS.length * 3 >= 60 && ACHS.length * 3 <= 80 && ACHS.every(a => a.th.length === 3 && a.th[0] < a.th[1] && a.th[1] < a.th[2]), 'ступеней 60–80, пороги растут')
ok(new Set(ACHS.map(a => a.id)).size === ACHS.length, 'id достижений уникальны')

/* счётчики растут от действий */
{ const S = mk(); ok(S.ac && S.ac.c.kills === undefined, 'новое состояние: пустой S.ac')
  run(S, 'hunt', ['forest']); win(S); ok(S.ac.c.kills === 1 && S.stats.wins === 1, 'победа над монстром: kills +1')
  const B = mk(); run(B, 'fightBoss'); win(B); ok(B.ac.c.kills === 1 && B.ac.c.bossK === 1, 'победа над боссом: bossK +1')
  const P = mk(); P.pets.inc.push({ r: 0, el: '', at: T0 - 1 }); run(P, 'petHatch', [0]); ok(P.ac.c.hatch === 1 && P.ac.it['p_' + P.pets.own[0].s] === 1, 'вылупление: hatch +1, вид в коллекции')
  const Q = mk(); const a = Q.ac.c; run(Q, 'daily'); ok(a === Q.ac.c, 'посторонние действия счётчики не трогают') }

/* ступени: объявление и ручной забор без дублей */
{ const S = mk(); S.ac.c.kills = 100
  const g0 = S.gold, r = run(S, 'daily'), dg = S.gold - g0
  ok(r.toasts.some(t => t.includes('Охотник за головами')) && !S.ac.k.kills, 'ступень достигнута: тост, награда не выдана')
  const t2 = run(S, 'daily').toasts; ok(!t2.some(t => t.includes('Охотник за головами')), 'тост только один раз')
  ok(achReady(S) === 1, 'красная точка: 1 награда')
  const g1 = S.gold, r2 = run(S, 'achClaim', ['kills'])
  ok(r2.ok && S.gold === g1 + AC.gold[0] && S.ac.k.kills === 1 && achPoints(S) === AC.pts[0], 'бронза: золото и очки')
  const r3 = run(S, 'achClaim', ['kills']); ok(!r3.ok && S.gold === g1 + AC.gold[0], 'повторный забор отклонён')
  S.ac.c.kills = 5000; const gm = S.gems; run(S, 'achClaim', ['kills'])
  ok(S.ac.k.kills === 3 && S.gold === g1 + AC.gold[0] + AC.gold[1] + AC.gold[2] && S.gems === gm + AC.gems[1] + AC.gems[2] && S.titles.includes('tx_kills'), 'серебро и золото: награды, алмазы, титул')
  ok(!run(S, 'achClaim', ['nope']).ok && !run(S, 'achClaim', [5]).ok, 'неверный id отклонён')
  ok(!run(S, 'achClaim', ['all']).ok, 'забирать нечего') }
/* яйцо за золотую ступень; сумка полна — не теряется */
{ const S = mk(); S.ac.c.bossK = 200; S.pets.eggs = Array(PT.eggCap).fill({ r: 0, el: '' })
  ok(run(S, 'achClaim', ['bossK']).ok && S.ac.k.bossK === 2, 'сумка яиц полна: бронза и серебро выданы, золото ждёт')
  ok(!run(S, 'achClaim', ['bossK']).ok && S.ac.k.bossK === 2, 'яйцо не выдано, ступень не потеряна')
  S.pets.eggs.pop(); run(S, 'achClaim', ['bossK']); ok(S.ac.k.bossK === 3 && S.pets.eggs.length === PT.eggCap && S.pets.eggs[PT.eggCap - 1].r === 2, 'после освобождения места яйцо выдано') }
/* «всё» */
{ const S = mk(); S.ac.c.kills = 1000; S.ac.c.elite = 3; S.stats.wins = 0; const g0 = S.gold
  run(S, 'achClaim', ['all']); ok(S.ac.k.kills === 2 && S.ac.k.elite === 1 && S.gold === g0 + AC.gold[0] * 2 + AC.gold[1], 'забрать всё') }
/* производные значения: башня, питомцы, профессии, титулы */
{ const S = mk(); S.tower.best = 35; S.pets.own.push({ u: 99, s: Object.keys(PETS)[0], lv: 16, xp: 0 }); S.prof.p.alch.l = 6; run(S, 'daily')
  ok(S.ac.n.tower === 2 && S.ac.n.petLv === 2 && S.ac.n.prof === 1, 'башня/питомцы/профессии считаются из состояния') }

/* бонусы по очкам: пороги и предел */
{ const S = mk(); ok(achBonus(S).gold === 0 && achBonus(S).xp === 0 && achBonus(S).drop === 0, 'без очков бонусов нет')
  S.ac.k.kills = 3; S.ac.k.bossK = 3; S.ac.k.elite = 3
  const p = achPoints(S); const b = achBonus(S); ok(p === 21 && b.gold === 1 && b.xp === 0 && b.drop === 0, 'очки 21: +1% золото')
  for (const a of ACHS) S.ac.k[a.id] = 3
  ok(achPoints(S) === achMaxPoints() && AC_BONUS.every(x => x.pts <= achMaxPoints()), 'максимум очков достижим')
  const bb = achBonus(S); ok(Math.max(bb.gold, bb.xp, bb.drop) <= AC.cap && bb.gold === 3 && bb.xp === 3 && bb.drop === 3, 'максимальный бонус ограничен')
  for (const c of COLS) S.ac.cc[c.id] = 2; const b2 = achBonus(S); ok(b2.gold > bb.gold && Math.max(b2.gold, b2.xp, b2.drop) <= AC.cap, 'коллекции добавляют бонус, предел держится') }
/* бонус действует в бою */
{ const gold = (full, extra) => { const S = mk(); if (full) for (const a of ACHS) S.ac.k[a.id] = 3; run(S, 'hunt', ['forest']); S.fight.mon.gold = [1000, 1000]; win(S, () => 0.5); return S.fight.loot.gold }
  ok(gold(true) === 1030 && gold(false) === 1000, 'золото боя +3% за очки достижений')
  const S = mk(); for (const a of ACHS) S.ac.k[a.id] = 3; run(S, 'hunt', ['forest']); S.fight.mon.gold = [1000, 1000]; win(S, () => 0.5, {})
  const off = mk(); for (const a of ACHS) off.ac.k[a.id] = 3; run(off, 'hunt', ['forest']); off.fight.mon.gold = [1000, 1000]; off.fight.mon.cur = 1; off.fight.mon.atk = [0, 0]; run(off, 'attack', [], T0, () => 0.5, { ach: false })
  ok(off.fight.loot.gold === 1000, 'функция выключена: бонусов нет') }

/* коллекции */
{ const S = mk(); for (const id of Object.keys(HERBS)) S.inv[id] = 1
  run(S, 'daily'); const c = COLS.find(x => x.id === 'herb'), all = colEntries('herb').length
  ok(all === Object.keys(HERBS).length && S.ac.it[Object.keys(HERBS)[0]] === 1, 'травы из инвентаря отмечены')
  ok(S.ac.cn.herb === 2 && achReady(S) >= 1, 'полная коллекция объявлена')
  const g0 = S.gold, gm = S.gems; run(S, 'colClaim', ['herb'])
  ok(S.ac.cc.herb === 2 && S.gold === g0 + AC.half.gold + AC.full.gold && S.gems === gm + AC.half.gems + AC.full.gems, 'рубежи 50% и 100%: награды')
  ok(achBonus(S).xp === 1, 'полная коллекция трав: +1% опыта')
  const g1 = S.gold; ok(!run(S, 'colClaim', ['herb']).ok && S.gold === g1, 'повторно не выдаётся')
  S.inv = {}; run(S, 'daily'); ok(S.ac.it[Object.keys(HERBS)[0]] === 1, 'потерянное остаётся в коллекции (получено хоть раз)')
  const h = mk(); const ids = Object.keys(MATS); for (const id of ids.slice(0, Math.ceil(ids.length / 2))) h.inv[id] = 1; run(h, 'daily')
  ok(h.ac.cn.mat === 1 && run(h, 'colClaim', ['mat']).ok && h.ac.cc.mat === 1, 'половина коллекции: первая награда')
  ok(!run(mk(), 'colClaim', ['zzz']).ok, 'неверная коллекция отклонена') }
{ const S = mk(); S.gear.push(E.newState().gear[0] || { id: Object.keys(EQUIP)[0], q: 2 }); S.gear[0].q = 2; const sl = EQUIP[S.gear[0].id].slot; run(S, 'daily')
  ok(S.ac.it['g2' + sl] === 1, 'снаряжение отмечается по редкости и слоту') }
{ const S = mk(); run(S, 'hunt', ['forest']); const m = S.fight.mon.id; win(S); ok(S.bes[m] === 1, 'бестиарий растёт'); const c = COLS.find(x => x.id === 'mon'); ok(colEntries('mon').some(e => e.id === m), 'монстр есть в коллекции') }

/* миграция старого сохранения */
{ const raw = JSON.parse(JSON.stringify(mk())); delete raw.ac; raw.bes = { wolf: 150, boss_hydra: 3 }; raw.arena.w = 12; raw.tower.best = 20
  const S = E.migrate(raw, T0); ok(S.ac && S.ac.c.arW === 12 && S.ac.c.twK === 20, 'старое сохранение: прогресс арены и башни подсчитан')
  const total = Object.values(S.bes).reduce((a, b) => a + b, 0); ok(S.ac.c.kills === total && S.ac.c.bossK === S.bes.boss_hydra, 'старое сохранение: убийства из бестиария')
  const g0 = S.gold; run(S, 'ackNews', ['x']); ok(S.ac.n.kills >= 1 && !S.ac.k.kills, 'ступени объявлены, награды не начислены автоматически')
  const g1 = S.gold; run(S, 'achClaim', ['all']); ok(S.gold > g1, 'забор после миграции работает')
  const S2 = E.migrate(JSON.parse(JSON.stringify(S)), T0); ok(S2.ac.k.kills === S.ac.k.kills && S2.ac.c.kills === S.ac.c.kills, 'повторная миграция ничего не меняет')
  S.ac.c.zzz = 5; S.ac.k.kills = 99; S.ac.it.fake = 1; S.ac.cc.nope = 2; const S3 = E.migrate(JSON.parse(JSON.stringify(S)), T0)
  ok(!('zzz' in S3.ac.c) && S3.ac.k.kills === 3 && !S3.ac.it.fake && !('nope' in S3.ac.cc), 'мусор в S.ac чистится') }
/* сброс героя сохраняет достижения */
{ const S = mk(); S.ac.c.kills = 7; S.ac.k.kills = 1; run(S, 'reset'); ok(S.ac.c.kills === 7 && S.ac.k.kills === 1, 'reset сохраняет S.ac'); run(S, 'create', ['Новый', 'fire']); ok(S.ac.k.kills === 1, 'новый герой наследует достижения') }

/* tuning */
{ T.applyTuning({ 'ach.gold.0': 777 }); const S = mk(); S.ac.c.kills = 100; const g0 = S.gold; run(S, 'daily'); run(S, 'achClaim', ['kills']); ok(S.gold >= g0 + 777, 'tuning меняет награду ступени')
  T.applyTuning({}); const S2 = mk(); S2.ac.c.kills = 100; const g1 = S2.gold; run(S2, 'daily'); run(S2, 'achClaim', ['kills']); ok(S2.gold - g1 < 777 + 200 && AC.gold[0] === 200, 'сброс возвращает значение') }
console.log('ach: все проверки пройдены (' + n + ')')
