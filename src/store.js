import { defineStore } from 'pinia'
import { reactive, ref, computed } from 'vue'
import { FAC, ZONES, SPELLS, CLICKER, clickPower, WCLICK, WINTER, winterPhase, winterCombo } from './data'
import * as E from './engine/engine'
import { uid, rnd } from './utils'
import { hap, tgUser } from './tg'
import api from './api'
import { FEATURES, featureOn } from './features'
import { applyTuning } from './tuning'
import { STEPS, NEWS, UNLOCK_BY_ID } from './guide'

const sleep = ms => new Promise(r => setTimeout(r, ms))
const LOCAL = 'local'

export const useGame = defineStore('game', () => {
  const S = reactive(E.newState())
  const lots = ref([])            // лоты аукцион (вид для текущего игрока)
  const loading = ref(api.remote) // ждём первый ответ сервера
  const clock = ref(Date.now())   // «серверное» время для таймеров
  const toasts = ref([])
  const tab = ref('home')
  const subs = reactive({})
  const modal = ref(null)
  const evBack = ref(false)       // бой начат из экрана события: после закрытия вернуться туда
  const hint = ref(null)          // подсветка на экране: {tab, subs, sel, fb, text, until}
  const ready = computed(() => !!S.name)
  /* ---- функции по расписанию релизов (сервер присылает features; нет поля — всё включено) ---- */
  const features = ref(null)
  const on = k => featureOn(features.value, k)
  const soon = k => (!on(k) && features.value && features.value[k + '_at']) || 0   // дата анонса (мс) или 0
  const announced = computed(() => Object.keys(FEATURES).filter(k => soon(k)).map(k => ({ key: k, name: FEATURES[k], at: soon(k) })))
  // настройки баланса от сервера: применяем только при смене версии (нет поля — данные как в коде)
  let tuneV = null
  const setTuning = r => { const t = r && r.tuning; if (t && typeof t === 'object' && t.v !== tuneV) { applyTuning(t.set || {}); tuneV = t.v } }
  // параметры запуска события от сервера (даты, уровень, дневные пределы; у игрока из предпросмотра даты раскрыты)
  const setEv = r => {
    const e = r && r.ev; if (!e || e.id !== WINTER.id) return
    for (const k of ['startAt', 'endAt', 'shopEndAt', 'lvl']) if (Number.isFinite(e[k])) WINTER[k] = e[k]
    if (e.name) WINTER.n = e.name
    if (e.cap) for (const k of Object.keys(WINTER.cap)) if (Number.isInteger(e.cap[k])) WINTER.cap[k] = e.cap[k]
  }
  const raid = ref(null)          // рейд: {next, raid} от сервера (в локальном режиме считает движок)
  const setFeatures = r => { if (r && r.features) features.value = r.features; if (r && r.raid) raid.value = r.raid; setTuning(r); setEv(r) }
  const steps = computed(() => STEPS.filter(s => !s.feature || on(s.feature)))
  const news = computed(() => S.guide.news.filter(id => { const f = (NEWS[id] || UNLOCK_BY_ID[id] || {}).feature; return !f || on(f) }))
  const banned = ref('')
  let skew = 0                    // серверное время минус локальное
  let W = { lots: [] }            // мир аукциона (только локальный режим)
  let acting = false

  const toast = t => { const id = uid(); toasts.value.push({ id, t }); setTimeout(() => { toasts.value = toasts.value.filter(x => x.id !== id) }, 2600) }
  const maxEn = computed(() => E.maxEn(S))
  const maxHp = computed(() => E.maxHp(S))
  const maxMp = computed(() => E.maxMp(S))
  const gearTotals = computed(() => E.gearTotals(S))
  const defCut = computed(() => E.defCut(S))
  const regenMs = computed(() => E.regenMs(S))
  const title = computed(() => E.title(S))
  const have = id => S.inv[id] || 0
  const price = (id, t = clock.value) => E.price(id, t)
  const trend = id => price(id, clock.value + 30000) - price(id)
  const lotValue = l => E.lotValue(l, clock.value)
  const nextBid = E.nextBid
  const bizInc = id => E.bizInc(S, id)
  const bizCost = id => E.bizCost(S, id)
  const bizPending = computed(() => E.bizPending(S, clock.value))

  /* ---- анимации боя (не сохраняются) ---- */
  const fightUi = reactive({ busy: false, monAnim: { type: '', n: 0 }, heroAnim: { type: '', n: 0 }, events: [], n: 0 })
  const ANIM = { hit: 'hurt', block: 'block', dodge: 'dodge', heal: 'heal', freeze: 'freeze', buff: 'buff', lunge: 'lunge', die: 'die' }
  // запись дуэли на арене: панель боя, шкалы, лог и итог (не сохраняются)
  const duel = reactive({ on: false, me: null, op: null, bars: null, log: [], res: null })
  function duelFx(kind, value) {
    if (kind === 'duel') { resetFx(); Object.assign(duel, { on: true, me: value.me, op: value.op, bars: null, log: [], res: null }) }
    else if (kind === 'bars') duel.bars = value
    else if (kind === 'say') duel.log.push(value)
    else if (kind === 'result') duel.res = value
  }
  function fx({ kind, target, value, tone }) {
    if (target === 'arena') return duelFx(kind, value)
    const id = ++fightUi.n
    if (value !== undefined && value !== null) { fightUi.events.push({ id, kind, target, value, tone, x: rnd(30, 70) }); setTimeout(() => { fightUi.events = fightUi.events.filter(e => e.id !== id) }, 1400) }
    if (kind === 'crit') { hap('medium'); return }
    if (kind === 'hit' && target === 'hero') hap('heavy')
    const a = target === 'mon' ? fightUi.monAnim : fightUi.heroAnim; a.type = ANIM[kind] || kind; a.n = id
  }
  const resetFx = () => { fightUi.events = []; fightUi.monAnim.type = ''; fightUi.heroAnim.type = '' }

  /* ---- кликер: тапы копятся и уходят пачкой раз в ~600 мс; на экране оптимистичные значения ---- */
  const ck = reactive({ pend: 0, sent: 0 })
  const cl = () => (S.clicker && typeof S.clicker === 'object') ? S.clicker : { e: CLICKER.max, et: 0, shards: 0, week: 0, bought: {}, lc: 0 }
  const ckPower = computed(() => clickPower(S.lvl))
  const ckEnergy = computed(() => Math.max(0, cl().e - ck.pend - ck.sent))
  const ckShards = computed(() => (cl().shards || 0) + (ck.pend + ck.sent) * ckPower.value)
  let ckTimer = 0, ckLast = 0, ckTap = 0
  function ckSchedule(ms) { if (ckTimer) return; ckTimer = setTimeout(() => { ckTimer = 0; flushClicks() }, ms) }
  // один тап: возвращает начисление (0 — нет энергии или слишком часто)
  function tap() {
    const t = Date.now()
    if (t - ckTap < 80 || ckEnergy.value < 1) return 0
    ckTap = t; ck.pend++; ckSchedule(Math.max(0, 600 - (t - ckLast))); return ckPower.value
  }
  async function flushClicks() {
    clearTimeout(ckTimer); ckTimer = 0
    if (!ck.pend) return
    if (acting) { ckSchedule(150); return }
    acting = true; const n = ck.pend; ck.pend = 0; ck.sent = n; ckLast = Date.now()
    let res = null
    try {
      if (api.remote) {
        try { res = await api.act('click', [n]); skew = res.now - Date.now(); lots.value = res.lots; setFeatures(res) }
        catch (e) { toast(e.status === 429 ? 'Слишком быстро' : 'Нет связи с сервером'); const r = await api.state().catch(() => null); if (r) { skew = r.now - Date.now(); apply(r.state); setFeatures(r) } }
      } else res = E.act(S, W, 'click', [n], localCtx())
      if (res) { res.toasts.forEach(toast); apply(res.state) }
    } finally { ck.sent = 0; acting = false }
    saveLocal()
  }

  /* ---- кликер события: тот же принцип, пачки действием winterClick; серия и крит считает сервер, здесь — приблизительный показ ---- */
  const wk = reactive({ pend: 0, sent: 0, cb: 0, t: 0 })
  const evs = () => (S.ev && typeof S.ev === 'object') ? S.ev : { e: 0, fs: 0, up: {}, sf: 0 }
  const wkEnergy = computed(() => Math.max(0, evs().e - wk.pend - wk.sent))
  const wkShards = computed(() => (evs().fs || 0) + Math.round((wk.pend + wk.sent) * E.winterPower(S)))
  const evOn = computed(() => on('winter') && ['active', 'shop'].includes(winterPhase(clock.value)))
  let wkTimer = 0, wkLast = 0, wkTap = 0
  function wkSchedule(ms) { if (wkTimer) return; wkTimer = setTimeout(() => { wkTimer = 0; flushWinter() }, ms) }
  // тап по кристаллу события: возвращает { v, cb, mult } для всплывашки (0 — нет энергии или слишком часто)
  function tapWinter() {
    const t = Date.now()
    if (t - wkTap < 80 || wkEnergy.value < 1) return null
    wk.cb = t - wk.t > WCLICK.comboMs ? 1 : wk.cb + 1; wk.t = t; wkTap = t
    const mult = winterCombo(wk.cb); wk.pend++; wkSchedule(Math.max(0, 600 - (t - wkLast)))
    return { v: Math.max(1, Math.round(E.winterPower(S) * mult)), cb: wk.cb, mult }
  }
  async function flushWinter() {
    clearTimeout(wkTimer); wkTimer = 0
    if (!wk.pend) return
    if (acting) { wkSchedule(150); return }
    acting = true; const n = wk.pend; wk.pend = 0; wk.sent = n; wkLast = Date.now()
    let res = null
    try {
      if (api.remote) {
        try { res = await api.act('winterClick', [n]); skew = res.now - Date.now(); lots.value = res.lots; setFeatures(res) }
        catch (e) { toast(e.status === 429 ? 'Слишком быстро' : 'Нет связи с сервером'); const r = await api.state().catch(() => null); if (r) { skew = r.now - Date.now(); apply(r.state); setFeatures(r) } }
      } else res = E.act(S, W, 'winterClick', [n], localCtx())
      if (res) { res.toasts.forEach(toast); apply(res.state) }
    } finally { wk.sent = 0; acting = false }
    saveLocal()
  }

  /* ---- переход с подсветкой (Альманах и т.п.): t = {tab, subs?, sel, fb?, text} ---- */
  function goTo(t) {
    tab.value = t.tab
    for (const [k, v] of Object.entries(t.subs || {})) subs[k] = v
    modal.value = null
    hint.value = { ...t, subs: { ...(t.subs || {}) }, until: Date.now() + 8000 }
  }

  /* ---- применение состояния ---- */
  function apply(state) {
    for (const k of Object.keys(S)) if (!(k in state)) delete S[k]
    Object.assign(S, state)
  }
  const localCtx = () => ({ now: Date.now(), rng: Math.random, me: LOCAL, players: id => id === LOCAL ? S : null, touch() {} })
  const saveLocal = () => { if (!api.remote && S.name) api.saveLocal(S, W) }

  async function play(res) {
    res.toasts.forEach(toast)
    const multi = res.phases.length > 1
    if (multi) fightUi.busy = true
    try {
      for (const ph of res.phases) {
        if (ph.state) apply(ph.state)
        ph.events.forEach(fx)
        if (ph.wait) await sleep(ph.wait)
      }
    } finally { fightUi.busy = false }
    apply(res.state)
  }

  /* ---- действия ---- */
  async function act(name, ...args) {
    if (ck.pend && name !== 'click') await flushClicks()
    if (wk.pend && name !== 'winterClick') await flushWinter()
    const evBackNow = ['winterHunt', 'winterBoss'].includes(name)
    if (acting || fightUi.busy) return
    acting = true; fightUi.busy = true
    try {
      let res
      if (api.remote) {
        try { res = await api.act(name, args) }
        catch (e) { if (e.status === 403) banned.value = e.message || 'Доступ закрыт'; toast(e.status === 403 ? (e.message || 'Доступ закрыт') : e.status === 401 ? 'Сессия истекла — перезапустите игру' : e.status === 429 ? 'Слишком быстро' : 'Нет связи с сервером'); return }
        skew = res.now - Date.now(); lots.value = res.lots; setFeatures(res)
      } else {
        const ctx = localCtx(); res = E.act(S, W, name, args, ctx); lots.value = E.viewLots(W, LOCAL); raid.value = E.viewRaid(W, LOCAL, ctx)
      }
      fightUi.busy = false
      await play(res)
      if (res.ok) {
        hap(name === 'create' || name === 'daily' ? 'heavy' : 'light')
        if (name === 'addLot') { modal.value = null; tab.value = 'market'; subs.market = 'auc' }
        if (name === 'reset') { tab.value = 'school'; api.remote || localStorage.removeItem('magicschool_save_v2') }
        if (name === 'closeFight') { resetFx(); if (evBack.value) { evBack.value = false; tab.value = 'event' } }
        if (evBackNow) { evBack.value = true; tab.value = 'hunt' }
      }
      saveLocal()
    } finally { acting = false; fightUi.busy = false }
  }
  const create = (name, fac) => act('create', name, fac)

  /* ---- жизненный цикл ---- */
  function tickLocal() {
    const ctx = localCtx()
    E.regenAll(S, ctx.now); E.tickOrders(S, ctx.now); E.worldTick(W, ctx)
    E.takeInbox(S).forEach(toast); lots.value = E.viewLots(W, LOCAL); raid.value = E.viewRaid(W, LOCAL, ctx)
  }
  function tick() {
    clock.value = Date.now() + skew
    if (!ready.value || acting) return
    if (!api.remote) { tickLocal(); saveLocal() } else E.regenAll(S, clock.value)   // у сервера те же формулы; здесь — только для плавного показа
  }
  async function poll() {
    if (!api.remote || acting || fightUi.busy) return
    try {
      const r = await api.state(); if (acting || fightUi.busy) return
      skew = r.now - Date.now(); apply(r.state); lots.value = r.lots; setFeatures(r); r.toasts.forEach(toast)
    } catch (e) { if (e.status === 403) banned.value = e.message }
  }
  async function init() {
    if (api.remote) {
      try { const r = await api.state(); setTuning(r); skew = r.now - Date.now(); apply(r.state); lots.value = r.lots; setFeatures(r); r.toasts.forEach(toast) }
      catch (e) { if (e.status === 403) banned.value = e.message || 'Доступ закрыт'; else toast(e.status === 401 ? 'Не удалось войти — откройте игру из бота' : 'Сервер недоступен') }
      loading.value = false
      setInterval(poll, 4000)
    } else {
      const d = api.loadLocal()
      if (d && d.S && d.S.name) { apply(E.migrate(d.S)); if (d.W) W = d.W; tickLocal() } else { W = { lots: [] }; const c0 = localCtx(); E.worldTick(W, c0); lots.value = E.viewLots(W, LOCAL); raid.value = E.viewRaid(W, LOCAL, c0) }
    }
    setInterval(tick, 1000)
    document.addEventListener('visibilitychange', () => { if (document.hidden) flushClicks(); else { tick(); poll() } })
  }

  return { S, raid, features, on, soon, announced, steps, news, banned, ck, ckPower, wk, wkEnergy, wkShards, evOn, tapWinter, flushWinter, ckEnergy, ckShards, tap, flushClicks, ready, loading, fightUi, duel, lots, maxHp, maxMp, gearTotals, defCut, ZONES, SPELLS, clock, toasts, tab, subs, modal, hint, goTo, maxEn, regenMs, title, have, price, trend, lotValue, nextBid, bizInc, bizCost, bizPending, toast, act, create, init, tgUser, FAC }
})
