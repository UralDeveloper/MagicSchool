// Платные наборы за Telegram Stars (XTR). Числа — здесь, выдача — server/pay.js.
// first: на первую покупку набора алмазов даётся x2 (раз на аккаунт на каждый набор).
export const PACKS = {
  g50: { n: 'Горсть алмазов', e: '💎', stars: 50, gems: 50, first: true },
  g150: { n: 'Мешочек алмазов', e: '💎', stars: 150, gems: 165, first: true },
  g500: { n: 'Сундук алмазов', e: '💎', stars: 500, gems: 600, first: true },
  starter: { n: 'Набор новичка', e: '🎁', stars: 99, gems: 150, gold: 5000, once: true, lvl: 3 },
  pass: { n: 'Лунный пропуск', e: '🌙', stars: 350, gems: 0, pass: true }   // платная ветка пропуска события; флаг S.pass.paid ставит server/pay.js
}
export const packOf = id => Object.prototype.hasOwnProperty.call(PACKS, id) ? PACKS[id] : null
// сколько алмазов получит игрок за набор с учётом бонуса первой покупки (S.pay.first[id])
export const packGems = (id, S) => { const p = PACKS[id]; return p.gems * (p.first && !(S.pay && S.pay.first && S.pay.first[id]) ? 2 : 1) }
