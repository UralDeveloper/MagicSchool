// Тест рекламы за награду (движок без сервера). Запуск: node server/test/ads.test.mjs
import assert from 'node:assert/strict'
import * as E from '../../src/engine/engine.js'
import { ADS } from '../../src/ads.js'
import { ACTION_FEATURE, FEATURES } from '../../src/features.js'
import * as T from '../../src/tuning.js'

let n = 0; const ok = (c, m) => { assert.ok(c, m); console.log('ok', ++n, m) }
const T0 = Date.UTC(2026, 11, 26, 12)
const mk = (over = {}) => { const S = E.newState('Тест', 'fire', T0); S.lvl = 10; S.energy = 20; S.gold = 1000; Object.assign(S, over); S.hp = E.maxHp(S); return S }
const run = (S, name, args = [], t = T0, extra = {}) => E.act(S, { lots: [] }, name, args, { now: t, rng: () => 0.5, me: 7, players: () => null, touch() {}, ...extra })
const sec = s => s * 1000

ok(['adStart', 'adClaim'].every(a => ACTION_FEATURE[a] === 'ads') && FEATURES.ads, 'действия привязаны к функции ads')

/* без билета награды нет */
{ const S = mk(); const r = run(S, 'adClaim', ['energy']); ok(!r.ok && S.energy === 20 && S.ads.n === 0, 'adClaim без билета отклонён')
  run(S, 'adStart', ['energy']); ok(S.ads.tk && S.ads.tk.k === 'energy' && S.ads.tk.at === T0, 'билет выдан сервером')
  ok(!run(S, 'adClaim', ['energy'], T0 + sec(ADS.min - 1)).ok && S.energy === 20, 'раньше минимума секунд — нет награды')
  ok(!run(S, 'adClaim', ['loot'], T0 + sec(ADS.min)).ok, 'билет другого вида не подходит')
  run(S, 'adStart', ['energy'], T0 + sec(10)); ok(S.ads.tk.at === T0, 'повторный adStart не сдвигает время билета')
  ok(run(S, 'adClaim', ['energy'], T0 + sec(ADS.min)).ok && S.energy === 20 + ADS.energy && S.ads.n === 1 && !S.ads.tk, 'после паузы награда выдана, билет сгорел')
  ok(!run(S, 'adClaim', ['energy'], T0 + sec(ADS.min + 1)).ok && S.energy === 20 + ADS.energy, 'повторный claim по тому же билету отклонён') }

/* пачкой нельзя: пауза и лимит в сутки */
{ const S = mk({ energy: 0 }); let t = T0, got = 0
  for (let i = 0; i < 6; i++) { run(S, 'adStart', ['energy'], t); t += sec(ADS.min); if (run(S, 'adClaim', ['energy'], t).ok) got++; t += sec(1) }
  ok(got === 1, 'подряд без паузы: одна награда, а не ' + got)
  t = T0; const B = mk({ energy: 0 }); got = 0
  for (let i = 0; i < 30; i++) { run(B, 'adStart', ['energy'], t); t += sec(ADS.min); if (run(B, 'adClaim', ['energy'], t).ok) got++; t += sec(ADS.cd); B.energy = 0 }
  ok(got === ADS.daily && B.ads.n === ADS.daily, 'с паузами всё равно не больше ' + ADS.daily + ' в сутки')
  const C = mk({ energy: 0 }); C.ads = { day: Math.floor(t / 864e5), n: ADS.daily, last: 0, tk: null }
  run(C, 'adStart', ['energy'], t); ok(!C.ads.tk, 'при исчерпанном лимите билет не выдаётся')
  run(C, 'adStart', ['loot'], t + 864e5); ok(!!C.ads.tk && C.ads.n === 0, 'в новые сутки лимит сброшен') }

/* ранний билет-подделка: клиент не может записать tk, состояние чистится */
{ const S = mk(); S.ads = { day: 1, n: 0, last: 0, tk: { k: 'energy', at: T0 - 1e9 } }
  const r = run(S, 'adClaim', ['energy']); ok(!r.ok && S.energy === 20 && !S.ads.tk, 'просроченный билет не работает') }
{ const L = E.cleanAds({ day: 'x', n: -5, last: 'q', tk: { k: 'bad', at: 1 } }); ok(L.n === 0 && L.tk === null && L.last === 0, 'мусорный S.ads чистится при загрузке') }

/* виды наград */
{ const S = mk({ energy: 999 }); run(S, 'adStart', ['energy']); ok(!S.ads.tk, 'энергия полная — билет на энергию не выдаётся') }
{ const S = mk(); run(S, 'adStart', ['loot']); run(S, 'adClaim', ['loot'], T0 + sec(ADS.min))
  ok(S.enc.buffs.some(b => b.k === 'gold' && b.v === ADS.mul && b.n === 1) && S.enc.buffs.some(b => b.k === 'xp' && b.v === ADS.mul && b.n === 1), 'x2: баффы золота и опыта на 1 бой')
  run(S, 'adStart', ['loot'], T0 + sec(1000)); ok(!S.ads.tk, 'бафф уже действует — второй не накапливается')
  const A = mk(), B = mk(); B.enc.buffs.push({ k: 'gold', v: ADS.mul, n: 1 })
  const fight = X => { run(X, 'hunt', ['forest'], T0); X.fight.mon.cur = 1; X.fight.mon.atk = [0, 0]; run(X, 'attack', [], T0); return X.gold - 1000 }
  const g0 = fight(A), g1 = fight(B); ok(g1 >= g0 * 2 - 1 && g1 > g0, 'бафф реально удваивает золото боя: ' + g0 + ' -> ' + g1)
  ok(!B.enc.buffs.some(b => b.k === 'gold'), 'после боя бафф снят') }
{ const S = mk(); S.clicker.e = 10; run(S, 'adStart', ['crystal']); run(S, 'adClaim', ['crystal'], T0 + sec(ADS.min)); ok(S.clicker.e === 10 + ADS.click, 'кристалл: +' + ADS.click + ' энергии') }
{ const S = mk(); ok(!run(S, 'adStart', ['gold']).ok && !S.ads.tk, 'неизвестный вид отклонён') }
{ const S = mk(); run(S, 'adStart', ['energy'], T0, { ads: false }); ok(!S.ads.tk, 'функция выключена — билета нет') }

/* tuning */
{ const cat = T.catalog ? T.catalog() : null; ok(typeof ADS.daily === 'number', 'числа в src/ads.js') }
console.log('ads: все проверки пройдены')
