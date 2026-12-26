<script setup>
import { computed, ref } from 'vue'
import { useGame } from '../store'
import { COS_TITLES, EQUIP, ITEMS, winterPhase } from '../data'
import { PASS, PASS_FREE, PASS_PAID, passLevel, passReady } from '../pass'
import { PACKS } from '../shop'
import api from '../api'
import { tg } from '../tg'
import { fmt } from '../utils'
const g = useGame(), S = g.S
const RN = ['обычное', 'необычное', 'редкое', 'эпическое', 'легендарное']
const P = computed(() => S.pass || { pts: 0, paid: 0, claimedF: [], claimedP: [], d: { n: 0 } })
const lvl = computed(() => passLevel(S))
const ready = computed(() => passReady(S))
const act = computed(() => winterPhase(g.clock) === 'active')
const into = computed(() => (lvl.value >= PASS.max ? PASS.per : P.value.pts % PASS.per))
const rows = computed(() => Array.from({ length: PASS.max }, (_, i) => ({ l: i + 1, f: PASS_FREE[i], p: PASS_PAID[i] })))
const txt = r => {
  const a = []
  if (r.gold) a.push(fmt(r.gold) + ' 🪙')
  if (r.gems) a.push(r.gems + ' 💎')
  if (r.items) for (const [id, n] of Object.entries(r.items)) a.push(ITEMS[id].e + '×' + n)
  if (r.egg !== undefined) a.push('🥚 ' + RN[r.egg])
  if (r.gear) a.push(EQUIP[r.gear.id].e + ' ' + EQUIP[r.gear.id].n + ' (' + RN[r.gear.q] + ')')
  if (r.title) a.push('титул «' + COS_TITLES[r.title].n + '»')
  if (r.frame) a.push('🖼️ рамка')
  return a.join(', ')
}
const got = (l, paid) => (paid ? P.value.claimedP : P.value.claimedF).includes(l)
const can = (l, paid) => l <= lvl.value && !got(l, paid) && (!paid || P.value.paid)
const busy = ref(false)
const canPay = !!tg && api.remote
async function buyPass() {
  if (busy.value) return
  busy.value = true
  try {
    const link = await api.invoice('pass')
    tg.openInvoice(link, st => { busy.value = false; if (st === 'paid') g.toast('⭐ Оплата прошла, открываем ветку…') })
  } catch (e) { busy.value = false; g.toast(e.message || 'Не удалось создать счёт') }
}
</script>
<template>
  <div class="card" data-hint="pass"><h3>🌙 {{ PASS.n }}</h3>
    <div class="mut">Очки дают ежедневные и недельные задания события и бои на Заснеженном дворе (из боёв до {{ PASS.battleCap }} очков в день, сегодня {{ P.d.n || 0 }}). {{ PASS.per }} очков = уровень, всего {{ PASS.max }}.</div>
    <div class="row sp" style="margin-top:6px"><b>Уровень {{ lvl }} / {{ PASS.max }}</b><span class="tag">{{ fmt(P.pts) }} очков</span></div>
    <div class="bar" style="margin:4px 0"><i :style="{ width: Math.round(into / PASS.per * 100) + '%' }"></i></div>
    <div class="row" style="gap:8px;margin-top:6px;flex-wrap:wrap">
      <button class="btn s y" :disabled="!ready" @click="g.act('passClaim', 0)">Забрать всё ({{ ready }})</button>
      <button class="btn s g" :disabled="!act || lvl >= PASS.max || S.gems < PASS.gems" @click="g.act('passBuy', 1)">+1 уровень · {{ PASS.gems }} 💎</button>
    </div>
    <div v-if="P.paid" class="mut" style="margin-top:6px">Платная ветка открыта.</div>
    <div v-else class="item" style="margin-top:8px"><span style="font-size:28px">{{ PACKS.pass.e }}</span>
      <div class="col">Платная ветка<div class="mut">Алмазы, яйца питомцев, эпическое и легендарное снаряжение, титул и рамка. Награды за уже достигнутые уровни забираются сразу.</div></div>
      <button v-if="canPay && act" class="btn s y" :disabled="busy" @click="buyPass">{{ PACKS.pass.stars }} ⭐</button><span v-else class="mut">{{ act ? 'в Telegram' : 'событие закончилось' }}</span></div>
  </div>
  <div class="card"><h3>Награды по уровням</h3>
    <div v-for="r in rows" :key="r.l" class="item" :class="{ dim: r.l > lvl }">
      <b style="min-width:26px">{{ r.l }}</b>
      <div class="col">
        <div style="font-size:13px">{{ got(r.l, false) ? '✅ ' : '' }}{{ txt(r.f) }}</div>
        <div style="font-size:13px" :style="{ opacity: P.paid ? 1 : .6 }">{{ got(r.l, true) ? '✅ ' : '⭐ ' }}{{ txt(r.p) }}</div>
      </div>
      <div class="col" style="gap:4px"><button v-if="can(r.l, false)" class="btn s y" @click="g.act('passClaim', r.l, 'f')">Взять</button><button v-if="can(r.l, true)" class="btn s y" @click="g.act('passClaim', r.l, 'p')">⭐ Взять</button></div>
    </div>
  </div>
</template>
