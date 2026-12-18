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
  heal: { n: 'Зелье лечения', e: '🧪', base: 60, skill: 'potion', lvl: 1, time: 20, ing: { moon: 2, dew: 1 }, use: 10 },
  mana: { n: 'Зелье маны', e: '💙', base: 110, skill: 'potion', lvl: 2, time: 30, ing: { dew: 2, fire: 1 }, use: 25 },
  energy: { n: 'Эликсир бодрости', e: '⚡', base: 230, skill: 'potion', lvl: 3, time: 45, ing: { sun: 2, fire: 1 }, use: 50 },
  luck: { n: 'Зелье удачи', e: '🍀', base: 420, skill: 'potion', lvl: 5, time: 70, ing: { storm: 2, sun: 1 } },
  invis: { n: 'Зелье невидимости', e: '👻', base: 900, skill: 'potion', lvl: 7, time: 100, ing: { star: 2, storm: 1 } },
  s_spark: { n: 'Свиток Искры', e: '📜', base: 50, skill: 'spell', lvl: 1, time: 20, ing: { moon: 1, dew: 1 } },
  s_shield: { n: 'Свиток Щита', e: '🛡️', base: 150, skill: 'spell', lvl: 3, time: 40, ing: { dew: 2, fire: 1 } },
  s_frost: { n: 'Свиток Льда', e: '❄️', base: 340, skill: 'spell', lvl: 5, time: 60, ing: { fire: 2, storm: 1 } },
  s_meteor: { n: 'Свиток Метеора', e: '☄️', base: 980, skill: 'spell', lvl: 8, time: 110, ing: { star: 2, storm: 1 } }
}
export const ITEMS = { ...HERBS, ...RECIPES }
export const SPELLS = [[1, 'Искра', '✨'], [3, 'Щит', '🛡️'], [5, 'Ледяная стрела', '❄️'], [8, 'Огненный шар', '🔥'], [12, 'Метеор', '☄️'], [16, 'Пространственный шаг', '🌀']]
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
