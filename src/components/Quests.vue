<script setup>
import { useGame } from '../store'
import { Q_DONE } from '../quests.js'
import { useQuestGroups } from '../questsView.js'
import Icon from './Icon.vue'
const g = useGame(), S = g.S
const groups = useQuestGroups()
</script>
<template>
  <div v-if="S.q" class="card">
    <h3><Icon name="quests" :size="24" /> Задания</h3>
    <div class="row" style="gap:8px;margin-top:8px">
      <button v-for="(gr, gi) in groups" :key="gr.title" class="btn y" style="flex:1;min-width:0;padding:10px 6px" @click="g.modal = { type: 'quests', i: gi }">
        {{ gr.title }}<br><span style="font-size:11px">{{ Math.min(gr.n, Q_DONE) }}/{{ Q_DONE }} · {{ gr.left }}</span>
      </button>
    </div>
  </div>
</template>
