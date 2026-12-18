<script setup>
import { computed } from 'vue'
import { useGame } from '../store'
import { NEWS, UNLOCK_BY_ID } from '../guide.js'
import GI from './GI.vue'
const g = useGame()
const id = computed(() => g.S.guide.news[0])
const n = computed(() => NEWS[id.value] || UNLOCK_BY_ID[id.value])
const ok = () => g.act('ackNews', id.value)
const go = () => { const t = n.value.tab; ok(); if (t) g.tab = t }
const more = computed(() => g.S.guide.news.length - 1)
</script>
<template>
  <div v-if="n" id="modal" class="center"><div class="box" style="text-align:center">
    <div class="mut">{{ id === 'intro' ? 'Путеводитель' : 'Открыто новое!' }}</div>
    <div style="margin:8px 0"><GI :n="n.gi" :s="64" :fb="n.fb || '✨'" /></div>
    <h3 style="margin:0 0 6px">{{ n.title }}</h3>
    <div class="mut" style="margin-bottom:12px">{{ n.text }}</div>
    <div class="row"><button class="btn g col" @click="ok">{{ more > 0 ? 'Далее (' + more + ')' : 'Отлично' }}</button><button v-if="n.tab" class="btn col" @click="go">Перейти</button><button v-else class="btn col" @click="ok(); g.modal = { type: 'guide' }">Путеводитель</button></div>
  </div></div>
</template>
