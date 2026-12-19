<script setup>
import { computed } from 'vue'
import { useGame } from '../store'
import { Q_DONE } from '../quests.js'
import { useQuestGroups } from '../questsView.js'
const g = useGame()
const groups = useQuestGroups()
const gr = computed(() => groups.value[g.modal && g.modal.i === 1 ? 1 : 0])
</script>
<template>
  <div class="mhead"><h3>{{ gr.title }} задания</h3><button class="mclose" @click="g.modal = null">✕</button></div>
  <div class="row sp"><span class="mut">Выполните любые {{ Q_DONE }} из 5 — награда выдаётся сразу</span><span class="tag" :class="{ up: gr.n >= Q_DONE }">{{ Math.min(gr.n, Q_DONE) }}/{{ Q_DONE }} · сброс через {{ gr.left }}</span></div>
  <div v-for="q in gr.list" :key="q.id" class="item" :class="{ lock: gr.n >= Q_DONE && !q.done }">
    <span style="font-size:22px">{{ q.e }}</span>
    <div class="col">{{ q.t }}<div class="bar" style="margin:4px 0"><i :style="{ width: q.have / q.need * 100 + '%' }"></i></div><div class="mut">{{ q.have }}/{{ q.need }}</div></div>
    <span v-if="q.done" class="tag up">✅</span>
  </div>
  <div class="mut">Каждое: +{{ gr.rw.gold }} 🪙, +{{ gr.rw.xp }} опыта. За {{ Q_DONE }}: <template v-if="gr.bn.gold">+{{ gr.bn.gold }} 🪙 </template>+{{ gr.bn.gems }} 💎<template v-if="gr.bn.dust"> +{{ gr.bn.dust }} ✨</template></div>
</template>
