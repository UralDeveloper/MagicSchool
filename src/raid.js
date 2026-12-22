// Рейды на боссов: общий босс для всех игроков (состояние мира — W.raid в engine.js). Числа — RAID/RAID_TH/RAID_PERS (tuning: raid.*).
import { WEEK, weekOf } from './data.js'

export const RAID = {
  lvl: 10, energy: 12, perDay: 3, extraMax: 5, extraGems: 10,   // доступ, цена попытки, попыток в сутки, платные в сутки, цена платной
  rounds: 18, mobHp: 6000, capFight: 2000000,                    // раундов в бою, здоровье босса в бою, предел урона за бой
  minHp: 60000, perPlayer: 4000, activeDays: 14,                 // общий пул: минимум и на активного игрока
  hours: 48, day: 5, hour: 0,                                     // авторасписание: суббота 00:00 UTC, 48 часов
  top: 20
}
// порог-награды всем участникам за общий прогресс
export const RAID_TH = [
  { p: 25, gold: 1500, gems: 1, items: { crystal: 3 } },
  { p: 50, gold: 3000, gems: 2, items: { dust: 2 } },
  { p: 75, gold: 5000, gems: 3, items: { star: 2 } },
  { p: 100, gold: 8000, gems: 5, items: { scale: 3 }, egg: 2, title: 'tr_slayer' }
]
// личные награды по месту в топе вклада; gear — эксклюзив текущего босса, egg — редкость яйца питомца
export const RAID_PERS = {
  top1: { n: 'Топ-1', gold: 20000, gems: 40, gear: 1, egg: 4, title: 'tr_champion' },
  top3: { n: 'Топ-3', gold: 12000, gems: 25, gear: 1, egg: 3, title: 'tr_hero' },
  top10: { n: 'Топ-10', gold: 8000, gems: 15, gear: 1, egg: 3 },
  half: { n: 'Верхняя половина', gold: 4000, gems: 6, egg: 2 },
  part: { n: 'Участие', gold: 1500, gems: 2, egg: 1 }
}
export const RAID_TIERS = ['top1', 'top3', 'top10', 'half', 'part']
export const raidTier = (rank, n) => rank <= 1 ? 'top1' : rank <= 3 ? 'top3' : rank <= 10 ? 'top10' : rank <= Math.ceil(n / 2) ? 'half' : 'part'

const E = (fire, ice, lightning, nature, light) => ({ fire, ice, lightning, nature, light })
// рейд-боссы: механики как у боссов (engine: bossBegin/bossAfter) + berserk {from, mult}; el — слабость +30 / сопротивление −30; st — статус на героя
export const RAID_BOSSES = {
  rd_titan: { n: 'Каменный титан Рагнар', e: '🗿', z: 'caves', hp: 1, atk: [20, 28], gear: 'staff_rtitan', d: 'Живая гора с каменной бронёй. Копит силу для сокрушительного удара, а к концу боя впадает в бешенство.',
    mech: [{ t: 'armor', every: 3, v: 160 }, { t: 'charge', every: 4, mult: 2.5 }, { t: 'berserk', from: 12, mult: 1.5 }], el: E(0, 0, 30, -30, 0), st: ['shock', 0.2, 1] },
  rd_leviathan: { n: 'Левиафан Бездны', e: '🐙', z: 'swamp', hp: 1, atk: [19, 27], gear: 'robe_rleviathan', d: 'Древний хищник глубин. Глушит магию, отражает заклинания и мочит героя до нитки.',
    mech: [{ t: 'silence', every: 3, pct: 25 }, { t: 'mirror', every: 4, pct: 30 }, { t: 'crit', p: 20, mult: 1.8 }], el: E(0, -30, 30, 0, 0), st: ['wet', 0.35, 2] },
  rd_wyrm: { n: 'Пепельный змей Ашгар', e: '🐲', z: 'volcano', hp: 1, atk: [21, 29], gear: 'ring_rwyrm', d: 'Огненный змей вулканов. Не боится огня, сжигает героя и копит дыхание.',
    mech: [{ t: 'charge', every: 3, mult: 2.2 }, { t: 'crit', p: 15, mult: 1.7 }, { t: 'berserk', from: 10, mult: 1.6 }], el: E(-30, 30, 0, 0, 0), st: ['burn', 0.35, 3] },
  rd_shade: { n: 'Теневой владыка Мор', e: '🦇', z: 'ruins', hp: 1, atk: [19, 27], gear: 'amu_rshade', d: 'Повелитель теней. Сбивает прицел, крадёт жизнь и отравляет героя.',
    mech: [{ t: 'blind', p: 25 }, { t: 'drain', pct: 40 }, { t: 'crown', every: 4, pct: 2 }], el: E(0, 0, -30, 0, 30), st: ['poison', 0.35, 3] }
}
export const RAID_IDS = Object.keys(RAID_BOSSES)
export const raidBossId = w => RAID_IDS[((w % RAID_IDS.length) + RAID_IDS.length) % RAID_IDS.length]

// монстр для боя героя уровня lvl: рост 11% здоровья и 8% урона за уровень выше минимального (потолок — 40-й)
export function raidMonster(id, lvl) {
  const b = RAID_BOSSES[id], k = Math.min(40, Math.max(RAID.lvl, lvl)) - RAID.lvl, hpK = 1 + 0.11 * k, atkK = 1 + 0.08 * k
  return { id, n: b.n, e: b.e, boss: true, raid: true, hp: Math.round(RAID.mobHp * hpK), atk: [Math.round(b.atk[0] * atkK), Math.round(b.atk[1] * atkK)], gold: [0, 0], xp: 0, loot: [], gear: [], gems: [0, 0], title: '', el: b.el, st: b.st,
    mech: b.mech.map(m => m.t === 'armor' ? { ...m, v: Math.round(m.v * hpK) } : m) }
}

// общий пул здоровья: от числа активных игроков, не меньше минимума
export const raidHp = (active, mul = 1) => Math.max(1000, Math.round(Math.max(RAID.minHp, Math.max(0, active | 0) * RAID.perPlayer) * (mul > 0 ? mul : 1)))
const weekStart = w => w * WEEK + 4 * 864e5
// окно авторасписания недели w: c = {day (0=пн), hour, hours}
export const raidWindow = (w, c = {}) => { const start = weekStart(w) + (c.day ?? RAID.day) * 864e5 + (c.hour ?? RAID.hour) * 36e5; return { w, start, end: start + (c.hours || RAID.hours) * 36e5 } }
// ближайшее окно, которое ещё не закончилось (идущее или следующее)
export function raidNext(now, c = {}) {
  for (let w = weekOf(now) - 2; w < weekOf(now) + 3; w++) { const x = raidWindow(w, c); if (x.end > now) return { ...x, boss: c.boss && RAID_BOSSES[c.boss] ? c.boss : raidBossId(w) } }
  return null
}
export const raidDay = now => Math.floor(now / 864e5)
