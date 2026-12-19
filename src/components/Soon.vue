<script setup>
import { computed } from 'vue'
import { useGame } from '../store'
// «Скоро: <функция>, <дата>» для функций, у которых админ включил анонс. keys — показывать только эти
const props = defineProps({ keys: Array })
const g = useGame()
const list = computed(() => g.announced.filter(a => !props.keys || props.keys.includes(a.key)))
const when = at => new Date(at).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
</script>
<template>
  <div v-for="a in list" :key="a.key" class="card soon">🕒 Скоро: <b>{{ a.name }}</b>, {{ when(a.at) }}</div>
</template>
