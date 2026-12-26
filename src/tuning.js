// Настройки баланса: переопределения параметров данных игры (src/data.js) на лету. Общий модуль (сервер и клиент), без зависимостей от сервера.
// Правки задаются путями вида 'monsters.wolf.hp' и применяются мутацией объектов data.js; значения по умолчанию снимаются один раз
// при первом обращении (до любых правок), поэтому параметр или всё можно сбросить. Шансы в API/настройках — в процентах (0–100),
// в коде данных остаются долями (0.7). Пустые настройки = баланс идентичен коду.
import { HERBS, MATS, RECIPES, SPELLS, ZONES, EQUIP, GEAR_DROPS, BOSSES, GEM_SHOP, CLICKER_SHOP, ARENA_SHOP, STAT, RARITY, SLOTS, SK, FAC, LESSONS, LESSON_CD, REGEN, SCHOOL, DAY_LIM, WZONE, WBOSS, WINTER, WCLICK, WUP, WSHOP, TW, TOWER_SHOP, ELEM, QR, QUAL, PT, PT_DROP, PET_SHOP, PETS, PET_STAT, PROF, PF, PB_N } from './data.js'
import { ENC, ENC_NAMES } from './encounters.js'
import { RAID, RAID_TH, RAID_PERS } from './raid.js'
import { STEPS } from './guide.js'
import { AC, AC_BONUS } from './ach.js'
import { ADS, ADS_NAMES } from './ads.js'
import { SUB } from './sub.js'
import { PASS } from './pass.js'

export class TuningError extends Error {}

let REG = null          // path -> запись параметра
let ENT = null          // список сущностей (для каталога)
const applied = new Map() // path -> применённое значение (в единицах API)

const r2 = v => Math.round(v * 100) / 100
const BAD_SEG = new Set(['__proto__', 'constructor', 'prototype'])

function build() {
  const reg = new Map(), ents = []
  const field = (path, obj, key, label, t, min, max, extra = {}) => {
    if (obj[key] === undefined || typeof obj[key] !== 'number') return null
    const raw = obj[key], mul = extra.mul || 1, def = t === 'pct' ? r2(raw * 100) : mul !== 1 ? r2(raw / mul) : raw
    const f = { path, obj, key, raw, def, label, t, min, max, ...extra }
    reg.set(path, f); return f
  }
  const pair = (a, b) => { if (a && b) { a.rel = { lo: a.path, hi: b.path }; b.rel = a.rel } }
  const ent = (id, kind, cat, name, e, group, fields, extra = {}) => { const o = { id, kind, cat, name, e, group, fields: fields.filter(Boolean), ...extra }; ents.push(o); return o }
  const lootRows = (base, rows, label) => (rows || []).map(row => {
    const c = field(base + '.' + row[0] + '.chance', row, 1, 'Шанс', 'pct', 0, 100)
    const a = field(base + '.' + row[0] + '.min', row, 2, 'Мин.', 'int', 1, 9999), b = field(base + '.' + row[0] + '.max', row, 3, 'Макс.', 'int', 1, 9999)
    pair(a, b); return { item: row[0], chance: c, min: a, max: b }
  })
  const gearRows = (base, rows) => (rows || []).map(row => ({ item: row[0], chance: field(base + '.' + row[0], row, 1, 'Шанс', 'pct', 0, 100) }))
  const ELN = { fire: 'огонь', ice: 'лёд', lightning: 'молния', nature: 'природа', light: 'свет' }
  // слабости/сопротивления (проценты: + слабость, − сопротивление) и статус монстра на героя
  const elemFields = (p, m) => {
    const o = []
    if (m.el) for (const k of Object.keys(ELN)) o.push(field(`${p}.el.${k}`, m.el, k, 'Стихия «' + ELN[k] + '»: слабость +, сопротивление −, %', 'int', -90, 300, { g: 'Стихии' }))
    if (m.st) o.push(field(`${p}.st.chance`, m.st, 1, 'Статус на героя (' + m.st[0] + '): шанс при ударе', 'pct', 0, 100, { g: 'Стихии' }), field(`${p}.st.turns`, m.st, 2, 'Статус на героя: ходов', 'int', 1, 10, { g: 'Стихии' }))
    return o
  }
  const rng = (base, arr, l1, l2, min, max, g) => { const a = field(base + '.0', arr, 0, l1, 'int', min, max, { g }), b = field(base + '.1', arr, 1, l2, 'int', min, max, { g }); pair(a, b); return [a, b] }

  /* ---- зоны и монстры ---- */
  for (const [zk, Z] of [...Object.entries(ZONES), ['winter', WZONE]]) {
    const gather = (Z.gather || []).map(row => {
      const a = field(`zones.${zk}.gather.${row[0]}.min`, row, 1, 'Мин.', 'int', 1, 9999), b = field(`zones.${zk}.gather.${row[0]}.max`, row, 2, 'Макс.', 'int', 1, 9999); pair(a, b)
      return { item: row[0], min: a, max: b }
    })
    ent(zk, 'zone', 'monsters', Z.n, Z.e, 'Зоны', [field(`zones.${zk}.lvl`, Z, 'lvl', 'Мин. уровень', 'int', 1, 200)], { desc: Z.d, gather, mons: Z.mons.map(m => m.id) })
    for (const m of Z.mons) {
      const p = 'monsters.' + m.id
      const fl = [...elemFields(p, m), field(p + '.hp', m, 'hp', 'Здоровье', 'int', 1, 1e7, { g: 'Бой' }), ...rng(p + '.atk', m.atk, 'Урон от', 'Урон до', 0, 1e6, 'Бой'), field(p + '.xp', m, 'xp', 'Опыт', 'int', 0, 1e7, { g: 'Награда' }), ...rng(p + '.gold', m.gold, 'Золото от', 'Золото до', 0, 1e7, 'Награда')]
      ent(m.id, 'monster', 'monsters', m.n, m.e, Z.n, fl, { zone: zk, drops: lootRows(p + '.loot', m.loot), gearDrops: gearRows(p + '.gear', GEAR_DROPS[m.id]) })
    }
  }
  /* ---- боссы ---- */
  const MECH = { every: ['Каждые N ходов', 'int', 1, 50], mult: ['Множитель', 'num', 1, 20], pct: ['Процент', 'num', 0, 100], v: ['Величина', 'int', 1, 1e6], below: ['Порог здоровья, %', 'num', 1, 100] }
  for (const [id, B] of [...Object.entries(BOSSES), ['winter_king', WBOSS]]) {
    const p = 'bosses.' + id
    const fl = [...elemFields(p, B), field(p + '.hp', B, 'hp', 'Здоровье', 'int', 1, 1e7, { g: 'Бой' }), ...rng(p + '.atk', B.atk, 'Урон от', 'Урон до', 0, 1e6, 'Бой'), field(p + '.xp', B, 'xp', 'Опыт', 'int', 0, 1e7, { g: 'Награда' }),
      ...rng(p + '.gold', B.gold, 'Золото от', 'Золото до', 0, 1e7, 'Награда'), ...rng(p + '.gems', B.gems, 'Алмазы от', 'Алмазы до', 0, 1e4, 'Награда')]
    const MN = { charge: 'Зарядка', heal: 'Самолечение', mirror: 'Зеркало', armor: 'Барьер', enrage: 'Ярость', drain: 'Кража жизни', rebirth: 'Воскрешение', freezeImmune: 'Иммунитет к заморозке' }
    for (const m of B.mech) for (const [k, spec] of Object.entries(MECH)) if (typeof m[k] === 'number') fl.push(field(`${p}.mech.${m.t}.${k}`, m, k, (MN[m.t] || m.t) + ': ' + spec[0].toLowerCase(), spec[1], spec[2], spec[3], { g: 'Механики' }))
    ent(id, 'boss', 'bosses', B.n, B.e, 'Боссы', fl, { zone: B.z, desc: B.d, title: B.title || '', drops: lootRows(p + '.loot', B.loot), gearDrops: gearRows(p + '.gear', B.gear) })
  }
  /* ---- предметы: травы, материалы, зелья и свитки ---- */
  const itemKinds = [[HERBS, 'herb', 'Травы'], [MATS, 'mat', 'Материалы'], [RECIPES, 'recipe', null]]
  for (const [src, kind, grp] of itemKinds) for (const [id, it] of Object.entries(src)) {
    const p = 'items.' + id
    const fl = [field(p + '.base', it, 'base', 'Базовая цена, 🪙', 'int', 0, 1e7, { g: 'Экономика' }), field(p + '.lvl', it, 'lvl', 'Мин. уровень', 'int', 1, 200, { g: 'Доступ' })]
    if (kind === 'herb') fl.push(field(p + '.grow', it, 'grow', 'Время роста, сек', 'int', 1, 1e6, { g: 'Сад' }), field(p + '.seed', it, 'seed', 'Цена семян, 🪙', 'int', 0, 1e6, { g: 'Сад' }))
    if (kind === 'recipe') {
      fl.push(field(p + '.time', it, 'time', 'Время варки, сек', 'int', 1, 1e6, { g: 'Рецепт' }), field(p + '.hp', it, 'hp', 'Восстановление здоровья', 'int', 0, 1e5, { g: 'Эффект' }), field(p + '.mp', it, 'mp', 'Восстановление маны', 'int', 0, 1e5, { g: 'Эффект' }),
        field(p + '.use', it, 'use', 'Восстановление энергии', 'int', 0, 1e5, { g: 'Эффект' }), field(p + '.evade', it, 'evade', 'Уклонений', 'int', 0, 100, { g: 'Эффект' }))
      for (const k of Object.keys(it.ing || {})) fl.push(field(`${p}.ing.${k}`, it.ing, k, 'Ингредиент: ' + ((HERBS[k] || MATS[k] || {}).n || k), 'int', 1, 99, { g: 'Рецепт' }))
    }
    if (it.pc) fl.push(field(p + '.pc.pl', it.pc, 'pl', 'Уровень профессии «' + PROF[it.pc.prof].n + '»', 'int', 1, 100, { g: 'Профессия' }), field(p + '.pc.gold', it.pc, 'gold', 'Золото на создание', 'int', 0, 1e7, { g: 'Профессия' }),
      ...Object.keys(it.pc.ing).map(k => field(`${p}.pc.ing.${k}`, it.pc.ing, k, 'Компонент: ' + ((HERBS[k] || MATS[k] || {}).n || k), 'int', 1, 99, { g: 'Профессия' })))
    const sub = kind === 'recipe' ? (it.skill === 'spell' ? 'scroll' : 'potion') : kind
    ent(id, 'item', 'items', it.n, it.e, grp || (sub === 'scroll' ? 'Свитки' : 'Зелья'), fl, { sub })
  }
  /* ---- снаряжение ---- */
  for (const [id, it] of Object.entries(EQUIP)) {
    const p = 'equip.' + id
    const fl = [field(p + '.lvl', it, 'lvl', 'Мин. уровень', 'int', 1, 200, { g: 'Доступ' }), field(p + '.gold', it, 'gold', 'Золото на крафт', 'int', 0, 1e8, { g: 'Экономика' }), field(p + '.tok', it, 'tok', 'Цена, жетоны арены', 'int', 0, 1e6, { g: 'Экономика' }), field(p + '.tc', it, 'tc', 'Цена, монеты башни', 'int', 0, 1e6, { g: 'Экономика' })]
    for (const k of Object.keys(it.st)) fl.push(field(`${p}.st.${k}`, it.st, k, (STAT[k] ? STAT[k].n : k) + (STAT[k] && STAT[k].s ? ', %' : ''), 'int', 1, 1e4, { g: 'Статы' }))
    for (const k of Object.keys(it.mat)) fl.push(field(`${p}.mat.${k}`, it.mat, k, 'Материал: ' + ((MATS[k] || {}).n || k), 'int', 1, 999, { g: 'Крафт' }))
    const origin = it.boss ? 'Боссы' : it.arena ? 'Арена' : it.clicker ? 'Кристалл' : it.tower ? 'Башня' : 'Крафт и дроп'
    ent(id, 'gear', 'equip', it.n, it.e, (SLOTS[it.slot] || {}).n || it.slot, fl, { rarity: it.rarity, rarityName: (RARITY[it.rarity] || {}).n, slot: it.slot, origin })
  }
  /* ---- заклинания ---- */
  for (const sp of SPELLS) {
    const p = 'spells.' + sp.id, dmg = sp.kind === 'dmg' ? 'Урон' : sp.kind === 'shield' ? 'Поглощение' : 'Уклонений'
    ent(sp.id, 'spell', 'spells', sp.n, sp.e, sp.kind === 'dmg' ? 'Урон' : sp.kind === 'shield' ? 'Защита' : 'Уклон', [
      field(p + '.mp', sp, 'mp', 'Мана', 'int', 0, 1e4, { g: 'Стоимость' }), field(p + '.cd', sp, 'cd', 'Перезарядка, ходов', 'int', 0, 100, { g: 'Стоимость' }), field(p + '.lvl', sp, 'lvl', 'Мин. уровень', 'int', 1, 200, { g: 'Доступ' }),
      field(p + '.v', sp, 'v', dmg + ': база', sp.kind === 'evade' ? 'int' : 'num', 0, 1e5, { g: 'Эффект' }), field(p + '.per', sp, 'per', dmg + ': за уровень школы', 'num', 0, 1e4, { g: 'Эффект' })], { desc: sp.d })
  }
  /* ---- магазины: алмазы, кликер, жетоны арены ---- */
  for (const [id, o] of Object.entries(GEM_SHOP)) {
    const p = 'gemshop.' + id, fl = Array.isArray(o.cost) ? o.cost.map((_, i) => field(`${p}.cost.${i}`, o.cost, i, 'Цена, 💎 (покупка №' + (i + 1) + ')', 'int', 0, 1e6)) : [field(p + '.cost', o, 'cost', 'Цена, 💎', 'int', 0, 1e6)]
    ent(id, 'shop', 'shops', o.n, o.e, 'Магазин алмазов', [...fl, field(p + '.max', o, 'max', 'Лимит покупок (0 — без лимита)', 'int', 0, 1000)], { desc: o.d })
  }
  for (const [id, o] of Object.entries(CLICKER_SHOP)) {
    const p = 'clicker.' + id
    ent(id, 'shop', 'shops', o.n, o.e, 'Магазин кликера', [field(p + '.sh', o, 'sh', 'Цена, осколки', 'int', 0, 1e7), field(p + '.max', o, 'max', 'Лимит в неделю', 'int', 0, 1000)])
  }
  for (const [id, o] of Object.entries(ARENA_SHOP)) {
    const p = 'arenashop.' + id
    ent(id, 'shop', 'shops', (RECIPES[o.item] || MATS[o.item] || { n: o.item }).n + ' ×' + o.qty, (RECIPES[o.item] || MATS[o.item] || {}).e || '🎟️', 'Магазин арены', [field(p + '.tok', o, 'tok', 'Цена, жетоны', 'int', 0, 1e6), field(p + '.qty', o, 'qty', 'Количество', 'int', 1, 999)])
  }
  /* ---- качество и редкость экземпляров снаряжения ---- */
  {
    const QN = QUAL.map(x => x.n.toLowerCase()), SRC = { craft: 'Крафт', drop: 'Дроп с монстров', boss: 'Боссы', arena: 'Магазин арены', tower: 'Магазин башни', clicker: 'Магазин кликера и алмазов', event: 'Событие' }, fl = []
    for (const [src, arr] of Object.entries(QR.w)) arr.forEach((_, i) => fl.push(field(`rarity.w.${src}.${i}`, arr, i, `Вес «${QN[i]}»: ${SRC[src] || src}`, 'num', 0, 1e4, { g: 'Шансы: ' + (SRC[src] || src) })))
    QUAL.forEach((q, i) => fl.push(field('rarity.mods.' + i, QR.mods, i, `Модов при создании: ${QN[i]}`, 'int', 0, 6, { g: 'Моды' }), field('rarity.maxMods.' + i, QR.maxMods, i, `Предел модов с зачарованием: ${QN[i]}`, 'int', 0, 6, { g: 'Моды' }),
      field('rarity.price.' + i, QR.price, i, `Множитель цены продажи: ${QN[i]}`, 'num', 0.1, 100, { g: 'Экономика' }), field('rarity.qv.' + i, QR.qv, i, `Множитель значений модов: ${QN[i]}`, 'num', 0.1, 10, { g: 'Моды' })))
    fl.push(field('rarity.mastK', QR, 'mastK', 'Крафт: рост веса высоких редкостей за уровень мастерства', 'num', 0, 10, { g: 'Шансы: Крафт' }), field('rarity.lvlK', QR, 'lvlK', 'Рост значений модов за уровень предмета', 'num', 0, 10, { g: 'Моды' }),
      field('rarity.vmin', QR, 'vmin', 'Разброс значения мода: минимум', 'num', 0.1, 5, { g: 'Моды' }), field('rarity.vmax', QR, 'vmax', 'Разброс значения мода: максимум', 'num', 0.1, 5, { g: 'Моды' }),
      field('rarity.reforgeGold', QR, 'reforgeGold', 'Перековка: доля цены крафта в золоте (× редкость)', 'num', 0, 100, { g: 'Перековка' }), field('rarity.reforgeMat', QR, 'reforgeMat', 'Перековка: множитель кристаллов', 'num', 0, 100, { g: 'Перековка' }),
      field('rarity.pinK', QR, 'pinK', 'Перековка: наценка за закрепление мода', 'num', 1, 100, { g: 'Перековка' }), field('rarity.enchGold', QR, 'enchGold', 'Зачарование: доля цены крафта в золоте (× номер мода)', 'num', 0, 100, { g: 'Зачарование' }),
      field('rarity.enchMat', QR, 'enchMat', 'Зачарование: множитель звёздной пыли', 'num', 0, 100, { g: 'Зачарование' }))
    ent('rarity_rules', 'rules', 'shops', 'Качество и редкость предметов: шансы, моды, перековка', '💎', 'Снаряжение', fl)
  }
  ent('elem_rules', 'rules', 'shops', 'Стихии, статусы и комбо в бою', '🔥', 'Бой', [
    field('elem.wetShock', ELEM, 'wetShock', 'Комбо «мокрый + молния»: множитель урона', 'num', 1, 10, { g: 'Комбо' }), field('elem.shatter', ELEM, 'shatter', 'Комбо «разбивание льда»: прибавка урона, %', 'pct', 0, 1000, { g: 'Комбо' }),
    field('elem.spores', ELEM, 'spores', 'Комбо «взрыв спор»: прибавка урона, %', 'pct', 0, 1000, { g: 'Комбо' }), field('elem.melt', ELEM, 'melt', 'Комбо «таяние»: прибавка урона, %', 'pct', 0, 1000, { g: 'Комбо' }),
    field('elem.shockSkip', ELEM, 'shockSkip', 'Шок: шанс, что враг пропустит ход, %', 'pct', 0, 100, { g: 'Статусы' }), field('elem.shockTurns', ELEM, 'shockTurns', 'Шок от комбо: ходов', 'int', 1, 10, { g: 'Статусы' }),
    field('elem.poisonMax', ELEM, 'poisonMax', 'Яд: предел стаков', 'int', 1, 20, { g: 'Статусы' }), field('elem.heroDot', ELEM, 'heroDot', 'Горение/яд героя: доля среднего удара врага, %', 'pct', 0, 500, { g: 'Статусы' }),
    field('elem.heroFreeze', ELEM, 'heroFreeze', 'Заморозка героя: потеря урона, %', 'pct', 0, 95, { g: 'Статусы' }), field('elem.heroWetShock', ELEM, 'heroWetShock', 'Мокрый герой + шок: множитель урона врага', 'num', 1, 10, { g: 'Статусы' })])
  /* ---- Башня: правила, награды и магазин монет ---- */
  const TWG = 'Башня'
  ent('tower_rules', 'rules', 'shops', 'Башня: забеги, рост врагов и награды', '🗼', TWG, [
    field('tower.lvl', TW, 'lvl', 'Мин. уровень героя', 'int', 1, 200, { g: 'Доступ' }), field('tower.energy', TW, 'energy', 'Энергия на забег', 'int', 0, 1000, { g: 'Доступ' }), field('tower.perDay', TW, 'perDay', 'Забегов в сутки', 'int', 0, 999, { g: 'Доступ' }),
    field('tower.items', TW, 'items', 'Расходников в боях за забег', 'int', 0, 999, { g: 'Бой' }), field('tower.hours', TW, 'hours', 'Забег сгорает без боёв, ч', 'int', 1, 720, { g: 'Бой' }),
    field('tower.heal', TW, 'heal', 'Здоровье между этажами, %', 'pct', 0, 100, { g: 'Бой' }), field('tower.healMp', TW, 'healMp', 'Мана между этажами, %', 'pct', 0, 100, { g: 'Бой' }),
    field('tower.hpK', TW, 'hpK', 'Рост здоровья врагов (K в 1+K·этаж^степень)', 'num', 0, 100, { g: 'Рост врагов' }), field('tower.atkK', TW, 'atkK', 'Рост урона врагов (K)', 'num', 0, 100, { g: 'Рост врагов' }), field('tower.pow', TW, 'pow', 'Степень роста', 'num', 0.5, 3, { g: 'Рост врагов' }),
    field('tower.rewK', TW, 'rewK', 'Рост золота и опыта на этаж', 'num', 0, 10, { g: 'Награда' }), field('tower.lootK', TW, 'lootK', 'Доля обычной добычи, %', 'pct', 0, 1000, { g: 'Награда' }),
    field('tower.coin', TW, 'coin', 'Монет башни за этаж', 'int', 0, 1e4, { g: 'Награда' }), field('tower.coinBoss', TW, 'coinBoss', 'Монет башни за босса (база)', 'int', 0, 1e4, { g: 'Награда' }), field('tower.deathKeep', TW, 'deathKeep', 'Доля монет при гибели, %', 'pct', 0, 100, { g: 'Награда' })])
  for (const [id, o] of Object.entries(TOWER_SHOP)) ent(id, 'shop', 'shops', (RECIPES[o.item] || MATS[o.item] || { n: o.item }).n + ' ×' + o.qty, (RECIPES[o.item] || MATS[o.item] || {}).e || '🗼', 'Магазин башни', [field('towershop.' + id + '.tc', o, 'tc', 'Цена, монеты башни', 'int', 0, 1e6), field('towershop.' + id + '.qty', o, 'qty', 'Количество', 'int', 1, 999)])
  /* ---- Рейды на боссов: попытки, пул здоровья и награды ---- */
  ent('raid_rules', 'rules', 'shops', 'Рейды: попытки, общий пул здоровья, бой', '🐲', 'Рейды', [
    field('raid.lvl', RAID, 'lvl', 'Мин. уровень героя', 'int', 1, 200, { g: 'Доступ' }), field('raid.energy', RAID, 'energy', 'Энергия на попытку', 'int', 0, 1000, { g: 'Доступ' }),
    field('raid.perDay', RAID, 'perDay', 'Попыток в сутки', 'int', 0, 99, { g: 'Доступ' }), field('raid.extraMax', RAID, 'extraMax', 'Платных попыток в сутки', 'int', 0, 99, { g: 'Доступ' }), field('raid.extraGems', RAID, 'extraGems', 'Цена платной попытки, 💎', 'int', 0, 9999, { g: 'Доступ' }),
    field('raid.rounds', RAID, 'rounds', 'Раундов в бою', 'int', 1, 200, { g: 'Бой' }), field('raid.mobHp', RAID, 'mobHp', 'Здоровье босса в бою (на 10 ур.)', 'int', 100, 1e7, { g: 'Бой' }),
    field('raid.minHp', RAID, 'minHp', 'Общий пул здоровья: минимум', 'int', 1000, 1e9, { g: 'Пул' }), field('raid.perPlayer', RAID, 'perPlayer', 'Общий пул: здоровья на активного игрока', 'int', 0, 1e7, { g: 'Пул' }),
    field('raid.activeDays', RAID, 'activeDays', 'Активный игрок: заходил за, дней', 'int', 1, 365, { g: 'Пул' })])
  ent('raid_rewards', 'rules', 'shops', 'Рейды: награды за пороги и по вкладу', '🏆', 'Рейды', [
    ...RAID_TH.flatMap(t => [field('raid.th' + t.p + '.gold', t, 'gold', 'Порог ' + t.p + '%: золото', 'int', 0, 1e7, { g: 'Порог ' + t.p + '%' }), field('raid.th' + t.p + '.gems', t, 'gems', 'Порог ' + t.p + '%: алмазы', 'int', 0, 1e5, { g: 'Порог ' + t.p + '%' })]),
    ...Object.entries(RAID_PERS).flatMap(([k, t]) => [field('raid.pers.' + k + '.gold', t, 'gold', t.n + ': золото', 'int', 0, 1e7, { g: t.n }), field('raid.pers.' + k + '.gems', t, 'gems', t.n + ': алмазы', 'int', 0, 1e5, { g: t.n })])])
  /* ---- достижения и коллекции ---- */
  ent('sub_rules', 'rules', 'shops', 'Лунный абонемент: ежедневные бонусы', '🌙', 'Подписка', [
    field('sub.gems', SUB, 'gems', 'Алмазов в сутки', 'int', 0, 1000, { g: 'Бонусы' }), field('sub.tickets', SUB, 'tickets', 'Билетов арены при заборе', 'int', 0, 10, { g: 'Бонусы' }),
    field('sub.tower', SUB, 'tower', 'Доп. забегов башни в сутки', 'int', 0, 20, { g: 'Бонусы' }), field('sub.grow', SUB, 'grow', 'Трава растёт быстрее на, %', 'pct', 0, 100, { g: 'Бонусы' })])
  ent('ach_rules', 'rules', 'shops', 'Достижения: награды за ступени, очки, коллекции', '🏅', 'Достижения', [
    ...AC.tiers.flatMap((n, i) => [field('ach.gold.' + i, AC.gold, i, n + ': золото', 'int', 0, 1e7, { g: n }), field('ach.gems.' + i, AC.gems, i, n + ': алмазы', 'int', 0, 1e5, { g: n }), field('ach.pts.' + i, AC.pts, i, n + ': очки достижений', 'int', 0, 100, { g: n })]),
    field('ach.half.gold', AC.half, 'gold', 'Коллекция 50%: золото', 'int', 0, 1e7, { g: 'Коллекции' }), field('ach.half.gems', AC.half, 'gems', 'Коллекция 50%: алмазы', 'int', 0, 1e5, { g: 'Коллекции' }),
    field('ach.full.gold', AC.full, 'gold', 'Коллекция 100%: золото', 'int', 0, 1e7, { g: 'Коллекции' }), field('ach.full.gems', AC.full, 'gems', 'Коллекция 100%: алмазы', 'int', 0, 1e5, { g: 'Коллекции' }),
    field('ach.cap', AC, 'cap', 'Предел бонуса каждого вида (золото, опыт, добыча), %', 'int', 0, 100, { g: 'Бонусы' }),
    field('ach.weak', AC, 'weak', 'Бестиарий: убийств до слабости', 'int', 0, 1e4, { g: 'Бестиарий' }), field('ach.res', AC, 'res', 'Бестиарий: убийств до сопротивления', 'int', 0, 1e4, { g: 'Бестиарий' }),
    ...AC_BONUS.map((b, i) => field('ach.bonus.' + i + '.pts', b, 'pts', 'Очков для бонуса ' + (i + 1) + ' (+' + b.v + '% ' + ({ gold: 'золото', xp: 'опыт', drop: 'добыча' })[b.k] + ')', 'int', 0, 1e4, { g: 'Бонусы' }))])
  ent('pass_rules', 'rules', 'shops', 'Лунный пропуск: очки и уровни', '🌙', 'Лунный пропуск', [
    field('pass.per', PASS, 'per', 'Очков на уровень', 'int', 1, 1e5), field('pass.gems', PASS, 'gems', 'Алмазов за докупку уровня', 'int', 0, 1e5),
    field('pass.battleCap', PASS, 'battleCap', 'Очков из боёв в сутки (предел)', 'int', 0, 1e5),
    ...[['daily', 'Ежедневное задание'], ['dailyAll', 'Все ежедневные задания'], ['weekly', 'Недельное задание'], ['mob', 'Победа над монстром'], ['boss', 'Босс: первая победа дня'], ['bossRepeat', 'Босс: повторная победа']].map(([k, n]) => field('pass.pts.' + k, PASS.pts, k, 'Очки: ' + n, 'int', 0, 1e5))])
  const PG = 'Питомцы'
  ent('pets_rules', 'rules', 'shops', 'Питомцы: рост, инкубатор, скрещивание', '🐾', PG, [
    field('pets.lvl', PT, 'lvl', 'Мин. уровень героя', 'int', 1, 200, { g: 'Доступ' }), field('pets.maxLv', PT, 'maxLv', 'Предел уровня питомца', 'int', 1, 200, { g: 'Рост' }),
    field('pets.xpBase', PT, 'xpBase', 'Опыт до уровня: база', 'int', 1, 1e6, { g: 'Рост' }), field('pets.xpPer', PT, 'xpPer', 'Опыт до уровня: за уровень', 'int', 0, 1e6, { g: 'Рост' }),
    field('pets.share', PT, 'share', 'Доля опыта героя за бой, %', 'pct', 0, 1000, { g: 'Рост' }), field('pets.lvK', PT, 'lvK', 'Рост пассива и умения за уровень, %', 'pct', 0, 1000, { g: 'Рост' }), field('pets.feedK', PT, 'feedK', 'Опыт корма от цены предмета, %', 'pct', 0, 1000, { g: 'Рост' }),
    field('pets.eggCap', PT, 'eggCap', 'Яиц в сумке', 'int', 1, 100, { g: 'Яйца' }), field('pets.ownCap', PT, 'ownCap', 'Питомцев всего', 'int', 1, 500, { g: 'Яйца' }),
    field('pets.inc', PT, 'inc', 'Слотов инкубатора', 'int', 1, 4, { g: 'Инкубатор' }), field('pets.incGems', PT, 'incGems', 'Слот инкубатора: алмазов за первый (дальше ×номер)', 'int', 0, 1e5, { g: 'Инкубатор' }),
    field('pets.speedGem', PT, 'speedGem', 'Ускорение: алмазов за час', 'num', 0, 1000, { g: 'Инкубатор' }), field('pets.shopDay', PT, 'shopDay', 'Покупок яиц в сутки', 'int', 0, 999, { g: 'Магазин' }),
    ...PT.hatchH.map((_, i) => field('pets.hatchH.' + i, PT.hatchH, i, 'Вылупление, ч: ' + QUAL[i].n.toLowerCase(), 'num', 0, 720, { g: 'Инкубатор' })),
    field('pets.actLvl', PT, 'actLvl', 'Уровень героя для 2-го активного', 'int', 1, 200, { g: 'Активные' }), field('pets.actGems', PT, 'actGems', 'Доп. слот активного, алмазы', 'int', 0, 1e5, { g: 'Активные' }),
    field('pets.breedLvl', PT, 'breedLvl', 'Скрещивание: уровень родителей', 'int', 1, 200, { g: 'Скрещивание' }), field('pets.breedGold', PT, 'breedGold', 'Скрещивание: база цены, золото', 'int', 0, 1e7, { g: 'Скрещивание' }),
    field('pets.up', PT, 'up', 'Шанс редкости выше, %', 'pct', 0, 100, { g: 'Скрещивание' }), field('pets.upSame', PT, 'upSame', 'Добавка шанса при равной редкости родителей, %', 'pct', 0, 100, { g: 'Скрещивание' })])
  ent('pets_drop', 'rules', 'shops', 'Питомцы: шансы яиц и редкость', '🥚', PG, Object.entries(PT_DROP).flatMap(([k, d]) => [field('petdrop.' + k + '.ch', d, 'ch', 'Шанс яйца (' + ({ hunt: 'охота', boss: 'босс', tower: 'босс башни', event: 'босс события' })[k] + '), %', 'pct', 0, 100, { g: k }),
    ...d.w.map((_, i) => field('petdrop.' + k + '.w' + i, d.w, i, 'Вес редкости «' + QUAL[i].n.toLowerCase() + '»', 'int', 0, 1000, { g: k }))]))
  for (const [id, o] of Object.entries(PET_SHOP)) ent(id, 'shop', 'shops', 'Яйцо: ' + QUAL[o.r].n.toLowerCase(), '🥚', 'Магазин яиц', [o.gems !== undefined ? field('petshop.' + id + '.gems', o, 'gems', 'Цена, алмазы', 'int', 0, 1e6) : field('petshop.' + id + '.tc', o, 'tc', 'Цена, монеты башни', 'int', 0, 1e6)])
  for (const [id, o] of Object.entries(PETS)) ent(id, 'pet', 'items', o.n, o.e, 'Питомцы: ' + QUAL[o.r].n.toLowerCase(), [...Object.keys(o.p).map(k => field('pets.' + id + '.p.' + k, o.p, k, PET_STAT[k][1], 'num', 0, 1000, { g: 'Пассив' })),
    field('pets.' + id + '.ab.v', o.ab, 'v', 'Умение: сила', 'num', 0, 1e5, { g: 'Умение' }), field('pets.' + id + '.ab.per', o.ab, 'per', 'Умение: прирост за уровень', 'num', 0, 1e4, { g: 'Умение' }), field('pets.' + id + '.ab.cd', o.ab, 'cd', 'Умение: раз в N ходов', 'int', 1, 20, { g: 'Умение' })])
  /* ---- профессии: опыт, смена специализации, бонусы ---- */
  {
    const XN = { brew: 'варка', brewLvl: 'варка: за уровень рецепта', gear: 'крафт снаряжения', gearLvl: 'крафт: за уровень предмета', up: 'улучшение', reforge: 'перековка', enchant: 'зачарование', plant: 'посадка', harvest: 'сбор урожая', gather: 'добыча', comp: 'компонент', compLvl: 'компонент: за уровень профессии' }
    const fl = [field('prof.lvl', PF, 'lvl', 'Мин. уровень героя', 'int', 1, 200, { g: 'Доступ' }), field('prof.max', PF, 'max', 'Предел уровня профессии', 'int', 2, 100, { g: 'Рост' }),
      field('prof.xpBase', PF, 'xpBase', 'Опыт до уровня: база', 'int', 1, 1e6, { g: 'Рост' }), field('prof.xpPer', PF, 'xpPer', 'Опыт до уровня: за уровень', 'int', 0, 1e6, { g: 'Рост' }),
      field('prof.mainMul', PF, 'mainMul', 'Основная профессия: множитель бонусов', 'num', 0, 10, { g: 'Специализация' }), field('prof.subMul', PF, 'subMul', 'Второстепенная: множитель бонусов', 'num', 0, 10, { g: 'Специализация' }),
      field('prof.chg.gold', PF.chg, 'gold', 'Смена основной: золото', 'int', 0, 1e8, { g: 'Специализация' }), field('prof.chg.gems', PF.chg, 'gems', 'Смена основной: алмазы', 'int', 0, 1e5, { g: 'Специализация' }),
      field('prof.chg.hours', PF.chg, 'hours', 'Смена: кулдаун, ч', 'num', 0, 720, { g: 'Специализация' }), field('prof.chg.subK', PF.chg, 'subK', 'Смена только второстепенной: доля цены', 'num', 0, 1, { g: 'Специализация' }),
      ...Object.keys(PF.xp).map(k => field('prof.xp.' + k, PF.xp, k, 'Опыт: ' + XN[k], 'int', 0, 1e5, { g: 'Опыт' }))]
    for (const [id, o] of Object.entries(PF.per)) for (const k of Object.keys(o)) fl.push(field(`prof.per.${id}.${k}`, o, k, PROF[id].n + ': ' + PB_N[k][1].toLowerCase() + ' за уровень' + (k === 'rq' ? '' : ', %'), k === 'rq' ? 'num' : 'pct', 0, k === 'rq' ? 10 : 100, { g: 'Бонусы: ' + PROF[id].n }))
    for (const k of Object.keys(PF.cap)) fl.push(field('prof.cap.' + k, PF.cap, k, 'Предел бонуса: ' + PB_N[k][1].toLowerCase() + (k === 'rq' ? '' : ', %'), k === 'rq' ? 'num' : 'pct', 0, 100, { g: 'Пределы бонусов' }))
    ent('prof_rules', 'rules', 'shops', 'Профессии: опыт, бонусы, смена специализации', '⚒️', 'Профессии', fl)
  }
  /* ---- события охоты ---- */
  ent('enc_rules', 'rules', 'shops', 'События охоты: шанс, серия, исходы и награды', '🎲', 'События охоты', Object.keys(ENC_NAMES).map(k => { const [n, t] = ENC_NAMES[k]; return field('enc.' + k, ENC, k, n, t, 0, t === 'pct' ? 100 : 100000, { g: n.split(':')[0].split(',')[0] }) }))
  ent('ads_rules', 'rules', 'shops', 'Реклама за награду: лимиты, пауза, награды', '📺', 'Реклама', Object.keys(ADS_NAMES).map(k => { const [n, t, lo, hi] = ADS_NAMES[k]; return field('ads.' + k, ADS, k, n, t, lo, hi, { g: 'Реклама' }) }))
  /* ---- зимнее событие: награды, пределы, кликер, улучшения, магазин ---- */
  const W = 'Зимнее событие'
  ent('winter_rules', 'rules', 'shops', 'Награды и пределы события', '❄️', W, [
    field('winter.cap.battle', WINTER.cap, 'battle', 'Снежинок в день из боёв (предел)', 'int', 0, 1e5), field('winter.cap.clicker', WINTER.cap, 'clicker', 'Снежинок в день из конвертации (предел)', 'int', 0, 1e5),
    field('winter.cap.arena', WINTER.cap, 'arena', 'Снежинок в день с арены (предел)', 'int', 0, 1e5), ...rng('winter.mob', WINTER.mob, 'Снежинок за монстра от', 'Снежинок за монстра до', 0, 1e4),
    field('winter.arenaWin', WINTER, 'arenaWin', 'Снежинок за победу на арене', 'int', 0, 1e4), field('winter.bossFirst', WINTER, 'bossFirst', 'Босс: первая победа дня', 'int', 0, 1e5), field('winter.bossRepeat', WINTER, 'bossRepeat', 'Босс: повторная победа', 'int', 0, 1e5),
    field('winter.daily', WINTER, 'daily', 'Ежедневное задание, снежинок', 'int', 0, 1e5), field('winter.dailyAll', WINTER, 'dailyAll', 'Бонус за все ежедневные', 'int', 0, 1e5),
    field('winter.lvl', WINTER, 'lvl', 'Мин. уровень героя', 'int', 1, 200), field('winter.huntEn', WINTER, 'huntEn', 'Энергия на бой', 'int', 0, 1000), field('winter.bossEn', WINTER, 'bossEn', 'Энергия на босса', 'int', 0, 1000)])
  ent('winter_click', 'rules', 'shops', 'Кликер «Ледяное Сердце»', '🔮', W, [
    field('winter.click.max', WCLICK, 'max', 'Максимум энергии', 'int', 1, 1e4), field('winter.click.regen', WCLICK, 'regenMs', 'Секунд на 1 энергию', 'int', 1, 1e5, { mul: 1000 }),
    field('winter.click.base', WCLICK, 'base', 'Осколков за клик', 'int', 1, 1e4), field('winter.click.crit', WCLICK, 'crit', 'Шанс крита, %', 'pct', 0, 100), field('winter.click.critX', WCLICK, 'critX', 'Множитель крита', 'int', 1, 100),
    field('winter.click.rate', WCLICK, 'rate', 'Осколков за 1 снежинку', 'int', 1, 1e5)])
  for (const [id, o] of Object.entries(WUP)) ent('winter_up_' + id, 'shop', 'shops', o.n, o.e, W, o.cost.map((_, i) => field(`winter.up.${id}.cost.${i}`, o.cost, i, 'Цена уровня ' + (i + 1) + ', осколки', 'int', 0, 1e7)), { desc: o.d })
  for (const [id, o] of Object.entries(WSHOP)) ent(id, 'shop', 'shops', o.n, o.e, W, [field('winter.shop.' + id + '.cost', o, 'cost', 'Цена, снежинки', 'int', 0, 1e7), field('winter.shop.' + id + '.max', o, 'max', 'Лимит покупок', 'int', 1, 1000)])
  schoolEntities(field, pair, ent)
  REG = reg; ENT = ents
}

/* ---- раздел «Школа»: занятия, навыки, прогрессия героя, регенерация, факультеты, бонусы и награды (cat 'school') ---- */
function schoolEntities(field, pair, ent) {
  const C = 'school', Sc = SCHOOL, pre = 'school.'
  const f = (path, obj, key, label, t, min, max, g, extra) => field(pre + path, obj, key, label, t, min, max, { g, ...extra })
  /* занятия: таблица тип × (энергия, золото, опыт, перезарядка) */
  for (const [t, c] of Object.entries(LESSONS)) {
    const p = 'lesson.' + t
    ent(t, 'lesson', C, c[3], t === 'lec' ? '📖' : t === 'prac' ? '✍️' : '🎓', 'Занятия', [
      f(p + '.en', c, 0, 'Энергия', 'int', 0, 1000, 'Цена'), f(p + '.gold', c, 1, 'Золото', 'int', 0, 1e7, 'Цена'), f(p + '.xp', c, 2, 'Опыт навыка', 'int', 0, 1e5, 'Награда'),
      LESSON_CD[t] !== undefined ? f(p + '.cd', LESSON_CD, t, 'Перезарядка, ч (на каждый навык)', 'num', 0, 720, 'Перезарядка', { mul: 36e5 }) : null], { order: 1 })
  }
  ent('exam_rules', 'rules', C, 'Правила экзамена и аттестации', '📝', 'Занятия', [
    f('exam.base', Sc, 'examBase', 'Шанс экзамена: базовый, %', 'pct', 0, 100, 'Шанс экзамена'), f('exam.per', Sc, 'examPer', 'Шанс экзамена: + за уровень навыка, %', 'pct', 0, 100, 'Шанс экзамена'),
    f('exam.max', Sc, 'examMax', 'Шанс экзамена: потолок, %', 'pct', 0, 100, 'Шанс экзамена'), f('exam.fail', Sc, 'examFail', 'Опыт навыка при провале', 'int', 0, 1e5, 'Шанс экзамена'),
    f('att.step', Sc, 'attStep', 'Аттестация: каждый N-й уровень навыка', 'int', 1, 100, 'Аттестация'), f('att.gems', Sc, 'attGems', 'Аттестация: алмазы', 'int', 0, 1000, 'Аттестация'),
    f('att.gold', Sc, 'attGold', 'Аттестация: золото за уровень отметки', 'int', 0, 1e5, 'Аттестация')], { order: 2, desc: 'Шанс экзамена = min(потолок, базовый + уровень навыка × за уровень). Аттестация выдаётся один раз за отметку при удачном экзамене.' })
  /* навыки */
  for (const [k, o] of Object.entries(SK)) ent(k, 'skill', C, o.n, o.e, 'Навыки', [f('skill.' + k + '.need', o, 'need', 'Опыта до след. уровня = уровень навыка × это число', 'int', 1, 1e5, 'Рост')], { desc: o.d, order: 1 })
  ent('skill_actions', 'rules', C, 'Опыт навыков за действия', '⚡', 'Навыки', [
    f('act.cast', Sc, 'xpCast', 'Заклинание в бою: опыт', 'int', 0, 1e4, 'Заклинания'), f('act.gather', Sc, 'xpGather', 'Добыча в зоне: опыт травничества', 'int', 0, 1e4, 'Травничество'),
    f('act.harvest', Sc, 'xpHarvest', 'Сбор урожая: опыт, база', 'int', 0, 1e4, 'Травничество'), f('act.harvestLvl', Sc, 'xpHarvestLvl', 'Сбор урожая: + за уровень травы', 'int', 0, 1e4, 'Травничество'),
    f('act.brew', Sc, 'xpBrew', 'Варка (забрать зелье/свиток): опыт, база', 'int', 0, 1e4, 'Варка'), f('act.brewLvl', Sc, 'xpBrewLvl', 'Варка: + за уровень рецепта', 'int', 0, 1e4, 'Варка')], { order: 2 })
  /* прогрессия героя */
  ent('hero', 'rules', C, 'Уровень героя', '⭐', 'Прогрессия', [
    f('hero.xpBase', Sc, 'xpBase', 'Опыт до уровня: база', 'int', 0, 1e6, 'Опыт до следующего уровня = база + уровень × за уровень'), f('hero.xpPer', Sc, 'xpPer', 'Опыт до уровня: за уровень', 'int', 1, 1e6, 'Опыт до следующего уровня = база + уровень × за уровень'),
    f('hero.lvlGems', Sc, 'lvlGems', 'Алмазы за уровень', 'int', 0, 1000, 'Награда за уровень'), f('hero.lvlEnergy', Sc, 'lvlEnergy', 'Энергия за уровень', 'int', 0, 1e4, 'Награда за уровень'),
    f('hero.lvlHeal', Sc, 'lvlHeal', 'Здоровье и мана за уровень, % от максимума', 'pct', 0, 100, 'Награда за уровень'), f('hero.lvlFull', Sc, 'lvlFull', 'Полное восстановление на каждом N-м уровне', 'int', 1, 100, 'Награда за уровень'),
    f('hero.titleStep', Sc, 'titleStep', 'Новый титул каждые N уровней', 'int', 1, 100, 'Титулы')], { order: 1 })
  ent('maxima', 'rules', C, 'Максимумы по уровню', '📊', 'Прогрессия', [
    f('max.enBase', Sc, 'enBase', 'Энергия: на 1 уровне', 'int', 1, 1e5, 'Энергия'), f('max.enPer', Sc, 'enPer', 'Энергия: за уровень героя', 'int', 0, 1e4, 'Энергия'),
    f('max.hpBase', Sc, 'hpBase', 'Здоровье: на 1 уровне', 'int', 1, 1e6, 'Здоровье'), f('max.hpPer', Sc, 'hpPer', 'Здоровье: за уровень героя', 'int', 0, 1e5, 'Здоровье'),
    f('max.mpBase', Sc, 'mpBase', 'Мана: база', 'int', 0, 1e6, 'Мана'), f('max.mpPer', Sc, 'mpPer', 'Мана: за уровень заклинаний', 'int', 0, 1e5, 'Мана')], { order: 2 })
  ent('start', 'rules', C, 'Новый герой', '🧙', 'Прогрессия', [
    f('start.gold', Sc, 'startGold', 'Золото', 'int', 0, 1e8, 'Стартовые значения'), f('start.gems', Sc, 'startGems', 'Алмазы', 'int', 0, 1e5, 'Стартовые значения'), f('start.energy', Sc, 'startEnergy', 'Энергия', 'int', 0, 1e5, 'Стартовые значения'),
    f('start.hp', Sc, 'startHp', 'Здоровье', 'int', 1, 1e6, 'Стартовые значения'), f('start.mp', Sc, 'startMp', 'Мана', 'int', 0, 1e6, 'Стартовые значения'), f('start.plots', Sc, 'startPlots', 'Грядок', 'int', 1, 10, 'Стартовые значения'),
    f('start.moon', Sc, 'startMoon', 'Лунный цветок, шт.', 'int', 0, 999, 'Стартовые значения'), f('start.dew', Sc, 'startDew', 'Роса, шт.', 'int', 0, 999, 'Стартовые значения')], { order: 3, desc: 'Применяется к героям, созданным после правки. Здоровье и мана ограничиваются максимумом.' })
  const bag = f('lim.bag', Sc, 'bag', 'Сумка снаряжения: слотов', 'int', 1, 500, 'Склад и грядки'), step = f('lim.bagStep', Sc, 'bagStep', 'Расширение сумки за алмазы: слотов за покупку', 'int', 1, 100, 'Склад и грядки')
  const pg = f('lim.plotsGold', Sc, 'plotsGold', 'Грядок: максимум за золото', 'int', 1, 20, 'Склад и грядки'), pm = f('lim.plotsMax', Sc, 'plotsMax', 'Грядок: максимум всего (с алмазами)', 'int', 1, 20, 'Склад и грядки')
  pair(pg, pm)
  ent('limits', 'rules', C, 'Сумка и грядки', '🎒', 'Прогрессия', [bag, step, pg, pm], { order: 4 })
  /* регенерация */
  ent('regen', 'rules', C, 'Восстановление', '⏳', 'Регенерация', [
    f('regen.en', REGEN, 'en', 'Энергия: секунд на 1 единицу', 'num', 1, 3600, 'Интервал', { mul: 1000 }), f('regen.hp', REGEN, 'hp', 'Здоровье: секунд на 1 единицу', 'num', 0.1, 3600, 'Интервал', { mul: 1000 }),
    f('regen.mp', REGEN, 'mp', 'Мана: секунд на 1 единицу', 'num', 0.1, 3600, 'Интервал', { mul: 1000 })], { desc: 'Воздух ускоряет восстановление энергии (см. «Факультеты»).' })
  /* факультеты */
  const fp = (id, key, label, max) => f('fac.' + id + '.' + key, FAC[id], key, label, 'pct', 0, max, 'Бонус')
  ent('fire', 'faculty', C, FAC.fire.n, FAC.fire.e, 'Факультеты', [fp('fire', 'xp', 'Прирост опыта заклинаний, %', 500)])
  ent('water', 'faculty', C, FAC.water.n, FAC.water.e, 'Факультеты', [fp('water', 'xp', 'Прирост опыта зельеварения, %', 500)])
  ent('earth', 'faculty', C, FAC.earth.n, FAC.earth.e, 'Факультеты', [fp('earth', 'grow', 'Трава растёт быстрее на, %', 90), fp('earth', 'herbXp', 'Прирост опыта травничества за сбор, %', 500)])
  ent('air', 'faculty', C, FAC.air.n, FAC.air.e, 'Факультеты', [fp('air', 'regen', 'Энергия восстанавливается быстрее на, %', 90)])
  /* бонусы и награды */
  ent('daily', 'rules', C, 'Ежедневный бонус', '🎁', 'Бонусы и награды', [
    f('daily.gold', Sc, 'dailyGold', 'Золото: база', 'int', 0, 1e7, 'Награда'), f('daily.streak', Sc, 'dailyStreak', 'Золото: + за каждый день серии', 'int', 0, 1e6, 'Награда'), f('daily.gems', Sc, 'dailyGems', 'Алмазы', 'int', 0, 1000, 'Награда')], { order: 1, desc: 'Энергия восстанавливается полностью.' })
  ent('gemtrade', 'rules', C, 'Энергия и обмен алмазов', '💎', 'Бонусы и награды', [
    f('energy.gems', Sc, 'energyGems', 'Энергия за алмазы: цена, 💎', 'int', 0, 1000, 'Покупка энергии'), f('energy.amt', Sc, 'energyAmt', 'Энергия за алмазы: сколько даёт', 'int', 0, 1e5, 'Покупка энергии'),
    f('energy.day', DAY_LIM, 'buyEnergy', 'Энергия за алмазы: покупок в сутки', 'int', 0, 100, 'Покупка энергии'),
    f('gem.rate', Sc, 'gemRate', 'Курс: золота за 1 алмаз', 'int', 0, 1e6, 'Обмен алмазов'), f('gem.day', DAY_LIM, 'gemsToGold', 'Обмен: алмазов в сутки', 'int', 0, 1000, 'Обмен алмазов')], { order: 2 })
  const eMin = f('ord.expMin', Sc, 'ordExpMin', 'Срок заказа: от, минут', 'int', 1, 10000, 'Срок'), eMax = f('ord.expMax', Sc, 'ordExpMax', 'Срок заказа: до, минут', 'int', 1, 10000, 'Срок'); pair(eMin, eMax)
  ent('orders', 'rules', C, 'Заказы NPC', '📜', 'Бонусы и награды', [
    f('ord.count', Sc, 'ordCount', 'Заказов одновременно', 'int', 1, 20, 'Количество'), f('ord.qty', Sc, 'ordQtyMax', 'Предметов в заказе: максимум (от 1)', 'int', 1, 50, 'Количество'),
    f('ord.lvl', Sc, 'ordLvlAhead', 'Рецепты выше навыка на N уровней', 'int', 0, 50, 'Количество'),
    f('ord.payMin', Sc, 'ordPayMin', 'Цена: минимум, × рыночной стоимости', 'num', 0, 100, 'Награда'), f('ord.paySpread', Sc, 'ordPaySpread', 'Цена: случайная добавка до, ×', 'num', 0, 100, 'Награда'),
    f('ord.xpBase', Sc, 'ordXpBase', 'Опыт героя: база', 'int', 0, 1e5, 'Награда'), f('ord.xpQty', Sc, 'ordXpQty', 'Опыт героя: за предмет', 'int', 0, 1e5, 'Награда'), f('ord.rep', Sc, 'ordRep', 'Репутация за заказ', 'int', 0, 100, 'Награда'),
    eMin, eMax, f('ord.reroll', Sc, 'rerollGems', 'Смена заказов: цена, 💎', 'int', 0, 1000, 'Смена')], { order: 3 })
  for (const st of STEPS) { st.reward ||= {}; for (const k of ['gold', 'gems']) if (st.reward[k] === undefined) st.reward[k] = 0 }
  for (const st of STEPS) ent(st.id, 'step', C, st.title, '📖', 'Бонусы и награды', [
    f('guide.' + st.id + '.gold', st.reward, 'gold', 'Золото', 'int', 0, 1e7, 'Награда'), f('guide.' + st.id + '.gems', st.reward, 'gems', 'Алмазы', 'int', 0, 1000, 'Награда')], { order: 4, desc: st.text })
}
const reg = () => { if (!REG) build(); return REG }

/* ---- проверка ---- */
function checkOne(e, v) {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new TuningError('Нужно число: ' + e.label)
  if (e.t === 'int' && !Number.isInteger(v)) throw new TuningError('Нужно целое число: ' + e.label)
  if (e.t !== 'int' && r2(v) !== v) throw new TuningError('Не более 2 знаков после запятой: ' + e.label)
  if (v < e.min || v > e.max) throw new TuningError(`${e.label}: допустимо от ${e.min} до ${e.max}`)
  return v
}
export function pathOk(path) { return typeof path === 'string' && path.length <= 120 && /^[A-Za-z0-9_.]+$/.test(path) && !path.split('.').some(s => BAD_SEG.has(s)) && reg().has(path) }
const eff = (map, e) => Object.prototype.hasOwnProperty.call(map, e.path) ? map[e.path] : e.def
// changes: [{path, value}] (сброс — отдельной операцией). Возвращает новую карту переопределений, не применяя её. Бросает TuningError.
export function checkChanges(cur, changes) {
  const R = reg(), next = { ...cur }
  if (!Array.isArray(changes) || !changes.length || changes.length > 200) throw new TuningError('Нет изменений')
  for (const c of changes) {
    if (!c || typeof c !== 'object' || !pathOk(c.path)) throw new TuningError('Неизвестный параметр: ' + String(c && c.path).slice(0, 60))
    const e = R.get(c.path)
    const v = checkOne(e, c.value)
    if (v === e.def) delete next[c.path]; else next[c.path] = v
  }
  for (const c of changes) {
    const e = R.get(c.path)
    if (e.rel) { const lo = R.get(e.rel.lo), hi = R.get(e.rel.hi); if (eff(next, lo) > eff(next, hi)) throw new TuningError(`«${lo.label}» не может быть больше «${hi.label}»`) }
  }
  return next
}
// безопасная карта из БД/сети: неверные записи отбрасываются
export function cleanMap(m) {
  const out = {}, R = reg()
  if (!m || typeof m !== 'object') return out
  for (const k of Object.keys(m)) { if (!pathOk(k)) continue; try { const v = checkOne(R.get(k), m[k]); if (v !== R.get(k).def) out[k] = v } catch { /* пропуск */ } }
  return out
}

/* ---- применение ---- */
// map: {path: значение в единицах API}. Всё, чего нет в map, возвращается к значению по умолчанию.
export function applyTuning(map) {
  const R = reg(), m = cleanMap(map)
  for (const [k, v] of [...applied]) if (!(k in m)) { const e = R.get(k); e.obj[e.key] = e.raw; applied.delete(k) }
  for (const [k, v] of Object.entries(m)) { const e = R.get(k); e.obj[e.key] = e.t === 'pct' ? v / 100 : e.mul ? Math.round(v * e.mul) : v; applied.set(k, v) }
  return currentTuning()
}
export const resetTuning = () => applyTuning({})
export const currentTuning = () => Object.fromEntries(applied)
export function tuningVersion(map) {
  const ks = Object.keys(map).sort(); if (!ks.length) return ''
  let h = 2166136261; for (const ch of ks.map(k => k + '=' + map[k]).join(';')) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0 }
  return h.toString(36) + ks.length
}
export const paramInfo = path => { const e = reg().get(path); return e ? { path, label: e.label, def: e.def, t: e.t, min: e.min, max: e.max } : null }

/* ---- каталог для админки ---- */
const fv = (e, map) => ({ path: e.path, label: e.label, t: e.t, g: e.g || '', min: e.min, max: e.max, def: e.def, cur: eff(map, e), changed: Object.prototype.hasOwnProperty.call(map, e.path) })
export function buildCatalog(map = currentTuning(), cat) {
  reg()
  const F = e => e && fv(e, map), D = list => list.map(d => ({ item: d.item, chance: F(d.chance), min: F(d.min), max: F(d.max) }))
  const entities = ENT.filter(x => !cat || x.cat === cat).map(x => {
    const o = { id: x.id, kind: x.kind, cat: x.cat, name: x.name, e: x.e, group: x.group, fields: x.fields.map(F) }
    for (const k of ['sub', 'zone', 'desc', 'title', 'rarity', 'rarityName', 'slot', 'origin', 'order']) if (x[k] !== undefined) o[k] = x[k]
    if (x.drops) o.drops = D(x.drops).map(d => ({ ...d, ...nameOf(d.item) }))
    if (x.gearDrops) o.gearDrops = x.gearDrops.map(d => ({ item: d.item, chance: F(d.chance), ...nameOf(d.item) }))
    if (x.gather) o.gather = D(x.gather).map(d => ({ ...d, ...nameOf(d.item) }))
    if (x.mons) o.mons = x.mons
    o.changed = o.fields.some(f => f.changed) || (o.drops || []).some(d => d.chance.changed || d.min.changed || d.max.changed) || (o.gearDrops || []).some(d => d.chance.changed) || (o.gather || []).some(d => d.min.changed || d.max.changed)
    return o
  })
  // источники предметов: где падает (монстры, боссы, добыча) — с теми же параметрами
  const byId = {}
  for (const x of ENT) {
    for (const d of x.drops || []) (byId[d.item] ||= []).push({ src: x.kind, id: x.id, name: x.name, e: x.e, zone: x.zone, chance: F(d.chance), min: F(d.min), max: F(d.max) })
    for (const d of x.gearDrops || []) (byId[d.item] ||= []).push({ src: x.kind, id: x.id, name: x.name, e: x.e, zone: x.zone, chance: F(d.chance) })
    for (const d of x.gather || []) (byId[d.item] ||= []).push({ src: 'gather', id: x.id, name: 'Добыча: ' + x.name, e: x.e, zone: x.id, min: F(d.min), max: F(d.max) })
  }
  for (const o of entities) if (o.kind === 'item' || o.kind === 'gear') o.sources = byId[o.id] || []
  return { v: tuningVersion(map), changed: Object.keys(map).length, entities }
}
function nameOf(id) { const x = ENT.find(y => y.id === id && (y.kind === 'item' || y.kind === 'gear')); return x ? { name: x.name, e: x.e } : { name: id, e: '' } }
