import { defineStore } from 'pinia'
import { reactive, ref, computed } from 'vue'
import { FAC, SK, HERBS, RECIPES, ITEMS, BIZ, TITLES, NPC, REGEN, LESSONS } from './data'
import { rnd, uid } from './utils'
import { hap, tgUser } from './tg'
import api from './api'

const fresh = (name = '', fac = 'fire') => ({
  v: 1, name, fac, lvl: 1, xp: 0, gold: 120, gems: 20, energy: 60, et: Date.now(), rep: 0,
  sk: { spell: { l: 1, xp: 0 }, potion: { l: 1, xp: 0 }, herb: { l: 1, xp: 0 } },
  inv: { moon: 2, dew: 2 }, plots: [null, null], queue: [], orders: [], biz: {}, bizAt: Date.now(),
  lots: [], daily: '', streak: 0, stats: { sold: 0, earned: 0, crafted: 0, orders: 0 }
})

export const useGame = defineStore('game', () => {
  const S = reactive(fresh())
  const ready = ref(false)        // герой создан
  const clock = ref(Date.now())   // общий «тик» для таймеров
  const toasts = ref([])
  const tab = ref('school')
  const subs = reactive({})
  const modal = ref(null)         // { type: 'list', id }

  /* ---- вспомогательное ---- */
  const toast = t => { const id = uid(); toasts.value.push({ id, t }); setTimeout(() => { toasts.value = toasts.value.filter(x => x.id !== id) }, 2500) }
  const maxEn = computed(() => 100 + (S.lvl - 1) * 5)
  const regenMs = computed(() => REGEN * (S.fac === 'air' ? 0.75 : 1))
  const title = computed(() => TITLES[Math.min(TITLES.length - 1, Math.floor((S.lvl - 1) / 3))])
  const have = id => S.inv[id] || 0
  const give = (id, n) => { S.inv[id] = have(id) + n }
  const take = (id, n) => { S.inv[id] = have(id) - n; if (S.inv[id] <= 0) delete S.inv[id] }
  const addGold = n => { S.gold += n; if (n > 0) S.stats.earned += n }

  function refreshEnergy() {
    const m = maxEn.value, r = regenMs.value, t = Date.now()
    if (S.energy >= m) { S.et = t; return }
    const g = Math.floor((t - S.et) / r)
    if (g > 0) { S.energy = Math.min(m, S.energy + g); S.et += g * r; if (S.energy >= m) S.et = t }
  }
  function spend(n) {
    refreshEnergy()
    if (S.energy < n) { toast('⚡ Не хватает энергии'); return false }
    if (S.energy >= maxEn.value) S.et = Date.now()
    S.energy -= n; return true
  }
  function addEnergy(n) { refreshEnergy(); S.energy = Math.min(maxEn.value, S.energy + n) }
  function gainXp(n) {
    S.xp += n
    while (S.xp >= S.lvl * 100) { S.xp -= S.lvl * 100; S.lvl++; S.gems += 2; S.energy = maxEn.value; toast('🎉 Уровень ' + S.lvl + '! +2 💎'); hap('heavy') }
  }
  function gainSkill(k, n) {
    const bonus = (k === 'spell' && S.fac === 'fire') || (k === 'potion' && S.fac === 'water') ? 1.1 : 1
    n = Math.round(n * bonus); const s = S.sk[k]; s.xp += n
    while (s.xp >= s.l * 40) { s.xp -= s.l * 40; s.l++; toast(SK[k].e + ' ' + SK[k].n + ' — уровень ' + s.l + '!'); hap('medium') }
    gainXp(n)
  }

  /* ---- рынок ---- */
  function price(id, t = clock.value) {
    let h = 0; for (const c of id) h = h * 31 + c.charCodeAt(0)
    const f = 0.8 + 0.4 * (Math.sin(t / 60000 + h) * 0.5 + 0.5) + 0.1 * Math.sin(t / 17000 + h * 2)
    return Math.max(1, Math.round(ITEMS[id].base * f))
  }
  const trend = id => price(id, clock.value + 30000) - price(id)

  /* ---- заказы ---- */
  function genOrder() {
    const ids = Object.keys(RECIPES).filter(k => RECIPES[k].lvl <= S.sk[RECIPES[k].skill].l + 1)
    const id = ids[rnd(0, ids.length - 1)], qty = rnd(1, 3)
    return { id, qty, who: NPC[rnd(0, NPC.length - 1)], pay: Math.round(ITEMS[id].base * qty * (1.3 + Math.random() * 0.4)), exp: Date.now() + rnd(4, 10) * 60000 }
  }
  function tickOrders() {
    S.orders = S.orders.filter(o => o.exp > Date.now())
    while (S.orders.length < 4) S.orders.push(genOrder())
  }

  /* ---- аукцион ---- */
  const lotValue = l => price(l.id) * l.qty
  const nextBid = l => l.leader ? Math.ceil(l.bid * 1.1) : l.bid
  function genLot() {
    const ids = Object.keys(ITEMS), id = ids[rnd(0, ids.length - 1)], qty = id in HERBS ? rnd(3, 8) : rnd(1, 3)
    const l = { id, qty, seller: NPC[rnd(0, NPC.length - 1)], end: Date.now() + rnd(60, 240) * 1000, leader: null, uid: uid() }
    l.bid = Math.round(lotValue(l) * (0.5 + Math.random() * 0.2)); return l
  }
  function tickLots() {
    const keep = [], t = Date.now()
    for (const l of S.lots) {
      if (l.end > t) {
        if (l.mine) { if (Math.random() < 0.05 && l.bid < lotValue(l) * 1.4) { l.bid = Math.max(l.bid + 1, Math.ceil(nextBid(l) * (1 + Math.random() * 0.08))); l.leader = 'npc' } }
        else if (l.leader === 'me' && Math.random() < 0.04 && l.bid < lotValue(l) * 1.3) { S.gold += l.bid; l.bid = Math.ceil(l.bid * 1.12); l.leader = 'npc'; toast('📉 Вашу ставку перебили: ' + ITEMS[l.id].n) }
        keep.push(l); continue
      }
      if (l.mine) {
        if (l.leader) { const g = Math.floor(l.bid * 0.95); addGold(g); S.stats.sold += l.qty; toast('🔨 Продано: ' + ITEMS[l.id].n + ' за ' + g + ' 🪙') }
        else { give(l.id, l.qty); toast('Лот не продан, возвращён: ' + ITEMS[l.id].n) }
      } else if (l.leader === 'me') { give(l.id, l.qty); toast('🏆 Выиграли лот: ' + ITEMS[l.id].e + ' ×' + l.qty); hap('medium') }
    }
    S.lots = keep
    while (S.lots.filter(l => !l.mine).length < 6) S.lots.push(genLot())
  }

  /* ---- бизнес ---- */
  const bizInc = id => (S.biz[id] || 0) * BIZ[id].inc
  const bizCost = id => Math.round(BIZ[id].cost * Math.pow(1.6, S.biz[id] || 0))
  const bizPending = computed(() => { const m = Math.min(120, (clock.value - S.bizAt) / 60000); return Object.keys(S.biz).reduce((a, id) => a + bizInc(id) * m, 0) })
  function collectBiz(silent) {
    const g = Math.floor(bizPending.value); S.bizAt = Date.now()
    if (g > 0) { addGold(g); if (!silent) { toast('+' + g + ' 🪙 с бизнеса'); hap() } }
  }

  /* ---- действия ---- */
  const A = {
    lesson(k, t) {
      const c = LESSONS[t], l = S.sk[k].l
      if (S.gold < c[1]) return toast('Не хватает золота')
      if (!spend(c[0])) return
      S.gold -= c[1]
      if (t === 'exam') {
        if (Math.random() < Math.min(0.95, 0.5 + l * 0.05)) { gainSkill(k, c[2]); S.gems += 1; toast('🎓 Экзамен сдан! +' + c[2] + ' опыта, +1 💎') }
        else { gainSkill(k, 10); toast('Экзамен провален… +10 опыта') }
      } else { gainSkill(k, c[2]); toast('+' + c[2] + ' опыта') }
    },
    plant(i, h) {
      const H = HERBS[h]; if (S.gold < H.seed) return toast('Не хватает золота')
      if (!spend(2)) return; S.gold -= H.seed
      const t = H.grow * 1000 * Math.pow(0.97, S.sk.herb.l) * (S.fac === 'earth' ? 0.9 : 1)
      S.plots[i] = { h, ready: Date.now() + t, t }
    },
    harvest(i) {
      const p = S.plots[i]; if (!p || p.ready > Date.now()) return
      const n = rnd(2, 3) + Math.floor(S.sk.herb.l / 4); give(p.h, n); S.plots[i] = null
      gainSkill('herb', Math.round((6 + HERBS[p.h].lvl * 3) * (S.fac === 'earth' ? 1.1 : 1))); toast(HERBS[p.h].e + ' +' + n); hap()
    },
    buyPlot() {
      if (S.plots.length >= 8) return
      const c = 100 * Math.pow(2.5, S.plots.length - 2)
      if (S.gold < c) return toast('Не хватает золота'); S.gold -= c; S.plots.push(null)
    },
    fast(w, i) {
      if (S.gems < 1) return toast('Не хватает 💎')
      if (w === 'plot') S.plots[i].ready = 0; else S.queue[i].ready = 0
      S.gems--; hap()
    },
    brew(id) {
      const r = RECIPES[id], sl = S.sk[r.skill]
      if (sl.l < r.lvl) return toast('Нужен уровень ' + r.lvl)
      if (S.queue.length >= 1 + Math.floor(S.sk.potion.l / 3)) return toast('Все котлы заняты')
      for (const [k, n] of Object.entries(r.ing)) if (have(k) < n) return toast('Не хватает ингредиентов')
      if (!spend(5)) return
      for (const [k, n] of Object.entries(r.ing)) take(k, n)
      S.queue.push({ r: id, ready: Date.now() + r.time * 1000 * Math.pow(0.97, sl.l) })
    },
    collect(i) {
      const q = S.queue[i]; if (!q || q.ready > Date.now()) return
      const r = RECIPES[q.r], bonus = Math.random() < 0.1 + S.sk[r.skill].l * 0.01 ? 2 : 1
      give(q.r, bonus); S.queue.splice(i, 1); S.stats.crafted += bonus
      gainSkill(r.skill, 10 + r.lvl * 5); toast(r.e + ' ' + r.n + (bonus > 1 ? ' ×2 (удача!)' : '')); hap()
    },
    deliver(i) {
      const o = S.orders[i]; if (!o || have(o.id) < o.qty) return toast('Не хватает предметов')
      take(o.id, o.qty); addGold(o.pay); S.rep++; S.stats.orders++; S.orders.splice(i, 1)
      gainXp(8 + o.qty * 3); toast('✅ Заказ выполнен: +' + o.pay + ' 🪙'); hap('medium')
    },
    reroll() { if (S.gems < 1) return toast('Не хватает 💎'); S.gems--; S.orders = [] },
    sell(id, all) {
      const n = all ? have(id) : 1; if (!have(id)) return
      const g = price(id) * n; take(id, n); addGold(g); S.stats.sold += n; toast('+' + g + ' 🪙'); hap()
    },
    buy(id) {
      const p = Math.round(price(id) * 1.35); if (S.gold < p) return toast('Не хватает золота')
      S.gold -= p; give(id, 1)
    },
    use(id) {
      const r = RECIPES[id]; if (!r || !r.use || !have(id)) return
      take(id, 1); addEnergy(r.use); toast('⚡ +' + r.use + ' энергии')
    },
    bid(u) {
      const l = S.lots.find(x => x.uid === u); if (!l || l.leader === 'me') return
      const b = nextBid(l); if (S.gold < b) return toast('Не хватает золота')
      S.gold -= b; l.bid = b; l.leader = 'me'; if (l.end - Date.now() < 15000) l.end += 15000; hap()
    },
    cancelLot(u) { const l = S.lots.find(x => x.uid === u); if (l && l.mine && !l.leader) { give(l.id, l.qty); S.lots = S.lots.filter(x => x !== l) } },
    addLot(id, qty, price0, sec) {
      qty = Math.max(1, Math.min(have(id), qty | 0)); price0 = Math.max(1, price0 | 0)
      if (!have(id)) return
      take(id, qty)
      S.lots.push({ id, qty, seller: S.name, mine: true, bid: price0, leader: null, end: Date.now() + sec * 1000, uid: uid() })
      modal.value = null; tab.value = 'market'; subs.market = 'auc'; toast('Лот выставлен')
    },
    buyBiz(id) {
      const b = BIZ[id]; if (S.lvl < b.lvl) return toast('Нужен уровень ' + b.lvl)
      const c = bizCost(id); if (S.gold < c) return toast('Не хватает золота')
      S.gold -= c; collectBiz(true); S.biz[id] = (S.biz[id] || 0) + 1; toast(b.e + ' ' + b.n + ' — ур. ' + S.biz[id]); hap('medium')
    },
    collectBiz() { collectBiz() },
    daily() {
      const d = new Date().toDateString(); if (S.daily === d) return
      S.streak = S.daily === new Date(Date.now() - 864e5).toDateString() ? S.streak + 1 : 1; S.daily = d
      const g = 50 + S.streak * 10; addGold(g); S.gems += 3; S.energy = maxEn.value
      toast('🎁 +' + g + ' 🪙, +3 💎, энергия полная'); hap('heavy')
    },
    buyEnergy() { if (S.gems < 3) return toast('Не хватает 💎'); S.gems -= 3; addEnergy(50) },
    reset() { api.reset(); Object.assign(S, fresh()); ready.value = false; tab.value = 'school' }
  }

  /* ---- жизненный цикл ---- */
  function tick() {
    if (!ready.value) return
    clock.value = Date.now(); refreshEnergy(); tickOrders(); tickLots()
  }
  function create(name, fac) {
    Object.assign(S, fresh(name.trim() || 'Волшебник', fac)); ready.value = true; tickOrders(); tickLots(); api.save(S); hap('medium')
  }
  function init() {
    const d = api.load()
    if (d && d.name) { Object.assign(S, fresh(), d); ready.value = true; tickOrders(); tickLots() }
    setInterval(() => { tick(); if (ready.value) api.save(S) }, 1000)
    document.addEventListener('visibilitychange', () => { if (!document.hidden) tick() })
  }
  const act = (name, ...args) => { A[name](...args); if (ready.value) { tickOrders(); api.save(S) } }

  return { S, ready, clock, toasts, tab, subs, modal, maxEn, regenMs, title, have, price, trend, lotValue, nextBid, bizInc, bizCost, bizPending, act, create, init, tgUser, FAC }
})
