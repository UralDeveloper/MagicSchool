// Общий расчёт групп заданий для карточки в Академии и модального окна
import { computed } from 'vue'
import { useGame } from './store'
import { dailyList, weeklyList, dailyReward, dailyBonus, weeklyReward, weeklyBonus, dayOfQ, weekOfQ, dayEnd, weekEnd } from './quests.js'
import { dh } from './utils'
export function useQuestGroups() {
  const g = useGame(), S = g.S
  // если период сменился, а действий ещё не было — показываем нулевой прогресс
  const cur = (p, d, k, now) => (S.q && S.q[k] === now ? { p: S.q[p], d: S.q[d] } : { p: {}, d: [] })
  return computed(() => {
    const t = g.clock, L = S.lvl, dc = cur('dp', 'dd', 'day', dayOfQ(t)), wc = cur('wp', 'wd', 'wk', weekOfQ(t))
    const mk = (title, list, c, rw, bn, end) => ({ title, left: dh(end - t), n: c.d.length, rw: rw(L), bn: bn(L), list: list.map(x => ({ ...x, have: Math.min(x.need, c.p[x.kind] || 0), done: c.d.includes(x.id) })) })
    return [mk('Ежедневные', dailyList(L), dc, dailyReward, dailyBonus, dayEnd(t)), mk('Еженедельные', weeklyList(L), wc, weeklyReward, weeklyBonus, weekEnd(t))]
  })
}
