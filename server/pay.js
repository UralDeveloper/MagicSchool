// Платежи Telegram Stars: счёт (createInvoiceLink), проверка перед оплатой, зачисление по successful_payment.
// Повторное зачисление исключено: telegram_payment_charge_id — первичный ключ таблицы purchases.
import { PACKS, packOf, packOpen } from '../src/shop.js'
import { addSub, subCanBuy, subLeftDays } from '../src/sub.js'
import { cosOf } from '../src/cosmetics.js'
import { WINTER } from '../src/data.js'
import { cosGrant } from '../src/engine/engine.js'
import { passCanBuy, passPaid } from '../src/engine/engine.js'

export function createPay({ db, tgApi, getPlayer, persist, touch, festWin = () => WINTER }) {
  db.exec('CREATE TABLE IF NOT EXISTS purchases(charge_id TEXT PRIMARY KEY, tg_id INTEGER, pack TEXT, stars INTEGER, gems INTEGER, ts INTEGER)')
  const ins = db.prepare('INSERT OR IGNORE INTO purchases(charge_id,tg_id,pack,stars,gems,ts) VALUES(?,?,?,?,?,?)')
  const payOf = S => (S.pay && typeof S.pay === 'object' ? S.pay : (S.pay = { first: {}, once: {}, stars: 0 }))
  const ok = (S, p, id) => {
    if (!p) return 'Набор не найден'
    if (p.once && payOf(S).once[id]) return 'Набор уже куплен'
    if (p.pass) { const b = passCanBuy(S, Date.now()); if (b) return b }
    if (p.lvl && S.lvl < p.lvl) return 'Откроется с ' + p.lvl + ' уровня'
    if (p.sub && !subCanBuy(S, Date.now(), p.days)) return 'Срок абонемента уже максимальный'
    if (!packOpen(p, S, Date.now(), festWin())) return 'Набор сейчас недоступен'
    if (p.cos && S.cos && S.cos.own[p.cos]) return 'Уже куплено'
    return ''
  }
  const gemsFor = (S, id, p) => (p.gems || 0) * (p.first && !payOf(S).first[id] ? 2 : 1)

  async function invoice(me, id) {
    const p = packOf(id), S = getPlayer(me)
    if (!S || !S.name) return { error: 'Сначала создайте героя' }
    const bad = ok(S, p, id); if (bad) return { error: bad }
    const g = gemsFor(S, id, p)
    const r = await tgApi('createInvoiceLink', { title: p.n, description: (p.pass ? 'Платная ветка боевого пропуска события' : p.sub ? p.days + ' дней бонусов' : (p.cos && !g ? cosOf(p.cos).d : g + ' алмазов') + (p.gold ? ' и ' + p.gold + ' золота' : '')) + ' для Lunaris Academy', payload: me + ':' + id, currency: 'XTR', prices: [{ label: p.n, amount: p.stars }] })
    return r.ok ? { link: r.result } : { error: 'Не удалось создать счёт' }
  }

  const parse = pl => { const m = /^(\d+):(\w+)$/.exec(String(pl || '')); return m ? { id: +m[1], pack: m[2] } : null }

  async function preCheckout(q) {
    const t = parse(q.invoice_payload), p = t && packOf(t.pack), S = t && t.id === q.from.id ? getPlayer(t.id) : null
    const bad = !S ? 'Игрок не найден' : q.currency !== 'XTR' || (p && q.total_amount !== p.stars) ? 'Неверная сумма' : ok(S, p, t.pack)
    await tgApi('answerPreCheckoutQuery', bad ? { pre_checkout_query_id: q.id, ok: false, error_message: bad } : { pre_checkout_query_id: q.id, ok: true })
  }

  function paid(m) {
    const sp = m.successful_payment, t = parse(sp.invoice_payload), p = t && packOf(t.pack)
    if (!p || sp.currency !== 'XTR' || t.id !== m.from.id) { console.error('pay: странный платёж', JSON.stringify(sp)); return }
    const S = getPlayer(t.id); if (!S) return
    const g = gemsFor(S, t.pack, p)
    if (!ins.run(sp.telegram_payment_charge_id, t.id, t.pack, sp.total_amount, g, Date.now()).changes) return   // уже зачислено
    const P = payOf(S)
    S.gems += g; if (p.gold) S.gold += p.gold
    if (p.sub) addSub(S, Date.now(), p.days)
    if (p.pass) passPaid(S)
    if (p.first) P.first[t.pack] = true
    if (p.once) P.once[t.pack] = true
    if (p.back && S.back) S.back.used = true
    if (p.cos) cosGrant(S, p.cos)
    P.stars = (P.stars || 0) + sp.total_amount
    S.inbox.push(p.pass ? '⭐ Спасибо! Платная ветка Лунного пропуска открыта' : p.sub ? '🌙 Спасибо! Абонемент действует ещё ' + subLeftDays(S, Date.now()) + ' дн.' : '⭐ Спасибо за покупку! ' + (g ? '+' + g + ' 💎' : '«' + p.n + '»') + (p.gold ? ' и +' + p.gold + ' 🪙' : '')); if (S.inbox.length > 20) S.inbox.shift()
    touch(t.id); persist(t.id)
  }
  return { invoice, preCheckout, paid, PACKS }
}
