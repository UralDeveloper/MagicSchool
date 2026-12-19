<script setup>
import { computed } from 'vue'
import { useGame } from '../store'
import { STEPS } from '../guide.js'
const g = useGame()
const step = computed(() => g.steps.find(s => !g.S.guide.done[s.id]))
</script>
<template>
  <div v-if="step" class="goal">
    <div class="col"><small class="mut">Задание {{ g.steps.indexOf(step) + 1 }}/{{ g.steps.length }}</small><div><b>{{ step.title }}</b></div></div>
    <button v-if="g.tab !== step.tab" class="btn s" @click="g.tab = step.tab">Перейти</button>
    <button v-else class="btn s g" @click="g.modal = { type: 'guide' }">Как?</button>
  </div>
</template>
