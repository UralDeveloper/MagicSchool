// Достижения со ступенями и коллекции: данные и чистые функции (выдача и счётчики — в конце engine.js, настройки — tuning ach.*).
// Состояние S.ac = { c: счётчики, k: {id: взятые ступени}, n: {id: объявленные ступени}, it: {ключ: 1} получено хоть раз, cc/cn: взятые/объявленные рубежи коллекций }
import { HERBS, MATS, RECIPES, SLOTS, PETS, COS_TITLES, QUAL } from './data.js'
import { besList } from './achievements.js'

export const AC = {
  tiers: ['Бронза', 'Серебро', 'Золото'],
  gold: [200, 600, 1500], gems: [0, 1, 3], pts: [1, 2, 4],     // награда и очки за ступень
  half: { gold: 300, gems: 1 }, full: { gold: 1000, gems: 5 }, // рубежи коллекции: 50% и 100%
  cap: 8,                                                     // предел бонуса каждого вида (золото, опыт, дроп), %
  weak: 3, res: 7                                             // убийств до открытия слабости и сопротивления в бестиарии
}
// очки достижений -> постоянный бонус +v% (вид: gold | xp | drop)
export const AC_BONUS = [
  { pts: 10, k: 'gold', v: 1 }, { pts: 25, k: 'xp', v: 1 }, { pts: 40, k: 'drop', v: 1 },
  { pts: 60, k: 'gold', v: 1 }, { pts: 80, k: 'xp', v: 1 }, { pts: 100, k: 'drop', v: 1 },
  { pts: 120, k: 'gold', v: 1 }, { pts: 140, k: 'xp', v: 1 }, { pts: 160, k: 'drop', v: 1 }
]
export const BONUS_N = { gold: 'золото', xp: 'опыт', drop: 'шанс добычи' }

export const defaultAc = () => ({ c: {}, k: {}, n: {}, it: {}, cc: {}, cn: {} })
const cn = k => S => (S.ac && S.ac.c[k]) || 0
const petMax = S => Math.max(0, ...((S.pets && S.pets.own) || []).map(p => p.lv || 0))
const profMax = S => Math.max(0, ...Object.values((S.prof && S.prof.p) || {}).map(p => p.l || 0))
// id — ключ в S.ac.k; g — значение; th — пороги бронзы/серебра/золота; egg — редкость яйца за золото
export const ACHS = [
  { id: 'kills', n: 'Охотник за головами', e: '⚔️', d: 'Побеждено монстров', g: cn('kills'), th: [100, 1000, 5000], t: 'Гроза бестиария' },
  { id: 'bossK', n: 'Убийца боссов', e: '🐲', d: 'Побеждено боссов', g: cn('bossK'), th: [10, 50, 200], t: 'Погибель титанов', egg: 2 },
  { id: 'elite', n: 'Охотник на элиту', e: '🗡️', d: 'Побеждено свирепых зверей', g: cn('elite'), th: [3, 20, 75], t: 'Укротитель свирепых' },
  { id: 'combo', n: 'Мастер комбо', e: '💥', d: 'Стихийных комбо в бою', g: cn('combo'), th: [10, 100, 500], t: 'Стихийный мастер' },
  { id: 'weak', n: 'Слабое место', e: '🎯', d: 'Ударов по слабости врага', g: cn('weak'), th: [25, 250, 1500], t: 'Меткий глаз' },
  { id: 'stM', n: 'Сеятель недугов', e: '🔥', d: 'Статусов наложено на врагов', g: cn('stM'), th: [20, 200, 1000], t: 'Повелитель стихий' },
  { id: 'stH', n: 'Закалённый', e: '🛡️', d: 'Статусов перенесено в бою', g: cn('stH'), th: [10, 100, 500], t: 'Несгибаемый' },
  { id: 'tower', n: 'Покоритель башни', e: '🗼', d: 'Лучший этаж башни', g: S => (S.tower && S.tower.best) || 0, th: [10, 30, 60], t: 'Хозяин башни', egg: 3 },
  { id: 'twK', n: 'Восхождение', e: '🪜', d: 'Этажей башни пройдено', g: cn('twK'), th: [50, 500, 2000], t: 'Вечный восходитель' },
  { id: 'rdD', n: 'Рейдер', e: '🌋', d: 'Урона рейд-боссам', g: cn('rdD'), th: [5000, 50000, 500000], t: 'Крушитель гигантов' },
  { id: 'rdF', n: 'Рейдовый боец', e: '🚩', d: 'Рейдовых боёв', g: cn('rdF'), th: [1, 10, 40], t: 'Ветеран рейдов' },
  { id: 'hatch', n: 'Заводчик', e: '🐣', d: 'Питомцев вылуплено', g: cn('hatch'), th: [1, 8, 25], t: 'Друг фамильяров' },
  { id: 'petLv', n: 'Наставник', e: '🦉', d: 'Высший уровень питомца', g: petMax, th: [5, 15, 30], t: 'Мудрый наставник' },
  { id: 'breed', n: 'Селекционер', e: '🧬', d: 'Скрещиваний питомцев', g: cn('breed'), th: [1, 5, 20], t: 'Селекционер магии', egg: 3 },
  { id: 'craftR', n: 'Мастер редкостей', e: '🔨', d: 'Редких и лучше вещей создано', g: cn('craftR'), th: [1, 10, 40], t: 'Кузнец редкостей' },
  { id: 'craftE', n: 'Эпический мастер', e: '🌟', d: 'Эпических и легендарных вещей создано', g: cn('craftE'), th: [1, 5, 20], t: 'Творец легенд', egg: 3 },
  { id: 'mods', n: 'Перековщик', e: '✨', d: 'Перековок и зачарований', g: cn('mods'), th: [5, 25, 100], t: 'Мастер свойств' },
  { id: 'prof', n: 'Мастер профессии', e: '⚒️', d: 'Высший уровень профессии', g: profMax, th: [5, 12, 20], t: 'Великий ремесленник' },
  { id: 'profN', n: 'Мастер компонентов', e: '🧪', d: 'Компонентов создано', g: S => (S.prof && S.prof.n) || 0, th: [10, 50, 250], t: 'Знаток компонентов' },
  { id: 'enc', n: 'Искатель приключений', e: '🎲', d: 'Событий охоты разрешено', g: cn('enc'), th: [10, 50, 200], t: 'Искатель приключений' },
  { id: 'arW', n: 'Победитель арены', e: '🏆', d: 'Побед на арене', g: cn('arW'), th: [5, 30, 150], t: 'Гладиатор Лунариса' },
  { id: 'cols', n: 'Коллекционер', e: '🗃️', d: 'Записей в коллекциях открыто', g: S => colTotal(S).have, th: [20, 50, 90], t: 'Хранитель коллекций', egg: 4 },
  { id: 'titles', n: 'Титулованный', e: '👑', d: 'Титулов получено', g: S => (S.titles || []).length, th: [5, 15, 30], t: 'Обладатель титулов' }
]
export const ACH_STEPS = ACHS.length * 3
for (const a of ACHS) COS_TITLES['tx_' + a.id] = { n: a.t }

// достигнутая и взятая ступени линии (0..3)
export const achTier = (S, a) => { const v = a.g(S); let r = 0; a.th.forEach((t, i) => { if (v >= t) r = i + 1 }); return r }
export const achTaken = (S, a) => Math.min(3, (S.ac && S.ac.k[a.id]) || 0)
export const achReward = (a, t) => ({ gold: AC.gold[t], gems: AC.gems[t], pts: AC.pts[t], title: t === 2 ? 'tx_' + a.id : '', egg: t === 2 && a.egg !== undefined ? a.egg : -1 })

/* ---------- коллекции ---------- */
const E = (id, n, e) => ({ id, n, e })
const gearEntries = () => {
  const o = [], Q = QUAL.map(x => x.n)
  for (let q = 0; q < 5; q++) for (const [sk, s] of Object.entries(SLOTS)) o.push(E('g' + q + sk, Q[q] + ': ' + s.n, s.e))
  return o
}
// bonus — постоянный бонус за полную коллекцию (+1% к виду)
export const COLS = [
  { id: 'mon', n: 'Бестиарий: монстры', e: '👾', bonus: 'gold', list: () => besList().filter(m => !m.boss).map(m => E(m.key, m.n, m.e)) },
  { id: 'bos', n: 'Бестиарий: боссы', e: '🐲', bonus: 'drop', list: () => besList().filter(m => m.boss).map(m => E(m.key, m.n, m.e)) },
  { id: 'herb', n: 'Травы', e: '🌿', bonus: 'xp', list: () => Object.entries(HERBS).map(([k, v]) => E(k, v.n, v.e)) },
  { id: 'mat', n: 'Материалы', e: '💎', bonus: 'gold', list: () => Object.entries(MATS).map(([k, v]) => E(k, v.n, v.e)) },
  { id: 'brew', n: 'Зелья и свитки', e: '🧪', bonus: 'xp', list: () => Object.entries(RECIPES).map(([k, v]) => E(k, v.n, v.e)) },
  { id: 'gear', n: 'Снаряжение по редкостям', e: '🛡️', bonus: 'drop', list: gearEntries },
  { id: 'pet', n: 'Питомцы', e: '🐾', bonus: 'xp', list: () => Object.entries(PETS).map(([k, v]) => E('p_' + k, v.n, v.e)) },
  { id: 'ttl', n: 'Особые титулы', e: '👑', bonus: 'drop', list: () => Object.entries(COS_TITLES).filter(([k]) => !/^(ta_|tm_|tw_|tx_|cs_)/.test(k)).map(([k, v]) => E(k, v.n, '👑')) }
]
const colList = {}
export const colEntries = id => colList[id] || (colList[id] = COLS.find(c => c.id === id).list())
// получено ли: бестиарий и титулы берутся из состояния, остальное — S.ac.it (помечается при каждом действии)
export function colHas(S, cid, id) {
  if (cid === 'mon' || cid === 'bos') return ((S.bes || {})[id] || 0) > 0
  if (cid === 'ttl') return (S.titles || []).includes(id)
  return !!(S.ac && S.ac.it[id])
}
export const colCount = (S, c) => { const l = colEntries(c.id); return { have: l.filter(x => colHas(S, c.id, x.id)).length, all: l.length } }
export const colTotal = S => COLS.reduce((a, c) => { const x = colCount(S, c); a.have += x.have; a.all += x.all; return a }, { have: 0, all: 0 })
// достигнутый рубеж коллекции: 0, 1 (50%), 2 (100%)
export const colStage = (S, c) => { const x = colCount(S, c); return x.have >= x.all ? 2 : x.have * 2 >= x.all ? 1 : 0 }
export const colTaken = (S, c) => Math.min(2, (S.ac && S.ac.cc[c.id]) || 0)
export const colReward = st => st === 2 ? AC.full : AC.half

/* ---------- очки и бонусы ---------- */
export const achPoints = S => ACHS.reduce((s, a) => { let p = 0; for (let t = 0; t < achTaken(S, a); t++) p += AC.pts[t]; return s + p }, 0)
export const achMaxPoints = () => ACHS.length * AC.pts.reduce((a, b) => a + b, 0)
// постоянные бонусы, %: за очки достижений и за полные коллекции (после получения награды), не выше AC.cap по каждому виду
export function achBonus(S) {
  const b = { gold: 0, xp: 0, drop: 0 }; if (!S.ac) return b
  const p = achPoints(S); for (const x of AC_BONUS) if (p >= x.pts) b[x.k] += x.v
  for (const c of COLS) if (colTaken(S, c) >= 2) b[c.bonus] += 1
  for (const k of Object.keys(b)) b[k] = Math.min(AC.cap, b[k])
  return b
}
// сколько наград можно забрать (ступени линий и рубежи коллекций)
export function achReady(S) {
  if (!S.ac) return 0
  let n = 0
  for (const a of ACHS) n += Math.max(0, achTier(S, a) - achTaken(S, a))
  for (const c of COLS) n += Math.max(0, colStage(S, c) - colTaken(S, c))
  return n
}
// слабости и сопротивления в бестиарии: открываются по числу убийств
export const besEl = (m, kills) => ({ weak: kills >= AC.weak, res: kills >= AC.res })
