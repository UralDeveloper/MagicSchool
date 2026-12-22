import { FSPELLS } from './talents.js'
// Факультеты: числа (доли) настраиваются в админке; описание d строится из них
const pc = v => Math.round(v * 100)
export const FAC = {
  fire: { n: 'Огонь', e: '🔥', xp: 0.1, get d() { return '+' + pc(this.xp) + '% опыта заклинаний' } },
  water: { n: 'Вода', e: '💧', xp: 0.1, get d() { return '+' + pc(this.xp) + '% опыта зельеварения' } },
  earth: { n: 'Земля', e: '🌱', grow: 0.1, herbXp: 0.1, get d() { return 'травы растут на ' + pc(this.grow) + '% быстрее' } },
  air: { n: 'Воздух', e: '🌪️', regen: 0.25, get d() { return 'энергия восстанавливается на ' + pc(this.regen) + '% быстрее' } }
}
export const SK = {
  spell: { n: 'Заклинания', e: '✨', d: 'Боевая и бытовая магия', need: 40 },
  potion: { n: 'Зельеварение', e: '🧪', d: 'Варка и алхимия', need: 40 },
  herb: { n: 'Травничество', e: '🌿', d: 'Сад и сбор трав', need: 40 }
}
export const HERBS = {
  moon: { n: 'Лунный лист', e: '🌿', base: 12, grow: 20, seed: 5, lvl: 1 },
  dew: { n: 'Росяной мох', e: '🍃', base: 18, grow: 30, seed: 8, lvl: 1 },
  fire: { n: 'Огнекорень', e: '🌶️', base: 30, grow: 45, seed: 14, lvl: 2 },
  sun: { n: 'Солнцецвет', e: '🌻', base: 45, grow: 60, seed: 20, lvl: 3 },
  storm: { n: 'Грозоцвет', e: '🌸', base: 80, grow: 90, seed: 35, lvl: 5 },
  star: { n: 'Звёздный гриб', e: '🍄', base: 150, grow: 150, seed: 60, lvl: 8 }
}
export const RECIPES = {
  heal: { n: 'Зелье лечения', e: '🧪', base: 60, skill: 'potion', lvl: 1, time: 20, ing: { moon: 2, dew: 1 }, hp: 40, cure: 1 },
  mana: { n: 'Зелье маны', e: '💙', base: 110, skill: 'potion', lvl: 2, time: 30, ing: { dew: 2, fire: 1 }, mp: 30 },
  hp_big: { n: 'Большое зелье лечения', e: '💖', base: 170, skill: 'potion', lvl: 4, time: 50, ing: { moon: 2, slime: 2 }, hp: 120, cure: 1 },
  mp_big: { n: 'Большое зелье маны', e: '🔷', base: 240, skill: 'potion', lvl: 5, time: 60, ing: { dew: 2, crystal: 1 }, mp: 90 },
  energy: { n: 'Эликсир бодрости', e: '⚡', base: 230, skill: 'potion', lvl: 3, time: 45, ing: { sun: 2, fire: 1 }, use: 50 },
  luck: { n: 'Зелье удачи', e: '🍀', base: 420, skill: 'potion', lvl: 5, time: 70, ing: { storm: 2, sun: 1 }, luck: true },
  invis: { n: 'Зелье невидимости', e: '👻', base: 900, skill: 'potion', lvl: 7, time: 100, ing: { star: 2, storm: 1 }, evade: 3 },
  s_spark: { n: 'Свиток Искры', e: '📜', base: 50, skill: 'spell', lvl: 1, time: 20, ing: { moon: 1, dew: 1 } },
  s_shield: { n: 'Свиток Щита', e: '🛡️', base: 150, skill: 'spell', lvl: 3, time: 40, ing: { dew: 2, fire: 1 } },
  s_fireball: { n: 'Свиток Огненного шара', e: '🔥', base: 520, skill: 'spell', lvl: 6, time: 80, ing: { fire: 2, ember: 1 } },
  s_frost: { n: 'Свиток Льда', e: '❄️', base: 340, skill: 'spell', lvl: 5, time: 60, ing: { fire: 2, storm: 1 } },
  s_meteor: { n: 'Свиток Метеора', e: '☄️', base: 980, skill: 'spell', lvl: 8, time: 110, ing: { star: 2, storm: 1 } }
}
export const MATS = {
  wood: { n: 'Древесина', e: '🪵', base: 10 },
  hide: { n: 'Волчья шкура', e: '🐺', base: 25 },
  fang: { n: 'Клык', e: '🦷', base: 40 },
  slime: { n: 'Слизь', e: '🟢', base: 30 },
  bone: { n: 'Кость', e: '🦴', base: 45 },
  ore: { n: 'Руда', e: '⛏️', base: 60 },
  crystal: { n: 'Кристалл', e: '🔮', base: 120 },
  ember: { n: 'Вулканический уголь', e: '🌋', base: 150 },
  scale: { n: 'Драконья чешуя', e: '🐲', base: 300 },
  dust: { n: 'Звёздная пыль', e: '✨', base: 400 },
  relic: { n: 'Осколок зимнего реликта', e: '🧊', base: 220 },   // зимнее событие: дроп монстров двора и босса, товар магазина события
  // компоненты профессий (Ремесло → Профессии): pc = { prof, pl — уровень профессии, ing — состав, gold }; торгуются на аукционе как обычные материалы
  flux: { n: 'Плавильный катализатор', e: '🔥', base: 220, pc: { prof: 'alch', pl: 2, ing: { fire: 2, ember: 1 }, gold: 60 } },
  temper: { n: 'Закалочный эликсир', e: '💧', base: 520, pc: { prof: 'alch', pl: 5, ing: { storm: 2, crystal: 1 }, gold: 150 } },
  arcane: { n: 'Арканная эссенция', e: '🌀', base: 1100, pc: { prof: 'alch', pl: 8, ing: { star: 2, dust: 1, nectar: 1 }, gold: 400 } },
  extract: { n: 'Лунный экстракт', e: '🧴', base: 160, pc: { prof: 'herb', pl: 2, ing: { moon: 3, dew: 2 }, gold: 30 } },
  nectar: { n: 'Звёздный нектар', e: '🍯', base: 650, pc: { prof: 'herb', pl: 6, ing: { star: 2, sun: 2 }, gold: 200 } },
  blank_ring: { n: 'Заготовка кольца', e: '⭕', base: 380, pc: { prof: 'smith', pl: 3, ing: { ore: 3, flux: 1 }, gold: 90 } },
  blank_amu: { n: 'Оправа амулета', e: '🔱', base: 700, pc: { prof: 'smith', pl: 5, ing: { ore: 2, crystal: 1, temper: 1 }, gold: 180 } },
  rune: { n: 'Руна силы', e: '🔣', base: 900, pc: { prof: 'ench', pl: 4, ing: { crystal: 2, blank_ring: 1, extract: 1 }, gold: 250 } }
}
export const ITEMS = { ...HERBS, ...MATS, ...RECIPES }
// kind: dmg | shield | evade; урон = dmg + per * уровень заклинаний; scroll — свиток, который кастует заклинание без маны и без требования уровня
export const SPELLS = [
  { id: 'spark', cd: 1, lvl: 1, n: 'Искра', e: '✨', mp: 3, kind: 'dmg', v: 8, per: 2, el: 'light', scroll: 's_spark', d: 'Удар магией' },
  { id: 'shield', cd: 2, lvl: 3, n: 'Щит', e: '🛡️', mp: 6, kind: 'shield', v: 12, per: 3, scroll: 's_shield', d: 'Поглощает урон' },
  { id: 'frost', cd: 2, lvl: 5, n: 'Ледяная стрела', e: '❄️', mp: 10, kind: 'dmg', v: 12, per: 2.5, freeze: 1, st: ['wet', 0.35, 3], scroll: 's_frost', d: 'Урон и заморозка на ход' },
  { id: 'fireball', cd: 3, lvl: 8, n: 'Огненный шар', e: '🔥', mp: 16, kind: 'dmg', v: 28, per: 3, st: ['burn', 0.3, 3], scroll: 's_fireball', d: 'Мощный урон' },
  { id: 'meteor', cd: 3, lvl: 12, n: 'Метеор', e: '☄️', mp: 30, kind: 'dmg', v: 60, per: 4, st: ['burn', 0.45, 3], scroll: 's_meteor', d: 'Разрушительный удар' },
  { id: 'step', cd: 3, lvl: 16, n: 'Пространственный шаг', e: '🌀', mp: 14, kind: 'evade', v: 2, per: 0, d: 'Уклон от двух атак' },
  ...FSPELLS   // факультетские заклинания (src/talents.js)
]
// Стихии и статусы боя. Слабости/сопротивления монстров — el (проценты: +30 слабость, −30 сопротивление), статус монстра на героя — st: [вид, шанс, ходов].
// Стихии: fire, ice, lightning, nature (яд и земля), light. У заклинания: el и st: [вид, шанс, ходов] (burn, poison, shock, wet; заморозка — freeze у заклинания)
export const ELEM = { wetShock: 1.5, shatter: 0.6, spores: 0.5, melt: 0.3, shockSkip: 0.35, shockTurns: 2, heroDot: 0.25, poisonMax: 5, heroFreeze: 0.4, heroWetShock: 1.3 }
const ELW = {   // [слабость, сопротивление]
  wolf: ['fire', 'ice'], goblin: ['lightning', 'nature'], slime: ['fire', 'nature'], witch: ['light', 'ice'], skel: ['light', 'nature'], golem: ['ice', 'fire'],
  ele: ['ice', 'fire'], drake: ['ice', 'fire'], wraith: ['light', 'nature'], sgolem: ['lightning', 'light'],
  troll: ['fire', 'nature'], hydra: ['fire', 'nature'], lich: ['light', 'ice'], colossus: ['lightning', 'ice'], phoenix: ['ice', 'fire'], dragon: ['lightning', 'fire'], archon: ['nature', 'light'],
  snow_spirit: ['fire', 'ice'], ice_wolf: ['fire', 'ice'], frost_guard: ['lightning', 'ice'], winter_king: ['fire', 'ice']
}
const ELS = { slime: ['wet', 0.3, 2], witch: ['poison', 0.3, 3], skel: ['freeze', 0.15, 1], ele: ['burn', 0.35, 3], drake: ['burn', 0.25, 3], wraith: ['freeze', 0.2, 1], sgolem: ['shock', 0.25, 1],
  hydra: ['poison', 0.4, 3], lich: ['freeze', 0.25, 1], colossus: ['shock', 0.3, 1], phoenix: ['burn', 0.4, 3], dragon: ['burn', 0.3, 3], archon: ['shock', 0.3, 1],
  snow_spirit: ['freeze', 0.2, 1], ice_wolf: ['wet', 0.3, 2], frost_guard: ['freeze', 0.25, 1], winter_king: ['freeze', 0.25, 1] }
function setEl(m, id) {
  const w = ELW[id]; if (!w) return
  m.el = { fire: 0, ice: 0, lightning: 0, nature: 0, light: 0 }; m.el[w[0]] = 30; m.el[w[1]] = -30
  if (ELS[id]) m.st = ELS[id].slice()
}
export const ZONES = {
  forest: { n: 'Тёмный лес', e: '🌲', lvl: 1, d: 'Старый лес у стен академии: волки и гоблины, дерево, шкуры и первые травы. Хорошее место для новичка.',
    mons: [
      { id: 'wolf', n: 'Волк', e: '🐺', hp: 24, atk: [3, 6], gold: [5, 12], xp: 12, loot: [['hide', .7, 1, 2], ['fang', .25, 1, 1]] },
      { id: 'goblin', n: 'Гоблин', e: '👺', hp: 32, atk: [4, 7], gold: [10, 18], xp: 16, loot: [['wood', .5, 1, 3], ['moon', .4, 1, 2]] }],
    gather: [['wood', 2, 4], ['moon', 1, 3], ['dew', 1, 2]] },
  swamp: { n: 'Мглистое болото', e: '🌫️', lvl: 3, d: 'Туманная трясина со слизью и ведьмами. Здесь берут слизь для зелий и травы для лаборатории.',
    mons: [
      { id: 'slime', n: 'Болотная слизь', e: '🟢', hp: 48, atk: [6, 9], gold: [14, 24], xp: 26, loot: [['slime', .85, 1, 3], ['dew', .4, 1, 2]] },
      { id: 'witch', n: 'Болотная ведьма', e: '🧙‍♀️', hp: 62, atk: [8, 12], gold: [24, 40], xp: 38, loot: [['slime', .5, 1, 2], ['fire', .4, 1, 2], ['sun', .25, 1, 1]] }],
    gather: [['slime', 1, 3], ['dew', 2, 4], ['fire', 1, 2]] },
  caves: { n: 'Хрустальные пещеры', e: '🕳️', lvl: 5, d: 'Тёмные пещеры, где бродят скелеты и големы. Руда, кости и кристаллы для снаряжения.',
    mons: [
      { id: 'skel', n: 'Скелет-страж', e: '💀', hp: 85, atk: [10, 15], gold: [30, 50], xp: 55, loot: [['bone', .8, 1, 3], ['ore', .3, 1, 2]] },
      { id: 'golem', n: 'Каменный голем', e: '🗿', hp: 130, atk: [13, 19], gold: [45, 75], xp: 80, loot: [['ore', .85, 1, 3], ['crystal', .35, 1, 1]] }],
    gather: [['ore', 1, 3], ['crystal', 1, 2], ['bone', 1, 2]] },
  volcano: { n: 'Вулкан Ашгар', e: '🌋', lvl: 8, d: 'Жаркий вулкан с элементалями и молодыми драконами. Уголь и драконья чешуя для эпических вещей.',
    mons: [
      { id: 'ele', n: 'Огненный элементаль', e: '🔥', hp: 170, atk: [18, 26], gold: [70, 110], xp: 120, loot: [['ember', .8, 1, 3], ['storm', .3, 1, 2]] },
      { id: 'drake', n: 'Молодой дракон', e: '🐉', hp: 250, atk: [24, 34], gold: [110, 170], xp: 190, loot: [['scale', .6, 1, 2], ['ember', .6, 1, 2]] }],
    gather: [['ember', 1, 3], ['ore', 2, 4], ['storm', 1, 2]] },
  ruins: { n: 'Звёздные руины', e: '🏛️', lvl: 12, d: 'Древние руины под звёздами. Призраки и стражи охраняют звёздную пыль и легендарное снаряжение.',
    mons: [
      { id: 'wraith', n: 'Призрак', e: '👻', hp: 320, atk: [30, 42], gold: [150, 240], xp: 280, loot: [['dust', .6, 1, 2], ['star', .35, 1, 2]] },
      { id: 'sgolem', n: 'Звёздный страж', e: '🌟', hp: 480, atk: [38, 52], gold: [230, 360], xp: 420, loot: [['dust', .8, 1, 3], ['scale', .4, 1, 2], ['crystal', .5, 1, 3]] }],
    gather: [['dust', 1, 2], ['star', 1, 3], ['crystal', 2, 4]] }
}
for (const Z of Object.values(ZONES)) for (const m of Z.mons) setEl(m, m.id)
export const BIZ = {
  stall: { n: 'Лавка зелий', e: '🏪', cost: 300, inc: 3, lvl: 2 },
  green: { n: 'Оранжерея', e: '🏡', cost: 1200, inc: 12, lvl: 3 },
  work: { n: 'Мастерская свитков', e: '🏭', cost: 4000, inc: 42, lvl: 5 },
  trade: { n: 'Торговый дом', e: '🏛️', cost: 12000, inc: 125, lvl: 8 }
}
// inc — золото в ЧАС за уровень; доход копится до BIZ_HOURS часов; уровень не выше BIZ_MAX; цена улучшения cost·BIZ_UP^уровень
export const BIZ_MAX = 10, BIZ_HOURS = 8, BIZ_UP = 1.25
export const TITLES = ['Новичок', 'Ученик', 'Адепт', 'Маг', 'Чародей', 'Магистр', 'Архимаг']
export const NPC = ['Орин', 'Мирабель', 'Торвальд', 'Лиса', 'Гвидо', 'Эльвира', 'Бруно', 'Селена']
export const REGEN = { en: 20000, hp: 8000, mp: 5000 }   // мс на 1 единицу: энергия, здоровье, мана
export const LESSONS = { lec: [5, 0, 8, 'Лекция'], prac: [15, 10, 25, 'Практика'], exam: [25, 30, 50, 'Экзамен'] }   // [энергия, золото, опыт навыка, название]
// Числа школы и прогрессии героя (настраиваются в админке, раздел «Школа»; по умолчанию = прежнее поведение)
export const SCHOOL = {
  examBase: 0.5, examPer: 0.05, examMax: 0.9, examFail: 10,   // шанс экзамена = min(examMax, examBase + уровень навыка * examPer); опыт при провале
  attStep: 5, attGems: 2, attGold: 50,                       // аттестация: каждый attStep-й уровень навыка, алмазы и золото (× уровень отметки)
  xpBase: 0, xpPer: 100,                                     // опыт до следующего уровня героя = xpBase + уровень * xpPer
  lvlGems: 2, lvlEnergy: 25, lvlHeal: 0.25, lvlFull: 5,      // за уровень: алмазы, энергия, доля здоровья и маны; полное восстановление на каждом N-м уровне
  enBase: 100, enPer: 5, hpBase: 50, hpPer: 10, mpBase: 20, mpPer: 5,   // максимум энергии/здоровья по уровню героя, маны — по уровню заклинаний
  startGold: 120, startGems: 20, startEnergy: 60, startHp: 50, startMp: 25, startPlots: 2, startMoon: 2, startDew: 2,
  bag: 40, bagStep: 5, plotsGold: 8, plotsMax: 10,           // сумка снаряжения, шаг расширения, грядки (за золото / всего)
  titleStep: 3,                                              // титул меняется каждые titleStep уровней
  dailyGold: 50, dailyStreak: 10, dailyGems: 3,              // ежедневный бонус: золото = dailyGold + серия * dailyStreak
  energyGems: 3, energyAmt: 50, gemRate: 100, rerollGems: 1, // покупка энергии, курс алмаза, смена заказов
  ordCount: 4, ordQtyMax: 3, ordPayMin: 1.3, ordPaySpread: 0.4, ordExpMin: 4, ordExpMax: 10, ordLvlAhead: 1, ordXpBase: 8, ordXpQty: 3, ordRep: 1,   // заказы NPC
  xpCast: 3, xpGather: 4, xpHarvest: 6, xpHarvestLvl: 3, xpBrew: 10, xpBrewLvl: 5   // опыт навыков за действия
}
export const xpNeed = lvl => SCHOOL.xpBase + lvl * SCHOOL.xpPer
export const examChance = l => Math.min(SCHOOL.examMax, SCHOOL.examBase + l * SCHOOL.examPer)

/* ---------- снаряжение ---------- */
export const SLOTS = {
  weapon: { n: 'Посох', e: '🪄' },
  robe: { n: 'Мантия', e: '🧥' },
  amulet: { n: 'Амулет', e: '📿' },
  ring: { n: 'Кольцо', e: '💍' }
}
// sp — сила заклинаний (%), hp/mp — максимум, def — защита, dodge/crit — шансы (%)
export const STAT = {
  sp: { n: 'Сила заклинаний', s: '%', e: '✨' },
  hp: { n: 'Здоровье', s: '', e: '❤️' },
  mp: { n: 'Мана', s: '', e: '🔷' },
  def: { n: 'Защита', s: '', e: '🛡️' },
  dodge: { n: 'Уворот', s: '%', e: '💨' },
  crit: { n: 'Крит', s: '%', e: '💥' },
  ed_fire: { n: 'Урон огнём', s: '%', e: '🔥' }, ed_ice: { n: 'Урон льдом', s: '%', e: '❄️' }, ed_lightning: { n: 'Урон молнией', s: '%', e: '⚡' }, ed_nature: { n: 'Урон природой', s: '%', e: '🌿' }, ed_light: { n: 'Урон светом', s: '%', e: '✨' },
  sc_burn: { n: 'Шанс поджога', s: '%', e: '🔥' }, sc_poison: { n: 'Шанс яда', s: '%', e: '☠️' }, sc_shock: { n: 'Шанс шока', s: '%', e: '⚡' }, sc_wet: { n: 'Шанс намочить', s: '%', e: '💧' },
  er_fire: { n: 'Стойкость к огню', s: '%', e: '🛡️' }, er_ice: { n: 'Стойкость ко льду', s: '%', e: '🧊' }, er_lightning: { n: 'Стойкость к молнии', s: '%', e: '🔰' }, er_nature: { n: 'Стойкость к яду', s: '%', e: '🍃' }
}
export const RARITY = {
  common: { n: 'Обычный', m: 1, c: '#c9c3d6' },
  rare: { n: 'Редкий', m: 1.25, c: '#5aa9ff' },
  epic: { n: 'Эпический', m: 1.6, c: '#b46bff' },
  legendary: { n: 'Легендарный', m: 2.1, c: '#ffb23a' }
}
export const GEAR_MAX_UP = 5, CAP = { dodge: 40, crit: 50 }
export const NAME_COST = 30   // смена ника: первая бесплатно, дальше столько алмазов
export const LESSON_CD = { prac: 4 * 36e5, exam: 48 * 36e5 }   // перезарядка на каждый навык: практика раз в 4 часа, экзамен раз в 48 часов (провал тоже считается попыткой)
export const DAY_LIM = { gemsToGold: 5, buyEnergy: 1 }   // суточные лимиты (UTC): алмазов в золото, покупок +50 энергии
// lvl — мин. уровень героя, st — базовые статы (до множителя редкости), mat — материалы, gold — золото на крафт
export const EQUIP = {
  staff_oak: { slot: 'weapon', n: 'Посох ученика', e: '🪄', rarity: 'common', lvl: 1, st: { sp: 6 }, mat: { wood: 4, hide: 2 }, gold: 30 },
  staff_fang: { slot: 'weapon', n: 'Клыкастый посох', e: '🦷', rarity: 'rare', lvl: 3, st: { sp: 9, crit: 3 }, mat: { wood: 3, fang: 3 }, gold: 90 },
  staff_ore: { slot: 'weapon', n: 'Рудный жезл', e: '⛏️', rarity: 'rare', lvl: 5, st: { sp: 12, mp: 10 }, mat: { ore: 4, bone: 2 }, gold: 200 },
  staff_scale: { slot: 'weapon', n: 'Драконий посох', e: '🐉', rarity: 'epic', lvl: 8, st: { sp: 12, crit: 3 }, mat: { scale: 3, ember: 3 }, gold: 600 },
  staff_star: { slot: 'weapon', n: 'Звёздный посох', e: '🌟', rarity: 'legendary', lvl: 12, st: { sp: 12, crit: 3, mp: 10 }, mat: { dust: 4, scale: 2, crystal: 3 }, gold: 1800 },
  robe_hide: { slot: 'robe', n: 'Мантия ученика', e: '🧥', rarity: 'common', lvl: 1, st: { hp: 15, def: 2 }, mat: { hide: 4 }, gold: 30 },
  robe_wolf: { slot: 'robe', n: 'Волчья мантия', e: '🐺', rarity: 'rare', lvl: 3, st: { hp: 18, def: 3, dodge: 2 }, mat: { hide: 6, fang: 2 }, gold: 100 },
  robe_bone: { slot: 'robe', n: 'Костяная мантия', e: '🦴', rarity: 'rare', lvl: 5, st: { hp: 24, def: 5 }, mat: { bone: 5, ore: 2 }, gold: 220 },
  robe_scale: { slot: 'robe', n: 'Мантия из чешуи', e: '🐲', rarity: 'epic', lvl: 8, st: { hp: 25, def: 6, dodge: 2 }, mat: { scale: 3, hide: 4 }, gold: 650 },
  robe_star: { slot: 'robe', n: 'Одеяние звёзд', e: '🌌', rarity: 'legendary', lvl: 12, st: { hp: 25, def: 5, mp: 10, dodge: 2 }, mat: { dust: 4, scale: 2 }, gold: 1900 },
  amu_fang: { slot: 'amulet', n: 'Клык-оберег', e: '🦷', rarity: 'common', lvl: 2, st: { crit: 3 }, mat: { fang: 2, hide: 1 }, gold: 40 },
  amu_slime: { slot: 'amulet', n: 'Амулет трясины', e: '🟢', rarity: 'rare', lvl: 4, st: { hp: 16, mp: 8 }, mat: { slime: 5 }, gold: 120 },
  amu_crystal: { slot: 'amulet', n: 'Кристальный амулет', e: '🔮', rarity: 'rare', lvl: 6, st: { mp: 20, sp: 5 }, mat: { crystal: 3, ore: 2 }, gold: 260 },
  amu_ember: { slot: 'amulet', n: 'Огненное сердце', e: '🌋', rarity: 'epic', lvl: 9, st: { sp: 8, crit: 3 }, mat: { ember: 4, crystal: 2 }, gold: 700 },
  amu_star: { slot: 'amulet', n: 'Звёздная слеза', e: '💫', rarity: 'legendary', lvl: 12, st: { sp: 7, crit: 3, mp: 12, hp: 12 }, mat: { dust: 5, crystal: 3 }, gold: 2000 },
  ring_fang: { slot: 'ring', n: 'Кольцо охотника', e: '💍', rarity: 'common', lvl: 2, st: { dodge: 3 }, mat: { fang: 1, hide: 2 }, gold: 40 },
  ring_ore: { slot: 'ring', n: 'Рудное кольцо', e: '⛏️', rarity: 'rare', lvl: 5, st: { def: 4, hp: 8 }, mat: { ore: 3 }, gold: 150 },
  ring_scale: { slot: 'ring', n: 'Кольцо чешуи', e: '🐲', rarity: 'epic', lvl: 8, st: { dodge: 3, crit: 2 }, mat: { scale: 2, ore: 2 }, gold: 500 },
  ring_ember: { slot: 'ring', n: 'Кольцо пламени', e: '🔥', rarity: 'epic', lvl: 10, st: { sp: 6, crit: 2 }, mat: { ember: 3, scale: 1 }, gold: 800 },
  ring_star: { slot: 'ring', n: 'Кольцо звёздных дорог', e: '✨', rarity: 'legendary', lvl: 12, st: { dodge: 3, crit: 3, sp: 5 }, mat: { dust: 4 }, gold: 2000 },
  // снаряжение профессий: нужен уровень профессии (pf) и компоненты другой профессии (flux, temper, blank_*, rune, arcane)
  staff_forge: { slot: 'weapon', n: 'Посох горна', e: '🔨', rarity: 'epic', lvl: 6, st: { sp: 11, crit: 3 }, mat: { ore: 4, flux: 2 }, gold: 420, pf: ['smith', 4] },
  robe_temper: { slot: 'robe', n: 'Закалённая мантия', e: '🧿', rarity: 'epic', lvl: 9, st: { hp: 26, def: 7 }, mat: { scale: 2, temper: 2, hide: 3 }, gold: 700, pf: ['smith', 7] },
  amu_rune: { slot: 'amulet', n: 'Рунный амулет', e: '🔯', rarity: 'epic', lvl: 8, st: { sp: 8, mp: 14 }, mat: { crystal: 3, blank_amu: 1, rune: 1 }, gold: 600, pf: ['ench', 5] },
  ring_arcane: { slot: 'ring', n: 'Кольцо арканума', e: '💠', rarity: 'legendary', lvl: 11, st: { sp: 6, crit: 3, dodge: 3 }, mat: { dust: 2, blank_ring: 1, arcane: 1 }, gold: 1800, pf: ['ench', 8] },
  // снаряжение арены: покупается за жетоны (tok), не крафтится; mat/gold — только для расчёта улучшения и цены продажи
  staff_duel: { slot: 'weapon', n: 'Посох дуэлянта', e: '⚔️', rarity: 'epic', lvl: 8, st: { sp: 14, crit: 4 }, mat: { scale: 2 }, gold: 700, arena: true, tok: 120 },
  staff_champ: { slot: 'weapon', n: 'Посох чемпиона', e: '🏆', rarity: 'legendary', lvl: 12, st: { sp: 14, crit: 4, mp: 12 }, mat: { dust: 3 }, gold: 2200, arena: true, tok: 380 },
  robe_duel: { slot: 'robe', n: 'Мантия бойца арены', e: '🛡️', rarity: 'epic', lvl: 8, st: { hp: 28, def: 7, dodge: 2 }, mat: { scale: 2 }, gold: 700, arena: true, tok: 120 },
  robe_champ: { slot: 'robe', n: 'Мантия чемпиона', e: '👑', rarity: 'legendary', lvl: 12, st: { hp: 28, def: 6, mp: 10, dodge: 2 }, mat: { dust: 3 }, gold: 2200, arena: true, tok: 380 },
  amu_duel: { slot: 'amulet', n: 'Амулет гладиатора', e: '🏅', rarity: 'epic', lvl: 9, st: { sp: 9, def: 4, hp: 12 }, mat: { ember: 3 }, gold: 750, arena: true, tok: 100 },
  ring_champ: { slot: 'ring', n: 'Кольцо победителя', e: '🥇', rarity: 'legendary', lvl: 12, st: { sp: 6, crit: 3, dodge: 3 }, mat: { dust: 3 }, gold: 2100, arena: true, tok: 350 }
}
// шанс выпадения снаряжения с монстров: id монстра -> [[предмет, шанс]]
export const GEAR_DROPS = {
  wolf: [['staff_fang', .04], ['ring_fang', .05]], goblin: [['amu_fang', .05], ['robe_hide', .04]],
  slime: [['amu_slime', .05]], witch: [['robe_wolf', .04], ['amu_slime', .04]],
  skel: [['robe_bone', .04], ['staff_ore', .03]], golem: [['ring_ore', .05], ['amu_crystal', .04]],
  ele: [['amu_ember', .04], ['ring_ember', .03]], drake: [['robe_scale', .04], ['staff_scale', .03], ['ring_scale', .03]],
  wraith: [['robe_star', .02], ['ring_star', .02]], sgolem: [['staff_star', .02], ['amu_star', .02]]
}
// качество экземпляра: q = 0..4 (нет поля = обычное), случайные моды m = [[ключ, значение]]
export const QUAL = [
  { id: 'common', n: 'Обычное', c: '#c9c3d6' }, { id: 'uncommon', n: 'Необычное', c: '#5fd08a' }, { id: 'rare', n: 'Редкое', c: '#5aa9ff' },
  { id: 'epic', n: 'Эпическое', c: '#b46bff' }, { id: 'legendary', n: 'Легендарное', c: '#ffb23a' }
]
// настройки качества (всё в tuning): w — веса шанса по источнику (обычное..легендарное), mods — число модов при создании, maxMods — предел с зачарованием,
// price — множитель цены продажи, qv — множитель значений модов; mastK — рост веса высоких качеств за уровень мастерства (крафт); lvlK — рост значений с уровнем предмета
export const QR = {
  w: { craft: [60, 28, 9, 2.5, 0.5], drop: [70, 22, 6, 1.6, 0.4], boss: [0, 0, 60, 30, 10], arena: [0, 0, 70, 24, 6], tower: [0, 0, 65, 28, 7], clicker: [0, 0, 75, 20, 5], event: [0, 0, 70, 24, 6] },
  mods: [0, 1, 2, 3, 4], maxMods: [1, 2, 3, 4, 5], price: [1, 1.15, 1.4, 1.9, 2.8], qv: [1, 1, 1.1, 1.2, 1.35],
  mastK: 0.06, lvlK: 0.07, vmin: 0.75, vmax: 1.25,
  reforgeGold: 0.25, reforgeMat: 1, pinK: 1.5, enchGold: 0.4, enchMat: 1
}
// пул модов: база значения на 1 уровне предмета
export const MODP = {
  sp: 2, hp: 8, mp: 6, def: 1.5, dodge: 1, crit: 1,
  ed_fire: 5, ed_ice: 5, ed_lightning: 5, ed_nature: 5, ed_light: 5,
  sc_burn: 6, sc_poison: 6, sc_shock: 6, sc_wet: 6,
  er_fire: 6, er_ice: 6, er_lightning: 6, er_nature: 6
}
export const MOD_KEYS = Object.keys(MODP)
export const MOD_MAX = 6
export const qOf = inst => (inst && Number.isInteger(inst.q) && inst.q > 0 ? Math.min(4, inst.q) : 0)
export const modsOf = inst => (inst && Array.isArray(inst.m) ? inst.m : [])
export const qualName = inst => QUAL[qOf(inst)].n
export const qualColor = inst => QUAL[qOf(inst)].c
// какое качество выпадает: src — источник, mastery — мастерство крафта (только для крафта); rng() -> [0,1)
export function rollQuality(rng, src, mastery = 1) {
  const w = (QR.w[src] || QR.w.drop).map((x, i) => i > 0 && src === 'craft' ? x * (1 + QR.mastK * Math.max(0, mastery - 1)) : x)
  const t = w.reduce((a, b) => a + b, 0); if (t <= 0) return 0
  let r = rng() * t; for (let i = 0; i < w.length; i++) { if (r < w[i]) return i; r -= w[i] }
  return w.length - 1
}
// один мод: не из занятых ключей
export function rollMod(rng, it, q, taken = []) {
  const pool = MOD_KEYS.filter(k => !taken.includes(k)); if (!pool.length) return null
  const k = pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))]
  const v = MODP[k] * (1 + QR.lvlK * (it.lvl - 1)) * QR.qv[q] * (QR.vmin + rng() * (QR.vmax - QR.vmin))
  return [k, Math.max(1, Math.round(v))]
}
export function rollMods(rng, it, q, keep = []) {
  const m = keep.map(x => [x[0], x[1]]), n = Math.max(QR.mods[q], m.length)
  while (m.length < n) { const x = rollMod(rng, it, q, m.map(y => y[0])); if (!x) break; m.push(x) }
  return m
}
// новый экземпляр с качеством и модами
export function newGearInst(rng, id, src, mastery = 1) {
  const it = EQUIP[id], q = rollQuality(rng, src, mastery), inst = { id, up: 0 }
  if (q > 0) { inst.q = q; const m = rollMods(rng, it, q); if (m.length) inst.m = m }
  return inst
}
// статы экземпляра {id, up, q, m}: база × редкость предмета × (1 + 12% за уровень улучшения) + моды (тоже растут с улучшением)
export function gearStats(inst) {
  const it = EQUIP[inst.id], out = {}, up = 1 + 0.12 * inst.up, m = RARITY[it.rarity].m * up
  for (const [k, v] of Object.entries(it.st)) out[k] = Math.max(1, Math.round(v * m))
  for (const [k, v] of modsOf(inst)) out[k] = (out[k] || 0) + Math.max(1, Math.round(v * up))
  return out
}
// только базовые статы (без модов)
export function gearBase(inst) {
  const it = EQUIP[inst.id], out = {}, m = RARITY[it.rarity].m * (1 + 0.12 * inst.up)
  for (const [k, v] of Object.entries(it.st)) out[k] = Math.max(1, Math.round(v * m))
  return out
}
// действующее значение одного мода
export const modValue = (inst, v) => Math.max(1, Math.round(v * (1 + 0.12 * inst.up)))
// золото и материалы на следующее улучшение (up -> up+1)
export function upCost(inst) {
  const it = EQUIP[inst.id], [k, n] = Object.entries(it.mat)[0], t = inst.up + 1
  return { gold: Math.round(it.gold * 0.3 * t), mat: { [k]: Math.max(1, Math.ceil(n / 2)) * t } }
}
export function gearValue(inst) {
  const it = EQUIP[inst.id]
  let v = it.gold; for (const [k, n] of Object.entries(it.mat)) v += MATS[k].base * n
  return Math.round(v * 0.45 * (1 + 0.4 * inst.up) * QR.price[qOf(inst)])
}
// перековка: золото и материал; pin — закреплён один мод (дороже)
export function reforgeCost(inst, pin = false) {
  const it = EQUIP[inst.id], q = qOf(inst), n = Math.max(1, Math.ceil(Object.values(it.mat)[0] / 2))
  return { gold: Math.round(it.gold * QR.reforgeGold * (1 + q) * (pin ? QR.pinK : 1)), mat: { crystal: Math.max(1, Math.round(n * QR.reforgeMat * (1 + q / 2))) } }
}
// зачарование: +1 мод, до maxMods[q]
export function enchantCost(inst) {
  const it = EQUIP[inst.id], k = modsOf(inst).length + 1
  return { gold: Math.round(it.gold * QR.enchGold * k), mat: { dust: Math.max(1, Math.round(QR.enchMat * k)) } }
}
export const canEnchant = inst => modsOf(inst).length < QR.maxMods[qOf(inst)] && modsOf(inst).length < MOD_MAX

/* ---------- арена (PvP) ---------- */
// lvl — доступ; tk/tkMs — билеты и их восстановление; day — боёв в сутки с одним соперником; K — шаг рейтинга; weak — разница, с которой победа не даёт кубков
export const ARENA = { lvl: 5, tk: 5, tkMs: 30 * 60000, day: 3, cups0: 100, K: 24, botCups: 80, weak: 300, rounds: 20, dmg: 0.6, season: 14 * 864e5 }
export const LEAGUES = [
  { id: 'bronze', n: 'Бронза', e: '🥉', min: 0, tok: 0 },
  { id: 'silver', n: 'Серебро', e: '🥈', min: 300, tok: 10 },
  { id: 'gold', n: 'Золото', e: '🥇', min: 700, tok: 25 },
  { id: 'platinum', n: 'Платина', e: '💠', min: 1200, tok: 50 },
  { id: 'diamond', n: 'Алмаз', e: '💎', min: 1900, tok: 90 },
  { id: 'archmage', n: 'Архимаг', e: '👑', min: 2800, tok: 150 }
]
export const leagueIdx = c => { let i = 0; LEAGUES.forEach((l, k) => { if (c >= l.min) i = k }); return i }
// магазин расходников за жетоны: item — что выдаётся, qty — сколько
export const ARENA_SHOP = {
  a_hp: { item: 'hp_big', qty: 3, tok: 15 },
  a_mp: { item: 'mp_big', qty: 3, tok: 15 },
  a_invis: { item: 'invis', qty: 2, tok: 30 },
  a_meteor: { item: 's_meteor', qty: 1, tok: 40 },
  a_dust: { item: 'dust', qty: 2, tok: 35 }
}

/* ---------- магазин алмазов, обмен, кликер ---------- */
export const GEM_SWAP = [1, 5, 10, 50]
export const gemRate = () => SCHOOL.gemRate   // золота за 1 алмаз (фиксированный курс)
// косметика: титулы (S.titles — купленные, S.ttl — надетый)
export const COS_TITLES = {
  t_moon: { n: 'Лунный странник' },
  t_keeper: { n: 'Хранитель кристалла' },
  t_star: { n: 'Звёздный магнат' },
  t_shard: { n: 'Собиратель осколков' },
  t_prism: { n: 'Повелитель граней' }
}
// Общий вид награды (grant): items {id:n}, gems, luck, energy (полное восстановление), tk (билеты арены), gear (id), title (id), bag, plot
// Каталог за алмазы: cost — число или массив цен по номеру покупки; max — сколько раз можно купить (0 = без ограничения)
export const GEM_SHOP = {
  g_energy: { n: 'Полная энергия', e: '⚡', d: 'Энергия до максимума', cost: 5, max: 0, day: 1, g: { energy: 1 } },
  g_luck: { n: 'Удача', e: '🍀', d: 'Двойная добыча со следующей победы', cost: 4, max: 0, g: { luck: 1 } },
  g_heal: { n: 'Набор лечения', e: '🧪', d: 'Зелье лечения ×5', cost: 4, max: 0, g: { items: { heal: 5 } } },
  g_mana: { n: 'Набор маны', e: '💙', d: 'Зелье маны ×5', cost: 6, max: 0, g: { items: { mana: 5 } } },
  g_hpbig: { n: 'Большие зелья', e: '💖', d: 'Большое лечение ×3', cost: 7, max: 0, g: { items: { hp_big: 3 } } },
  g_scroll: { n: 'Свитки огня', e: '📜', d: 'Свиток Огненного шара ×2', cost: 9, max: 0, g: { items: { s_fireball: 2 } } },
  g_invis: { n: 'Невидимость', e: '👻', d: 'Зелье невидимости ×2', cost: 14, max: 0, g: { items: { invis: 2 } } },
  g_matA: { n: 'Пачка дерева и шкур', e: '🪵', d: 'Древесина ×10, шкура ×6', cost: 3, max: 0, g: { items: { wood: 10, hide: 6 } } },
  g_matB: { n: 'Пачка руды и костей', e: '⛏️', d: 'Руда ×5, кость ×3', cost: 5, max: 0, g: { items: { ore: 5, bone: 3 } } },
  g_matC: { n: 'Драконий набор', e: '🐲', d: 'Чешуя ×2, уголь ×2', cost: 11, max: 0, g: { items: { scale: 2, ember: 2 } } },
  g_matD: { n: 'Звёздный набор', e: '✨', d: 'Звёздная пыль ×2, кристалл ×2', cost: 13, max: 0, g: { items: { dust: 2, crystal: 2 } } },
  g_bag: { n: 'Расширение сумки', e: '🎒', get d() { return '+' + SCHOOL.bagStep + ' слотов снаряжения' }, cost: [8, 12, 16, 20], max: 4, g: { bag: 1 } },
  g_plot: { n: 'Дополнительная грядка', e: '🌱', d: 'Ещё одна грядка в саду', cost: [15, 25], max: 2, g: { plot: 1 } },
  g_title1: { n: 'Титул «Лунный странник»', e: '🌙', d: 'Косметика: новый титул', cost: 10, max: 1, g: { title: 't_moon' } },
  g_title2: { n: 'Титул «Звёздный магнат»', e: '🌟', d: 'Косметика: новый титул', cost: 25, max: 1, g: { title: 't_star' } }
}
export const gemCost = (o, n) => Array.isArray(o.cost) ? o.cost[Math.min(n, o.cost.length - 1)] : o.cost

// Кликер «Кристалл Луны»: осколки, энергия кликера, недельная ротация магазина
export const CLICKER = { max: 100, ms: 144000, perSec: 12, slack: 5, setMin: 4, setMax: 6 }
export const WEEK = 7 * 864e5
export const weekOf = t => Math.floor((t - 4 * 864e5) / WEEK)       // неделя с понедельника 00:00 UTC
export const weekEnd = w => (w + 1) * WEEK + 4 * 864e5
export const clickPower = lvl => 1 + Math.floor(lvl / 5)
// кликерное снаряжение (clicker:true): не крафтится, нет в других магазинах; цена — осколки (sh)
Object.assign(EQUIP, {
  ck_staff: { slot: 'weapon', n: 'Посох лунной грани', e: '🔱', rarity: 'epic', lvl: 6, st: { sp: 11, mp: 8 }, mat: { crystal: 2 }, gold: 500, clicker: true },
  ck_staff2: { slot: 'weapon', n: 'Жезл призмы', e: '🔷', rarity: 'epic', lvl: 10, st: { sp: 13, crit: 4 }, mat: { dust: 2 }, gold: 900, clicker: true },
  ck_robe: { slot: 'robe', n: 'Мантия осколков', e: '🥼', rarity: 'epic', lvl: 6, st: { hp: 24, def: 6, dodge: 2 }, mat: { crystal: 2 }, gold: 500, clicker: true },
  ck_amu: { slot: 'amulet', n: 'Сердце кристалла', e: '💎', rarity: 'rare', lvl: 4, st: { sp: 6, mp: 14, hp: 10 }, mat: { crystal: 2 }, gold: 300, clicker: true },
  ck_ring: { slot: 'ring', n: 'Кольцо отражений', e: '🪞', rarity: 'epic', lvl: 7, st: { crit: 3, dodge: 2, sp: 4 }, mat: { crystal: 3 }, gold: 600, clicker: true }
})
// g — награда (как в GEM_SHOP.g), sh — цена в осколках, max — лимит на игрока в неделю
export const CLICKER_SHOP = {
  c_staff: { n: 'Посох лунной грани', e: '🔱', sh: 3400, max: 1, g: { gear: 'ck_staff' }, gi: 'gear-ck_staff' },
  c_staff2: { n: 'Жезл призмы', e: '🔷', sh: 4100, max: 1, g: { gear: 'ck_staff2' }, gi: 'gear-ck_staff2' },
  c_robe: { n: 'Мантия осколков', e: '🥼', sh: 3400, max: 1, g: { gear: 'ck_robe' }, gi: 'gear-ck_robe' },
  c_amu: { n: 'Сердце кристалла', e: '💎', sh: 2200, max: 1, g: { gear: 'ck_amu' }, gi: 'gear-ck_amu' },
  c_ring: { n: 'Кольцо отражений', e: '🪞', sh: 3050, max: 1, g: { gear: 'ck_ring' }, gi: 'gear-ck_ring' },
  c_hp: { n: 'Большое лечение ×5', e: '💖', sh: 600, max: 3, g: { items: { hp_big: 5 } } },
  c_mp: { n: 'Большая мана ×5', e: '🔷', sh: 750, max: 3, g: { items: { mp_big: 5 } } },
  c_invis: { n: 'Невидимость ×2', e: '👻', sh: 1300, max: 2, g: { items: { invis: 2 } } },
  c_meteor: { n: 'Свиток Метеора ×2', e: '☄️', sh: 1550, max: 2, g: { items: { s_meteor: 2 } } },
  c_dust: { n: 'Звёздная пыль ×3', e: '✨', sh: 1300, max: 2, g: { items: { dust: 3 } } },
  c_scale: { n: 'Драконья чешуя ×3', e: '🐲', sh: 1100, max: 2, g: { items: { scale: 3 } } },
  c_gem3: { n: 'Алмазы ×3', e: '💎', sh: 1550, max: 2, g: { gems: 3 } },
  c_gem8: { n: 'Алмазы ×8', e: '💎', sh: 3800, max: 1, g: { gems: 8 } },
  c_luck: { n: 'Удача', e: '🍀', sh: 600, max: 3, g: { luck: 1 } },
  c_tk: { n: 'Билеты арены ×3', e: '🎟️', sh: 750, max: 3, g: { tk: 3 } },
  c_title1: { n: 'Титул «Собиратель осколков»', e: '🔮', sh: 1700, max: 1, g: { title: 't_shard' } },
  c_title2: { n: 'Титул «Повелитель граней»', e: '👑', sh: 3000, max: 1, g: { title: 't_prism' } }
}
// ротация: детерминированный набор недели (одинаков у всех), всегда есть хотя бы одно снаряжение
function seeded(seed) { let a = (seed * 2654435761 + 1013904223) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
export function clickerSet(week) {
  const r = seeded(week), ids = Object.keys(CLICKER_SHOP), pick = a => a.splice(Math.floor(r() * a.length), 1)[0]
  const gear = ids.filter(k => CLICKER_SHOP[k].g.gear), rest = ids.filter(k => !CLICKER_SHOP[k].g.gear)
  const n = CLICKER.setMin + Math.floor(r() * (CLICKER.setMax - CLICKER.setMin + 1)), out = [pick(gear)]
  const pool = [...gear, ...rest]; while (out.length < n) { const k = pick(pool); if (!out.includes(k)) out.push(k) }
  return out
}

/* ---------- боссы: раз в 4 часа, один на всех игроков ---------- */
export const BOSS_MS = 4 * 3600e3
export const BOSS_LVL = 8
export const bossSlot = now => Math.floor(now / BOSS_MS)
export const bossEnd = slot => (slot + 1) * BOSS_MS
// эксклюзивные титулы и снаряжение боссов (boss:true — не крафтится, падает только с босса)
Object.assign(COS_TITLES, {
  tb_hydra: { n: 'Убийца гидры' }, tb_phoenix: { n: 'Пепельный победитель' }, tb_dragon: { n: 'Драконоборец' }, tb_archon: { n: 'Погасивший звёзды' }
})
Object.assign(EQUIP, {
  staff_lich: { slot: 'weapon', n: 'Посох короля-лича', e: '💀', rarity: 'legendary', lvl: 10, st: { sp: 14, crit: 4, mp: 14 }, mat: { bone: 6 }, gold: 2200, boss: true },
  amu_colossus: { slot: 'amulet', n: 'Сердце колосса', e: '💎', rarity: 'epic', lvl: 8, st: { hp: 26, def: 6, mp: 10 }, mat: { crystal: 3 }, gold: 800, boss: true },
  ring_phoenix: { slot: 'ring', n: 'Перо феникса', e: '🪶', rarity: 'legendary', lvl: 10, st: { sp: 7, crit: 3, dodge: 3 }, mat: { ember: 4 }, gold: 2100, boss: true },
  robe_dragon: { slot: 'robe', n: 'Мантия древнего дракона', e: '🐲', rarity: 'legendary', lvl: 11, st: { hp: 30, def: 7, mp: 8, dodge: 2 }, mat: { scale: 4 }, gold: 2300, boss: true },
  amu_archon: { slot: 'amulet', n: 'Око архонта', e: '👁️', rarity: 'legendary', lvl: 12, st: { sp: 9, crit: 3, mp: 14, hp: 14 }, mat: { dust: 5 }, gold: 2400, boss: true }
})
// Босс на 8 уровне героя (дальше растёт со скейлом bossStats). mech — особые механики (см. engine: monsterTurn/hit):
//  charge {every, mult} — каждый every-й ход «зарядка» за ход до удара, удар ×mult; heal {every, pct} — самолечение;
//  freezeImmune — иммунитет к заморозке; mirror {every, pct} — «зеркало» отражает долю урона героя на ход;
//  armor {every, v} — барьер, поглощающий урон; enrage {below, mult} — ярость на малом здоровье; drain {pct} — кража жизни; rebirth {pct} — раз воскресает
// loot — [[предмет, шанс, от, до]], gear — [[предмет, шанс]], gems — [от, до], title — выдаётся при первой победе
export const BOSSES = {
  troll: { n: 'Лесной тролль-вожак', e: '🧌', z: 'forest', hp: 430, atk: [13, 19], gold: [320, 480], xp: 330, d: 'Огромный тролль, ломающий деревья одним ударом.',
    mech: [{ t: 'charge', every: 3, mult: 2 }, { t: 'heal', every: 4, pct: 5 }],
    loot: [['hide', 1, 3, 5], ['fang', .8, 2, 4], ['ore', .7, 2, 4], ['wood', .8, 3, 6], ['crystal', .35, 1, 2]], gear: [['staff_fang', .35], ['robe_wolf', .35], ['ring_ore', .3], ['staff_ore', .25], ['robe_scale', .1]], gems: [1, 2] },
  hydra: { n: 'Болотная гидра', e: '🐍', z: 'swamp', hp: 520, atk: [12, 18], gold: [380, 560], xp: 400, d: 'Отрубленные головы отрастают, а лёд на неё не действует.',
    mech: [{ t: 'heal', every: 3, pct: 7 }, { t: 'freezeImmune' }],
    loot: [['slime', 1, 3, 6], ['fire', .7, 2, 3], ['sun', .55, 1, 2], ['crystal', .45, 1, 2], ['scale', .2, 1, 1]], gear: [['amu_slime', .4], ['robe_bone', .3], ['amu_crystal', .3], ['amu_ember', .12]], gems: [1, 2], title: 'tb_hydra' },
  lich: { n: 'Король-лич', e: '☠️', z: 'caves', hp: 560, atk: [14, 20], gold: [420, 620], xp: 450, d: 'Мёртвый маг в короне. Его зеркальный щит возвращает чужие заклинания.',
    mech: [{ t: 'mirror', every: 4, pct: 40 }, { t: 'drain', pct: 30 }],
    loot: [['bone', 1, 3, 6], ['ore', .7, 2, 4], ['crystal', .85, 2, 4], ['dust', .3, 1, 1], ['star', .3, 1, 2]], gear: [['staff_ore', .3], ['robe_bone', .3], ['amu_crystal', .35], ['staff_scale', .12], ['staff_lich', .1]], gems: [1, 3] },
  colossus: { n: 'Хрустальный колосс', e: '💠', z: 'caves', hp: 640, atk: [14, 20], gold: [450, 650], xp: 480, d: 'Гора живого кристалла. Покрывается непробиваемой бронёй.',
    mech: [{ t: 'armor', every: 4, v: 50 }, { t: 'charge', every: 4, mult: 2.2 }],
    loot: [['ore', 1, 3, 6], ['crystal', 1, 2, 4], ['scale', .35, 1, 2], ['ember', .3, 1, 2]], gear: [['ring_ore', .35], ['amu_crystal', .35], ['robe_scale', .15], ['amu_colossus', .1]], gems: [1, 2] },
  phoenix: { n: 'Феникс Ашгара', e: '🔥', z: 'volcano', hp: 580, atk: [15, 22], gold: [480, 700], xp: 520, d: 'Огненная птица. Восстаёт из пепла и впадает в ярость.',
    mech: [{ t: 'rebirth', pct: 35 }, { t: 'enrage', below: 40, mult: 1.4 }, { t: 'freezeImmune' }],
    loot: [['ember', 1, 3, 5], ['storm', .6, 2, 3], ['scale', .5, 1, 2], ['dust', .25, 1, 1]], gear: [['amu_ember', .3], ['ring_ember', .3], ['ring_scale', .25], ['staff_scale', .2], ['ring_phoenix', .1]], gems: [1, 3], title: 'tb_phoenix' },
  dragon: { n: 'Древний дракон', e: '🐉', z: 'volcano', hp: 760, atk: [16, 24], gold: [560, 820], xp: 600, d: 'Дыхание дракона сжигает всё. Его чешуя не боится холода.',
    mech: [{ t: 'charge', every: 3, mult: 2.2 }, { t: 'freezeImmune' }, { t: 'enrage', below: 30, mult: 1.3 }],
    loot: [['scale', 1, 2, 4], ['ember', .8, 2, 4], ['dust', .5, 1, 2], ['crystal', .5, 1, 3]], gear: [['staff_scale', .3], ['robe_scale', .3], ['ring_scale', .3], ['robe_star', .1], ['robe_dragon', .1]], gems: [2, 3], title: 'tb_dragon' },
  archon: { n: 'Архонт звёзд', e: '🌌', z: 'ruins', hp: 860, atk: [17, 25], gold: [680, 980], xp: 720, d: 'Страж звёздных руин: барьер, зеркало и ярость в одном.',
    mech: [{ t: 'armor', every: 5, v: 60 }, { t: 'mirror', every: 5, pct: 35 }, { t: 'enrage', below: 25, mult: 1.35 }],
    loot: [['dust', 1, 2, 4], ['star', .7, 2, 3], ['crystal', .8, 2, 4], ['scale', .5, 1, 2]], gear: [['staff_star', .15], ['robe_star', .15], ['amu_star', .15], ['ring_star', .15], ['amu_archon', .1]], gems: [2, 3], title: 'tb_archon' }
}
export const BOSS_IDS = Object.keys(BOSSES)
for (const id of BOSS_IDS) setEl(BOSSES[id], id)
export const bossOf = slot => BOSS_IDS[((slot % BOSS_IDS.length) + BOSS_IDS.length) % BOSS_IDS.length]
// характеристики босса для героя уровня lvl: рост 11% здоровья и 8% урона за уровень выше 8-го (потолок — 40-й)
export function bossStats(id, lvl) {
  const b = BOSSES[id], k = Math.min(40, Math.max(BOSS_LVL, lvl)) - BOSS_LVL, hpK = 1 + 0.11 * k, atkK = 1 + 0.08 * k, rwK = 1 + 0.1 * k
  return { id, n: b.n, e: b.e, boss: true, hp: Math.round(b.hp * hpK), atk: [Math.round(b.atk[0] * atkK), Math.round(b.atk[1] * atkK)], gold: b.gold.map(v => Math.round(v * rwK)), xp: Math.round(b.xp * rwK), loot: b.loot, gear: b.gear, gems: b.gems, title: b.title || '', el: b.el, st: b.st,
    mech: b.mech.map(m => m.t === 'armor' ? { ...m, v: Math.round(m.v * hpK) } : m) }
}
// краткое описание механик для карточки босса
export function mechText(m) {
  return ({
    charge: x => 'каждые ' + x.every + ' хода копит силу (предупреждение) и бьёт ×' + x.mult,
    heal: x => 'лечится на ' + x.pct + '% здоровья каждые ' + x.every + ' хода',
    freezeImmune: () => 'не боится заморозки',
    mirror: x => 'раз в ' + x.every + ' хода зеркало отражает ' + x.pct + '% вашего урона',
    armor: x => 'раз в ' + x.every + ' ходов барьер на ' + x.v + ' урона',
    enrage: x => 'ярость (урон ×' + x.mult + ') при здоровье ниже ' + x.below + '%',
    drain: x => 'крадёт ' + x.pct + '% нанесённого урона',
    rebirth: x => 'один раз воскресает с ' + x.pct + '% здоровья',
    crown: x => 'Ледяная корона: каждые ' + x.every + ' хода щит ' + x.pct + '% здоровья',
    silence: x => 'Метель безмолвия: каждые ' + x.every + ' хода отнимает ' + x.pct + '% маны',
    callwinter: x => 'Зов зимы: раз в ' + x.every + ' ходов удар ×' + x.mult + ' и обморожение на ' + x.n + ' хода',
    iceRes: x => 'сопротивление льду ' + x.pct + '%',
    crit: x => 'критический удар ' + x.p + '% (×' + x.mult + ')',
    berserk: x => 'с ' + x.from + '-го хода бешенство: урон ×' + x.mult,
    blind: x => 'снижает точность: ' + x.p + '% промах героя',
    chill: x => x.p + '% шанс замедлить героя (урон ×' + x.k + ')',
    bleed: x => x.p + '% шанс кровотечения холодом на ' + x.n + ' хода'
  })[m.t](m)
}

/* ---------- зимнее событие «Праздник Лунариса: Корона Вечной Зимы» ---------- */
// Время — серверное (UTC). startAt..endAt — событие, до shopEndAt — только магазин и награды. cap — дневные пределы снежинок (сутки UTC).
export const WINTER = {
  id: 'winter_festival_2026', n: 'Праздник Лунариса: Корона Вечной Зимы', lvl: 3, bossLvl: 8,
  startAt: Date.UTC(2026, 11, 20), endAt: Date.UTC(2027, 0, 10, 23, 59, 59), shopEndAt: Date.UTC(2027, 0, 17, 23, 59, 59),
  cap: { battle: 120, clicker: 50, arena: 25 },   // из боёв (монстры и босс), из конвертации кликера, с арены
  mob: [4, 8], arenaWin: 5, bossFirst: 60, bossRepeat: 20, huntEn: 8, bossEn: 15,
  daily: 20, dailyAll: 25, wind: 0.2, windMult: 1.1, lights: 0.1, lightsMult: 1.05, frost: 1.1   // эффекты зоны: ледяной ветер, праздничные огни, лунный иней (шанс реликта)
}
// c — параметры запуска (даты); по умолчанию WINTER, сервер/админка могут передать свои (ctx.evc)
export const winterPhase = (now, c = WINTER) => now < c.startAt ? 'before' : now <= c.endAt ? 'active' : now <= c.shopEndAt ? 'shop' : 'over'
Object.assign(COS_TITLES, {
  tw_herald: { n: 'Вестник зимы' }, tw_spark: { n: 'Искрокол' }, tw_crusher: { n: 'Сокрушитель зимы' }, tw_owl: { n: 'Друг зимней совы' }, tw_keeper: { n: 'Хранитель Лунариса' }
})
Object.assign(EQUIP, {
  staff_frost: { slot: 'weapon', n: 'Посох Ледяной короны', e: '🔱', rarity: 'legendary', lvl: 10, st: { sp: 15, crit: 4, mp: 14 }, mat: { relic: 4 }, gold: 2300, boss: true, ev: true },
  amu_frostheart: { slot: 'amulet', n: 'Сердце стужи', e: '💙', rarity: 'epic', lvl: 8, st: { hp: 26, def: 6, mp: 12 }, mat: { relic: 3 }, gold: 850, boss: true, ev: true },
  ring_aurora: { slot: 'ring', n: 'Кольцо северного сияния', e: '🌌', rarity: 'legendary', lvl: 10, st: { sp: 7, crit: 3, dodge: 3 }, mat: { relic: 3 }, gold: 2100, boss: true, ev: true },
  robe_archmage: { slot: 'robe', n: 'Мантия зимнего архимага', e: '🧥', rarity: 'legendary', lvl: 11, st: { hp: 30, def: 7, mp: 10, dodge: 2 }, mat: { relic: 4 }, gold: 2300, boss: true, ev: true }
})
// Заснеженный двор: min — с какого уровня героя монстр встречается; mech: blind/chill/bleed/armor (см. engine: monsterTurn, heroHit)
export const WZONE = {
  n: 'Заснеженный двор', e: '❄️', lvl: 3, d: 'Праздничный двор академии под снегом. Снежные духи, ледяные волки и морозные стражи несут снежинки; на 8 уровне выходит Король Вечной Зимы. Ледяной ветер (20% боёв) усиливает первый удар врага, праздничные огни (10%) дают герою +5% урона, лунный иней повышает шанс осколков реликта.',
  mons: [
    { id: 'snow_spirit', n: 'Снежный дух', e: '👻', min: 3, hp: 58, atk: [7, 10], gold: [14, 26], xp: 30, loot: [['dew', .5, 1, 2], ['crystal', .12, 1, 1], ['relic', .06, 1, 1]], mech: [{ t: 'blind', p: 12 }, { t: 'chill', p: 20, k: 0.6, n: 1 }] },
    { id: 'ice_wolf', n: 'Ледяной волк', e: '🐺', min: 5, hp: 96, atk: [10, 15], gold: [26, 44], xp: 55, loot: [['hide', .7, 1, 2], ['fang', .35, 1, 1], ['relic', .07, 1, 1]], mech: [{ t: 'bleed', p: 35, pct: 30, n: 3 }] },
    { id: 'frost_guard', n: 'Морозный страж', e: '🧊', min: 7, hp: 150, atk: [14, 20], gold: [46, 76], xp: 92, loot: [['ore', .5, 1, 2], ['crystal', .3, 1, 2], ['relic', .08, 1, 1]], mech: [{ t: 'armor', every: 3, v: 20 }] }]
}
// Король Вечной Зимы (числа сведены к масштабу игры: боссы здесь 400–900 HP). Выше 12 уровня: HP +380/4200 и урон +14/180 базы за уровень
export const WBOSS = {
  id: 'winter_king', n: 'Король Вечной Зимы', e: '👑', z: 'winter', hp: 1150, atk: [19, 28], gold: [150, 320], xp: 760, gems: [1, 2], def: 90, iceRes: 35,
  d: 'Древний повелитель стужи, обезумевший от силы ледяной короны. Пришёл на зов треснувшего Ледяного Сердца Лунариса.',
  mech: [{ t: 'crown', every: 4, pct: 12 }, { t: 'silence', every: 3, pct: 15 }, { t: 'callwinter', every: 5, mult: 1.4, n: 2, k: 0.75 }, { t: 'enrage', below: 30, mult: 1.2 }, { t: 'iceRes', pct: 35 }, { t: 'crit', p: 10, mult: 1.5 }],
  loot: [['relic', 1, 1, 1], ['crystal', .8, 2, 4], ['dust', .35, 1, 2], ['dew', .6, 2, 4]],
  gear: [['staff_frost', .03], ['ring_aurora', .03], ['robe_archmage', .02], ['amu_frostheart', .12]]
}
for (const m of WZONE.mons) setEl(m, m.id)
setEl(WBOSS, WBOSS.id)
export function winterBossStats(lvl) {
  const b = WBOSS, k = Math.max(0, Math.min(40, lvl) - 12), hpK = 1 + k * 380 / 4200, atkK = 1 + k * 14 / 180
  return { id: b.id, n: b.n, e: b.e, boss: true, ev: true, hp: Math.round(b.hp * hpK), atk: [Math.round(b.atk[0] * atkK), Math.round(b.atk[1] * atkK)], gold: b.gold, xp: b.xp, loot: b.loot, gear: b.gear, gems: b.gems, title: '', el: b.el, st: b.st, mech: b.mech.map(m => ({ ...m })) }
}
// Кликер «Ледяное Сердце»: energy/regen, награда за клик, крит, окно серии (мс), курс конвертации, антиспам как у кристалла Луны
export const WCLICK = { max: 120, regenMs: 300000, base: 3, crit: 0.05, critX: 3, critStep: 0.04, heartStep: 20, comboMs: 2000, rate: 20, glowHours: 8, perSec: 12, slack: 5, maxLvl: 5 }
export const WCOMBO = [[10, 1], [25, 1.2], [50, 1.5], [1e9, 2]]   // номер клика в серии (до) -> множитель
export const winterCombo = n => { for (const [to, m] of WCOMBO) if (n <= to) return m; return 2 }
// cost — цена каждого уровня в осколках; hour — осколков в час на уровне (только glow)
export const WUP = {
  power: { n: 'Сила резонанса', e: '💠', d: '+1 к базовой награде за клик', cost: [30, 60, 110, 180, 280] },
  crit: { n: 'Ледяная меткость', e: '🎯', d: '+4% к шансу крита', cost: [40, 80, 140, 220, 320] },
  heart: { n: 'Сердце холода', e: '❄️', d: '+20 к максимуму энергии', cost: [50, 100, 170, 260, 380] },
  glow: { n: 'Тихое сияние', e: '✨', d: 'Осколки каждый час, до 8 часов без игры', cost: [70, 120, 190, 280, 400], hour: [10, 18, 28, 40, 55] }
}
// контрольные награды за суммарно собранные осколки: sf — снежинки, chest — сундук, title, skin
export const WMILES = [
  { at: 300, sf: 50 }, { at: 1000, chest: 'fest' }, { at: 2500, title: 'tw_spark' }, { at: 5000, skin: 'rime' }
]
export const WSKINS = { base: { n: 'Обычный' }, heart: { n: 'Ледяное Сердце', hue: 0, glow: '#7fdcff' }, rime: { n: 'Иней Лунариса', hue: 40, glow: '#ffe9a8' } }
// сюжет: k — счётчик (S.ev.c), need — сколько нужно, sf — награда; s10 считает пройденные задания
export const WSTORY = [
  { id: 's1', n: 'Первые огни', t: 'Войти в событие', k: 'in', need: 1, sf: 50 },
  { id: 's2', n: 'Украшение двора', t: 'Победить 5 монстров', k: 'kills', need: 5, sf: 70 },
  { id: 's3', n: 'Следы на снегу', t: 'Победить 3 ледяных волков', k: 'wolf', need: 3, sf: 70 },
  { id: 's4', n: 'Шёпот стужи', t: 'Победить 3 снежных духов', k: 'spirit', need: 3, sf: 70 },
  { id: 's5', n: 'Трещина в Сердце', t: 'Накликать 300 осколков', k: 'tot', need: 300, sf: 80 },
  { id: 's6', n: 'Лабораторный уют', t: 'Сварить 5 зелий', k: 'brew', need: 5, sf: 60 },
  { id: 's7', n: 'Праздничный караул', t: 'Выиграть 3 боя арены', k: 'aw', need: 3, sf: 80 },
  { id: 's8', n: 'Взгляд через метель', t: 'Победить босса 1 раз', k: 'boss', need: 1, sf: 120 },
  { id: 's9', n: 'Возвращение света', t: 'Победить босса 3 раза', k: 'boss', need: 3, sf: 150 },
  { id: 's10', n: 'Корона растаяла', t: 'Завершить всю цепочку', k: 'story', need: 9, sf: 250, frame: true }
]
// ежедневные: каждый день 5 из пула (одинаковые у всех, по номеру суток UTC)
export const WDAILY = [
  { id: 'wd_mobs', k: 'kills', need: 5, t: 'Победить 5 монстров двора' },
  { id: 'wd_boss', k: 'boss', need: 1, t: 'Победить Короля Вечной Зимы' },
  { id: 'wd_shards', k: 'tot', need: 120, t: 'Собрать 120 осколков инея' },
  { id: 'wd_conv', k: 'conv', need: 10, t: 'Конвертировать 10 снежинок из кликера' },
  { id: 'wd_brew', k: 'brew', need: 3, t: 'Сварить 3 зелья' },
  { id: 'wd_harvest', k: 'harvest', need: 3, t: 'Собрать 3 урожая' },
  { id: 'wd_duel', k: 'duel', need: 2, t: 'Завершить 2 дуэли' },
  { id: 'wd_study', k: 'study', need: 30, t: 'Потратить 30 энергии на учёбу' }
]
export const WDAILY_N = 5
export function winterDaily(day) {
  const r = seeded(day + 7919), pool = WDAILY.map(x => x.id), out = []
  while (out.length < WDAILY_N) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0])
  return out
}
export const WWEEKLY = [
  { id: 'ww_mobs', k: 'kills', need: 15, t: 'Победить 15 монстров двора', sf: 120 },
  { id: 'ww_boss', k: 'boss', need: 5, t: 'Победить босса 5 раз', sf: 120 },
  { id: 'ww_shards', k: 'tot', need: 700, t: 'Собрать 700 осколков инея', sf: 120 },
  { id: 'ww_daily', k: 'dailyDone', need: 15, t: 'Выполнить 15 ежедневных заданий', sf: 150 },
  { id: 'ww_buy', k: 'buys', need: 3, t: 'Купить 3 товара в магазине события', sf: 100 }
]
// достижения: k — счётчик (S.ev.c; story — число заданий сюжета, owl — сова), награда sf / title / frame; wf-12 — все остальные
export const WACH = [
  { id: 'wf-01', n: 'Первый снег', t: 'Победить 10 монстров двора', k: 'kills', need: 10, sf: 50 },
  { id: 'wf-02', n: 'Следопыт стужи', t: 'Победить 25 ледяных волков', k: 'wolf', need: 25, sf: 75 },
  { id: 'wf-03', n: 'Слушатель метели', t: 'Победить 25 снежных духов', k: 'spirit', need: 25, sf: 75 },
  { id: 'wf-04', n: 'Сердце откликается', t: 'Собрать 1000 осколков инея', k: 'tot', need: 1000, sf: 100 },
  { id: 'wf-05', n: 'Искрокол', t: 'Собрать 2500 осколков инея', k: 'tot', need: 2500, title: 'tw_spark' },
  { id: 'wf-06', n: 'Победа над холодом', t: 'Победить босса 5 раз', k: 'boss', need: 5, sf: 100 },
  { id: 'wf-07', n: 'Сокрушитель зимы', t: 'Победить босса 20 раз', k: 'boss', need: 20, title: 'tw_crusher' },
  { id: 'wf-08', n: 'Праздничный хранитель', t: 'Выполнить 25 ежедневных заданий', k: 'dailyDone', need: 25, sf: 150 },
  { id: 'wf-09', n: 'Коллекционер Лунариса', t: 'Купить 5 товаров в магазине события', k: 'buys', need: 5, sf: 100 },
  { id: 'wf-10', n: 'Пернатый спутник', t: 'Получить снежную сову', k: 'owl', need: 1, title: 'tw_owl' },
  { id: 'wf-11', n: 'Свет в окнах', t: 'Завершить всю сюжетную цепочку', k: 'story', need: 10, frame: true },
  { id: 'wf-12', n: 'Хранитель Лунариса', t: 'Закрыть все достижения события', k: 'all', need: 11, title: 'tw_keeper' }
]
// магазин: own — флаг владения (frame, owl, crown), skin — облик кристалла, chest — сундук, g — обычная награда (grant)
export const WSHOP = {
  w_frame: { n: 'Зимняя рамка профиля', e: '🖼️', gi: 'ev-frame', cost: 900, max: 1, own: 'frame', d: 'Рамка вокруг вашего аватара' },
  w_owl: { n: 'Снежная сова-фамильяр', e: '🦉', gi: 'ev-owl', cost: 1200, max: 1, own: 'owl', d: 'Лимитированный фамильяр, виден в профиле' },
  w_skin: { n: 'Облик «Ледяное Сердце»', e: '🔮', gi: 'ev-crystal', cost: 900, max: 1, skin: 'heart', d: 'Облик кристалла события' },
  w_crown: { n: 'Облик «Корона стужи»', e: '👑', cost: 700, max: 1, own: 'crown', d: 'Ледяная корона над аватаром профиля' },
  w_chest: { n: 'Легендарный праздничный сундук', e: '🎁', cost: 400, max: 2, chest: 'legend', d: 'Золото, алмазы, редкие материалы, шанс на снаряжение события' },
  w_gems: { n: 'Алмазы ×10', e: '💎', cost: 250, max: 2, g: { gems: 10 } },
  w_heal: { n: 'Зелье лечения ×5', e: '🧪', gi: 'heal', cost: 60, max: 10, g: { items: { heal: 5 } } },
  w_mana: { n: 'Зелье маны ×5', e: '💙', gi: 'mana', cost: 60, max: 10, g: { items: { mana: 5 } } },
  w_tk: { n: 'Билеты арены ×3', e: '🎟️', gi: 'ui-ticket', cost: 80, max: 5, g: { tk: 3 } },
  w_relic: { n: 'Осколок зимнего реликта', e: '🧊', gi: 'relic', cost: 180, max: 5, g: { items: { relic: 1 } } },
  w_title: { n: 'Титул «Вестник зимы»', e: '🏷️', cost: 500, max: 1, g: { title: 'tw_herald' } }
}

/* ---------- Башня: бесконечные этажи ---------- */
// lvl — доступ; energy/perDay — цена и суточный лимит забегов; items — расходников в бою за забег; hours — забег сгорает без боёв;
// heal/healMp — доля здоровья/маны между этажами; hpK/atkK/pow — рост врагов: 1 + K * этаж^pow; rewK — рост золота и опыта на этаж;
// lootK — доля обычной добычи; coin/coinBoss — монеты башни за этаж и за босса (+ этаж/10 и этаж/2); deathKeep — доля монет при гибели
export const TW = { lvl: 10, energy: 10, perDay: 5, items: 5, hours: 24, heal: 0.2, healMp: 0.1, hpK: 0.06, atkK: 0.045, pow: 1.15, rewK: 0.04, lootK: 0.3, coin: 1, coinBoss: 5, deathKeep: 0.5, top: 10 }
export const TW_STEP = 10, TW_PICK = 5   // чекпоинт и босс каждые 10 этажей, выбор благословения каждые 5
// титулы за этажи (этаж -> id)
export const TW_TITLES = { 25: 'twr_f25', 50: 'twr_f50', 100: 'twr_f100', 200: 'twr_f200' }
Object.assign(COS_TITLES, { twr_f25: { n: 'Страж башни' }, twr_f50: { n: 'Покоритель башни' }, twr_f100: { n: 'Владыка башни' }, twr_f200: { n: 'Тот, кто видел вершину' } })
// снаряжение башни (tower:true): не крафтится, покупается за монеты башни (tc)
Object.assign(EQUIP, {
  tw_staff: { slot: 'weapon', n: 'Посох восхождения', e: '🗼', rarity: 'epic', lvl: 10, st: { sp: 16, crit: 3 }, mat: { dust: 2 }, gold: 900, tower: true, tc: 150 },
  tw_robe: { slot: 'robe', n: 'Мантия странника ступеней', e: '🧥', rarity: 'epic', lvl: 10, st: { hp: 34, def: 7, dodge: 2 }, mat: { dust: 2 }, gold: 900, tower: true, tc: 150 },
  tw_amu: { slot: 'amulet', n: 'Амулет бесконечных ступеней', e: '♾️', rarity: 'legendary', lvl: 12, st: { sp: 9, hp: 18, mp: 14, def: 4 }, mat: { dust: 4 }, gold: 2200, tower: true, tc: 400 },
  tw_ring: { slot: 'ring', n: 'Кольцо стража этажей', e: '🔰', rarity: 'legendary', lvl: 12, st: { sp: 7, crit: 4, dodge: 3 }, mat: { dust: 4 }, gold: 2100, tower: true, tc: 380 }
})
// расходники за монеты башни
export const TOWER_SHOP = {
  tw_hp: { item: 'hp_big', qty: 3, tc: 12 },
  tw_mp: { item: 'mp_big', qty: 3, tc: 12 }
}

/* ---------- Фамильяры и питомцы ---------- */
// lvl — доступ; maxLv — предел уровня питомца (и не выше уровня героя); xpBase/xpPer — опыт до уровня (xpBase + уровень*xpPer);
// share — доля опыта героя за бой, идущая активным питомцам; lvK — рост пассива и умения за уровень; feedK — опыт за корм на единицу цены предмета;
// eggCap/ownCap — вместимость яиц и питомцев; inc/incMax/incGems — слоты инкубатора и цена доп. слотов; actLvl — уровень героя для 2-го активного, actGems — цена доп. слота;
// hatchH — часы вылупления по редкости; speedGem — алмазов за час ускорения; shopDay — покупок яиц в сутки;
// breedLvl/breedGold — уровень родителей и цена скрещивания (×(1+редкость)²); up/upSame — шанс яйца редкостью выше
export const PT = { lvl: 5, maxLv: 30, xpBase: 30, xpPer: 20, share: 0.5, lvK: 0.04, feedK: 0.4, eggCap: 12, ownCap: 40, inc: 1, incMax: 4, incGems: 40, actLvl: 25, actGems: 150, actMax: 3,
  hatchH: [2, 3, 4, 6, 8], speedGem: 3, shopDay: 5, breedLvl: 10, breedGold: 300, up: 0.3, upSame: 0.15 }
// источники яиц: ch — шанс за победу (охота/босс/этаж-босс башни/босс события), w — веса редкости (обычная..легендарная)
export const PT_DROP = { hunt: { ch: 0.015, w: [60, 28, 10, 2, 0] }, boss: { ch: 0.3, w: [0, 40, 40, 17, 3] }, tower: { ch: 0.35, w: [0, 30, 40, 24, 6] }, event: { ch: 1, w: [0, 0, 50, 40, 10] } }
// магазин яиц: r — редкость, gems — алмазы или tc — монеты башни
export const PET_SHOP = { egg_g0: { r: 0, gems: 20 }, egg_g1: { r: 1, gems: 55 }, egg_g2: { r: 2, gems: 140 }, egg_t2: { r: 2, tc: 180 }, egg_t3: { r: 3, tc: 600 } }
// p — пассив на 1 уровне (gold/xp/drop — %, sp/crit/dodge/def/hp — как у снаряжения, res — % сопротивления статусам врагов);
// ab — умение раз в cd ходов боя: dmg (урон стихией v + per за уровень, st — статус [вид, шанс, ходов], freeze — заморозка), heal, shield
export const PETS = {
  cinder_pup: { n: 'Угольный щенок', e: '🐕', el: 'fire', r: 0, p: { sp: 2, gold: 2 }, ab: { k: 'dmg', cd: 4, v: 8, per: 1, st: ['burn', 0.3, 2] } },
  spark_mouse: { n: 'Искрянка', e: '🐭', el: 'lightning', r: 0, p: { crit: 1.5, xp: 2 }, ab: { k: 'dmg', cd: 4, v: 8, per: 1, st: ['shock', 0.3, 2] } },
  ice_penguin: { n: 'Ледыш', e: '🐧', el: 'ice', r: 0, p: { def: 2, res: 5 }, ab: { k: 'shield', cd: 4, v: 10, per: 1.5 } },
  moss_toad: { n: 'Мшанка', e: '🐸', el: 'nature', r: 0, p: { hp: 6, drop: 3 }, ab: { k: 'dmg', cd: 4, v: 7, per: 1, st: ['poison', 0.4, 3] } },
  lumi_moth: { n: 'Светляк', e: '🦋', el: 'light', r: 1, p: { xp: 4, hp: 8 }, ab: { k: 'heal', cd: 4, v: 14, per: 2 } },
  flame_fox: { n: 'Рыжая искра', e: '🦊', el: 'fire', r: 1, p: { sp: 3, crit: 2 }, ab: { k: 'dmg', cd: 3, v: 12, per: 1.5, st: ['burn', 0.4, 3] } },
  storm_owl: { n: 'Громовая сова', e: '🦉', el: 'lightning', r: 2, p: { sp: 4, dodge: 2, xp: 3 }, ab: { k: 'dmg', cd: 3, v: 18, per: 2, st: ['shock', 0.35, 2] } },
  snow_wolf: { n: 'Снежный волчонок', e: '🐺', el: 'ice', r: 2, p: { def: 4, crit: 2, res: 8 }, ab: { k: 'dmg', cd: 3, v: 16, per: 2, freeze: 1 } },
  grove_stag: { n: 'Лесной олень', e: '🦌', el: 'nature', r: 2, p: { hp: 14, gold: 5, drop: 5 }, ab: { k: 'heal', cd: 3, v: 22, per: 3 } },
  sun_unicorn: { n: 'Единорог рассвета', e: '🦄', el: 'light', r: 3, p: { sp: 5, hp: 18, xp: 6, res: 10 }, ab: { k: 'heal', cd: 3, v: 30, per: 4 } },
  ash_drake: { n: 'Пепельный дракончик', e: '🐉', el: 'fire', r: 3, p: { sp: 7, crit: 3, gold: 6 }, ab: { k: 'dmg', cd: 3, v: 34, per: 3, st: ['burn', 0.5, 3] } },
  moss_tortoise: { n: 'Мшистая черепаха', e: '🐢', el: 'nature', r: 3, p: { def: 7, hp: 20, drop: 7, res: 10 }, ab: { k: 'shield', cd: 3, v: 30, per: 4 } },
  phoenix: { n: 'Феникс-птенец', e: '🦅', el: 'fire', r: 4, p: { sp: 9, hp: 25, gold: 10, xp: 8 }, ab: { k: 'dmg', cd: 3, v: 50, per: 4, st: ['burn', 0.6, 3] } },
  thunder_wyrm: { n: 'Грозовой змей', e: '🐲', el: 'lightning', r: 4, p: { sp: 10, crit: 5, dodge: 3, drop: 10 }, ab: { k: 'dmg', cd: 3, v: 55, per: 4, st: ['shock', 0.6, 2] } }
}
export const PET_STAT = { sp: ['✨', 'сила заклинаний', '%'], hp: ['❤️', 'здоровье', ''], def: ['🛡️', 'защита', ''], crit: ['💥', 'крит', '%'], dodge: ['💨', 'уворот', '%'], gold: ['🪙', 'золото с боёв', '%'], xp: ['📘', 'опыт героя', '%'], drop: ['🎒', 'шанс добычи', '%'], res: ['🧿', 'стойкость к статусам', '%'] }
// опыт питомца до следующего уровня
export const petNeed = lv => PT.xpBase + lv * PT.xpPer
// значение пассива питомца с учётом уровня
export const petStat = (id, k, lv) => { const b = PETS[id].p[k] || 0, v = b * (1 + PT.lvK * (lv - 1)); return k === 'hp' ? Math.round(v) : Math.round(v * 10) / 10 }
// сила умения с учётом уровня
export const petPower = (id, lv) => Math.round(PETS[id].ab.v + PETS[id].ab.per * (lv - 1))
export const petAbText = id => { const a = PETS[id].ab; return (a.k === 'dmg' ? 'удар стихии' + (a.st ? ' и статус' : '') + (a.freeze ? ' и заморозка' : '') : a.k === 'heal' ? 'лечение' : 'щит') + ' раз в ' + a.cd + ' хода' }
// время вылупления (мс) и цена ускорения (алмазы)
export const eggMs = r => PT.hatchH[r] * 36e5
export const speedCost = ms => Math.max(1, Math.ceil(ms / 36e5 * PT.speedGem))
// цена скрещивания в золоте
export const breedCost = (ra, rb) => PT.breedGold * Math.pow(1 + Math.max(ra, rb), 2)

/* ---------- Профессии и специализации (Ремесло → Профессии) ----------
   S.prof = { p:{alch,smith,ench,herb:{l,xp}}, main, sub, at, n }. Опыт — от крафта, посадки, сбора, улучшения, перековки.
   Бонусы работают только у выбранных профессий (основная ×mainMul, второстепенная ×subMul); рецепты открываются от уровня в любой профессии. */
export const PROF = {
  alch: { n: 'Алхимик', e: '⚗️', gi: 'prof-alch', d: 'Зелья и свитки; катализаторы и эликсиры для кузнецов' },
  smith: { n: 'Кузнец', e: '⚒️', gi: 'prof-smith', d: 'Оружие и мантии; заготовки для зачарователей' },
  ench: { n: 'Зачарователь', e: '🔮', gi: 'prof-ench', d: 'Амулеты и кольца, перековка и зачарование' },
  herb: { n: 'Травник', e: '🌿', gi: 'prof-herb', d: 'Сад и сбор; экстракты и нектар для алхимиков и зачарователей' }
}
export const PF = {
  lvl: 3, max: 20, xpBase: 40, xpPer: 25, mainMul: 2, subMul: 1,
  xp: { brew: 10, brewLvl: 4, gear: 14, gearLvl: 3, up: 8, reforge: 18, enchant: 22, plant: 4, harvest: 8, gather: 5, comp: 12, compLvl: 4 },
  chg: { gold: 1500, gems: 25, hours: 48, subK: 0.5 },
  // бонус за каждый уровень профессии выше первого (до ×mul); dbl — двойной выход, sv — экономия материалов, rq — «уровни мастерства» при крафте (шанс редкости),
  // up — скидка на улучшение, rf — скидка на перековку и зачарование, mq — шанс усиленного мода (+30%), grow — ускорение роста трав
  per: { alch: { dbl: 0.015, sv: 0.01 }, smith: { dbl: 0.01, sv: 0.012, rq: 0.5, up: 0.015 }, ench: { dbl: 0.01, rq: 0.5, rf: 0.015, mq: 0.02 }, herb: { dbl: 0.02, sv: 0.008, grow: 0.015 } },
  cap: { dbl: 0.5, sv: 0.4, rq: 10, up: 0.5, rf: 0.5, mq: 0.5, grow: 0.5 }
}
export const PB_N = { dbl: ['✌️', 'Двойной выход', '%'], sv: ['♻️', 'Экономия материалов', '%'], rq: ['💎', 'Шанс редкости при крафте (мастерство)', ''], up: ['🔨', 'Скидка на улучшение', '%'], rf: ['🔁', 'Скидка на перековку и зачарование', '%'], mq: ['✨', 'Шанс усиленного мода', '%'], grow: ['⏩', 'Рост трав быстрее', '%'] }
// слот снаряжения -> профессия, которая его создаёт
export const PSLOT = { weapon: 'smith', robe: 'smith', amulet: 'ench', ring: 'ench' }
export const profNeed = l => PF.xpBase + l * PF.xpPer
// множитель роли профессии при выбранной специализации
export const profMul = (P, id) => P && P.main === id ? PF.mainMul : P && P.sub === id ? PF.subMul : 0
// бонус key профессии id при уровне l и роли mul
export const profBonus = (id, key, l, mul) => Math.min(PF.cap[key], ((PF.per[id] || {})[key] || 0) * Math.max(0, l - 1) * mul)

/* ---------- рейды на боссов: эксклюзивное снаряжение и титулы (числа и боссы — src/raid.js) ---------- */
Object.assign(EQUIP, {
  staff_rtitan: { slot: 'weapon', n: 'Жезл каменного титана', e: '🪨', rarity: 'legendary', lvl: 12, st: { sp: 16, crit: 4, mp: 16, def: 3 }, mat: { ore: 8 }, gold: 3200, boss: true, raid: true },
  robe_rleviathan: { slot: 'robe', n: 'Мантия левиафана', e: '🐙', rarity: 'legendary', lvl: 12, st: { hp: 36, def: 8, mp: 12, dodge: 3 }, mat: { scale: 5 }, gold: 3200, boss: true, raid: true },
  ring_rwyrm: { slot: 'ring', n: 'Кольцо пепельного змея', e: '🔥', rarity: 'legendary', lvl: 12, st: { sp: 9, crit: 4, dodge: 4, hp: 12 }, mat: { ember: 6 }, gold: 3200, boss: true, raid: true },
  amu_rshade: { slot: 'amulet', n: 'Амулет теневого владыки', e: '🦇', rarity: 'legendary', lvl: 12, st: { sp: 11, crit: 4, mp: 18, hp: 16 }, mat: { dust: 6 }, gold: 3200, boss: true, raid: true }
})
Object.assign(COS_TITLES, {
  tr_slayer: { n: 'Сокрушитель гигантов' }, tr_champion: { n: 'Чемпион рейда' }, tr_hero: { n: 'Герой рейда' }
})
