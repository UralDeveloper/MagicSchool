<script setup>
import { useGame } from '../store'
import { SK, SPELLS, LESSONS } from '../data'
const g = useGame(), S = g.S
const hint = (k, t) => t === 'lec' ? '⚡5' : t === 'prac' ? '⚡15 · 🪙10' : `⚡25 · 🪙30 · шанс ${Math.round(Math.min(.95, .5 + S.sk[k].l * .05) * 100)}%`
</script>
<template>
  <div v-for="(s, k) in SK" :key="k" class="card">
    <div class="row sp"><h3>{{ s.e }} {{ s.n }}</h3><span class="tag">ур. {{ S.sk[k].l }}</span></div>
    <div class="mut">{{ s.d }}</div>
    <div style="margin:8px 0"><div class="bar"><i :style="{ width: S.sk[k].xp / (S.sk[k].l * 40) * 100 + '%' }"></i></div></div>
    <div class="row wrap" style="gap:6px">
      <button v-for="(c, t) in LESSONS" :key="t" class="btn s g" @click="g.act('lesson', k, t)">{{ c[3] }}<br><span class="mut" style="font-size:11px">{{ hint(k, t) }}</span></button>
    </div>
  </div>
  <div class="card"><h3>📖 Книга заклинаний</h3>
    <div v-for="[l, n, e] in SPELLS" :key="n" class="item" :class="{ lock: S.sk.spell.l < l }">
      <span class="ic">{{ e }}</span><div class="col">{{ n }}</div>
      <span v-if="S.sk.spell.l >= l" class="tag up">изучено</span><span v-else class="tag">🔒 ур. {{ l }}</span>
    </div>
  </div>
</template>
