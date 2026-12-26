<script setup>
import { ref, computed } from 'vue'
import { useGame } from '../store'
import { ADS, ADS_KINDS } from '../ads.js'
import { adsLeft } from '../engine/engine.js'
import { provider } from '../adsProvider.js'
const props = defineProps({ kinds: { type: Array, default: () => Object.keys(ADS_KINDS) }, title: { type: String, default: 'Реклама за награду' } })
const g = useGame(), S = g.S
const busy = ref(''), left = ref(0)
const info = computed(() => adsLeft(S, g.clock))
const list = computed(() => props.kinds.filter(k => ADS_KINDS[k]))
const why = k => {
  if (busy.value) return 'Идёт просмотр'
  if (!info.value.left) return 'Лимит на сегодня исчерпан'
  if (info.value.wait) return 'Через ' + info.value.wait + ' с'
  if (k === 'energy' && S.energy >= g.maxEn) return 'Энергия полная'
  if (k === 'crystal' && S.clicker.e >= 100) return 'Кристалл полон'
  if (k === 'loot' && (S.enc.buffs || []).some(b => b.k === 'gold' && b.v >= ADS.mul)) return 'Уже действует'
  return ''
}
// билет у сервера -> ролик (провайдер) -> получение награды; выдаёт и проверяет всё сервер
async function watch(k) {
  if (why(k)) return
  busy.value = k
  try {
    await g.act('adStart', k)
    if (!S.ads || !S.ads.tk || S.ads.tk.k !== k) return
    const ok = await provider.show(k, s => { left.value = s })
    if (ok) { await new Promise(r => setTimeout(r, 1000)); await g.act('adClaim', k) }
  } finally { busy.value = ''; left.value = 0 }
}
</script>
<template>
  <div v-if="g.on('ads')" class="card ads">
    <div class="row sp"><h3>📺 {{ title }}</h3><span class="mut">Сегодня: {{ ADS.daily - info.left }}/{{ ADS.daily }}</span></div>
    <div v-for="k in list" :key="k" class="row sp" style="margin-top:8px">
      <div class="col"><b>{{ ADS_KINDS[k].e }} {{ ADS_KINDS[k].n }}</b><span class="mut">{{ ADS_KINDS[k].d() }}</span></div>
      <button class="btn s y" :disabled="!!why(k)" @click="watch(k)">{{ busy === k ? (left ? 'Ещё ' + left + ' с' : '...') : why(k) || 'Смотреть' }}</button>
    </div>
    <div v-if="busy && left" class="mut" style="margin-top:6px">Ролик идёт: награда придёт через {{ left }} с. Не закрывайте окно.</div>
  </div>
</template>
