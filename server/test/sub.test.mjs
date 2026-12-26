// Тест «Лунного абонемента». Запуск: node server/test/sub.test.mjs
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { createPay } from '../pay.js'
import * as E from '../../src/engine/engine.js'
import { SUB, SUB_DAY, addSub, subCanBuy } from '../../src/sub.js'
import { PACKS } from '../../src/shop.js'
import { ACTION_FEATURE } from '../../src/features.js'
import { HERBS, TW } from '../../src/data.js'
const T0 = Date.UTC(2026, 11, 26, 10), W = { lots: [] }
const ctx = t => ({ now: t, rng: () => 0.5, me: 1, players: () => null, touch() {}, mail() {} })
const run = (S, t, a, ...args) => E.act(S, W, a, args, ctx(t))
const mk = lvl => { const S = E.newState('Т', 'fire', T0); S.lvl = lvl; return S }
const S = mk(12)

// без подписки забор отклонён
run(S, T0, 'subClaim')
const gems0 = S.gems; run(S, T0, 'subClaim'); assert.equal(S.gems, gems0)
const base = E.title(S)
// срок: складывается, истёкший считается от «сейчас», есть потолок
assert.ok(PACKS.moon.sub && PACKS.moon.stars === SUB.stars && PACKS.moon.days === SUB.days)
addSub(S, T0); assert.equal(S.sub.until, T0 + 30 * SUB_DAY)
addSub(S, T0 + 5 * SUB_DAY); assert.equal(S.sub.until, T0 + 60 * SUB_DAY)
S.sub.until = T0 - 1; addSub(S, T0); assert.equal(S.sub.until, T0 + 30 * SUB_DAY)
assert.ok(subCanBuy(S, T0) && !subCanBuy({ sub: { until: T0 + 170 * SUB_DAY } }, T0))
assert.equal(ACTION_FEATURE.subClaim, 'sub')
// забор раз в сутки по UTC
S.arena.tk = 2
run(S, T0, 'subClaim'); assert.equal(S.gems, gems0 + SUB.gems); assert.equal(S.arena.tk, 2 + SUB.tickets)
run(S, T0 + 3600e3, 'subClaim'); assert.equal(S.gems, gems0 + SUB.gems, 'второй раз в сутки нельзя')
S.arena.tk = 10; run(S, T0 + SUB_DAY, 'subClaim'); assert.equal(S.gems, gems0 + 2 * SUB.gems); assert.equal(S.arena.tk, 10, 'билеты не выше потолка арены')
assert.notEqual(base, SUB.title); assert.equal(E.title(S), SUB.title)
// после окончания забрать нельзя, титул обычный
S.sub.until = T0; run(S, T0 + 2 * SUB_DAY, 'subClaim'); assert.equal(S.gems, gems0 + 2 * SUB.gems)
assert.equal(E.title(S), base)
// migrate чистит мусор
assert.deepEqual(E.migrate({ sub: { until: 'x', claimed: 1e99 } }, T0).sub, { until: 0, claimed: 1e7 })
assert.deepEqual(E.migrate({ sub: 5 }, T0).sub, { until: 0, claimed: -1 })

// трава растёт быстрее на SUB.grow
const herb = Object.keys(HERBS)[0]
const grow = on => { const P = mk(5); P.energy = 100; P.gold = 1e6; if (on) P.sub.until = T0 + SUB_DAY; run(P, T0, 'plant', 0, herb); return P.plots[0].t }
const a = grow(false), b = grow(true); assert.ok(a > 0 && Math.abs(b - a / (1 + SUB.grow)) < 1, 'трава быстрее: ' + a + ' -> ' + b)
// башня: лишний забег в сутки только с абонементом
for (const on of [false, true]) {
  const P = mk(30); P.hp = 1e5; P.energy = 1e5; P.tower.runsToday = TW.perDay; P.tower.day = Math.floor(T0 / 864e5)
  if (on) P.sub.until = T0 + SUB_DAY
  run(P, T0, 'towerStart', 1); assert.equal(!!P.tower.run, on, 'башня сверх лимита, абонемент=' + on)
}

// оплата: срок, повтор платежа, потолок
const db = new DatabaseSync(':memory:'), P = E.migrate(null, Date.now()); P.name = 'Т'; P.lvl = 5
const pay = createPay({ db, tgApi: async () => ({ ok: true, result: 'link' }), getPlayer: id => id === 1 ? P : null, persist() {}, touch() {} })
const msg = ch => ({ from: { id: 1 }, successful_payment: { invoice_payload: '1:moon', currency: 'XTR', total_amount: SUB.stars, telegram_payment_charge_id: ch } })
const gm = P.gems, t1 = Date.now()
pay.paid(msg('m1')); assert.ok(Math.abs(P.sub.until - (t1 + 30 * SUB_DAY)) < 5000); assert.equal(P.gems, gm, 'алмазы не выдаются')
pay.paid(msg('m1')); assert.ok(P.sub.until < t1 + 31 * SUB_DAY, 'повтор платежа не продлевает')
pay.paid(msg('m2')); assert.ok(Math.abs(P.sub.until - (t1 + 60 * SUB_DAY)) < 5000, 'срок складывается')
assert.equal((await pay.invoice(1, 'moon')).link, 'link')
P.sub.until = Date.now() + 170 * SUB_DAY; assert.ok((await pay.invoice(1, 'moon')).error, 'сверх потолка нельзя')
console.log('sub ok')
