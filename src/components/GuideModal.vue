<script setup>
import { ref, computed } from 'vue'
import { useGame } from '../store'
import { STEPS, UNLOCKS, TOPICS, SRC_NAME, unlocked } from '../guide.js'
import Rich from './Rich.vue'
import GI from './GI.vue'
const g = useGame(), S = g.S
const tab = ref('tasks'), open = ref(-1)
const steps = computed(() => g.steps)
const done = computed(() => steps.value.filter(s => S.guide.done[s.id]).length)
const groups = computed(() => {
  const m = {}
  for (const u of UNLOCKS) if (!u.feature || g.on(u.feature)) (m[u.group] = m[u.group] || []).push({ ...u, ok: unlocked(S, u) })
  return Object.entries(m)
})
const go = t => { g.tab = t; g.modal = null }
const rw = r => [r.gold ? '+' + r.gold + ' 🪙' : '', r.gems ? '+' + r.gems + ' 💎' : ''].filter(Boolean).join(' ')
</script>
<template>
  <div class="mhead"><h3>Путеводитель</h3><button class="mclose" @click="g.modal = null">✕</button></div>
  <div class="tabs">
    <button :class="{ on: tab === 'tasks' }" @click="tab = 'tasks'">Задания {{ done }}/{{ steps.length }}</button>
    <button :class="{ on: tab === 'open' }" @click="tab = 'open'">Открытия</button>
    <button :class="{ on: tab === 'help' }" @click="tab = 'help'">Справка</button>
  </div>
  <template v-if="tab === 'tasks'">
    <div v-for="s in steps" :key="s.id" class="gstep" :class="{ ok: S.guide.done[s.id] }">
      <div class="row sp"><b>{{ S.guide.done[s.id] ? '✅' : '▫️' }} {{ s.title }}</b><span class="mut"><Rich :t="rw(s.reward)" /></span></div>
      <div class="mut">{{ s.text }}</div>
      <button v-if="!S.guide.done[s.id]" class="btn s" style="margin-top:6px" @click="go(s.tab)">Перейти</button>
    </div>
  </template>
  <template v-else-if="tab === 'open'">
    <div v-for="[name, list] in groups" :key="name">
      <h4 class="ghead">{{ name }}</h4>
      <div v-for="u in list" :key="u.id" class="gopen" :class="{ lock: !u.ok }">
        <GI :n="u.gi" :s="30" :fb="u.fb || '✨'" />
        <div class="col"><b>{{ u.ok ? u.title : '???' }}</b><div class="mut">{{ u.ok ? u.text : 'Откроется: ' + SRC_NAME[u.src] + ' ' + u.lvl }}</div></div>
        <button v-if="u.ok" class="btn s g" @click="go(u.tab)">›</button>
      </div>
    </div>
  </template>
  <template v-else>
    <div v-for="(t, i) in TOPICS" v-show="!t.feature || g.on(t.feature)" :key="i" class="gtopic">
      <button class="btn g" style="width:100%;text-align:left" @click="open = open === i ? -1 : i">{{ t.t }}</button>
      <div v-if="open === i" class="mut" style="padding:8px 4px 4px">{{ t.x }}</div>
    </div>
  </template>
</template>
