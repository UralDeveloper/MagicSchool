import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { createPay } from '../pay.js'
import * as E from '../../src/engine/engine.js'
const db = new DatabaseSync(':memory:'), S = E.migrate(null); S.name = 'T'; S.lvl = 5
const calls = []
const pay = createPay({ db, tgApi: async (m, d) => { calls.push([m, d]); return { ok: true, result: 'link' } }, getPlayer: id => id === 1 ? S : null, persist() {}, touch() {} })
const msg = (pack, ch, amt) => ({ from: { id: 1 }, successful_payment: { invoice_payload: '1:' + pack, currency: 'XTR', total_amount: amt, telegram_payment_charge_id: ch } })
const g0 = S.gems
pay.paid(msg('g50', 'a', 50)); assert.equal(S.gems, g0 + 100)       // первая покупка x2
pay.paid(msg('g50', 'a', 50)); assert.equal(S.gems, g0 + 100)       // повтор того же платежа
pay.paid(msg('g50', 'b', 50)); assert.equal(S.gems, g0 + 150)       // вторая покупка без бонуса
pay.paid(msg('g50', 'c', 1)); assert.equal(S.gems, g0 + 200)        // сумма из счёта проверяется в preCheckout, не здесь
const gold = S.gold; pay.paid(msg('starter', 'd', 99)); assert.equal(S.gold, gold + 5000)
assert.ok((await pay.invoice(1, 'starter')).error)                   // второй раз нельзя
assert.ok((await pay.invoice(1, 'nope')).error)
assert.equal((await pay.invoice(1, 'g150')).link, 'link')
await pay.preCheckout({ id: 'q', from: { id: 1 }, currency: 'XTR', total_amount: 1, invoice_payload: '1:g150' })
assert.equal(calls.at(-1)[1].ok, false)
await pay.preCheckout({ id: 'q', from: { id: 1 }, currency: 'XTR', total_amount: 150, invoice_payload: '1:g150' })
assert.equal(calls.at(-1)[1].ok, true)
console.log('pay ok')
