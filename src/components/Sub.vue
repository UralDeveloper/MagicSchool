<script setup>
import { ref, computed } from 'vue'
import { useGame } from '../store'
import api from '../api'
import { tg } from '../tg'
import { SUB, subActive, subLeftDays, subCanClaim, subCanBuy } from '../sub'
// Лунный абонемент: покупка (разовый платёж Stars на 30 дней, срок складывается) и ежедневный забор
const g = useGame(), S = g.S
const canPay = !!tg && api.remote
const now = computed(() => g.clock)
const on = computed(() => subActive(S, now.value))
const left = computed(() => subLeftDays(S, now.value))
const claim = computed(() => subCanClaim(S, now.value))
const full = computed(() => !subCanBuy(S, now.value))
const busy = ref(false)
async function buy() {
  if (busy.value) return
  busy.value = true
  try {
    const link = await api.invoice('moon')
    tg.openInvoice(link, st => { busy.value = false; if (st === 'paid') g.toast('🌙 Оплата прошла, зачисляем…') })
  } catch (e) { busy.value = false; g.toast(e.message || 'Не удалось создать счёт') }
}
</script>
<template>
  <div v-if="g.on('sub') && (canPay || on)" class="card sub-card" :class="{ on }"><h3>{{ SUB.e }} {{ SUB.n }}</h3>
    <div class="mut">{{ SUB.days }} дней: каждый день {{ SUB.gems }} 💎<template v-if="SUB.tickets"> и {{ SUB.tickets }} 🎟️ арены</template><template v-if="SUB.tower">, +{{ SUB.tower }} забег башни в сутки</template>, травы растут на {{ Math.round(SUB.grow * 100) }}% быстрее, рамка и титул «{{ SUB.title }}». Только удобство, силы в PvP не прибавляет. Срок складывается при повторной покупке.</div>
    <div v-if="on" class="item"><span style="font-size:28px">{{ SUB.e }}</span><div class="col">Действует ещё {{ left }} дн.<div class="mut">Награда дня {{ claim ? 'ждёт вас' : 'получена, новая — завтра по UTC' }}</div></div>
      <button class="btn s y" :disabled="!claim" @click="g.act('subClaim')">Забрать</button></div>
    <div v-if="canPay" class="item"><span style="font-size:28px">{{ on ? '➕' : '🛒' }}</span><div class="col">{{ on ? 'Продлить' : 'Купить' }} на {{ SUB.days }} дней</div>
      <button class="btn s y" :disabled="busy || full" @click="buy">{{ full ? 'Максимум' : SUB.stars + ' ⭐' }}</button></div>
  </div>
</template>
<style>
.sub-card.on{box-shadow:0 0 0 1px #7b8cff88,0 0 14px #7b8cff33}
</style>
