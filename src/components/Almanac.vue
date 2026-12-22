<script setup>
import { ref, computed } from 'vue'
import { useGame } from '../store'
import { CATS, entries, have, sources, uses } from '../almanac.js'
import GI from './GI.vue'
import Icon from './Icon.vue'
const g = useGame()
const cat = ref('herb'), q = ref('')
const list = computed(() => {
  const s = q.value.trim().toLowerCase()
  const all = s ? CATS.flatMap(c => entries(c[0])) : entries(cat.value)
  return all.filter(e => !s || e.n.toLowerCase().includes(s)).map(e => ({ ...e, cnt: have(g, e), src: sources(g, e), use: uses(e) }))
})
</script>
<template>
  <div class="mhead"><h3>Альманах</h3><button class="mclose" @click="g.modal = null">✕</button></div>
  <div class="mut" style="margin-bottom:6px">Где что взять. Нажмите на источник — игра откроет нужный раздел и подсветит, куда нажать.</div>
  <input v-model="q" type="search" placeholder="Поиск по названию" style="margin-bottom:8px">
  <div v-if="!q.trim()" class="tabs">
    <button v-for="c in CATS" :key="c[0]" :class="{ on: cat === c[0] }" @click="cat = c[0]"><Icon :name="c[2]" :size="20" /> {{ c[1] }}</button>
  </div>
  <div v-for="e in list" :key="e.cat + e.id" class="alm">
    <div class="row"><GI :n="e.gi" :s="40" :fb="e.e" />
      <div class="col"><b :style="e.color ? { color: e.color } : null">{{ e.n }}</b><div v-if="e.sub" class="mut" style="font-size:12px">{{ e.sub }}</div></div>
      <span class="tag">{{ e.cat === 'gear' ? 'есть' : e.cat === 'enc' ? 'встречено' : 'у вас' }}: {{ e.cnt }}</span>
    </div>
    <button v-for="(s, i) in e.src" :key="i" class="alm-src" :class="{ lock: s.lock }" @click="g.goTo(s.t)">
      <GI v-if="/^(ui|prof)-/.test(s.ic)" :n="s.ic" :s="18" :fb="s.fb" /><Icon v-else :name="s.ic" :size="18" /><span class="col">{{ s.text }}<em v-if="s.lock"> · {{ s.lock }}</em></span><span class="go">›</span>
    </button>
    <div v-if="e.use" class="mut" style="font-size:12px;margin-top:4px">{{ e.use }}</div>
  </div>
  <div v-if="!list.length" class="mut">Ничего не найдено</div>
</template>
