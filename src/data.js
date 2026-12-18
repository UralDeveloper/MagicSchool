export const FAC = {
  fire: { n: 'Огонь', e: '🔥', d: '+10% опыта заклинаний' },
  water: { n: 'Вода', e: '💧', d: '+10% опыта зельеварения' },
  earth: { n: 'Земля', e: '🌱', d: 'травы растут на 10% быстрее' },
  air: { n: 'Воздух', e: '🌪️', d: 'энергия восстанавливается на 25% быстрее' }
}
export const SK = {
  spell: { n: 'Заклинания', e: '✨', d: 'Боевая и бытовая магия' },
  potion: { n: 'Зельеварение', e: '🧪', d: 'Варка и алхимия' },
  herb: { n: 'Травничество', e: '🌿', d: 'Сад и сбор трав' }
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
  heal: { n: 'Зелье лечения', e: '🧪', base: 60, skill: 'potion', lvl: 1, time: 20, ing: { moon: 2, dew: 1 }, hp: 40 },
  mana: { n: 'Зелье маны', e: '💙', base: 110, skill: 'potion', lvl: 2, time: 30, ing: { dew: 2, fire: 1 }, mp: 30 },
  hp_big: { n: 'Большое зелье лечения', e: '💖', base: 170, skill: 'potion', lvl: 4, time: 50, ing: { moon: 2, slime: 2 }, hp: 120 },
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
  dust: { n: 'Звёздная пыль', e: '✨', base: 400 }
}
export const ITEMS = { ...HERBS, ...MATS, ...RECIPES }
// kind: dmg | shield | evade; урон = dmg + per * уровень заклинаний; scroll — свиток, который кастует заклинание без маны и без требования уровня
export const SPELLS = [
  { id: 'spark', lvl: 1, n: 'Искра', e: '✨', mp: 3, kind: 'dmg', v: 8, per: 2, scroll: 's_spark', d: 'Удар магией' },
  { id: 'shield', lvl: 3, n: 'Щит', e: '🛡️', mp: 6, kind: 'shield', v: 12, per: 3, scroll: 's_shield', d: 'Поглощает урон' },
  { id: 'frost', lvl: 5, n: 'Ледяная стрела', e: '❄️', mp: 10, kind: 'dmg', v: 12, per: 2.5, freeze: 1, scroll: 's_frost', d: 'Урон и заморозка на ход' },
  { id: 'fireball', lvl: 8, n: 'Огненный шар', e: '🔥', mp: 16, kind: 'dmg', v: 28, per: 3, scroll: 's_fireball', d: 'Мощный урон' },
  { id: 'meteor', lvl: 12, n: 'Метеор', e: '☄️', mp: 30, kind: 'dmg', v: 60, per: 4, scroll: 's_meteor', d: 'Разрушительный удар' },
  { id: 'step', lvl: 16, n: 'Пространственный шаг', e: '🌀', mp: 14, kind: 'evade', v: 2, per: 0, d: 'Уклон от двух атак' }
]
export const ZONES = {
  forest: { n: 'Тёмный лес', e: '🌲', lvl: 1,
    mons: [
      { id: 'wolf', n: 'Волк', e: '🐺', hp: 24, atk: [3, 6], gold: [5, 12], xp: 12, loot: [['hide', .7, 1, 2], ['fang', .25, 1, 1]] },
      { id: 'goblin', n: 'Гоблин', e: '👺', hp: 32, atk: [4, 7], gold: [10, 18], xp: 16, loot: [['wood', .5, 1, 3], ['moon', .4, 1, 2]] }],
    gather: [['wood', 2, 4], ['moon', 1, 3], ['dew', 1, 2]] },
  swamp: { n: 'Мглистое болото', e: '🌫️', lvl: 3,
    mons: [
      { id: 'slime', n: 'Болотная слизь', e: '🟢', hp: 48, atk: [6, 9], gold: [14, 24], xp: 26, loot: [['slime', .85, 1, 3], ['dew', .4, 1, 2]] },
      { id: 'witch', n: 'Болотная ведьма', e: '🧙‍♀️', hp: 62, atk: [8, 12], gold: [24, 40], xp: 38, loot: [['slime', .5, 1, 2], ['fire', .4, 1, 2], ['sun', .25, 1, 1]] }],
    gather: [['slime', 1, 3], ['dew', 2, 4], ['fire', 1, 2]] },
  caves: { n: 'Хрустальные пещеры', e: '🕳️', lvl: 5,
    mons: [
      { id: 'skel', n: 'Скелет-страж', e: '💀', hp: 85, atk: [10, 15], gold: [30, 50], xp: 55, loot: [['bone', .8, 1, 3], ['ore', .3, 1, 2]] },
      { id: 'golem', n: 'Каменный голем', e: '🗿', hp: 130, atk: [13, 19], gold: [45, 75], xp: 80, loot: [['ore', .85, 1, 3], ['crystal', .35, 1, 1]] }],
    gather: [['ore', 1, 3], ['crystal', 1, 2], ['bone', 1, 2]] },
  volcano: { n: 'Вулкан Ашгар', e: '🌋', lvl: 8,
    mons: [
      { id: 'ele', n: 'Огненный элементаль', e: '🔥', hp: 170, atk: [18, 26], gold: [70, 110], xp: 120, loot: [['ember', .8, 1, 3], ['storm', .3, 1, 2]] },
      { id: 'drake', n: 'Молодой дракон', e: '🐉', hp: 250, atk: [24, 34], gold: [110, 170], xp: 190, loot: [['scale', .6, 1, 2], ['ember', .6, 1, 2]] }],
    gather: [['ember', 1, 3], ['ore', 2, 4], ['storm', 1, 2]] },
  ruins: { n: 'Звёздные руины', e: '🏛️', lvl: 12,
    mons: [
      { id: 'wraith', n: 'Призрак', e: '👻', hp: 320, atk: [30, 42], gold: [150, 240], xp: 280, loot: [['dust', .6, 1, 2], ['star', .35, 1, 2]] },
      { id: 'sgolem', n: 'Звёздный страж', e: '🌟', hp: 480, atk: [38, 52], gold: [230, 360], xp: 420, loot: [['dust', .8, 1, 3], ['scale', .4, 1, 2], ['crystal', .5, 1, 3]] }],
    gather: [['dust', 1, 2], ['star', 1, 3], ['crystal', 2, 4]] }
}
export const BIZ = {
  stall: { n: 'Лавка зелий', e: '🏪', cost: 300, inc: 6, lvl: 2 },
  green: { n: 'Оранжерея', e: '🏡', cost: 1200, inc: 20, lvl: 3 },
  work: { n: 'Мастерская свитков', e: '🏭', cost: 4000, inc: 60, lvl: 5 },
  trade: { n: 'Торговый дом', e: '🏛️', cost: 12000, inc: 180, lvl: 8 }
}
export const TITLES = ['Новичок', 'Ученик', 'Адепт', 'Маг', 'Чародей', 'Магистр', 'Архимаг']
export const NPC = ['Орин', 'Мирабель', 'Торвальд', 'Лиса', 'Гвидо', 'Эльвира', 'Бруно', 'Селена']
export const REGEN = 20000
export const LESSONS = { lec: [5, 0, 8, 'Лекция'], prac: [15, 10, 25, 'Практика'], exam: [25, 30, 50, 'Экзамен'] }
