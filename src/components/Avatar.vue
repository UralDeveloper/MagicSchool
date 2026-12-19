<script setup>
import { ref, computed } from 'vue'
import { useGame } from '../store'
// photo — адрес аватарки (по умолчанию фото Telegram текущего игрока), fac — запасной значок факультета
const props = defineProps({ photo: String, fac: String, size: { type: Number, default: 40 }, self: Boolean })
const g = useGame()
const failed = ref(false)
const ev = computed(() => props.self && g.S.ev && g.S.ev.own ? g.S.ev : null)
const src = computed(() => failed.value ? '' : (props.photo || (props.self && g.tgUser && g.tgUser.photo_url) || ''))
</script>
<template>
  <span class="avatar" :style="{ width: size + 'px', height: size + 'px', fontSize: size * 0.55 + 'px', position: 'relative', overflow: ev && (ev.own.frame && ev.opt.frame || ev.own.crown && ev.opt.crown) ? 'visible' : undefined }">
    <img v-if="src" :src="src" referrerpolicy="no-referrer" draggable="false" @error="failed = true">
    <GI v-else :n="'fac-' + (fac || g.S.fac)" :s="size * 0.8" :fb="g.FAC[fac || g.S.fac]?.e" />
    <GI v-if="ev && ev.own.frame && ev.opt.frame" n="ev-frame" :s="size * 1.24" class="av-frame" />
    <span v-if="ev && ev.own.crown && ev.opt.crown" class="av-crown">👑</span>
  </span>
</template>
