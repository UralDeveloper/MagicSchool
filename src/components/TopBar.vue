<script setup>
import { computed } from 'vue'
import { useGame } from '../store'
import { fmt, tm } from '../utils'
const g = useGame(), S = g.S
const fac = computed(() => g.FAC[S.fac])
const left = computed(() => g.regenMs - (g.clock - S.et))
</script>
<template>
  <header id="top">
    <div class="row sp">
      <div class="who">{{ fac.e }} {{ S.name }} <small>· {{ g.title }}, ур. {{ S.lvl }}</small></div>
      <div class="hud" style="margin:0"><span>🪙 <b>{{ fmt(S.gold) }}</b></span><span>💎 <b>{{ S.gems }}</b></span></div>
    </div>
    <div style="margin-top:6px"><div class="bar"><i :style="{ width: Math.min(100, S.xp / (S.lvl * 100) * 100) + '%' }"></i></div></div>
    <div class="row" style="margin-top:5px;font-size:12px">
      <span>❤️ {{ S.hp }}/{{ g.maxHp }}</span><div class="col"><div class="bar hp"><i :style="{ width: S.hp / g.maxHp * 100 + '%' }"></i></div></div>
      <span>🔷 {{ S.mp }}/{{ g.maxMp }}</span><div class="col"><div class="bar mp"><i :style="{ width: S.mp / g.maxMp * 100 + '%' }"></i></div></div>
    </div>
    <div class="row" style="margin-top:5px;font-size:12px">
      <span>⚡ {{ S.energy }}/{{ g.maxEn }}</span>
      <div class="col"><div class="bar en"><i :style="{ width: Math.min(100, S.energy / g.maxEn * 100) + '%' }"></i></div></div>
      <span v-if="S.energy < g.maxEn" class="mut">+1 через {{ tm(left) }}</span>
    </div>
  </header>
</template>
