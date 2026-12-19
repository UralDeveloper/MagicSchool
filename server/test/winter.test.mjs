// Тест зимнего события (движок без сервера). Запуск: node server/test/winter.test.mjs
import assert from 'node:assert/strict'
import * as E from '../../src/engine/engine.js'
import { WINTER, WCLICK, WUP, WSHOP, WSTORY, WACH, winterBossStats, winterCombo, winterPhase, winterDaily, WDAILY } from '../../src/data.js'

let n = 0; const ok = (c, m) => { assert.ok(c, m); console.log('ok', ++n, m) }
const T0 = Date.UTC(2026, 11, 25, 12), DAY = 864e5
const mk = (over = {}) => { const S = E.newState('Тест', 'fire', T0); S.lvl = 20; S.energy = 900; Object.assign(S, over); S.hp = E.maxHp(S); S.mp = E.maxMp(S); return S }
const run = (S, name, args = [], t = T0, rng = () => 0.5, extra = {}) => E.act(S, { lots: [] }, name, args, { now: t, rng, me: 1, players: () => null, touch() {}, ...extra })
const win = (S, t = T0) => { S.fight.mon.cur = 1; S.fight.mon.atk = [0, 0]; S.hp = E.maxHp(S); return run(S, 'attack', [], t, () => 0.99) }

/* окно времени */
ok(winterPhase(WINTER.startAt - 1) === 'before' && winterPhase(WINTER.startAt) === 'active' && winterPhase(WINTER.endAt) === 'active' && winterPhase(WINTER.endAt + 1000) === 'shop' && winterPhase(WINTER.shopEndAt + 1000) === 'over', 'фазы: до, событие, магазин, конец')
{ const S = mk(); run(S, 'winterEnter', [], WINTER.startAt - 1000); ok(!S.ev.in, 'до старта войти нельзя')
  run(S, 'winterEnter', [], T0, undefined, { winter: false }); ok(!S.ev.in, 'функция выключена в админке — вход закрыт')
  const lo = mk({ lvl: 2 }); run(lo, 'winterEnter'); ok(!lo.ev.in, 'ниже 3 уровня нельзя')
  run(S, 'winterEnter'); ok(S.ev.in === 1 && S.ev.sf === 50 && S.ev.story.includes('s1'), 'вход: сюжет «Первые огни» +50')
  run(S, 'winterHunt', [], WINTER.endAt + 5000); ok(!S.fight, 'после окончания бои закрыты') }

/* бои, награды, предел */
{ const S = mk(); run(S, 'winterEnter'); const sf0 = S.ev.sf
  run(S, 'winterHunt'); ok(S.fight && S.fight.ev && S.fight.zone === 'winter' && S.energy === 900 - WINTER.huntEn, 'охота во дворе: энергия и бой события')
  run(S, 'hunt', ['winter']); ok(S.fight.zone === 'winter', 'обычная охота зону события не открывает')
  win(S)
  ok(S.fight.over === 'win' && S.fight.loot.sf >= 4 && S.fight.loot.sf <= 8 && S.ev.c.kills === 1, 'победа над монстром: 4–8 снежинок')
  run(S, 'closeFight'); S.ev.lim.battle = 118; const s1 = S.ev.sf
  run(S, 'winterHunt'); win(S); ok(S.fight.loot.sf === 2 && S.ev.lim.battle === WINTER.cap.battle, 'дневной предел 120 с боёв')
  run(S, 'closeFight'); const s2 = S.ev.sf; run(S, 'winterHunt'); win(S); ok(S.fight.loot.sf === 0, 'сверх предела снежинки не идут')
  run(S, 'closeFight'); run(S, 'winterHunt', [], T0 + DAY); ok(S.fight, 'новые сутки: бой доступен'); win(S, T0 + DAY); ok(S.fight.loot.sf >= 4, 'новые сутки: предел сброшен') }

/* монстры по уровню */
{ const S = mk({ lvl: 3 }); run(S, 'winterEnter'); const ids = new Set()
  for (let i = 0; i < 12; i++) { run(S, 'winterHunt', [], T0, () => i / 12); ids.add(S.fight.mon.id); run(S, 'flee') ; S.fight = null }
  ok(ids.size === 1 && ids.has('snow_spirit'), 'на 3 уровне только снежные духи') }

/* босс */
{ const b8 = winterBossStats(8), b12 = winterBossStats(12), b20 = winterBossStats(20)
  ok(b8.hp === b12.hp && b20.hp === Math.round(b12.hp * (1 + 8 * 380 / 4200)) && b20.atk[1] > b12.atk[1], 'масштабирование босса выше 12 уровня')
  const S = mk(); run(S, 'winterEnter'); const sf0 = S.ev.sf
  run(S, 'winterBoss'); ok(S.fight && S.fight.boss && S.fight.mon.id === 'winter_king' && S.energy === 900 - WINTER.bossEn, 'бой с Королём Вечной Зимы')
  win(S, T0, 0); ok(S.fight.loot.sf === 60 && S.inv.relic >= 1 && S.boss.res === '' , 'первая победа дня: 60 снежинок и осколок реликта')
  run(S, 'closeFight'); S.ev.lim.battle = 0; const s1 = S.ev.sf; run(S, 'winterBoss'); win(S); ok(S.fight.loot.sf === 20 && S.ev.c.boss === 2, 'повторная победа: 20')
  run(S, 'closeFight'); const lo = mk({ lvl: 5 }); run(lo, 'winterEnter'); run(lo, 'winterBoss'); ok(!lo.fight, 'босс с 8 уровня')
  // механики: корона-щит на 4-м ходе, ярость ниже 30%
  const B = mk({ lvl: 30 }); run(B, 'winterEnter'); run(B, 'winterBoss'); B.fight.mon.cur = B.fight.mon.hp; B.fight.mon.atk = [0, 0]
  for (let i = 0; i < 4; i++) run(B, 'attack', [], T0, () => 0.99)
  ok(B.fight.mon.bt === 4 && (B.fight.mon.armor > 0 || B.fight.log.some(l => l.includes('Ледяная корона'))), 'ледяная корона срабатывает на 4-м ходе')
  const R = mk({ lvl: 30 }); run(R, 'winterEnter'); run(R, 'winterBoss'); R.fight.mon.cur = Math.round(R.fight.mon.hp * 0.2); run(R, 'attack', [], T0, () => 0.99)
  ok(R.fight.mon.enr === 1, 'ярость на 30% здоровья') }

/* кликер */
{ ok(winterCombo(10) === 1 && winterCombo(11) === 1.2 && winterCombo(26) === 1.5 && winterCombo(51) === 2, 'таблица комбо')
  const S = mk(); run(S, 'winterEnter'); const e0 = S.ev.e
  ok(e0 === 120, 'энергия 120'); run(S, 'winterClick', [5], T0, () => 0.99); ok(S.ev.e === 115 && S.ev.fs === 15, '5 кликов по 3 осколка, энергия тратится')
  run(S, 'winterClick', [1], T0 + 1000, () => 0.01); ok(S.ev.fs === 15 + 9, 'крит x3')
  run(S, 'winterClick', [100], T0 + 2000, () => 0.99); ok(S.ev.fs === 24 && S.ev.e === 114, 'антиспам: слишком много кликов за секунду отклонено')
  const C = mk(); run(C, 'winterEnter'); C.ev.lc = 0; run(C, 'winterClick', [30], T0, () => 0.99)
  // 10*3 + 15*3.6(4) + 5*4.5(5)
  ok(C.ev.fs === 10 * 3 + 15 * 4 + 5 * 5 && C.ev.cb === 30, 'комбо: множители 1.0 / 1.2 / 1.5 по серии')
  run(C, 'winterClick', [1], T0 + 5000, () => 0.99); ok(C.ev.cb === 1, 'пауза дольше 2 с сбрасывает серию (серверное время)')
  const R = mk(); run(R, 'winterEnter'); R.ev.e = 0; run(R, 'winterClick', [1]); ok(R.ev.fs === 0, 'без энергии клик отклонён')
  E.regenAll(R, T0 + 10 * 60000); ok(R.ev.e === 2, 'энергия +1 за 5 минут') }

/* улучшения, офлайн-сияние, конвертация */
{ const S = mk(); run(S, 'winterEnter'); S.ev.fs = 1000
  run(S, 'winterUp', ['power']); run(S, 'winterUp', ['crit']); run(S, 'winterUp', ['heart']); run(S, 'winterUp', ['glow'])
  ok(S.ev.fs === 1000 - 30 - 40 - 50 - 70 && E.winterPower(S) === 4 && Math.abs(E.winterCrit(S) - 0.09) < 1e-9 && E.winterMax(S) === 140, 'цены и эффекты 1 уровня улучшений')
  run(S, 'winterUp', ['nope']); run(S, 'winterUp', [1]); ok(S.ev.up.power === 1, 'неверные id отклонены')
  S.ev.fs = 5000; for (let i = 0; i < 6; i++) run(S, 'winterUp', ['power']); ok(S.ev.up.power === 5 && S.ev.fs === 5000 - (60 + 110 + 180 + 280), 'максимум 5 уровней')
  const t = Date.now(); S.ev.gt = T0; S.ev.fs = 0; const tot0 = S.ev.c.tot || 0; E.regenAll(S, T0 + 3 * 36e5 + 1); ok(S.ev.fs === 30, 'Тихое сияние: 10 в час')
  S.ev.fs = 0; E.regenAll(S, T0 + 3 * 36e5 + 1 + 20 * 36e5); ok(S.ev.fs === 80, 'сияние копится не больше 8 часов')
  const T2 = T0 + 3 * DAY; S.ev.up.glow = 0; S.ev.fs = 2000; run(S, 'winterConvert', [30], T2); ok(S.ev.fs === 1400 && S.ev.lim.clicker === 30, 'конвертация 20 осколков = 1 снежинка')
  run(S, 'winterConvert', [30], T2); ok(S.ev.fs === 1400, 'дневной предел 50 снежинок')
  run(S, 'winterConvert', [20], T2); ok(S.ev.lim.clicker === 50 && S.ev.fs === 1000, 'до предела можно добрать')
  run(S, 'winterConvert', [1.5], T2); run(S, 'winterConvert', [0], T2); ok(S.ev.fs === 1000, 'неверные количества отклонены') }

/* контрольные награды кликера */
{ const S = mk(); run(S, 'winterEnter'); S.ev.c.tot = 0; S.ev.e = 120; const sf0 = S.ev.sf
  S.ev.c.tot = 300; run(S, 'winterClick', [1]); ok(S.ev.ms.includes(300) && S.ev.sf >= sf0 + 50, '300 осколков: снежинки')
  const g0 = S.gold; S.ev.c.tot = 1000; run(S, 'winterClick', [1], T0 + 500); ok(S.ev.ms.includes(1000) && S.gold > g0, '1000 осколков: сундук')
  S.ev.c.tot = 5000; run(S, 'winterClick', [1], T0 + 900); ok(S.titles.includes('tw_spark') && S.ev.own.sk_rime, '2500: титул, 5000: облик кристалла') }

/* магазин */
{ const S = mk(); run(S, 'winterEnter'); S.ev.sf = 10000; ok(Object.keys(WSHOP).length === 11, '11 товаров в магазине')
  run(S, 'winterBuy', ['w_owl']); run(S, 'winterBuy', ['w_owl']); ok(S.ev.own.owl && S.ev.sf === 10000 - 1200, 'сова: один раз, флаг владения')
  run(S, 'winterBuy', ['w_chest']); run(S, 'winterBuy', ['w_chest']); run(S, 'winterBuy', ['w_chest']); ok(S.ev.shop.w_chest === 2, 'лимит сундуков 2')
  const g = S.gems; run(S, 'winterBuy', ['w_gems']); ok(S.gems === g + 10, 'алмазы ×10')
  run(S, 'winterBuy', ['w_title']); ok(S.titles.includes('tw_herald'), 'титул «Вестник зимы»')
  run(S, 'winterBuy', ['w_frame']); run(S, 'winterBuy', ['w_skin']); run(S, 'winterBuy', ['w_crown']); ok(S.ev.own.frame && S.ev.own.crown && S.ev.own.sk_heart && S.ev.opt.skin === 'heart', 'рамка, облик кристалла и корона')
  ok(S.ev.c.buys === 8 && S.ev.ach['wf-09'] && S.ev.ach['wf-10'] && S.titles.includes('tw_owl'), 'достижения: коллекционер и сова')
  run(S, 'winterSet', ['frame', 0]); ok(S.ev.opt.frame === 0, 'рамку можно скрыть'); run(S, 'winterSet', ['skin', 'rime']); ok(S.ev.opt.skin === 'heart', 'чужой облик выбрать нельзя')
  const P = mk(); run(P, 'winterEnter'); P.ev.sf = 5000; run(P, 'winterBuy', ['w_heal']); ok(P.inv.heal === 5 && P.ev.sf === 4940, 'зелья ×5 за 60')
  run(P, 'winterBuy', ['w_nope']); run(P, 'winterBuy', [{}]); ok(P.ev.sf === 4940, 'неверные товары отклонены')
  const L = mk(); run(L, 'winterEnter'); L.ev.sf = 2000; run(L, 'winterBuy', ['w_owl'], WINTER.endAt + 3600e3); ok(L.ev.own.owl, 'после окончания магазин работает')
  run(L, 'winterBuy', ['w_chest'], WINTER.shopEndAt + 3600e3); ok(!L.ev.shop.w_chest, 'после shopEndAt магазин закрыт')
  const N = mk(); run(N, 'winterBuy', ['w_heal']); ok(!N.inv.heal, 'без входа в событие купить нельзя') }

/* сюжет, ежедневные, еженедельные */
{ ok(WSTORY.reduce((a, t) => a + t.sf, 0) === 1000 && WACH.length === 12, 'сюжет даёт 1000 снежинок, 12 достижений')
  const S = mk(); run(S, 'winterEnter'); S.ev.c.kills = 5; S.ev.c.wolf = 3; S.ev.c.spirit = 3; S.ev.c.tot = 300; S.ev.c.brew = 5; S.ev.c.aw = 3; S.ev.c.boss = 3
  run(S, 'winterSet', ['skin', 'base']); ok(S.ev.story.length === 10 && S.ev.own.frame && S.ev.ach['wf-11'], 'вся цепочка: 10 заданий, рамка, достижение «Свет в окнах»')
  ok(S.ev.tsf >= 1000, 'награды сюжета начислены')
  const d = winterDaily(Math.floor(T0 / DAY)); ok(d.length === 5 && new Set(d).size === 5 && d.every(x => WDAILY.some(y => y.id === x)), '5 разных ежедневных из пула')
  const D = mk(); run(D, 'winterEnter', [], T0); run(D, 'winterSet', ['skin', 'base'], T0); const ids = D.ev.dq, sf = D.ev.sf
  for (const id of ids) { const t = WDAILY.find(x => x.id === id); D.ev.dp[t.k] = t.need }
  run(D, 'winterSet', ['skin', 'base'], T0); ok(D.ev.dd.length === 5 && D.ev.sf - sf === 5 * 20 + 25, 'ежедневные: 20 за каждое и +25 за все (125)')
  run(D, 'winterSet', ['skin', 'base'], T0); ok(D.ev.sf - sf === 125, 'повторно не выдаётся')
  run(D, 'winterSet', ['skin', 'base'], T0 + DAY); ok(D.ev.dd.length === 0 && D.ev.dq.length === 5, 'новые сутки: новый набор')
  const W = mk(); run(W, 'winterEnter'); W.ev.wp.kills = 15; W.ev.wp.boss = 5; const s0 = W.ev.sf; run(W, 'winterSet', ['skin', 'base']); ok(W.ev.wd.length === 2 && W.ev.sf - s0 === 240, 'еженедельные по 120') }

/* учёба, варка, урожай считаются */
{ const S = mk(); run(S, 'winterEnter'); S.gold = 1e5; run(S, 'lesson', ['spell', 'lec']); ok(S.ev.dp.study === 5, 'энергия на учёбу считается') }

/* миграция и очистка */
{ const S = mk(); const raw = JSON.parse(JSON.stringify(S)); delete raw.ev; const M = E.migrate(raw, T0); ok(M.ev && M.ev.sf === 0 && !M.ev.in, 'старое сохранение без ev мигрирует')
  raw.ev = { in: 1, sf: -5, fs: 'x', up: { power: 99, evil: 3 }, c: { kills: 7, bad: 1 }, own: { frame: 1, hack: 1 }, opt: { skin: 'rime' }, story: ['s1', 'zz'] }
  const M2 = E.migrate(raw, T0); ok(M2.ev.sf === 0 && M2.ev.fs === 0 && M2.ev.up.power === 5 && !M2.ev.up.evil && M2.ev.c.kills === 7 && !M2.ev.c.bad && !M2.ev.own.hack && M2.ev.opt.skin === 'base' && M2.ev.story.length === 1, 'мусор в ev очищается') }

/* параметры запуска из конфигурации (ctx.evc) */
{ const evc = (o = {}) => ({ id: WINTER.id, startAt: WINTER.startAt, endAt: WINTER.endAt, shopEndAt: WINTER.shopEndAt, lvl: WINTER.lvl, cap: { ...WINTER.cap }, ...o })
  const c1 = evc({ startAt: T0 + 10 * DAY, endAt: T0 + 20 * DAY, shopEndAt: T0 + 25 * DAY })
  ok(winterPhase(T0, c1) === 'before' && winterPhase(T0 + 11 * DAY, c1) === 'active' && winterPhase(T0 + 22 * DAY, c1) === 'shop' && winterPhase(T0 + 30 * DAY, c1) === 'over', 'winterPhase читает даты из конфигурации')
  { const S = mk(); run(S, 'winterEnter', [], T0, undefined, { evc: c1 }); ok(!S.ev.in, 'даты из конфига: до старта войти нельзя')
    run(S, 'winterEnter', [], T0 + 11 * DAY, undefined, { evc: c1 }); ok(S.ev.in === 1, 'даты из конфига: событие идёт, вход открыт')
    run(S, 'winterHunt', [], T0 + 21 * DAY, undefined, { evc: c1 }); ok(!S.fight, 'после конца по конфигу бои закрыты') }
  { const S = mk({ lvl: 5 }); run(S, 'winterEnter', [], T0, undefined, { evc: evc({ lvl: 10 }) }); ok(!S.ev.in, 'минимальный уровень из конфига')
    run(S, 'winterEnter', [], T0, undefined, { evc: evc({ lvl: 5 }) }); ok(S.ev.in === 1, 'уровень 5 по конфигу — вход открыт') }
  { const S = mk(); const x = { evc: evc({ cap: { battle: 10, clicker: 3, arena: 25 } }) }; run(S, 'winterEnter', [], T0, undefined, x); S.ev.fs = 1000
    ok(E.winterLeft(S, 'clicker') === 3, 'остаток лимита конвертации 3')
    run(S, 'winterConvert', [5], T0, undefined, x); ok(S.ev.fs === 1000, 'конвертация сверх лимита из конфига отклонена')
    run(S, 'winterConvert', [3], T0, undefined, x); ok(S.ev.fs === 1000 - 3 * WCLICK.rate && S.ev.lim.clicker === 3, 'лимит конвертации 3 из конфига')
    run(S, 'winterConvert', [1], T0, undefined, x); ok(S.ev.lim.clicker === 3, 'сверх лимита ничего не выдано')
    run(S, 'winterHunt', [], T0, undefined, x); win(S, T0); S.ev.lim.battle = 8; run(S, 'closeFight', [], T0, undefined, x); run(S, 'winterHunt', [], T0, undefined, x); const sf = S.ev.sf; S.fight.mon.cur = 1; S.fight.mon.atk = [0, 0]; run(S, 'attack', [], T0, () => 0.99, x)
    ok(S.fight.loot.sf <= 2 && S.ev.lim.battle <= 10, 'дневной предел боёв из конфига') }
  // предпросмотр = раскрытые даты в ctx.evc: работает до старта
  { const S = mk(), pv = evc({ startAt: T0 - 1000 }); const t = WINTER.startAt - 5 * DAY
    run(S, 'winterEnter', [], t, undefined, {}); ok(!S.ev.in, 'без предпросмотра до старта закрыто')
    run(S, 'winterEnter', [], t, undefined, { evc: evc({ startAt: t - 1000 }) }); ok(S.ev.in === 1, 'предпросмотр: вход до старта') }
}
console.log('winter: все проверки пройдены (' + n + ')')
