// Функции игры, которыми можно управлять расписанием релизов (админка). Общий модуль: сервер, клиент.
export const FEATURES = {
  guide: 'Путеводитель', gear: 'Снаряжение и Герой', arena: 'Арена', almanac: 'Альманах',
  gemshop: 'Магазин алмазов', clicker: 'Кристалл Луны', bosses: 'Боссы', changelog: 'Обновления', winter: 'Зимнее событие', tower: 'Башня', prof: 'Профессии', encounters: 'События охоты', raid: 'Рейды на боссов', ach: 'Достижения и коллекции', ads: 'Реклама за награду', sub: 'Лунный абонемент', pass: 'Лунный пропуск'
}
// действие движка -> функция, без которой оно отклоняется
export const ACTION_FEATURE = {
  craftGear: 'gear', equip: 'gear', unequip: 'gear', upgradeGear: 'gear', reforgeGear: 'gear', enchantGear: 'gear', sellGear: 'gear',
  arenaFind: 'arena', arenaFight: 'arena', arenaBuy: 'arena',
  buyGem: 'gemshop', gemsToGold: 'gemshop',
  click: 'clicker', clickBuy: 'clicker',
  fightBoss: 'bosses',
  towerStart: 'tower', towerFight: 'tower', towerPick: 'tower', towerLeave: 'tower', towerBuy: 'tower',
  raidFight: 'raid', raidBuy: 'raid', raidClaim: 'raid',
  passClaim: 'pass', passBuy: 'pass',
  achClaim: 'ach', colClaim: 'ach', subClaim: 'sub',
  adStart: 'ads', adClaim: 'ads',
  profCraft: 'prof', profSet: 'prof',
  encChoose: 'encounters', encClose: 'encounters',
  petStart: 'pets', petHatch: 'pets', petSpeed: 'pets', petFeed: 'pets', petActive: 'pets', petBuyEgg: 'pets', petBuySlot: 'pets', petBreed: 'pets',
  winterEnter: 'winter', winterHunt: 'winter', winterBoss: 'winter', winterClick: 'winter', winterUp: 'winter', winterConvert: 'winter', winterBuy: 'winter', winterSet: 'winter'
}
// features от сервера: нет поля или ключа — функция включена (старый сервер, локальный режим)
export const featureOn = (f, key) => !f || f[key] !== false
