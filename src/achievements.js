// Достижения и бестиарий: данные и чистые функции (логика выдачи — в конце engine.js)
import { COS_TITLES, ZONES, BOSSES, leagueIdx } from './data.js'

const N5 = [10, 50, 100, 500, 1000]
const st = k => S => (S.stats && S.stats[k]) || 0
// id — ключ в S.ach, g — текущее значение, th — пороги 5 рангов, t — титул за 5-й ранг
export const ACH = [
  { id: 'sold', n: 'Торговец', e: '🛒', d: 'Продано предметов', g: st('sold'), th: N5, t: 'Купец-делец' },
  { id: 'earned', n: 'Богач', e: '💰', d: 'Заработано золота', g: st('earned'), th: [1000, 10000, 50000, 250000, 1000000], t: 'Золотой маг' },
  { id: 'crafted', n: 'Мастер', e: '⚗️', d: 'Создано предметов', g: st('crafted'), th: N5, t: 'Великий мастер' },
  { id: 'orders', n: 'Исполнитель', e: '📜', d: 'Выполнено заказов', g: st('orders'), th: N5, t: 'Надёжный подрядчик' },
  { id: 'lessons', n: 'Прилежный ученик', e: '📚', d: 'Пройдено занятий', g: st('lessons'), th: N5, t: 'Отличник академии' },
  { id: 'harvested', n: 'Садовод', e: '🌿', d: 'Собрано урожаев', g: st('harvested'), th: N5, t: 'Хранитель сада' },
  { id: 'wins', n: 'Охотник', e: '⚔️', d: 'Побед над монстрами', g: st('wins'), th: N5, t: 'Гроза монстров' },
  { id: 'casts', n: 'Заклинатель', e: '✨', d: 'Применено заклинаний', g: st('casts'), th: N5, t: 'Повелитель магии' },
  { id: 'lots', n: 'Аукционист', e: '🔨', d: 'Выставлено лотов', g: st('lots'), th: N5, t: 'Король аукциона' },
  { id: 'duels', n: 'Дуэлянт', e: '🤺', d: 'Боёв на арене', g: st('duels'), th: [5, 25, 50, 250, 500], t: 'Чемпион арены' },
  { id: 'bosses', n: 'Победитель боссов', e: '🐲', d: 'Побеждено боссов', g: st('bosses'), th: [1, 5, 15, 30, 50], t: 'Легенда подземелий' },
  { id: 'clicks', n: 'Кристальщик', e: '💎', d: 'Касаний кристалла', g: st('clicks'), th: [100, 500, 2000, 10000, 50000], t: 'Мастер кристалла' },
  { id: 'biz', n: 'Делец', e: '🏪', d: 'Высший уровень бизнеса', g: S => Math.max(0, ...Object.values(S.biz || {})), th: [2, 4, 6, 8, 10], t: 'Магнат Лунариса' },
  { id: 'league', n: 'Лиги арены', e: '🏆', d: 'Лучшая лига арены', g: S => leagueIdx((S.arena && S.arena.best) || 0), th: [1, 2, 3, 4, 5], t: 'Покоритель лиг' }
]
export const achGold = r => 50 * r * r
export const achGems = r => (r === 3 || r === 5 ? 1 : 0)
for (const a of ACH) COS_TITLES['ta_' + a.id] = { n: a.t }
export const achRank = (S, a) => { const v = a.g(S); let r = 0; a.th.forEach((t, i) => { if (v >= t) r = i + 1 }); return r }

/* ---------- бестиарий ---------- */
export const BES_STEPS = [1, 5, 10, 25, 50]   // портрет и описание, механики, дроп, награда, титул
export const BES_GOLD = 100
export function besList() {
  const out = []
  for (const [zk, Z] of Object.entries(ZONES)) for (const m of Z.mons) out.push({ ...m, key: m.id, pic: m.id, zone: zk, zn: Z.n, boss: false, d: Z.d })
  for (const [id, b] of Object.entries(BOSSES)) out.push({ ...b, id, key: 'boss_' + id, pic: 'boss-' + id, zone: b.z, zn: ZONES[b.z] ? ZONES[b.z].n : '', boss: true })
  return out
}
for (const m of besList()) COS_TITLES['tm_' + m.key] = { n: 'Знаток: ' + m.n }
export const MECH_TXT = { charge: 'Мощный удар', heal: 'Лечится', freezeImmune: 'Не берёт лёд', mirror: 'Отражает урон', armor: 'Броня', enrage: 'Ярость', drain: 'Крадёт здоровье', rebirth: 'Возрождается' }
