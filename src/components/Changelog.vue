<script setup>
import { useGame } from '../store'
import { CHANGELOG, LAST_CHANGE, VERSION } from '../changelog.js'
const g = useGame()
localStorage.setItem('ms_cl_seen', String(LAST_CHANGE))
</script>
<template>
  <div class="mhead"><h3>Обновления · v{{ VERSION }}</h3><button class="mclose" @click="g.modal = null">✕</button></div>
  <div v-for="c in CHANGELOG" :key="c.id" class="gstep">
    <div class="row sp"><b>{{ c.title }}</b><span class="tag">v{{ c.v }}</span></div>
    <ul class="clist"><li v-for="(t, i) in c.items" :key="i" class="mut">{{ t }}</li></ul>
  </div>
</template>
