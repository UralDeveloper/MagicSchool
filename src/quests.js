// Ежедневные и еженедельные задания (GDD §15). Только данные и формулы, без зависимости от движка.
// Прогресс считает движок (блок «задания» в конце engine.js) по приросту серверных счётчиков S.stats.
import { ARENA, BOSS_LVL, weekOf } from './data.js'

export const Q_DONE = 3   // сколько заданий за период награждается (любые 3 из 5)

// kind — ключ счётчика прогресса; lvl — задание доступно с уровня; alt — чем заменяется на низких уровнях
export const QKIND = {
  lesson: { n: 'занятия', e: '📚' }, hunt: { n: 'победы в охоте', e: '⚔️' }, brew: { n: 'варки', e: '🧪' },
  order: { n: 'заказы NPC', e: '📜' }, duel: { n: 'дуэли на арене', e: '🏟️' }, boss: { n: 'боссы', e: '👹' },
  harvest: { n: 'сборы урожая', e: '🌿' }, plant: { n: 'посадки', e: '🌱' }
}
const D = [
  { id: 'd_lesson', kind: 'lesson', need: 5, t: '5 занятий (лекция, практика, экзамен)' },
  { id: 'd_hunt', kind: 'hunt', need: 5, t: '5 побед в охоте' },
  { id: 'd_brew', kind: 'brew', need: 3, t: '3 варки зелий' },
  { id: 'd_order', kind: 'order', need: 2, t: '2 заказа NPC' },
  { id: 'd_duel', kind: 'duel', need: 1, t: '1 дуэль на арене', lvl: ARENA.lvl, alt: { id: 'd_harvest', kind: 'harvest', need: 5, t: '5 сборов урожая' } }
]
const W = [
  { id: 'w_hunt', kind: 'hunt', need: 25, t: '25 побед в охоте' },
  { id: 'w_brew', kind: 'brew', need: 15, t: '15 варок зелий' },
  { id: 'w_order', kind: 'order', need: 8, t: '8 заказов NPC' },
  { id: 'w_duel', kind: 'duel', need: 5, t: '5 дуэлей на арене', lvl: ARENA.lvl, alt: { id: 'w_harvest', kind: 'harvest', need: 10, t: '10 сборов урожая' } },
  { id: 'w_boss', kind: 'boss', need: 2, t: '2 босса', lvl: BOSS_LVL, alt: { id: 'w_plant', kind: 'plant', need: 10, t: '10 посадок' } }
]
// список заданий для уровня игрока (с заменой недоступных)
const pick = (L, lvl) => L.map(q => q.lvl && lvl < q.lvl ? q.alt : q).map(q => ({ id: q.id, kind: q.kind, need: q.need, t: q.t, e: QKIND[q.kind].e }))
export const dailyList = lvl => pick(D, lvl)
export const weeklyList = lvl => pick(W, lvl)

// награды: L — уровень героя в момент выполнения
export const dailyReward = L => ({ gold: 20 + 10 * L, xp: 10 + 4 * L })
export const dailyBonus = L => ({ gems: 1, gold: 40 + 10 * L })
export const weeklyReward = L => ({ gold: 150 + 30 * L, xp: 100 + 10 * L })
export const weeklyBonus = () => ({ gems: 3, dust: 2 })

export const dayOfQ = t => Math.floor(t / 864e5)
export const weekOfQ = weekOf
export const dayEnd = t => (dayOfQ(t) + 1) * 864e5
export const weekEnd = t => (weekOfQ(t) + 1) * 7 * 864e5 + 4 * 864e5
