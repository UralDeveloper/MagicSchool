<script setup>
import { computed, ref } from 'vue'
import { useGame } from '../store'
import { COS, COS_KINDS, cosTitleKey } from '../cosmetics'
import { PACKS } from '../shop'
import api from '../api'
import { tg } from '../tg'
const g = useGame(), S = g.S
const canPay = !!tg && api.remote
const own = id => !!(S.cos && S.cos.own[id])
const act = k => (S.cos && S.cos.act[k]) || ''
const on = (id, c) => c.k === 'title' ? S.ttl === cosTitleKey(id) : act(c.k) === id
// позиции, продаваемые отдельно (пак cs_*); остальные видны только после получения из наборов
const stars = id => { const e = Object.entries(PACKS).find(([, p]) => p.cos === id && !p.back && !p.fest); return e ? { pack: e[0], stars: e[1].stars } : null }
const groups = computed(() => Object.keys(COS_KINDS).map(k => ({ k, n: COS_KINDS[k], list: Object.entries(COS).filter(([id, c]) => c.k === k && (own(id) || stars(id))).map(([id, c]) => ({ id, ...c, s: stars(id) })) })))
const busy = ref('')
async function buy(pack) {
  if (busy.value) return
  busy.value = pack
  try {
    const link = await api.invoice(pack)
    tg.openInvoice(link, st => { busy.value = ''; if (st === 'paid') g.toast('⭐ Оплата прошла, зачисляем…') })
  } catch (e) { busy.value = ''; g.toast(e.message || 'Не удалось создать счёт') }
}
</script>
<template>
  <div class="card"><h3>✨ Косметика</h3>
    <div class="mut">Рамки, титулы и фоны профиля. Только внешний вид: на силу героя не влияют.</div>
    <template v-for="gr in groups" :key="gr.k">
      <div v-if="gr.list.length" class="mut" style="margin-top:8px"><b>{{ gr.n }}</b></div>
      <div v-for="c in gr.list" :key="c.id" class="item">
        <span v-if="c.k === 'frame'" class="cos-ring" :style="{ border: c.css.border, boxShadow: c.css.shadow }">{{ c.e }}</span>
        <span v-else-if="c.k === 'bg'" class="cos-ring sq" :style="{ background: c.css }">{{ c.e }}</span>
        <span v-else style="font-size:26px">{{ c.e }}</span>
        <div class="col">{{ c.n }}<div class="mut">{{ c.d }}</div></div>
        <button v-if="own(c.id)" class="btn s g" @click="on(c.id, c) ? g.act('cosUnequip', c.k) : g.act('cosEquip', c.id)">{{ on(c.id, c) ? 'Снять' : 'Надеть' }}</button>
        <button v-else-if="canPay" class="btn s y" :disabled="!!busy" @click="buy(c.s.pack)">{{ c.s.stars }} ⭐</button>
        <span v-else class="mut">{{ c.s.stars }} ⭐</span>
      </div>
    </template>
  </div>
</template>
<style>
.cos-ring{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:50%;font-size:16px;flex:none}
.cos-ring.sq{border-radius:8px}
.av-cos{position:absolute;inset:-3px;border-radius:50%;pointer-events:none}
</style>
