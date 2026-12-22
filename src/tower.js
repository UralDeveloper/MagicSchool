// Башня (бесконечные этажи): данные благословений и аффиксов, генерация этажа. Чистый модуль, используется движком и интерфейсом.
import { ZONES, BOSSES, BOSS_IDS, TW, TW_STEP, TW_PICK, TW_TITLES } from './data.js'

// благословения и проклятия на забег: dmg — урон героя %, crit — шанс крита %, inc — входящий урон %, cut — снижение входящего урона %,
// ehp — здоровье врагов %, pot — расходников сверху, shield — щит в начале боя (% макс. здоровья), coin — монеты башни %, heal/mana — сразу, % максимума
export const MODS = {
  m_fury: { n: 'Буря силы', e: '⚡', d: '+15% урона, враги бьют на 10% сильнее', dmg: 15, inc: 10 },
  m_glass: { n: 'Стеклянный клинок', e: '🗡️', d: '+30% урона, вы получаете на 25% больше урона', dmg: 30, inc: 25 },
  m_eye: { n: 'Острый взор', e: '🎯', d: '+12% шанса крита, враги +10% здоровья', crit: 12, ehp: 10 },
  m_skin: { n: 'Толстая кожа', e: '🛡️', d: '−15% входящего урона, ваш урон −10%', cut: 15, dmg: -10 },
  m_spring: { n: 'Родник жизни', e: '💚', d: 'Сразу восстанавливает 25% здоровья', heal: 25 },
  m_well: { n: 'Колодец маны', e: '💙', d: 'Сразу восстанавливает 40% маны', mana: 40 },
  m_bag: { n: 'Сумка зельевара', e: '🎒', d: '+2 расходника на забег', pot: 2 },
  m_ward: { n: 'Хрустальный оберег', e: '🔮', d: 'Бой начинается со щитом 20% здоровья, враги +10% здоровья', shield: 20, ehp: 10 },
  m_greed: { n: 'Жадность', e: '🪙', d: '+30% монет башни, враги бьют на 10% сильнее', coin: 30, inc: 10 }
}
export const MOD_IDS = Object.keys(MODS)
// суммарное действие благословений забега
export function modFx(mods) {
  const t = { dmg: 0, crit: 0, inc: 0, cut: 0, ehp: 0, pot: 0, shield: 0, coin: 0 }
  for (const id of mods || []) { const m = MODS[id]; if (m) for (const k of Object.keys(t)) t[k] += m[k] || 0 }
  return t
}
// выбор 1 из 3: r — генератор [0,1)
export function pickMods(r, n = 3) {
  const pool = MOD_IDS.slice(), out = []
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0])
  return out
}

// аффиксы обычных врагов (механики боссов, см. engine: bossBegin/bossAfter); hp — здоровье врага для масштабируемых значений
export const AFFIXES = {
  armor: { n: 'Броня', e: '🛡️', mech: hp => ({ t: 'armor', every: 3, v: Math.max(1, Math.round(hp * 0.12)) }) },
  enrage: { n: 'Ярость', e: '😡', mech: () => ({ t: 'enrage', below: 50, mult: 1.3 }) },
  drain: { n: 'Вампиризм', e: '🩸', mech: () => ({ t: 'drain', pct: 25 }) },
  heal: { n: 'Регенерация', e: '💚', mech: () => ({ t: 'heal', every: 3, pct: 5 }) },
  mirror: { n: 'Отражение', e: '🪞', mech: () => ({ t: 'mirror', every: 4, pct: 20 }) }
}
const AFF_IDS = Object.keys(AFFIXES)

// детерминированный генератор по этажу: один и тот же этаж всегда даёт того же врага
const seeded = n => { let a = (Math.imul(n + 1, 2654435761) ^ 0x9e3779b9) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

export const isBossFloor = n => n % TW_STEP === 0
export const isPickFloor = n => n % TW_PICK === 0 && n % TW_STEP !== 0
export const startMax = best => Math.max(1, Math.floor(best / TW_STEP) * TW_STEP - TW_STEP + 1)   // максимальный стартовый этаж (начало последней пройденной десятки)
export const growth = (k, n) => 1 + k * Math.pow(n, TW.pow)
// зона по этажу: пещеры -> вулкан -> руины (дальше рост только по формуле)
const ZONE_TIER = ['caves', 'volcano', 'ruins']
const zoneOf = n => ZONE_TIER[Math.min(ZONE_TIER.length - 1, Math.floor((n - 1) / 8))]

// враг этажа (ehp — % здоровья от благословений забега)
export function towerMonster(n, ehp = 0) {
  const r = seeded(n), hpK = growth(TW.hpK, n), atkK = growth(TW.atkK, n), rwK = 1 + TW.rewK * n, hpE = 1 + ehp / 100
  if (isBossFloor(n)) {
    const id = BOSS_IDS[(n / TW_STEP - 1) % BOSS_IDS.length], b = BOSSES[id], hp = Math.round(b.hp * hpK * hpE)
    return { id, n: b.n, e: b.e, boss: true, tw: true, z: b.z, hp, atk: b.atk.map(a => Math.max(1, Math.round(a * atkK))), gold: b.gold.map(v => Math.round(v * rwK * 0.5)), xp: Math.round(b.xp * rwK * 0.5),
      loot: b.loot, aff: [], el: b.el, st: b.st, mech: b.mech.map(m => m.t === 'armor' ? { ...m, v: Math.round(m.v * hpK) } : { ...m }) }
  }
  const z = zoneOf(n), mons = ZONES[z].mons, base = mons[Math.floor(r() * mons.length)]
  const x = r(), cnt = n < 5 ? (x < 0.5 ? 0 : 1) : x < 0.3 ? 0 : x < 0.8 ? 1 : 2
  const aff = [], pool = AFF_IDS.slice()
  for (let i = 0; i < cnt; i++) aff.push(pool.splice(Math.floor(r() * pool.length), 1)[0])
  const hp = Math.max(1, Math.round(base.hp * hpK * hpE))
  return { id: base.id, n: base.n, e: base.e, boss: false, tw: true, z, hp, atk: base.atk.map(a => Math.max(1, Math.round(a * atkK))), gold: base.gold.map(v => Math.round(v * rwK)), xp: Math.round(base.xp * rwK),
    loot: base.loot, aff, el: base.el, st: base.st, mech: aff.map(a => AFFIXES[a].mech(hp)) }
}
// награда за веху этажа n (разово, при первом достижении): gems, items, title
export function milestone(n) {
  if (n % 50 === 0) return { gems: 15, items: { dust: 4, star: 2 }, title: TW_TITLES[n] || '' }
  if (n % 25 === 0) return { gems: 8, items: { crystal: 3, ember: 2 }, title: TW_TITLES[n] || '' }
  if (n % 10 === 0) return { gems: 3, items: { ember: 2 }, title: '' }
  if (n % 5 === 0) return { gems: 1, items: { moon: 2 }, title: '' }
  return null
}
// монеты за этаж
export const floorCoins = n => isBossFloor(n) ? TW.coinBoss + Math.floor(n / 2) : TW.coin + Math.floor(n / TW_STEP)
