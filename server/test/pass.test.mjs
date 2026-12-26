// Тест боевого пропуска «Лунный пропуск» (движок без сервера). Запуск: node server/test/pass.test.mjs
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import * as E from '../../src/engine/engine.js'
import { WINTER, EQUIP } from '../../src/data.js'
import { PASS, PASS_FREE, PASS_PAID, passLevel, passReady } from '../../src/pass.js'
import { PACKS } from '../../src/shop.js'
import { ACTION_FEATURE, FEATURES } from '../../src/features.js'
import { createPay } from '../pay.js'

let n = 0; const ok = (c, m) => { assert.ok(c, m); console.log('ok', ++n, m) }
const T0 = Date.UTC(2026, 11, 25, 12), DAY = 864e5
const mk = (over = {}) => { const S = E.newState('Тест', 'fire', T0); S.lvl = 20; S.energy = 900; S.gems = 500; Object.assign(S, over); S.hp = E.maxHp(S); S.mp = E.maxMp(S); return S }
const run = (S, name, args = [], t = T0, rng = () => 0.5, extra = {}) => E.act(S, { lots: [] }, name, args, { now: t, rng, me: 1, players: () => null, touch() {}, ...extra })
const win = (S, t = T0) => { S.fight.mon.cur = 1; S.fight.mon.atk = [0, 0]; S.hp = E.maxHp(S); return run(S, 'attack', [], t, () => 0.99) }
const inEv = () => { const S = mk(); run(S, 'winterEnter'); S.ev.dq = ['wd_study']; S.ev.day = Math.floor(T0 / DAY); return S }

ok(FEATURES.pass && ACTION_FEATURE.passClaim === 'pass' && ACTION_FEATURE.passBuy === 'pass', 'функция pass и действия привязаны')
ok(PACKS.pass && PACKS.pass.pass === true && PACKS.pass.stars === 350, 'набор пропуска в PACKS')
ok(PASS_FREE.length === 30 && PASS_PAID.length === 30 && PASS_PAID.some(r => r.frame) && PASS_PAID.some(r => r.title) && PASS_PAID.some(r => r.egg !== undefined) && PASS_PAID.some(r => r.gear && r.gear.q >= 3) && PASS_PAID.every(r => !r.gear || EQUIP[r.gear.id]), 'награды: 30 уровней, платная ветка с рамкой, титулом, яйцом, редким снаряжением')

/* очки за бои */
{ const S = inEv(); ok(S.pass && S.pass.pts === 0, 'новое состояние: 0 очков')
  run(S, 'winterHunt'); win(S); ok(S.pass.pts === PASS.pts.mob, 'победа над монстром двора: очки')
  run(S, 'closeFight'); run(S, 'winterBoss'); win(S); ok(S.pass.pts === PASS.pts.mob + PASS.pts.boss, 'первый босс дня: очки за босса')
  run(S, 'closeFight'); run(S, 'winterBoss'); win(S); ok(S.pass.pts === PASS.pts.mob + PASS.pts.boss + PASS.pts.bossRepeat, 'повторный босс: меньше очков')
  const T = inEv(); T.pass.d = { d: Math.floor(T0 / DAY), n: PASS.battleCap - 1 }; const p0 = T.pass.pts
  run(T, 'winterHunt'); win(T); run(T, 'closeFight'); run(T, 'winterHunt'); win(T); ok(T.pass.pts - p0 === 1 && T.pass.d.n === PASS.battleCap, 'дневной предел очков из боёв')
  run(T, 'closeFight'); run(T, 'winterHunt', [], T0 + DAY); win(T, T0 + DAY); ok(T.pass.pts - p0 === 1 + PASS.pts.mob, 'новые сутки: предел сброшен')
  const O = mk(); run(O, 'winterHunt'); ok(O.pass.pts === 0, 'без входа в событие очков нет') }
/* задания */
{ const S = inEv(); S.ev.dp = {}; S.ev.dd = []; S.ev.dq = ['wd_mobs', 'wd_boss', 'wd_shards', 'wd_conv', 'wd_brew']; S.ev.day = Math.floor(T0 / DAY)
  S.ev.dp.kills = 5; run(S, 'daily'); ok(S.ev.dd.includes('wd_mobs') && S.pass.pts === PASS.pts.daily, 'ежедневное задание: очки')
  S.ev.dp.boss = 1; S.ev.dp.tot = 999; S.ev.dp.conv = 99; S.ev.dp.brew = 9; run(S, 'daily')
  ok(S.ev.dd.length === 5 && S.pass.pts === PASS.pts.daily * 5 + PASS.pts.dailyAll, 'все ежедневные: бонус')
  S.ev.wp.kills = 99; run(S, 'daily'); ok(S.ev.wd.includes('ww_mobs') && S.pass.pts === PASS.pts.daily * 5 + PASS.pts.dailyAll + PASS.pts.weekly, 'недельное задание: очки') }
/* после окончания события очки не идут */
{ const S = inEv(); S.ev.dq = ['wd_mobs']; S.ev.dp.kills = 5; run(S, 'daily', [], WINTER.endAt + 5000); ok(S.pass.pts === 0, 'после окончания окна очки не начисляются') }

/* уровни и награды */
{ const S = inEv(); S.pass.pts = PASS.per * 3
  ok(passLevel(S) === 3 && passReady(S) === 3, 'уровень 3: 3 награды свободной ветки')
  const g0 = S.gold, r = run(S, 'passClaim', [1, 'f']); ok(r.ok && S.gold === g0 + PASS_FREE[0].gold && S.pass.claimedF.includes(1), 'уровень 1: награда выдана')
  const g1 = S.gold; ok(!run(S, 'passClaim', [1, 'f']).ok && S.gold === g1, 'повторный забор отклонён')
  ok(!run(S, 'passClaim', [5, 'f']).ok && !run(S, 'passClaim', [2, 'p']).ok, 'недостигнутый уровень и платная без покупки отклонены')
  ok(!run(S, 'passClaim', [99, 'f']).ok && !run(S, 'passClaim', [1, 'x']).ok && !run(S, 'passClaim', [-1]).ok && !run(S, 'passClaim', ['a']).ok, 'неверные данные отклонены')
  run(S, 'passClaim', [0]); ok(S.pass.claimedF.length === 3 && S.pass.claimedP.length === 0 && passReady(S) === 0, 'забрать всё: только свободная ветка')
  S.pass.paid = 1; ok(passReady(S) === 3, 'после покупки платные награды доступны')
  const gm = S.gems; run(S, 'passClaim', [0]); ok(S.pass.claimedP.length === 3 && S.gems === gm + PASS_PAID.slice(0, 3).reduce((a, r) => a + (r.gems || 0), 0), 'платная ветка: алмазы')
  const gt = S.gems; run(S, 'passClaim', [0]); ok(S.gems === gt, 'повторно ничего') }
/* яйца, снаряжение, титул, рамка */
{ const S = inEv(); S.pass.paid = 1; S.pass.pts = PASS.per * 30; S.gear = []; S.pets.eggs = []
  const r = run(S, 'passClaim', [0]); ok(r.ok && S.pass.claimedF.length === 30 && S.pass.claimedP.length === 30, 'все 30 уровней обеих веток забраны')
  ok(S.pets.eggs.length === PASS_FREE.concat(PASS_PAID).filter(x => x.egg !== undefined).length, 'яйца питомцев выданы')
  const st = S.gear.find(g => g.id === 'staff_frost'); ok(st && st.q === 4 && st.m && st.m.length > 0, 'легендарный посох с модами')
  ok(S.titles.includes('ps_walker') && S.titles.includes('ps_moon') && S.ev.own.frame === 1, 'титулы и зимняя рамка')
  const g = E.migrate(JSON.parse(JSON.stringify(S))); ok(g.pass.claimedP.length === 30 && g.pass.paid === 1 && g.titles.includes('ps_moon'), 'сохранение переживает загрузку') }
/* полные сумки не теряют награду */
{ const S = inEv(); S.pass.paid = 1; S.pass.pts = PASS.per * 5; S.pets.eggs = Array(12).fill({ r: 0, el: '' })
  run(S, 'passClaim', [0]); ok(!S.pass.claimedP.includes(5) && S.pass.claimedP.includes(4), 'сумка яиц полна: награда ждёт, остальные выданы')
  S.pets.eggs.pop(); run(S, 'passClaim', [0]); ok(S.pass.claimedP.includes(5), 'место освободилось: награда выдана') }
/* докупка уровней */
{ const S = inEv(); S.pass.pts = 150; const g0 = S.gems
  ok(run(S, 'passBuy', [2]).ok && passLevel(S) === 2 && S.pass.pts === PASS.per * 2 && S.gems === g0 - 2 * PASS.gems, 'докупка 2 уровней за алмазы')
  S.gems = 1; ok(!run(S, 'passBuy', [1]).ok && passLevel(S) === 2, 'не хватает алмазов')
  S.gems = 9999; ok(!run(S, 'passBuy', [29]).ok && !run(S, 'passBuy', [0]).ok && !run(S, 'passBuy', [1.5]).ok, 'выше 30, нуль и дробь отклонены')
  ok(!run(S, 'passBuy', [1], WINTER.endAt + 5000).ok, 'после окончания окна докупка закрыта') }
/* очистка сохранения */
{ const S = E.migrate({ ...mk(), pass: { id: PASS.id, pts: 1e12, paid: 5, claimedF: [1, 1, 99, 'x', 2], claimedP: 'z' } })
  ok(S.pass.pts === PASS.max * PASS.per && S.pass.paid === 1 && S.pass.claimedF.join() === '1,2' && S.pass.claimedP.length === 0, 'cleanPass: очки, флаг, ступени')
  ok(E.migrate({ ...mk(), pass: { id: 'other', pts: 500, paid: 1 } }).pass.pts === 0, 'пропуск другого события сбрасывается') }

/* оплата Stars */
{ const mkPay = S => createPay({ db: new DatabaseSync(':memory:'), tgApi: async () => ({ ok: true, result: 'link' }), getPlayer: id => id === 1 ? S : null, persist() {}, touch() {} })
  const S = inEv(), pay = mkPay(S)
  const msg = ch => ({ from: { id: 1 }, successful_payment: { invoice_payload: '1:pass', currency: 'XTR', total_amount: PACKS.pass.stars, telegram_payment_charge_id: ch } })
  const g0 = S.gems, real = Date.now
  Date.now = () => T0
  ok((await pay.invoice(1, 'pass')).link === 'link', 'счёт в окне события создаётся')
  pay.paid(msg('p1')); ok(S.pass.paid === 1 && S.gems === g0, 'оплата: флаг платной ветки, алмазы не начисляются')
  pay.paid(msg('p1')); ok(S.pass.paid === 1, 'повтор платежа безвреден')
  ok((await pay.invoice(1, 'pass')).error, 'второй счёт на купленный пропуск не создаётся')
  Date.now = () => T0; ok((await mkPay(mk()).invoice(1, 'pass')).error, 'без входа в событие счёт не создаётся')
  Date.now = () => WINTER.endAt + 5000; ok((await mkPay(inEv()).invoice(1, 'pass')).error, 'вне окна события счёт не создаётся')
  Date.now = real }
console.log('pass ok')
