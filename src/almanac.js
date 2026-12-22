// Альманах: справочник «где взять». Всё строится из данных игры (data.js), ничего не дублируем вручную.
import { WZONE, WBOSS, WINTER, WSHOP, HERBS, MATS, RECIPES, EQUIP, ZONES, GEAR_DROPS, ARENA_SHOP, ARENA, SLOTS, RARITY, GEM_SHOP, CLICKER_SHOP, ITEMS, BOSSES, BOSS_LVL, BOSS_IDS, TW, TOWER_SHOP, petAbText, PETS, PT, PT_DROP, PET_SHOP, PET_STAT, QR, QUAL, PROF, PF } from './data.js'
import { elText } from './elements.js'
import { EVENTS, ZPOOL, ENC } from './encounters.js'
import { RAID, RAID_BOSSES, RAID_IDS } from './raid.js'

export const CATS = [['herb', 'Травы', 'herb'], ['mat', 'Материалы', 'inventory'], ['brew', 'Зелья и свитки', 'potions'], ['gear', 'Снаряжение', 'smithing'], ['pet', 'Питомцы', 'gift'], ['enc', 'События охоты', 'trophy']]

const pct = p => Math.round(p * 100) + '%'
const rng = (a, b) => a === b ? a : a + '–' + b
const lvlLock = (S, need) => S.lvl >= need ? null : 'откроется на ' + need + ' уровне'

export function entries(cat) {
  if (cat === 'herb') return Object.entries(HERBS).map(([id, v]) => ({ id, cat, n: v.n, e: v.e, gi: id }))
  if (cat === 'mat') return Object.entries(MATS).map(([id, v]) => ({ id, cat, n: v.n, e: v.e, gi: id }))
  if (cat === 'brew') return Object.entries(RECIPES).map(([id, v]) => ({ id, cat, n: v.n, e: v.e, gi: id }))
  if (cat === 'enc') return Object.entries(EVENTS).map(([id, v]) => ({ id, cat, n: v.n, e: v.e, gi: 'enc-' + id, sub: Object.keys(ZONES).filter(z => ZPOOL[z][id] > 0).map(z => ZONES[z].n).join(', ') }))
  if (cat === 'pet') return [...[0, 1, 2, 3, 4].map(r => ({ id: 'egg_' + r, cat, n: 'Яйцо: ' + QUAL[r].n.toLowerCase(), e: '🥚', gi: 'pet-egg', color: QUAL[r].c, sub: 'вылупление ' + PT.hatchH[r] + ' ч' })), ...Object.entries(PETS).map(([id, v]) => ({ id, cat, n: v.n, e: v.e, gi: 'pet-' + id, color: QUAL[v.r].c, sub: QUAL[v.r].n + ' · ' + v.el })).sort((a, b) => PETS[a.id].r - PETS[b.id].r)]
  return Object.entries(EQUIP).map(([id, v]) => ({ id, cat, n: v.n, e: v.e, gi: 'gear-' + id, sub: SLOTS[v.slot].n + ' · ' + RARITY[v.rarity].n, color: RARITY[v.rarity].c, lvl: v.lvl })).sort((a, b) => a.lvl - b.lvl)
}

export function have(g, e) {
  if (e.cat === 'enc') return (g.S.enc && g.S.enc.seen && g.S.enc.seen[e.id]) || 0
  if (e.cat === 'pet') { const P = g.S.pets || { own: [], eggs: [] }; return e.id.startsWith('egg_') ? P.eggs.filter(x => x.r === Number(e.id[4])).length : P.own.filter(x => x.s === e.id).length }
  if (e.cat !== 'gear') return g.have(e.id)
  const S = g.S
  return S.gear.filter(x => x.id === e.id).length + Object.values(S.equip).filter(x => x && x.id === e.id).length
}

// общие расчёты дропа: используются и Альманахом, и карточками зон/боссов в «Охоте»
export const fmtPct = pct
export const fmtRng = rng
// loot монстра/босса -> [{id, n, e, p (доля), pct, range}]
export const lootList = loot => (loot || []).map(([id, p, a, b]) => ({ id, n: ITEMS[id].n, e: ITEMS[id].e, p, pct: pct(p), range: rng(a, b) }))
// шанс снаряжения -> [{id, n, e, p, pct, color}]
export const gearList = gd => (gd || []).filter(([id]) => EQUIP[id]).map(([id, p]) => ({ id, n: EQUIP[id].n, e: EQUIP[id].e, p, pct: pct(p), color: RARITY[EQUIP[id].rarity].c, rarity: RARITY[EQUIP[id].rarity].n }))
// сводка зоны: описание, монстры с дропом, добыча
export function zoneInfo(zk) {
  const z = ZONES[zk]
  return { d: z.d || '', lvl: z.lvl, mons: z.mons.map(m => ({ id: m.id, n: m.n, e: m.e, el: m.el, hp: m.hp, atk: rng(m.atk[0], m.atk[1]), gold: rng(m.gold[0], m.gold[1]), xp: m.xp, loot: lootList(m.loot), gear: gearList(GEAR_DROPS[m.id]) })), gather: z.gather.map(([id, a, b]) => ({ id, n: ITEMS[id].n, e: ITEMS[id].e, range: rng(a, b) })) }
}
// боссы: где падает предмет
function bossRows(S, id, gear) {
  const rows = [], parts = []
  for (const bid of BOSS_IDS) {
    const b = BOSSES[bid], l = gear ? b.gear.find(x => x[0] === id) : b.loot.find(x => x[0] === id)
    if (l) parts.push(b.n + ' ' + pct(l[1]) + (!gear ? ' (×' + rng(l[2], l[3]) + ')' : ''))
  }
  if (parts.length) rows.push({ ic: 'ui-boss', fb: '👹', text: 'Босс (раз в 4 часа, один бой на окно): ' + parts.join(', '), lock: lvlLock(S, BOSS_LVL), t: { tab: 'hunt', subs: { hunt: 'hunt' }, sel: 'boss', text: 'босс сейчас в списке вкладки «Охота»' } })
  return rows
}

// откуда падает предмет: по зонам -> монстры
function dropRows(S, id) {
  const rows = []
  for (const [zk, z] of Object.entries(ZONES)) {
    const parts = []
    for (const m of z.mons) {
      const l = lootList(m.loot.filter(x => x[0] === id))[0]
      if (l) parts.push(m.n + (elText(m) ? ' [' + elText(m) + ']' : '') + ' ' + l.pct + ' (×' + l.range + ')')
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
    for (const m of z.mons) { const d = gearList(GEAR_DROPS[m.id]).find(x => x.id === id); if (d) parts.push(m.n + ' ' + d.pct) }
    if (parts.length) rows.push({ ic: 'ui-attack', fb: '⚔️', text: 'Редко падает с монстров — ' + z.n + ': ' + parts.join(', '), lock: lvlLock(S, z.lvl), t: { tab: 'hunt', subs: { hunt: 'hunt' }, sel: 'hunt:' + zk, fb: 'zone:' + zk, text: 'охота в зоне «' + z.n + '»' } })
  }
  return rows
}
// зимнее событие: монстры двора, Король Вечной Зимы и магазин события (вкладка «Событие» открывается с главного экрана)
const winterT = (subs, sel, text) => ({ tab: 'event', subs: { event: subs }, sel, text })
function winterRows(S, id) {
  const rows = [], lock = lvlLock(S, WINTER.lvl), parts = []
  for (const m of WZONE.mons) { const l = lootList(m.loot.filter(x => x[0] === id))[0]; if (l) parts.push(m.n + ' ' + l.pct) }
  if (parts.length) rows.push({ ic: 'ui-attack', fb: '❄️', text: 'Событие, Заснеженный двор: ' + parts.join(', '), lock, t: winterT('fight', 'winter-zone', 'охота во дворе события') })
  const b = lootList(WBOSS.loot.filter(x => x[0] === id))[0], bg = gearList(WBOSS.gear).find(x => x.id === id)
  if (b || bg) rows.push({ ic: 'ui-boss', fb: '👑', text: 'Событие, Король Вечной Зимы: ' + (b ? b.pct : bg.pct), lock: lvlLock(S, WINTER.bossLvl), t: winterT('fight', 'winter-boss', 'босс события') })
  for (const [k, o] of Object.entries(WSHOP)) if (o.g && o.g.items && o.g.items[id]) rows.push({ ic: 'ev-snowflake', fb: '❄️', text: 'Магазин события: ×' + o.g.items[id] + ' за ' + o.cost + ' снежинок', lock, t: winterT('shop', 'wshop:' + k, 'купить в магазине события') })
  return rows
}
const arenaShopT = (sel, text) => ({ tab: 'hunt', subs: { hunt: 'arena', arena: 'shop' }, sel, fb: 'arena', text })
function arenaItemRows(S, id) {
  return Object.entries(ARENA_SHOP).filter(([, o]) => o.item === id).map(([k, o]) => ({ ic: 'ui-token', fb: '🪙', text: 'Магазин арены: ×' + o.qty + ' за ' + o.tok + ' жетонов', lock: lvlLock(S, ARENA.lvl), t: arenaShopT('arenashop:' + k, 'купить в магазине арены «' + (HERBS[id] || MATS[id] || RECIPES[id]).n + '»') }))
}
const towerShopT = (sel, text) => ({ tab: 'hunt', subs: { hunt: 'tower', tower: 'shop' }, sel, fb: 'tower', text })
const towerItemRows = (S, id) => Object.entries(TOWER_SHOP).filter(([, o]) => o.item === id).map(([k, o]) => ({ ic: 'ui-attack', fb: '🗼', text: 'Магазин башни: ×' + o.qty + ' за ' + o.tc + ' монет башни', lock: lvlLock(S, TW.lvl), t: towerShopT('tower:' + k, 'купить в магазине башни «' + (HERBS[id] || MATS[id] || RECIPES[id]).n + '»') }))
const gemRows = id => Object.entries(GEM_SHOP).filter(([, o]) => o.g.items && o.g.items[id]).map(([k, o]) => ({ ic: 'diamond', fb: '💎', text: 'Магазин алмазов: ×' + o.g.items[id] + ' за ' + o.cost + ' алмазов', lock: null, t: { tab: 'market', subs: { market: 'gems' }, sel: 'gem:' + k, text: 'купить «' + o.n + '»' } }))
const clickerRows = id => Object.entries(CLICKER_SHOP).filter(([, o]) => o.g.items && o.g.items[id]).map(([k, o]) => ({ ic: 'crystal', fb: '🔮', text: 'Магазин кликера (бывает не каждую неделю): ×' + o.g.items[id] + ' за ' + o.sh + ' осколков', lock: null, t: { tab: 'clicker', sel: 'crystal', text: 'тапайте и смотрите магазин недели' } }))
const auction = name => ({ ic: 'ui-auction', fb: '🔨', text: 'Покупается на аукционе у других игроков', lock: null, t: { tab: 'market', subs: { market: 'auc' }, sel: 'auction', text: 'ищите «' + name + '» среди торгов' } })

// шансы редкости экземпляра по источнику (в процентах)
const SRC_N = { craft: 'Крафт (растёт с мастерством)', drop: 'Дроп с монстров', boss: 'Босс', arena: 'Магазин арены', tower: 'Магазин башни', clicker: 'Магазин кликера' }
export function rarityNote(src) {
  const w = QR.w[src] || QR.w.drop, t = w.reduce((a, b) => a + b, 0) || 1
  return 'Редкость (' + SRC_N[src] + '): ' + w.map((x, i) => x > 0 ? QUAL[i].n.toLowerCase() + ' ' + (Math.round(x / t * 1000) / 10) + '%' : '').filter(Boolean).join(', ')
}
// профессии: где создаётся компонент или снаряжение с требованием профессии
const profLock = (S, pid, pl) => S.lvl < PF.lvl ? 'откроется на ' + PF.lvl + ' уровне' : (S.prof && S.prof.p[pid] ? S.prof.p[pid].l : 1) >= pl ? null : 'нужна профессия «' + PROF[pid].n + '» ' + pl + ' ур.'
const profCompRows = (S, id) => { const c = MATS[id].pc; return c ? [{ ic: PROF[c.prof].gi, fb: PROF[c.prof].e, text: 'Создаётся: Ремесло → Профессии → ' + PROF[c.prof].n + ' (ур. ' + c.pl + '), ' + c.gold + ' зол. + ' + Object.entries(c.ing).map(([i, n]) => ITEMS[i].n + ' ×' + n).join(', '), lock: profLock(S, c.prof, c.pl), t: { tab: 'craft', subs: { craft: 'prof' }, sel: 'profcomp:' + id, fb: 'prof', text: 'создать «' + MATS[id].n + '»' } }] : [] }
const petT = (sel, text, sub) => ({ tab: 'me', subs: { me: 'pets', pets: sub }, sel, fb: 'pets', text })
const petLock = S => S.lvl >= PT.lvl ? null : 'откроется на ' + PT.lvl + ' уровне'
const eggRows = (S, r) => {
  const rows = [], wt = w => { const t = w.reduce((a, b) => a + b, 0) || 1; return Math.round(w[r] / t * 100) }
  for (const [k, txt, t] of [['hunt', 'Охота: победа над обычным монстром', { tab: 'hunt', subs: { hunt: 'hunt' }, sel: 'hunt:' + Object.keys(ZONES)[0], fb: 'hunt', text: 'любая охота' }], ['boss', 'Босс: победа', { tab: 'hunt', subs: { hunt: 'hunt' }, sel: 'boss', text: 'босс в списке вкладки «Охота»' }], ['tower', 'Башня: победа над боссом этажа', { tab: 'hunt', subs: { hunt: 'tower' }, sel: 'tower', fb: 'tower', text: 'босс башни каждые 10 этажей' }], ['event', 'Событие: победа над боссом события', { tab: 'home', sel: 'winter-event', fb: 'home', text: 'зимнее событие' }]])
    if (PT_DROP[k].w[r] > 0) rows.push({ ic: 'ui-attack', fb: '⚔️', text: txt + ' — шанс яйца ' + Math.round(PT_DROP[k].ch * 1000) / 10 + '%, этой редкости ' + wt(PT_DROP[k].w) + '%', lock: petLock(S), t })
  for (const [id, o] of Object.entries(PET_SHOP)) if (o.r === r) rows.push({ ic: o.gems ? 'diamond' : 'ui-attack', fb: o.gems ? '💎' : '🗼', text: 'Магазин яиц: ' + (o.gems ? o.gems + ' алмазов' : o.tc + ' монет башни') + ' (до ' + PT.shopDay + ' в сутки)', lock: petLock(S), t: petT('pets:' + id, 'купить яйцо', 'shop') })
  rows.push({ ic: 'gift', fb: '💞', text: 'Скрещивание двух питомцев (' + PT.breedLvl + '+ уровня) — яйцо этой же или выше редкости', lock: petLock(S), t: petT('pets:breed', 'скрещивание', 'breed') })
  return rows
}
export function sources(g, e) {
  const S = g.S, id = e.id, rows = []
  if (e.cat === 'enc') {
    for (const [zk, z] of Object.entries(ZONES)) if (ZPOOL[zk][id] > 0) rows.push({ ic: 'ui-attack', fb: '⚔️', text: 'Может случиться при охоте — ' + z.n + (ZPOOL[zk][id] >= 10 ? ' (часто)' : ZPOOL[zk][id] <= 4 ? ' (редко)' : ''), lock: lvlLock(S, Math.max(z.lvl, ENC.lvl)), t: { tab: 'hunt', subs: { hunt: 'hunt' }, sel: 'hunt:' + zk, fb: 'zone:' + zk, text: 'охота в зоне «' + z.n + '»' } })
    return rows
  }
  if (e.cat === 'pet') {
    if (id.startsWith('egg_')) return eggRows(S, Number(id[4]))
    const sp = PETS[id]; rows.push({ ic: 'gift', fb: '🥚', text: 'Вылупляется из яйца: ' + QUAL[sp.r].n.toLowerCase() + ' яйцо, стихия «' + sp.el + '» (яйцо от скрещивания наследует стихию родителя)', lock: petLock(S), t: petT('pets', 'питомцы и инкубатор', 'inc') })
    return rows
  }
  if (e.cat === 'herb') {
    const h = HERBS[id]
    rows.push({ ic: 'herb', fb: '🌱', text: 'Растёт в саду: семена ' + h.seed + ' зол., созревает ' + h.grow + ' с', lock: S.sk.herb.l >= h.lvl ? null : 'откроется при травничестве ' + h.lvl, t: { tab: 'craft', subs: { craft: 'garden' }, sel: 'plant:' + id, fb: 'garden', text: 'посадить «' + h.n + '»' } })
    rows.push(...dropRows(S, id), ...gatherRows(S, id), ...bossRows(S, id))
    rows.push({ ic: 'market', fb: '🛒', text: 'Покупается на рынке (~' + Math.round(g.price(id) * 1.35) + ' зол.)', lock: null, t: { tab: 'market', subs: { market: 'shop' }, sel: 'buyherb:' + id, text: 'купить «' + h.n + '»' } })
    rows.push(auction(h.n))
  } else if (e.cat === 'mat') {
    rows.push(...profCompRows(S, id), ...dropRows(S, id), ...gatherRows(S, id), ...bossRows(S, id), ...winterRows(S, id), ...arenaItemRows(S, id), ...towerItemRows(S, id), ...gemRows(id), ...clickerRows(id), auction(MATS[id].n))
  } else if (e.cat === 'brew') {
    const r = RECIPES[id]
    rows.push({ ic: r.skill === 'spell' ? 'book' : 'potions', fb: '🧪', text: 'Создаётся в Ремесле → Лаборатория (' + (r.skill === 'spell' ? 'заклинания' : 'зельеварение') + ' ' + r.lvl + ')', lock: S.sk[r.skill].l >= r.lvl ? null : 'откроется при навыке ' + r.lvl, t: { tab: 'craft', subs: { craft: 'lab' }, sel: 'recipe:' + id, text: 'создать «' + r.n + '»' } })
    rows.push(...arenaItemRows(S, id), ...towerItemRows(S, id), ...gemRows(id), ...clickerRows(id), auction(r.n))
  } else {
    const it = EQUIP[id]
    if (it.ev) rows.push(...winterRows(S, id))
    else if (it.raid) rows.push({ ic: 'ui-boss', fb: '🐲', text: 'Награда рейда: ' + (RAID_IDS.map(k => RAID_BOSSES[k]).find(b => b.gear === id) || {}).n + ' (топ-10 по вкладу: письмом после рейда)', lock: lvlLock(S, RAID.lvl), t: { tab: 'hunt', subs: { hunt: 'raid' }, sel: 'raid', text: 'раздел «Рейд» во вкладке «Бои»' } })
    else if (it.boss) rows.push({ ic: 'ui-boss', fb: '👹', text: 'Эксклюзив: падает только с босса', lock: lvlLock(S, BOSS_LVL), t: { tab: 'hunt', subs: { hunt: 'hunt' }, sel: 'boss', text: 'босс в списке вкладки «Охота»' } })
    else if (it.tower) rows.push({ ic: 'ui-attack', fb: '🗼', text: 'Магазин башни: ' + it.tc + ' монет башни (монеты дают за этажи и боссов башни)', lock: lvlLock(S, TW.lvl), t: towerShopT('tower:' + id, 'купить «' + it.n + '»') })
    else if (it.clicker) rows.push({ ic: 'crystal', fb: '🔮', text: 'Магазин кликера «Кристалл»: ' + Object.values(CLICKER_SHOP).find(o => o.g.gear === id).sh + ' осколков (в наборе недели не каждую неделю)', lock: null, t: { tab: 'clicker', sel: 'crystal', text: 'тапайте и смотрите магазин недели' } })
    else if (it.arena) rows.push({ ic: 'ui-token', fb: '🪙', text: 'Магазин арены: ' + it.tok + ' жетонов', lock: lvlLock(S, ARENA.lvl), t: arenaShopT('arenashop:' + id, 'купить «' + it.n + '»') })
    else rows.push({ ic: 'smithing', fb: '🔨', text: 'Создаётся в Ремесле → Снаряжение (ур. ' + it.lvl + ', ' + it.gold + ' зол.' + (it.pf ? ', профессия «' + PROF[it.pf[0]].n + '» ' + it.pf[1] + ' ур.' : '') + ')', lock: lvlLock(S, it.lvl) || (it.pf ? profLock(S, it.pf[0], it.pf[1]) : null), t: { tab: 'craft', subs: { craft: 'gear' }, sel: 'craftgear:' + id, text: 'создать «' + it.n + '»' } })
    if (!it.ev) rows.push(...gearDropRows(S, id), ...bossRows(S, id, true))
  }
  return rows
}

// где применяется (для трав и материалов)
export function uses(e) {
  const out = []
  if (e.cat === 'enc') { const v = EVENTS[e.id]; return v.d + ' ' + (v.ch.length ? 'Варианты: ' + v.ch.map(c => c.t + ' (' + c.h + ')').join('; ') + '; можно уйти.' : 'Нужно выбрать верный ответ из трёх; неверный стоит здоровья.') }
  if (e.cat === 'pet') { if (e.id.startsWith('egg_')) return 'Время вылупления: ' + PT.hatchH[Number(e.id[4])] + ' ч'; const sp = PETS[e.id]; return 'Пассив: ' + Object.entries(sp.p).map(([k, v]) => PET_STAT[k][0] + PET_STAT[k][1] + ' +' + v + PET_STAT[k][2]).join(', ') + '. Умение: ' + petAbText(e.id) + '.' }
  if (e.cat === 'herb' || e.cat === 'mat') {
    for (const r of Object.values(RECIPES)) if (r.ing[e.id]) out.push(r.n)
    for (const m of Object.values(MATS)) if (m.pc && m.pc.ing[e.id]) out.push(m.n)
    for (const it of Object.values(EQUIP)) if (!it.arena && !it.clicker && !it.boss && !it.tower && it.mat[e.id]) out.push(it.n)
  } else if (e.cat === 'gear' || e.cat === 'brew') {
    const src = e.cat === 'gear' ? EQUIP[e.id].mat : RECIPES[e.id].ing
    if (e.cat === 'gear' && (EQUIP[e.id].arena || EQUIP[e.id].clicker || EQUIP[e.id].boss || EQUIP[e.id].tower)) return rarityNote(EQUIP[e.id].arena ? 'arena' : EQUIP[e.id].boss ? 'boss' : EQUIP[e.id].tower ? 'tower' : 'clicker')
    return 'Нужно: ' + Object.entries(src).map(([i, n]) => ((HERBS[i] || MATS[i]).n) + ' ×' + n).join(', ') + (e.cat === 'gear' ? '. ' + rarityNote('craft') : '')
  }
  return out.length ? 'Нужно для: ' + out.slice(0, 8).join(', ') + (out.length > 8 ? ' и ещё ' + (out.length - 8) : '') : ''
}
