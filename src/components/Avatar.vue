<script setup>
import { ref, computed } from 'vue'
import { useGame } from '../store'
// photo — адрес аватарки (по умолчанию фото Telegram текущего игрока), fac — запасной значок факультета
const props = defineProps({ photo: String, fac: String, size: { type: Number, default: 40 }, self: Boolean })
const g = useGame()
const failed = ref(false)
const src = computed(() => failed.value ? '' : (props.photo || (props.self && g.tgUser && g.tgUser.photo_url) || ''))
</script>
<template>
  <span class="avatar" :style="{ width: size + 'px', height: size + 'px', fontSize: size * 0.55 + 'px' }">
    <img v-if="src" :src="src" referrerpolicy="no-referrer" draggable="false" @error="failed = true">
    <GI v-else :n="'fac-' + (fac || g.S.fac)" :s="size * 0.8" :fb="g.FAC[fac || g.S.fac]?.e" />
  </span>
</template>
