<script setup>
import { computed } from 'vue'
import { useGame } from '../store'
import { fmt, tm } from '../utils'
import { xpNeed } from '../data'
import Icon from './Icon.vue'
import Avatar from './Avatar.vue'
const g = useGame(), S = g.S
const fac = computed(() => g.FAC[S.fac])
const left = computed(() => g.regenMs - (g.clock - S.et))
</script>
<template>
  <header id="top">
    <div class="row sp">
      <div class="who row" style="gap:8px;align-items:flex-start"><Avatar self :size="38" /><div>{{ S.name }} <span class="lvl">ур. {{ S.lvl }}</span><br><small>{{ g.title }}</small></div></div>
      <div class="row" style="gap:4px"><span class="cur"><Icon name="pouch" :size="20" />{{ fmt(S.gold) }}</span><span class="cur" style="min-width:56px"><Icon name="diamond" :size="18" />{{ S.gems }}</span><button v-if="g.on('guide')" class="btn s g" style="position:relative;padding:6px 10px" @click="g.modal = { type: 'guide' }">📖<i v-if="S.guide.news.length" class="gdot"></i></button></div>
    </div>
    <div style="margin-top:6px"><div class="bar"><i :style="{ width: Math.min(100, S.xp / xpNeed(S.lvl) * 100) + '%' }"></i></div></div>
    <div class="row" style="margin-top:5px;font-size:12px">
      <span><Icon name="health-potion" :size="16" /> {{ S.hp }}/{{ g.maxHp }}</span><div class="col"><div class="bar hp"><i :style="{ width: S.hp / g.maxHp * 100 + '%' }"></i></div></div>
      <span><Icon name="crystal" :size="16" /> {{ S.mp }}/{{ g.maxMp }}</span><div class="col"><div class="bar mp"><i :style="{ width: S.mp / g.maxMp * 100 + '%' }"></i></div></div>
    </div>
    <div class="row" style="margin-top:5px;font-size:12px">
      <span><Icon name="energy" :size="16" /> {{ S.energy }}/{{ g.maxEn }}</span>
      <div class="col"><div class="bar en"><i :style="{ width: Math.min(100, S.energy / g.maxEn * 100) + '%' }"></i></div></div>
      <span v-if="S.energy < g.maxEn" class="mut">+1 через {{ tm(left) }}</span>
    </div>
  </header>
</template>
