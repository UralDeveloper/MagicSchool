<script setup>
import { ref, watch, onMounted } from 'vue'
import { useGame } from '../store'
import art from '../assets/load/loadscreen.webp'
import tiny from '../assets/load/loadscreen-tiny.txt?raw'
const g = useGame()
const MIN = 2200
const shown = ref(true), fade = ref(false), imgOk = ref(false), pct = ref(8), minOk = ref(false)
const tips = ['Зелья и заклинания растут от занятий — не пропускай уроки', 'Каждые 4 часа в башне появляется новый босс', 'Альманах подскажет, где добыть любой ингредиент', 'На арене побеждай соперников и поднимайся в лигах', 'Праздник Лунариса уже скоро — готовь снаряжение']
const tip = tips[Math.floor(Math.random() * tips.length)]
function done() { if (!imgOk.value || !minOk.value || g.loading) return; pct.value = 100; fade.value = true; setTimeout(() => { shown.value = false }, 600) }
onMounted(() => {
  const im = new Image(); im.onload = im.onerror = () => { imgOk.value = true; done() }; im.src = art
  const t0 = Date.now(), iv = setInterval(() => { pct.value = Math.min(92, pct.value + (92 - pct.value) * 0.08 + 0.4); if (!shown.value || fade.value) clearInterval(iv) }, 120)
  setTimeout(() => { minOk.value = true; done() }, MIN)
})
watch(() => g.loading, done)
</script>
<template>
  <div v-if="shown" class="splash" :class="{ out: fade }" :style="{ backgroundImage: imgOk ? `url(${art})` : `url(${tiny})` }">
    <div class="sp-low"><div class="sp-tip">{{ tip }}</div><div class="sp-bar"><i :style="{ width: pct + '%' }"></i></div><div class="sp-txt">Загрузка…</div></div>
  </div>
</template>
