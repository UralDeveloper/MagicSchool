import { defineStore } from 'pinia'
import { reactive, ref, computed } from 'vue'
import { FAC, SK, HERBS, MATS, RECIPES, ITEMS, BIZ, TITLES, NPC, REGEN, LESSONS, SPELLS, ZONES } from './data'
import { rnd, uid } from './utils'
import { hap, tgUser } from './tg'
import api from './api'

const fresh = (name = '', fac = 'fire') => ({
  v: 1, name, fac, lvl: 1, xp: 0, gold: 120, gems: 20, energy: 60, et: Date.now(), rep: 0,
  sk: { spell: { l: 1, xp: 0 }, potion: { l: 1, xp: 0 }, herb: { l: 1, xp: 0 } },
  inv: { moon: 2, dew: 2 }, plots: [null, null], queue: [], orders: [], biz: {}, bizAt: Date.now(),
  hp: 50, mp: 25, ht: Date.now(), mt: Date.now(), fight: null, luck: false,
  lots: [], daily: '', streak: 0, stats: { sold: 0, earned: 0, crafted: 0, orders: 0 }
})

export const useGame = defineStore('game', () => {
  const S = reactive(fresh())
  const ready = ref(false)        // герой создан
  const loading = ref(api.remote) // ждём ответ сервера (только в Telegram)
  const clock = ref(Date.now())   // общий «тик» для таймеров
  const toasts = ref([])
  const tab = ref('school')
  const subs = reactive({})
  const modal = ref(null)         // { type: 'list', id }

  /* ---- вспомогательное ---- */
  const toast = t => { const id = uid(); toasts.value.push({ id, t }); setTimeout(() => { toasts.value = toasts.value.filter(x => x.id !== id) }, 2500) }
  const maxEn = computed(() => 100 + (S.lvl - 1) * 5)
  const maxHp = computed(() => 50 + (S.lvl - 1) * 10)
  const maxMp = computed(() => 20 + S.sk.spell.l * 5)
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
  function regen(cur, max, key, ms) {
    const t = Date.now()
    if (S[cur] >= max) { S[key] = t; return }
    const g = Math.floor((t - S[key]) / ms)
    if (g > 0) { S[cur] = Math.min(max, S[cur] + g); S[key] += g * ms; if (S[cur] >= max) S[key] = t }
  }
  const refreshVitals = () => { S.hp = Math.min(S.hp, maxHp.value); S.mp = Math.min(S.mp, maxMp.value); regen('hp', maxHp.value, 'ht', 8000); regen('mp', maxMp.value, 'mt', 5000) }
  function hurt(n) { refreshVitals(); if (S.hp >= maxHp.value) S.ht = Date.now(); S.hp = Math.max(0, S.hp - n) }
  function useMp(n) { refreshVitals(); if (S.mp >= maxMp.value) S.mt = Date.now(); S.mp -= n }
  function addEnergy(n) { refreshEnergy(); S.energy = Math.min(maxEn.value, S.energy + n) }
  function gainXp(n) {
    S.xp += n
    while (S.xp >= S.lvl * 100) { S.xp -= S.lvl * 100; S.lvl++; S.gems += 2; S.energy = maxEn.value; S.hp = maxHp.value; S.mp = maxMp.value; toast('🎉 Уровень ' + S.lvl + '! +2 💎'); hap('heavy') }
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
    const ids = Object.keys(ITEMS), id = ids[rnd(0, ids.length - 1)], qty = id in HERBS ? rnd(3, 8) : id in MATS ? rnd(2, 5) : rnd(1, 3)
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

  /* ---- бой ---- */
  function applyItem(id, f) {
    const r = RECIPES[id], msg = []
    if (r.use) { addEnergy(r.use); msg.push('⚡+' + r.use) }
    if (r.hp) { S.hp = Math.min(maxHp.value, S.hp + r.hp); msg.push('❤️+' + r.hp); if (f) fx('heal', 'hero', '+' + r.hp) }
    if (r.mp) { S.mp = Math.min(maxMp.value, S.mp + r.mp); msg.push('🔷+' + r.mp) }
    if (r.luck) { S.luck = true; msg.push('🍀 удача на след. победу') }
    if (r.evade) { f.evade += r.evade; msg.push('👻 невидимость') }
    toast(r.e + ' ' + msg.join(' ')); if (f) f.log.push(r.e + ' ' + r.n + ': ' + msg.join(' '))
  }
  // анимации боя (не сохраняются): событие = всплывающая цифра/надпись над целью, anim = класс-анимация картинки/панели героя
  const fightUi = reactive({ busy: false, monAnim: { type: '', n: 0 }, heroAnim: { type: '', n: 0 }, events: [], n: 0 })
  const sleep = ms => new Promise(r => setTimeout(r, ms))
  const ANIM = { hit: 'hurt', block: 'block', dodge: 'dodge', heal: 'heal', freeze: 'freeze', buff: 'buff', lunge: 'lunge', die: 'die' }
  function fx(kind, target, value, tone) {
    const id = ++fightUi.n
    if (value !== undefined) { fightUi.events.push({ id, kind, target, value, tone, x: rnd(30, 70) }); setTimeout(() => { fightUi.events = fightUi.events.filter(e => e.id !== id) }, 1400) }
    if (kind === 'hit' && target === 'hero') hap('heavy')
    const a = target === 'mon' ? fightUi.monAnim : fightUi.heroAnim; a.type = ANIM[kind] || kind; a.n = id
  }
  function startFight(z, ambush) {
    const Z = ZONES[z], m = Z.mons[rnd(0, Z.mons.length - 1)]
    S.fight = { zone: z, mon: { ...m, cur: m.hp }, shield: 0, frozen: 0, evade: 0, over: null, reward: '', log: [m.e + ' ' + m.n + ' нападает!'] }
    fightUi.monAnim.type = ''; fightUi.heroAnim.type = ''; fightUi.events = []
    if (ambush) { const f = S.fight; fightUi.busy = true; monsterTurn(f).then(() => checkEnd(f)).finally(() => { fightUi.busy = false }) }
  }
  function hit(f, d, label, tone = 'phys') { f.mon.cur = Math.max(0, f.mon.cur - d); f.log.push(label + ': −' + d); fx('hit', 'mon', d, tone) }
  async function monsterTurn(f) {
    if (f.mon.cur <= 0) return
    if (f.frozen > 0) { f.frozen--; f.log.push('❄️ ' + f.mon.n + ' скован льдом'); fx('freeze', 'mon', '❄️'); await sleep(700); return }
    fx('lunge', 'mon'); await sleep(550)                  // враг замахивается (увеличивается)
    if (f.evade > 0) { f.evade--; f.log.push('💨 Вы уклонились от удара'); fx('dodge', 'hero', 'Уворот!'); await sleep(600); return }
    let d = rnd(f.mon.atk[0], f.mon.atk[1])
    if (f.shield > 0) { const a = Math.min(f.shield, d); f.shield -= a; d -= a; f.log.push('🛡️ Щит поглотил ' + a); fx('block', 'hero', a) }
    if (d > 0) { hurt(d); f.log.push(f.mon.e + ' ' + f.mon.n + ' бьёт: −' + d + ' ❤️'); fx('hit', 'hero', d) }
    await sleep(600)
  }
  function checkEnd(f) {
    if (f.over) return
    if (f.mon.cur <= 0) {
      const m = f.mon, g = rnd(m.gold[0], m.gold[1]), got = [], rolls = S.luck ? 2 : 1
      for (let k = 0; k < rolls; k++) for (const [id, ch, a, b] of m.loot) if (Math.random() < ch) { const n = rnd(a, b); give(id, n); got.push(ITEMS[id].e + '×' + n) }
      S.luck = false; addGold(g); gainXp(m.xp); hap('medium')
      f.over = 'win'; f.reward = '+' + g + ' 🪙, +' + m.xp + ' опыта' + (got.length ? ', ' + got.join(' ') : '')
    } else if (S.hp <= 0) {
      const lost = Math.floor(S.gold * 0.1); S.gold -= lost; S.hp = Math.ceil(maxHp.value * 0.3)
      f.over = 'lose'; f.reward = 'Вы потеряли ' + lost + ' 🪙'; hap('heavy')
    }
  }
  async function fightAct(fn) {
    const f = S.fight; if (!f || f.over || fightUi.busy) return
    fightUi.busy = true
    try {
      if (fn(f) === false) return
      f.log = f.log.slice(-30)
      await sleep(850)                                    // пауза между моим ударом и ответом врага
      if (f.mon.cur > 0) await monsterTurn(f)
      else { fx('die', 'mon'); await sleep(700) }
      checkEnd(f); f.log = f.log.slice(-30)
    } finally { fightUi.busy = false }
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
      const r = RECIPES[id]; if (!r || !have(id) || !(r.use || r.hp || r.mp || r.luck)) return
      applyItem(id); take(id, 1)
    },
    /* ---- охота ---- */
    hunt(z) {
      const Z = ZONES[z]; if (S.fight) return toast('Сначала закончите бой')
      if (S.lvl < Z.lvl) return toast('Нужен уровень ' + Z.lvl)
      if (S.hp < 1) return toast('Вы без сил — восстановитесь')
      if (!spend(8)) return
      startFight(z, false)
    },
    gather(z) {
      const Z = ZONES[z]; if (S.fight) return toast('Сначала закончите бой')
      if (S.lvl < Z.lvl) return toast('Нужен уровень ' + Z.lvl)
      if (!spend(6)) return
      const r = Math.random()
      if (r < 0.2) { toast('⚠️ Засада!'); return startFight(z, true) }
      if (r < 0.75) {
        const got = []; Z.gather.slice().sort(() => Math.random() - .5).slice(0, rnd(1, 2)).forEach(([id, a, b]) => { const n = rnd(a, b); give(id, n); got.push(ITEMS[id].e + '×' + n) })
        gainSkill('herb', 4); toast('⛏️ Добыто: ' + got.join(' '))
      } else { const g = rnd(5, 15) * Z.lvl; addGold(g); toast('Нашли немного золота: +' + g + ' 🪙') }
      hap()
    },
    attack() { fightAct(f => { const d = rnd(3, 5) + S.lvl; hit(f, d, 'Вы бьёте посохом', 'phys'); return true }) },
    cast(id, scroll) {
      const sp = SPELLS.find(x => x.id === id)
      fightAct(f => {
        if (scroll) { if (!have(sp.scroll)) return false } else {
          if (S.sk.spell.l < sp.lvl) { toast('Нужен уровень ' + sp.lvl); return false }
          refreshVitals(); if (S.mp < sp.mp) { toast('🔷 Не хватает маны'); return false }
        }
        if (scroll) take(sp.scroll, 1); else useMp(sp.mp)
        const lv = S.sk.spell.l
        if (sp.kind === 'dmg') { hit(f, Math.round(sp.v + sp.per * lv), sp.e + ' ' + sp.n, sp.id); if (sp.freeze) { f.frozen = sp.freeze; f.log.push('❄️ Враг заморожен'); fx('freeze', 'mon', '❄️') } }
        else if (sp.kind === 'shield') { const v = Math.round(sp.v + sp.per * lv); f.shield += v; f.log.push('🛡️ Щит: ' + f.shield); fx('buff', 'hero', '🛡️ +' + v) }
        else if (sp.kind === 'evade') { f.evade += sp.v; f.log.push('🌀 Вы ускользаете от ударов'); fx('buff', 'hero', '💨 Уклон') }
        gainSkill('spell', 3); return true
      })
    },
    item(id) {
      fightAct(f => {
        if (!have(id)) return false
        applyItem(id, f); take(id, 1); return true
      })
    },
    flee() {
      const f = S.fight; if (!f || f.over || fightUi.busy) return
      if (f.evade > 0 || Math.random() < 0.7) { f.over = 'flee'; f.log.push('🏃 Вы сбежали') }
      else { f.log.push('Не удалось сбежать!'); fightUi.busy = true; monsterTurn(f).then(() => checkEnd(f)).finally(() => { fightUi.busy = false }) }
    },
    closeFight() { if (S.fight && S.fight.over) { S.fight = null; fightUi.events = []; fightUi.monAnim.type = ''; fightUi.heroAnim.type = '' } },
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
    reset() { api.reset(); if (api.remote) api.push(fresh()).catch(() => {}); Object.assign(S, fresh()); ready.value = false; tab.value = 'school' }
  }

  /* ---- жизненный цикл ---- */
  function tick() {
    if (!ready.value) return
    clock.value = Date.now(); refreshEnergy(); refreshVitals(); tickOrders(); tickLots()
  }
  function create(name, fac) {
    Object.assign(S, fresh(name.trim() || 'Волшебник', fac)); ready.value = true; tickOrders(); tickLots(); api.save(S); syncRemote(true); hap('medium')
  }
  const apply = d => { Object.assign(S, fresh(), d); ready.value = true; tickOrders(); tickLots() }
  let lastJson = '', pushing = false
  async function syncRemote(force, keepalive) {
    if (!api.remote || !ready.value || pushing) return
    const j = JSON.stringify({ ...S, ts: 0, et: 0, ht: 0, mt: 0 }); if (!force && j === lastJson) return
    pushing = true
    try {
      S.ts = Date.now()
      const r = await api.push(S, keepalive)
      if (r.conflict) apply(r.conflict); else lastJson = j
    } catch (e) { /* нет связи — попробуем позже */ } finally { pushing = false }
  }
  async function init() {
    const d = api.load()
    if (d && d.name) apply(d)
    setInterval(() => { tick(); if (ready.value) { S.ts = S.ts || Date.now(); api.save(S) } }, 1000)
    setInterval(() => syncRemote(false), 8000)
    document.addEventListener('visibilitychange', () => { if (document.hidden) syncRemote(false, true); else tick() })
    if (api.remote) {
      try {
        const srv = await api.pull()
        if (srv && srv.name && (!ready.value || (srv.ts || 0) >= (S.ts || 0))) apply(srv)
        lastJson = srv ? JSON.stringify({ ...srv, ts: 0, et: 0, ht: 0, mt: 0 }) : ''
        if (ready.value) syncRemote(false)
      } catch (e) { /* сервер недоступен — играем локально */ }
      loading.value = false
    }
  }
  const act = (name, ...args) => { A[name](...args); if (ready.value) { tickOrders(); api.save(S) } }

  return { S, ready, loading, fightUi, maxHp, maxMp, refreshVitals, ZONES, SPELLS, clock, toasts, tab, subs, modal, maxEn, regenMs, title, have, price, trend, lotValue, nextBid, bizInc, bizCost, bizPending, act, create, init, tgUser, FAC }
})
