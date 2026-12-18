<script setup>
import { computed } from 'vue'
const files = import.meta.glob('../assets/ui/icons/*.webp', { eager: true, query: '?url', import: 'default' })
const props = defineProps({ name: String, size: { type: Number, default: 20 } })
const src = computed(() => files[`../assets/ui/icons/${props.name}.webp`])
</script>
<template><img class="ic-img" :src="src" :alt="name" :width="size" :height="size" draggable="false"></template>
