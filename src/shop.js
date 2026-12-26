// Платные наборы за Telegram Stars (XTR). Числа — здесь, выдача — server/pay.js.
// first: на первую покупку набора алмазов даётся x2 (раз на аккаунт на каждый набор).
import { SUB } from './sub.js'
export const PACKS = {
  g50: { n: 'Горсть алмазов', e: '💎', stars: 50, gems: 50, first: true },
  g150: { n: 'Мешочек алмазов', e: '💎', stars: 150, gems: 165, first: true },
  g500: { n: 'Сундук алмазов', e: '💎', stars: 500, gems: 600, first: true },
  starter: { n: 'Набор новичка', e: '🎁', stars: 99, gems: 150, gold: 5000, once: true, lvl: 3 },
  moon: { n: SUB.n, e: SUB.e, stars: SUB.stars, gems: 0, sub: true, days: SUB.days }   // подписка: срок складывается, алмазы не выдаются
}
export const packOf = id => Object.prototype.hasOwnProperty.call(PACKS, id) ? PACKS[id] : null
// сколько алмазов получит игрок за набор с учётом бонуса первой покупки (S.pay.first[id])
export const packGems = (id, S) => { const p = PACKS[id]; return p.gems * (p.first && !(S.pay && S.pay.first && S.pay.first[id]) ? 2 : 1) }
