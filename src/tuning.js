// Настройки баланса: переопределения параметров данных игры (src/data.js) на лету. Общий модуль (сервер и клиент), без зависимостей от сервера.
// Правки задаются путями вида 'monsters.wolf.hp' и применяются мутацией объектов data.js; значения по умолчанию снимаются один раз
// при первом обращении (до любых правок), поэтому параметр или всё можно сбросить. Шансы в API/настройках — в процентах (0–100),
// в коде данных остаются долями (0.7). Пустые настройки = баланс идентичен коду.
import { HERBS, MATS, RECIPES, SPELLS, ZONES, EQUIP, GEAR_DROPS, BOSSES, GEM_SHOP, CLICKER_SHOP, ARENA_SHOP, STAT, RARITY, SLOTS } from './data.js'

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
    const raw = obj[key], def = t === 'pct' ? r2(raw * 100) : raw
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
  const rng = (base, arr, l1, l2, min, max, g) => { const a = field(base + '.0', arr, 0, l1, 'int', min, max, { g }), b = field(base + '.1', arr, 1, l2, 'int', min, max, { g }); pair(a, b); return [a, b] }

  /* ---- зоны и монстры ---- */
  for (const [zk, Z] of Object.entries(ZONES)) {
    const gather = (Z.gather || []).map(row => {
      const a = field(`zones.${zk}.gather.${row[0]}.min`, row, 1, 'Мин.', 'int', 1, 9999), b = field(`zones.${zk}.gather.${row[0]}.max`, row, 2, 'Макс.', 'int', 1, 9999); pair(a, b)
      return { item: row[0], min: a, max: b }
    })
    ent(zk, 'zone', 'monsters', Z.n, Z.e, 'Зоны', [field(`zones.${zk}.lvl`, Z, 'lvl', 'Мин. уровень', 'int', 1, 200)], { desc: Z.d, gather, mons: Z.mons.map(m => m.id) })
    for (const m of Z.mons) {
      const p = 'monsters.' + m.id
      const fl = [field(p + '.hp', m, 'hp', 'Здоровье', 'int', 1, 1e7, { g: 'Бой' }), ...rng(p + '.atk', m.atk, 'Урон от', 'Урон до', 0, 1e6, 'Бой'), field(p + '.xp', m, 'xp', 'Опыт', 'int', 0, 1e7, { g: 'Награда' }), ...rng(p + '.gold', m.gold, 'Золото от', 'Золото до', 0, 1e7, 'Награда')]
      ent(m.id, 'monster', 'monsters', m.n, m.e, Z.n, fl, { zone: zk, drops: lootRows(p + '.loot', m.loot), gearDrops: gearRows(p + '.gear', GEAR_DROPS[m.id]) })
    }
  }
  /* ---- боссы ---- */
  const MECH = { every: ['Каждые N ходов', 'int', 1, 50], mult: ['Множитель', 'num', 1, 20], pct: ['Процент', 'num', 0, 100], v: ['Величина', 'int', 1, 1e6], below: ['Порог здоровья, %', 'num', 1, 100] }
  for (const [id, B] of Object.entries(BOSSES)) {
    const p = 'bosses.' + id
    const fl = [field(p + '.hp', B, 'hp', 'Здоровье', 'int', 1, 1e7, { g: 'Бой' }), ...rng(p + '.atk', B.atk, 'Урон от', 'Урон до', 0, 1e6, 'Бой'), field(p + '.xp', B, 'xp', 'Опыт', 'int', 0, 1e7, { g: 'Награда' }),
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
    const sub = kind === 'recipe' ? (it.skill === 'spell' ? 'scroll' : 'potion') : kind
    ent(id, 'item', 'items', it.n, it.e, grp || (sub === 'scroll' ? 'Свитки' : 'Зелья'), fl, { sub })
  }
  /* ---- снаряжение ---- */
  for (const [id, it] of Object.entries(EQUIP)) {
    const p = 'equip.' + id
    const fl = [field(p + '.lvl', it, 'lvl', 'Мин. уровень', 'int', 1, 200, { g: 'Доступ' }), field(p + '.gold', it, 'gold', 'Золото на крафт', 'int', 0, 1e8, { g: 'Экономика' }), field(p + '.tok', it, 'tok', 'Цена, жетоны арены', 'int', 0, 1e6, { g: 'Экономика' })]
    for (const k of Object.keys(it.st)) fl.push(field(`${p}.st.${k}`, it.st, k, (STAT[k] ? STAT[k].n : k) + (STAT[k] && STAT[k].s ? ', %' : ''), 'int', 1, 1e4, { g: 'Статы' }))
    for (const k of Object.keys(it.mat)) fl.push(field(`${p}.mat.${k}`, it.mat, k, 'Материал: ' + ((MATS[k] || {}).n || k), 'int', 1, 999, { g: 'Крафт' }))
    const origin = it.boss ? 'Боссы' : it.arena ? 'Арена' : it.clicker ? 'Кристалл' : 'Крафт и дроп'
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
  REG = reg; ENT = ents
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
  for (const [k, v] of Object.entries(m)) { const e = R.get(k); e.obj[e.key] = e.t === 'pct' ? v / 100 : v; applied.set(k, v) }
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
    for (const k of ['sub', 'zone', 'desc', 'title', 'rarity', 'rarityName', 'slot', 'origin']) if (x[k] !== undefined) o[k] = x[k]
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
