// Тест косметики за Stars и набора возвращения/праздника. Запуск: node server/test/cosmetics.test.mjs
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { createPay } from '../pay.js'
import * as E from '../../src/engine/engine.js'
import { COS, BACK, cosTitleKey } from '../../src/cosmetics.js'
import { PACKS, packOpen, isCosPack } from '../../src/shop.js'
import { COS_TITLES } from '../../src/data.js'

let n = 0; const ok = (c, m) => { assert.ok(c, m); console.log('ok', ++n, m) }
const T0 = Date.UTC(2026, 11, 22, 12), D = 864e5
const run = (S, name, args = [], t = T0) => E.act(S, { lots: [] }, name, args, { now: t, rng: () => 0.5, me: 1, players: () => null, touch() {} })
const mk = () => { const S = E.newState('Тест', 'fire', T0); S.lvl = 5; return S }
const msg = (pack, ch, amt) => ({ from: { id: 1 }, successful_payment: { invoice_payload: '1:' + pack, currency: 'XTR', total_amount: amt, telegram_payment_charge_id: ch } })

ok(Object.values(COS).length >= 6 && Object.values(COS).length <= 10, 'каталог 6–10 позиций')
ok(Object.values(PACKS).filter(p => p.cos).every(p => COS[p.cos]), 'каждый пак ссылается на позицию каталога')
ok(Object.entries(COS).filter(([, c]) => c.k === 'title').every(([id]) => COS_TITLES[cosTitleKey(id)]), 'титулы косметики есть в COS_TITLES')

const S = mk(), g00 = S.gems
let win = { startAt: T0 - D, shopEndAt: T0 + D }
const pay = createPay({ db: new DatabaseSync(':memory:'), tgApi: async () => ({ ok: true, result: 'link' }), getPlayer: id => id === 1 ? S : null, persist() {}, touch() {}, festWin: () => win })
run(S, 'cosEquip', ['fr_gold']); ok(!S.cos.act.frame, 'нельзя надеть не купленное')
const g01 = S.gems; pay.paid(msg("cs_fr_gold", "c1", 75)); ok(S.cos.own.fr_gold === 1 && S.gems === g01, 'покупка рамки: выдана, алмазы не тронуты')
pay.paid(msg("cs_fr_gold", "c1", 75)); ok(S.pay.stars === 75, 'повтор того же платежа не удваивает')
ok((await pay.invoice(1, 'cs_fr_gold')).error, 'вторую такую же купить нельзя')
run(S, 'cosEquip', ['fr_gold']); ok(S.cos.act.frame === 'fr_gold', 'рамка надета')
run(S, 'cosUnequip', ['frame']); ok(S.cos.act.frame === '', 'рамка снята')
run(S, 'cosEquip', ['bg_night']); ok(!S.cos.act.bg, 'чужую позицию надеть нельзя')
run(S, 'cosUnequip', ['wat']); ok(true, 'неверный вид не ломает')

pay.paid(msg('cs_tt_owl', 'c2', 80)); ok(S.titles.includes('cs_owl'), 'титул попал в список титулов')
run(S, 'cosEquip', ['tt_owl']); ok(S.ttl === 'cs_owl' && E.title(S) === 'Хранитель совы', 'титул надет и показан')
run(S, 'cosUnequip', ['title']); ok(S.ttl === '', 'титул снят')
const M = E.migrate(JSON.parse(JSON.stringify(S))); ok(M.cos.own.tt_owl === 1 && M.cos.own.fr_gold === 1, 'сохранение проходит migrate')
const bad = E.migrate({ ...JSON.parse(JSON.stringify(S)), cos: { own: { zzz: 1, bg_dawn: 1 }, act: { frame: 'bg_dawn', bg: 'bg_dawn' } } })
ok(!bad.cos.own.zzz && !bad.cos.act.frame && bad.cos.act.bg === 'bg_dawn', 'мусор в S.cos чистится')

/* набор возвращения */
{ const P = mk(); run(P, 'daily', [], T0 + 5 * D); ok(!P.back.off && P.back.n === 0, 'через 5 дней подарка нет')
  const g0 = P.gold, m0 = P.gems; run(P, 'daily', [], T0 + 19 * D)
  ok(P.gold >= g0 + BACK.gift.gold && P.gems >= m0 + BACK.gift.gems && P.back.n === 1, 'после 14 дней: подарок')
  ok(P.back.off > T0 + 19 * D && !P.back.used && packOpen(PACKS.back, P, T0 + 19 * D, null), 'набор возвращения открыт')
  const g1 = P.gold; run(P, 'daily', [], T0 + 20 * D); ok(P.back.n === 1 && P.gold - g1 < BACK.gift.gold, 'подарок разовый')
  ok(!packOpen(PACKS.back, P, P.back.off + 1, null), 'по истечении окна набор закрыт') }
{ const P = mk(), p2 = createPay({ db: new DatabaseSync(':memory:'), tgApi: async () => ({ ok: true, result: 'l' }), getPlayer: () => P, persist() {}, touch() {}, festWin: () => win })
  ok((await p2.invoice(1, 'back')).error, 'без отсутствия набор возвращения купить нельзя')
  P.back.at = Date.now() - 15 * D; run(P, 'daily', [], Date.now())
  ok((await p2.invoice(1, 'back')).link, 'после возвращения счёт создаётся')
  const g0 = P.gems; p2.paid(msg('back', 'b1', 49)); ok(P.gems === g0 + 100 && P.cos.own.tt_back && P.back.used, 'набор выдан, титул получен')
  ok((await p2.invoice(1, 'back')).error, 'второй раз за возвращение нельзя') }

/* праздничный набор */
{ ok(packOpen(PACKS.fest, S, T0, win) && !packOpen(PACKS.fest, S, T0 + 3 * D, win) && !packOpen(PACKS.fest, S, T0, null), 'праздничный набор в окне дат')
  win = { startAt: Date.now() + 9 * D, shopEndAt: Date.now() + 10 * D }
  ok((await pay.invoice(1, 'fest')).error, 'вне окна счёт не создаётся')
  win = { startAt: Date.now() - D, shopEndAt: Date.now() + D }
  ok((await pay.invoice(1, 'fest')).link, 'в окне счёт создаётся')
  const g0 = S.gems; pay.paid(msg('fest', 'f1', 149)); ok(S.gems === g0 + 200 && S.cos.own.fr_fest, 'праздничный набор выдан')
  ok((await pay.invoice(1, 'fest')).error, 'второй раз нельзя') }
ok(!isCosPack(PACKS.back) && !isCosPack(PACKS.fest) && isCosPack(PACKS.cs_bg_owl), 'isCosPack различает наборы и косметику')

/* сброс героя не отбирает покупки */
{ const P = mk(); E.cosGrant(P, 'bg_owl'); P.pay = { first: {}, once: { starter: true }, stars: 10 }; run(P, 'reset'); ok(P.cos.own.bg_owl && P.pay.once.starter, 'reset сохраняет косметику и платежи') }
console.log('cosmetics ok')
