// Таланты и факультетские заклинания (GDD §4, §6.2). Модуль самостоятельный: data.js и engine.js берут отсюда данные.
export const TAL_LVL = 3          // с какого уровня героя идут очки (1 очко за уровень)
export const TAL_R5 = 20          // уровень героя для 5-го ранга факультетского таланта
export const TAL_KEY_LVL = 25     // уровень героя для ключевого таланта
export const FAC_LVL = 10         // с какого уровня можно сменить факультет
export const FAC_CD = 7 * 864e5   // КД смены факультета

const pc = v => Math.round(v * 1000) / 10 + '%'
// общие таланты: 3 ранга по 1 очку
export const TAL_GEN = {
  t_end: { n: 'Выносливость', e: '💪', stat: 'hp', per: 0.03, d: r => '+' + pc(0.03 * r) + ' к базовому здоровью' },
  t_conc: { n: 'Концентрация', e: '🧘', stat: 'mp', per: 0.03, d: r => '+' + pc(0.03 * r) + ' к базовой мане' },
  t_craft: { n: 'Ремесленник', e: '⚗️', stat: 'craft', per: 0.02, d: r => '−' + pc(0.02 * r) + ' ко времени варки зелий' },
  t_expl: { n: 'Исследователь', e: '🧭', stat: 'xp', per: 0.02, d: r => '+' + pc(0.02 * r) + ' опыта героя с охоты' },
  t_aim: { n: 'Прицел', e: '🎯', stat: 'crit', per: 1, d: r => '+' + r + ' п.п. к шансу крита' }
}
// факультетские ветки: 5 рангов, 5-й требует уровня героя TAL_R5
const B = (n, e, stat, per, d) => ({ n, e, stat, per, d })
export const TAL_BR = {
  fire: [B('Власть огня', '🔥', 'fire', 0.02, r => '+' + pc(0.02 * r) + ' урона огня'), B('Меткий огонь', '🎯', 'crit', 1, r => '+' + r + ' п.п. крита'), B('Жар', '♨️', 'burn', 0.04, r => '+' + pc(0.04 * r) + ' урона горения')],
  water: [B('Целебные воды', '💧', 'heal', 0.03, r => '+' + pc(0.03 * r) + ' силы лечения'), B('Ледяное дыхание', '❄️', 'ice', 0.02, r => '+' + pc(0.02 * r) + ' ледяного урона'), B('Водная стена', '🛡️', 'shield', 0.02, r => '+' + pc(0.02 * r) + ' силы щита')],
  earth: [B('Крепость', '⛰️', 'hp', 0.02, r => '+' + pc(0.02 * r) + ' к базовому здоровью'), B('Каменная броня', '🪨', 'def', 2, r => '+' + 2 * r + ' защиты'), B('Токсины', '☠️', 'poison', 0.03, r => '+' + pc(0.03 * r) + ' урона яда')],
  air: [B('Лёгкость', '💨', 'dodge', 1, r => '+' + r + ' п.п. уворота'), B('Громовая сила', '⚡', 'lightning', 0.02, r => '+' + pc(0.02 * r) + ' урона молний'), B('Проворство', '🏃', 'flee', 2, r => '+' + 2 * r + ' п.п. шанса побега')]
}
// ключевые таланты: по одному на ветку, нужны уровень TAL_KEY_LVL и 5 очков в своей ветке, цена 2 очка, выбрать можно один; soon — пока не продаётся
const K = (fac, br, n, e, d, extra = {}) => ({ fac, br, n, e, d, ...extra })
export const TAL_KEYS = {
  k_flash: K('fire', 0, 'Вспышка', '✨', 'После 3 огненных заклинаний следующее огненное бьёт на 20% сильнее'),
  k_eco: K('fire', 1, 'Экономия', '🪙', 'Огненные заклинания стоят на 15% меньше маны'),
  k_ash: K('fire', 2, 'Пепел', '🌋', 'Горение длится на 1 ход дольше'),
  k_spring: K('water', 0, 'Источник', '⛲', '+2 маны в конце каждого хода боя'),
  k_frost: K('water', 1, 'Иней', '🧊', '+10% урона по замороженной цели'),
  k_tide: K('water', 2, 'Прилив', '🌊', 'Раз за бой при здоровье ниже 30% даёт щит 15% максимума здоровья'),
  k_skin: K('earth', 0, 'Каменная кожа', '🗿', 'Щиты на 15% сильнее'),
  k_roots: K('earth', 1, 'Корни', '🌳', 'Первый удар по вам в бою слабее на 25%'),
  k_spore: K('earth', 2, 'Споры', '🍄', 'Яд длится на 1 ход дольше'),
  k_mirage: K('air', 0, 'Мираж', '🪞', 'Первый удар по вам в бою слабее на 50%'),
  k_storm: K('air', 1, 'Шторм', '⛈️', 'Каждое третье заклинание молнии бьёт на 20% сильнее'),
  k_whirl: K('air', 2, 'Вихрь', '🌪️', '+10 инициативы', { soon: true })
}
// плоский каталог: id -> { id, n, e, fac, max, cost, branch, key, soon, stat, per, d(rank) }
export const TALENTS = {}
for (const [id, t] of Object.entries(TAL_GEN)) TALENTS[id] = { id, n: t.n, e: t.e, fac: null, max: 3, cost: 1, branch: -1, key: false, stat: t.stat, per: t.per, d: t.d }
for (const [fac, brs] of Object.entries(TAL_BR)) brs.forEach((b, i) => { const id = fac + (i + 1); TALENTS[id] = { id, n: b.n, e: b.e, fac, max: 5, cost: 1, branch: i, key: false, stat: b.stat, per: b.per, d: b.d } })
for (const [id, k] of Object.entries(TAL_KEYS)) TALENTS[id] = { id, n: k.n, e: k.e, fac: k.fac, max: 1, cost: 2, branch: k.br, key: true, soon: !!k.soon, d: () => k.d, stat: id === 'k_skin' ? 'shield' : '', per: id === 'k_skin' ? 0.15 : 0 }

const hasT = id => typeof id === 'string' && Object.prototype.hasOwnProperty.call(TALENTS, id)
export const talPoints = lvl => Math.max(0, (lvl | 0) - (TAL_LVL - 1))
export const talRank = (S, id) => { const v = S.tal && Object.prototype.hasOwnProperty.call(S.tal, id) ? S.tal[id] : 0; return Number.isInteger(v) && v > 0 ? v : 0 }
export const talSpent = S => { let n = 0; for (const t of Object.values(TALENTS)) n += talRank(S, t.id) * t.cost; return n }
export const talLeft = S => talPoints(S.lvl) - talSpent(S)
export const branchPts = (S, fac, br) => talRank(S, fac + (br + 1))
export const keyOwned = S => Object.keys(TAL_KEYS).find(k => talRank(S, k) > 0 && TAL_KEYS[k].fac === S.fac) || ''
export const talAvail = (S, t) => t.fac === null || t.fac === S.fac
// причина, по которой талант нельзя изучить ('' — можно)
export function talBlock(S, id) {
  if (!hasT(id)) return 'Неверные данные'
  const t = TALENTS[id], r = talRank(S, id)
  if (t.soon) return 'Талант появится позже'
  if (!talAvail(S, t)) return 'Талант другого факультета'
  if (r >= t.max) return 'Талант уже изучен полностью'
  if (talLeft(S) < t.cost) return 'Не хватает очков талантов'
  if (t.key) {
    if (S.lvl < TAL_KEY_LVL) return 'Ключевой талант: нужен уровень ' + TAL_KEY_LVL
    if (branchPts(S, t.fac, t.branch) < 5) return 'Нужно 5 очков в ветке «' + TAL_BR[t.fac][t.branch].n + '»'
    if (keyOwned(S)) return 'Ключевой талант можно выбрать только один'
  } else if (t.fac && r + 1 >= 5 && S.lvl < TAL_R5) return '5-й ранг: нужен уровень ' + TAL_R5
  return ''
}
export const resetCost = S => (S.tf && S.tf.r > 0 ? 100 * S.lvl : 0)
export const facBlock = (S, fac) => S.lvl < FAC_LVL ? 'Смена факультета с ' + FAC_LVL + ' уровня' : fac === S.fac ? 'Вы уже учитесь на этом факультете' : ''
export const facCost =S => (S.tf && S.tf.n > 0 ? 500 * S.lvl : 0)
export const facReadyAt = S => (S.tf && S.tf.n > 0 ? S.tf.t + FAC_CD : 0)

const pos = v => Number.isInteger(v) && v > 0
export const defaultTf = () => ({ n: 0, t: 0, r: 0 })
export function cleanTf(o) {
  const r = defaultTf(); if (!o || typeof o !== 'object') return r
  r.n = pos(o.n) ? Math.min(o.n, 1e4) : 0; r.t = Number.isFinite(o.t) && o.t > 0 ? Math.floor(o.t) : 0; r.r = pos(o.r) ? Math.min(o.r, 1e4) : 0
  return r
}
// очистка сохранения: только известные таланты своего факультета, ранги в пределах, не больше очков, один ключевой
export function cleanTal(raw, S) {
  const out = {}
  if (raw && typeof raw === 'object') for (const t of Object.values(TALENTS)) {
    const v = Object.prototype.hasOwnProperty.call(raw, t.id) ? raw[t.id] : 0
    if (pos(v) && !t.soon && talAvail(S, t)) out[t.id] = Math.min(v, t.max)
  }
  for (const k of Object.keys(TAL_KEYS).filter(k => out[k]).slice(1)) delete out[k]
  return talSpent({ lvl: S.lvl, fac: S.fac, tal: out }) > talPoints(S.lvl) ? {} : out
}

// суммарные бонусы талантов героя: доли (0.03 = 3%) или п.п./очки; k — набор ключевых
export function talentBonus(S) {
  const b = { hp: 0, mp: 0, craft: 0, xp: 0, crit: 0, dodge: 0, def: 0, fire: 0, ice: 0, heal: 0, shield: 0, poison: 0, burn: 0, lightning: 0, flee: 0, k: {} }
  if (!S.tal) return b
  for (const t of Object.values(TALENTS)) {
    const r = talRank(S, t.id); if (!r || t.soon || !talAvail(S, t)) continue
    if (t.key) b.k[t.id] = true
    if (t.stat) b[t.stat] += t.per * (t.key ? 1 : r)
  }
  return b
}

/* ---------- факультетские заклинания ---------- */
// el — стихия (для бонусов талантов); b: [название, %, ходов] — эффект на ходы боя; dot: [вид, % урона попадания, ходов]
export const EL = { fireball: 'fire', meteor: 'fire', frost: 'ice' }   // стихии общих заклинаний
export const elOf = sp => sp.el || EL[sp.id] || ''
export const FSPELLS = [
  { id: 'f_ember', fac: 'fire', lvl: 4, cd: 3, n: 'Воспламенение', e: '🔥', mp: 8, kind: 'dmg', v: 10, per: 2, el: 'fire', b: ['amp', 20, 2], d: 'Урон огнём, ещё 2 хода ваши заклинания сильнее на 20%' },
  { id: 'f_aura', fac: 'fire', lvl: 10, cd: 4, n: 'Огненная аура', e: '🌟', mp: 15, kind: 'buff', v: 0, per: 0, el: 'fire', b: ['fire', 15, 3], d: '+15% урона огня на 3 хода' },
  { id: 'f_burst', fac: 'fire', lvl: 18, cd: 4, n: 'Взрыв пламени', e: '💥', mp: 28, kind: 'dmg', v: 42, per: 3, el: 'fire', vsBurn: 25, d: 'Мощный огонь, +25% по горящей цели' },
  { id: 'f_phoenix', fac: 'fire', lvl: 30, cd: 6, n: 'Ярость феникса', e: '🐦', mp: 45, kind: 'dmg', v: 85, per: 4, el: 'fire', dot: ['burn', 25, 2], d: 'Огненный удар и горение: 25% урона ещё 2 хода' },
  { id: 'w_barrier', fac: 'water', lvl: 4, cd: 3, n: 'Водяной щит', e: '🫧', mp: 8, kind: 'shield', v: 15, per: 2, d: 'Водяной щит поглощает урон' },
  { id: 'w_heal', fac: 'water', lvl: 10, cd: 4, n: 'Исцеление', e: '💚', mp: 18, kind: 'heal', v: 20, per: 2, d: 'Восстанавливает здоровье' },
  { id: 'w_prison', fac: 'water', lvl: 18, cd: 4, n: 'Ледяная тюрьма', e: '🧊', mp: 25, kind: 'dmg', v: 25, per: 2.5, el: 'ice', freeze: 1, d: 'Ледяной урон и заморозка на ход' },
  { id: 'w_cold', fac: 'water', lvl: 30, cd: 6, n: 'Абсолютный холод', e: '🥶', mp: 42, kind: 'dmg', v: 75, per: 3.5, el: 'ice', freeze: 1, d: 'Сильный ледяной удар и заморозка на ход' },
  { id: 'e_skin', fac: 'earth', lvl: 4, cd: 4, n: 'Каменная кожа', e: '🗿', mp: 8, kind: 'buff', v: 0, per: 0, b: ['skin', 20, 3], d: 'Входящий урон −20% на 3 хода' },
  { id: 'e_thorns', fac: 'earth', lvl: 10, cd: 3, n: 'Ядовитые шипы', e: '🌵', mp: 15, kind: 'dmg', v: 15, per: 2, el: 'poison', dot: ['poison', 25, 3], d: 'Урон и яд: 25% урона ещё 3 хода' },
  { id: 'e_roots', fac: 'earth', lvl: 18, cd: 4, n: 'Корни', e: '🌿', mp: 24, kind: 'dmg', v: 35, per: 2.5, el: 'earth', b: ['weak', 10, 2], d: 'Урон; враг опутан: его удары слабее на 10% 2 хода' },
  { id: 'e_quake', fac: 'earth', lvl: 30, cd: 5, n: 'Землетрясение', e: '🌋', mp: 42, kind: 'dmg', v: 80, per: 3.5, el: 'earth', b: ['vuln', 15, 2], d: 'Урон; враг получает на 15% больше урона 2 хода' },
  { id: 'a_chain', fac: 'air', lvl: 4, cd: 2, n: 'Цепная молния', e: '⚡', mp: 8, kind: 'dmg', v: 12, per: 2, el: 'lightning', st: ['shock', 0.3, 2], d: 'Удар молнией' },
  { id: 'a_barrier', fac: 'air', lvl: 10, cd: 4, n: 'Воздушный барьер', e: '🌬️', mp: 14, kind: 'buff', v: 0, per: 0, b: ['dodge', 15, 2], d: '+15 п.п. уворота на 2 хода (общий предел 40)' },
  { id: 'a_haste', fac: 'air', lvl: 18, cd: 5, n: 'Ускорение', e: '⏩', mp: 20, kind: 'buff', v: 0, per: 0, haste: 1, d: 'Перезарядка остальных заклинаний −1 ход' },
  { id: 'a_storm', fac: 'air', lvl: 30, cd: 5, n: 'Грозовой шторм', e: '🌩️', mp: 42, kind: 'dmg', v: 80, per: 3.5, el: 'lightning', st: ['shock', 0.4, 2], critB: 10, d: 'Мощная молния, +10 п.п. шанса крита для удара' }
]
// заклинание доступно герою: общее или своего факультета
export const spellOk = (S, sp) => !sp.fac || sp.fac === S.fac
// цена маны с учётом талантов (Экономия: огонь −15%)
export const spMp = (S, sp) => elOf(sp) === 'fire' && talRank(S, 'k_eco') > 0 && S.fac === 'fire' ? Math.max(1, Math.round(sp.mp * 0.85)) : sp.mp
// характеристика заклинания для интерфейса: число урона/щита/лечения
export const spVal = (S, sp) => Math.round(sp.v + sp.per * S.sk.spell.l)
