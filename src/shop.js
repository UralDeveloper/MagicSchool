// Платные наборы за Telegram Stars (XTR). Числа — здесь, выдача — server/pay.js.
// first: на первую покупку набора алмазов даётся x2 (раз на аккаунт на каждый набор).
import { SUB } from './sub.js'
export const PACKS = {
  g50: { n: 'Горсть алмазов', e: '💎', stars: 50, gems: 50, first: true },
  g150: { n: 'Мешочек алмазов', e: '💎', stars: 150, gems: 165, first: true },
  g500: { n: 'Сундук алмазов', e: '💎', stars: 500, gems: 600, first: true },
  starter: { n: 'Набор новичка', e: '🎁', stars: 99, gems: 150, gold: 5000, once: true, lvl: 3 },
  moon: { n: SUB.n, e: SUB.e, stars: SUB.stars, gems: 0, sub: true, days: SUB.days },   // подписка: срок складывается, алмазы не выдаются
  pass: { n: 'Лунный пропуск', e: '🌙', stars: 350, gems: 0, pass: true },   // платная ветка пропуска события; флаг S.pass.paid ставит server/pay.js
  // косметика (src/cosmetics.js): cos — id позиции, без влияния на силу
  cs_fr_gold: { n: 'Золотая рамка', e: '🟡', stars: 75, cos: 'fr_gold', once: true },
  cs_fr_aurora: { n: 'Рамка северного сияния', e: '🌌', stars: 120, cos: 'fr_aurora', once: true },
  cs_fr_ember: { n: 'Рамка тлеющих углей', e: '🔥', stars: 120, cos: 'fr_ember', once: true },
  cs_tt_patron: { n: 'Титул «Покровитель Лунариса»', e: '🏛️', stars: 100, cos: 'tt_patron', once: true },
  cs_tt_owl: { n: 'Титул «Хранитель совы»', e: '🦉', stars: 80, cos: 'tt_owl', once: true },
  cs_bg_night: { n: 'Фон «Звёздная ночь»', e: '🌃', stars: 90, cos: 'bg_night', once: true },
  cs_bg_dawn: { n: 'Фон «Рассвет над башней»', e: '🌅', stars: 90, cos: 'bg_dawn', once: true },
  cs_bg_owl: { n: 'Фон «Совиная опушка»', e: '🦉', stars: 110, cos: 'bg_owl', once: true },
  // набор возвращения: открывается подарком после ≥14 дней отсутствия (S.back.off), раз за возвращение
  back: { n: 'Набор возвращения', e: '🧭', stars: 49, gems: 100, gold: 4000, cos: 'tt_back', back: true },
  // праздничный набор: только в окне события (даты из config events), раз на аккаунт
  fest: { n: 'Праздничный набор', e: '🎄', stars: 149, gems: 200, gold: 5000, cos: 'fr_fest', fest: true, once: true }
}
// косметика (cs_*) в списке «за алмазы/наборы» не показывается — у неё свой раздел; доступность ограниченных наборов
export const isCosPack = p => !!p.cos && !p.back && !p.fest
// ограниченный набор открыт? back: S.back.off — до какого времени; fest: окно события [startAt..shopEndAt] (win)
export const packOpen = (p, S, now, win) => p.back ? !!(S.back && S.back.off > now && !(S.back.used)) : p.fest ? !!win && now >= win.startAt && now <= win.shopEndAt : true
export const packOf = id => Object.prototype.hasOwnProperty.call(PACKS, id) ? PACKS[id] : null
// сколько алмазов получит игрок за набор с учётом бонуса первой покупки (S.pay.first[id])
export const packGems = (id, S) => { const p = PACKS[id]; return p.gems * (p.first && !(S.pay && S.pay.first && S.pay.first[id]) ? 2 : 1) }
