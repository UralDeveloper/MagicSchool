<script setup>
import { useGame } from '../store'
import { CHANGELOG, LAST_CHANGE } from '../changelog.js'
const g = useGame()
localStorage.setItem('ms_cl_seen', String(LAST_CHANGE))
const d = s => new Date(s).toLocaleDateString('ru', { day: 'numeric', month: 'long', year: 'numeric' })
</script>
<template>
  <div class="mhead"><h3>Обновления</h3><button class="mclose" @click="g.modal = null">✕</button></div>
  <div v-for="c in CHANGELOG" :key="c.id" class="gstep">
    <div class="row sp"><b>{{ c.title }}</b><span class="mut">{{ d(c.date) }}</span></div>
    <ul class="clist"><li v-for="(t, i) in c.items" :key="i" class="mut">{{ t }}</li></ul>
  </div>
</template>
