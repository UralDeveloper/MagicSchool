// «Лунный абонемент»: платная подписка на 30 дней (разовый платёж Stars, срок складывается). Бонусы — только удобство, не сила в PvP.
// Чистый модуль: данные и функции без привязки к движку (используют движок, сервер оплаты и интерфейс).
export const SUB = {
  n: 'Лунный абонемент', e: '🌙', stars: 200, days: 30, maxDays: 180,
  gems: 5,        // алмазов в сутки (кнопка «Забрать», раз в сутки по UTC)
  tickets: 1,     // билетов арены при ежедневном заборе (сверх обычного лимита, но не выше общего потолка)
  tower: 1,       // дополнительных забегов башни в сутки
  grow: 0.1,      // трава растёт быстрее на 10%
  title: 'Лунный абонент'
}
export const SUB_DAY = 864e5
export const defaultSub = () => ({ until: 0, claimed: -1 })
const nn = (v, min, max, d) => Number.isFinite(v) ? Math.min(max, Math.max(min, Math.floor(v))) : d
export const cleanSub = s => { const o = s && typeof s === 'object' ? s : {}; return { until: nn(o.until, 0, 4e12, 0), claimed: nn(o.claimed, -1, 1e7, -1) } }
export const subActive = (S, now) => !!(S.sub && S.sub.until > now)
export const subLeftDays = (S, now) => subActive(S, now) ? Math.ceil((S.sub.until - now) / SUB_DAY) : 0
export const subDay = now => Math.floor(now / SUB_DAY)
export const subCanClaim = (S, now) => subActive(S, now) && S.sub.claimed !== subDay(now)
// бонусы для расчётов (0 / 1 без подписки)
export const subTower = (S, now) => subActive(S, now) ? SUB.tower : 0
export const subGrow = (S, now) => subActive(S, now) ? 1 / (1 + SUB.grow) : 1
// можно ли купить ещё срок (не больше maxDays вперёд)
export const subCanBuy = (S, now, days = SUB.days) => !S.sub || (Math.max(S.sub.until, now) - now) / SUB_DAY + days <= SUB.maxDays + 1e-9
// начисление срока: продление от конца действующего срока, иначе от now
export function addSub(S, now, days = SUB.days) {
  const s = S.sub = cleanSub(S.sub)
  s.until = Math.max(s.until, now) + days * SUB_DAY
}
