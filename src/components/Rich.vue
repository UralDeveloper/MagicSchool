<script setup>
import { computed } from 'vue'
import Icon from './Icon.vue'
// Текст с игровыми значками вместо эмодзи: 🪙 → мешочек золота, 💎 → алмаз (как в шапке)
const props = defineProps({ t: [String, Number], size: { type: Number, default: 16 } })
const MAP = { '🪙': 'pouch', '💎': 'diamond' }
const parts = computed(() => String(props.t ?? '').split(/(🪙|💎)/).filter(Boolean).map(s => MAP[s] ? { i: MAP[s] } : { s }))
</script>
<template><template v-for="(p, k) in parts" :key="k"><Icon v-if="p.i" :name="p.i" :size="size" style="vertical-align:-3px" /><template v-else>{{ p.s }}</template></template></template>
