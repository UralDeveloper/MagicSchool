// Альманах: справочник «где взять». Всё строится из данных игры (data.js), ничего не дублируем вручную.
import { HERBS, MATS, RECIPES, EQUIP, ZONES, GEAR_DROPS, ARENA_SHOP, ARENA, SLOTS, RARITY, GEM_SHOP, CLICKER_SHOP } from './data.js'

export const CATS = [['herb', 'Травы', 'herb'], ['mat', 'Материалы', 'inventory'], ['brew', 'Зелья и свитки', 'potions'], ['gear', 'Снаряжение', 'smithing']]

const pct = p => Math.round(p * 100) + '%'
const rng = (a, b) => a === b ? a : a + '–' + b
const lvlLock = (S, need) => S.lvl >= need ? null : 'откроется на ' + need + ' уровне'

export function entries(cat) {
  if (cat === 'herb') return Object.entries(HERBS).map(([id, v]) => ({ id, cat, n: v.n, e: v.e, gi: id }))
  if (cat === 'mat') return Object.entries(MATS).map(([id, v]) => ({ id, cat, n: v.n, e: v.e, gi: id }))
  if (cat === 'brew') return Object.entries(RECIPES).map(([id, v]) => ({ id, cat, n: v.n, e: v.e, gi: id }))
  return Object.entries(EQUIP).map(([id, v]) => ({ id, cat, n: v.n, e: v.e, gi: 'gear-' + id, sub: SLOTS[v.slot].n + ' · ' + RARITY[v.rarity].n, color: RARITY[v.rarity].c, lvl: v.lvl })).sort((a, b) => a.lvl - b.lvl)
}

export function have(g, e) {
  if (e.cat !== 'gear') return g.have(e.id)
  const S = g.S
  return S.gear.filter(x => x.id === e.id).length + Object.values(S.equip).filter(x => x && x.id === e.id).length
}

// откуда падает предмет: по зонам -> монстры
function dropRows(S, id) {
  const rows = []
  for (const [zk, z] of Object.entries(ZONES)) {
    const parts = []
    for (const m of z.mons) {
      const l = m.loot.find(x => x[0] === id)
      if (l) parts.push(m.n + ' ' + pct(l[1]) + (l[2] ? ' (×' + rng(l[2], l[3]) + ')' : ''))
    }
    if (parts.length) rows.push({ ic: 'ui-attack', fb: '⚔️', text: 'Падает с монстров — ' + z.n + ': ' + parts.join(', '), lock: lvlLock(S, z.lvl), t: { tab: 'hunt', subs: { hunt: 'hunt' }, sel: 'hunt:' + zk, fb: 'zone:' + zk, text: 'охота в зоне «' + z.n + '»' } })
  }
  return rows
}
function gatherRows(S, id) {
  const rows = []
  for (const [zk, z] of Object.entries(ZONES)) {
    const r = z.gather.find(x => x[0] === id)
    if (r) rows.push({ ic: 'ui-gather', fb: '⛏️', text: 'Собирается: Охота → ' + z.n + ' → Добыча (×' + rng(r[1], r[2]) + ')', lock: lvlLock(S, z.lvl), t: { tab: 'hunt', subs: { hunt: 'hunt' }, sel: 'gather:' + zk, fb: 'zone:' + zk, text: 'добыча в зоне «' + z.n + '»' } })
  }
  return rows
}
function gearDropRows(S, id) {
  const rows = []
  for (const [zk, z] of Object.entries(ZONES)) {
    const parts = []
    for (const m of z.mons) { const d = (GEAR_DROPS[m.id] || []).find(x => x[0] === id); if (d) parts.push(m.n + ' ' + pct(d[1])) }
    if (parts.length) rows.push({ ic: 'ui-attack', fb: '⚔️', text: 'Редко падает с монстров — ' + z.n + ': ' + parts.join(', '), lock: lvlLock(S, z.lvl), t: { tab: 'hunt', subs: { hunt: 'hunt' }, sel: 'hunt:' + zk, fb: 'zone:' + zk, text: 'охота в зоне «' + z.n + '»' } })
  }
  return rows
}
const arenaShopT = (sel, text) => ({ tab: 'hunt', subs: { hunt: 'arena', arena: 'shop' }, sel, fb: 'arena', text })
function arenaItemRows(S, id) {
  return Object.entries(ARENA_SHOP).filter(([, o]) => o.item === id).map(([k, o]) => ({ ic: 'ui-token', fb: '🪙', text: 'Магазин арены: ×' + o.qty + ' за ' + o.tok + ' жетонов', lock: lvlLock(S, ARENA.lvl), t: arenaShopT('arenashop:' + k, 'купить в магазине арены «' + (HERBS[id] || MATS[id] || RECIPES[id]).n + '»') }))
}
const gemRows = id => Object.entries(GEM_SHOP).filter(([, o]) => o.g.items && o.g.items[id]).map(([k, o]) => ({ ic: 'diamond', fb: '💎', text: 'Магазин алмазов: ×' + o.g.items[id] + ' за ' + o.cost + ' алмазов', lock: null, t: { tab: 'market', subs: { market: 'gems' }, sel: 'gem:' + k, text: 'купить «' + o.n + '»' } }))
const clickerRows = id => Object.entries(CLICKER_SHOP).filter(([, o]) => o.g.items && o.g.items[id]).map(([k, o]) => ({ ic: 'crystal', fb: '🔮', text: 'Магазин кликера (бывает не каждую неделю): ×' + o.g.items[id] + ' за ' + o.sh + ' осколков', lock: null, t: { tab: 'clicker', sel: 'crystal', text: 'тапайте и смотрите магазин недели' } }))
const auction = name => ({ ic: 'ui-auction', fb: '🔨', text: 'Покупается на аукционе у других игроков', lock: null, t: { tab: 'market', subs: { market: 'auc' }, sel: 'auction', text: 'ищите «' + name + '» среди торгов' } })

export function sources(g, e) {
  const S = g.S, id = e.id, rows = []
  if (e.cat === 'herb') {
    const h = HERBS[id]
    rows.push({ ic: 'herb', fb: '🌱', text: 'Растёт в саду: семена ' + h.seed + ' зол., созревает ' + h.grow + ' с', lock: S.sk.herb.l >= h.lvl ? null : 'откроется при травничестве ' + h.lvl, t: { tab: 'craft', subs: { craft: 'garden' }, sel: 'plant:' + id, fb: 'garden', text: 'посадить «' + h.n + '»' } })
    rows.push(...dropRows(S, id), ...gatherRows(S, id))
    rows.push({ ic: 'market', fb: '🛒', text: 'Покупается на рынке (~' + Math.round(g.price(id) * 1.35) + ' зол.)', lock: null, t: { tab: 'market', subs: { market: 'shop' }, sel: 'buyherb:' + id, text: 'купить «' + h.n + '»' } })
    rows.push(auction(h.n))
  } else if (e.cat === 'mat') {
    rows.push(...dropRows(S, id), ...gatherRows(S, id), ...arenaItemRows(S, id), ...gemRows(id), ...clickerRows(id), auction(MATS[id].n))
  } else if (e.cat === 'brew') {
    const r = RECIPES[id]
    rows.push({ ic: r.skill === 'spell' ? 'book' : 'potions', fb: '🧪', text: 'Создаётся в Ремесле → Лаборатория (' + (r.skill === 'spell' ? 'заклинания' : 'зельеварение') + ' ' + r.lvl + ')', lock: S.sk[r.skill].l >= r.lvl ? null : 'откроется при навыке ' + r.lvl, t: { tab: 'craft', subs: { craft: 'lab' }, sel: 'recipe:' + id, text: 'создать «' + r.n + '»' } })
    rows.push(...arenaItemRows(S, id), ...gemRows(id), ...clickerRows(id), auction(r.n))
  } else {
    const it = EQUIP[id]
    if (it.clicker) rows.push({ ic: 'crystal', fb: '🔮', text: 'Магазин кликера «Кристалл»: ' + Object.values(CLICKER_SHOP).find(o => o.g.gear === id).sh + ' осколков (в наборе недели не каждую неделю)', lock: null, t: { tab: 'clicker', sel: 'crystal', text: 'тапайте и смотрите магазин недели' } })
    else if (it.arena) rows.push({ ic: 'ui-token', fb: '🪙', text: 'Магазин арены: ' + it.tok + ' жетонов', lock: lvlLock(S, ARENA.lvl), t: arenaShopT('arenashop:' + id, 'купить «' + it.n + '»') })
    else rows.push({ ic: 'smithing', fb: '🔨', text: 'Создаётся в Ремесле → Снаряжение (ур. ' + it.lvl + ', ' + it.gold + ' зол.)', lock: lvlLock(S, it.lvl), t: { tab: 'craft', subs: { craft: 'gear' }, sel: 'craftgear:' + id, text: 'создать «' + it.n + '»' } })
    rows.push(...gearDropRows(S, id))
  }
  return rows
}

// где применяется (для трав и материалов)
export function uses(e) {
  const out = []
  if (e.cat === 'herb' || e.cat === 'mat') {
    for (const r of Object.values(RECIPES)) if (r.ing[e.id]) out.push(r.n)
    for (const it of Object.values(EQUIP)) if (!it.arena && !it.clicker && it.mat[e.id]) out.push(it.n)
  } else if (e.cat === 'gear' || e.cat === 'brew') {
    const src = e.cat === 'gear' ? EQUIP[e.id].mat : RECIPES[e.id].ing
    if (e.cat === 'gear' && (EQUIP[e.id].arena || EQUIP[e.id].clicker)) return ''
    return 'Нужно: ' + Object.entries(src).map(([i, n]) => ((HERBS[i] || MATS[i]).n) + ' ×' + n).join(', ')
  }
  return out.length ? 'Нужно для: ' + out.slice(0, 8).join(', ') + (out.length > 8 ? ' и ещё ' + (out.length - 8) : '') : ''
}
