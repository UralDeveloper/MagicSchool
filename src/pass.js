// Боевой пропуск «Лунный пропуск» к зимнему событию: числа и награды (логика — блок «Лунный пропуск» в конце engine.js, настройки — tuning pass.*).
// Состояние S.pass = { id, pts, paid, claimedF, claimedP, d: {d, n} } (d — очки за бои за сутки UTC).
import { WINTER, COS_TITLES } from './data.js'

export const PASS = {
  id: WINTER.id, n: 'Лунный пропуск', max: 30, per: 200,   // уровней; очков на уровень
  pts: { daily: 25, dailyAll: 50, weekly: 80, mob: 4, boss: 30, bossRepeat: 12 },   // очки: ежедневное, за все ежедневные, недельное, монстр двора, босс (первый за день / повторный)
  battleCap: 100,                                            // очков из боёв в сутки (монстры и босс)
  gems: 25                                                   // алмазов за докупку одного уровня
}
Object.assign(COS_TITLES, { ps_walker: { n: 'Путник лунной тропы' }, ps_moon: { n: 'Хранитель лунного пути' } })

// награды: gold, gems, items {id: n}, egg (редкость 0..4), gear {id, q} (экземпляр снаряжения редкости q), title, frame
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i + 1))
const ITEMS3 = [{ dust: 2 }, { crystal: 1 }, { scale: 1 }]
export const PASS_FREE = rep(PASS.max, l => {
  const r = { gold: 200 + l * 40 }
  if (l % 5 === 0) r.gems = l === 30 ? 15 : 5
  else if (l % 3 === 0) r.items = ITEMS3[(l / 3) % 3]
  if (l === 10) r.egg = 1
  if (l === 20) r.egg = 2
  if (l === 15) r.gear = { id: 'amu_frostheart', q: 2 }
  if (l === 30) r.title = 'ps_walker'
  return r
})
export const PASS_PAID = rep(PASS.max, l => {
  const r = { gems: l % 5 === 0 ? 10 : 4 }
  if (l % 2 === 0) r.gold = 300 + l * 50
  if (l % 3 === 0) r.items = ITEMS3[(l / 3) % 3]
  if (l === 5) r.egg = 1
  if (l === 12) r.egg = 2
  if (l === 20) r.egg = 3
  if (l === 30) r.egg = 4
  if (l === 10) r.gear = { id: 'ring_aurora', q: 3 }
  if (l === 25) { r.gear = { id: 'robe_archmage', q: 3 }; r.title = 'ps_moon' }
  if (l === 30) { r.gear = { id: 'staff_frost', q: 4 }; r.frame = 1 }
  return r
})
export const passReward = (l, paid) => (paid ? PASS_PAID : PASS_FREE)[l - 1] || null
export const passLevel = S => Math.min(PASS.max, Math.floor(((S.pass && S.pass.pts) || 0) / PASS.per))
// число наград, которые можно забрать сейчас
export function passReady(S) {
  const P = S.pass; if (!P || !Array.isArray(P.claimedF)) return 0
  const lv = passLevel(S); let n = 0
  for (let l = 1; l <= lv; l++) { if (!P.claimedF.includes(l)) n++; if (P.paid && !P.claimedP.includes(l)) n++ }
  return n
}
