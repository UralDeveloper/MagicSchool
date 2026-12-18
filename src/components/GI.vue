<script setup>
import { computed } from 'vue'
// Игровая иконка из src/assets/ui/game/<n>.webp; если файла нет — запасной эмодзи (fb)
const files = import.meta.glob('../assets/ui/game/*.webp', { eager: true, query: '?url', import: 'default' })
const props = defineProps({ n: String, s: { type: Number, default: 28 }, fb: String })
const src = computed(() => files[`../assets/ui/game/${props.n}.webp`])
</script>
<template>
  <img v-if="src" class="gi" :src="src" :alt="n" :width="s" :height="s" draggable="false">
  <span v-else class="gi gi-fb" :style="{ fontSize: s * 0.8 + 'px', width: s + 'px' }">{{ fb }}</span>
</template>
