<script setup>
import { ref, computed } from 'vue'
import { useGame } from '../store'
import { subActive } from '../sub'
import { COS } from '../cosmetics'
// photo — адрес аватарки (по умолчанию фото Telegram текущего игрока), fac — запасной значок факультета
const props = defineProps({ photo: String, fac: String, size: { type: Number, default: 40 }, self: Boolean })
const g = useGame()
const failed = ref(false)
const sub = computed(() => props.self && subActive(g.S, g.clock))
const cosFrame = computed(() => props.self && g.S.cos && g.S.cos.act.frame ? COS[g.S.cos.act.frame] : null)
const ev = computed(() => props.self && g.S.ev && g.S.ev.own ? g.S.ev : null)
const src = computed(() => failed.value ? '' : (props.photo || (props.self && g.tgUser && g.tgUser.photo_url) || ''))
</script>
<template>
  <span class="avatar" :class="{ 'av-sub': sub }" :style="{ width: size + 'px', height: size + 'px', fontSize: size * 0.55 + 'px', position: 'relative', overflow: cosFrame || ev && (ev.own.frame && ev.opt.frame || ev.own.crown && ev.opt.crown) ? 'visible' : undefined }">
    <img v-if="src" :src="src" referrerpolicy="no-referrer" draggable="false" @error="failed = true">
    <GI v-else :n="'fac-' + (fac || g.S.fac)" :s="size * 0.8" :fb="g.FAC[fac || g.S.fac]?.e" />
    <span v-if="cosFrame" class="av-cos" :style="{ border: cosFrame.css.border, boxShadow: cosFrame.css.shadow }"></span>
    <GI v-if="ev && ev.own.frame && ev.opt.frame" n="ev-frame" :s="size * 1.24" class="av-frame" />
    <span v-if="ev && ev.own.crown && ev.opt.crown" class="av-crown">👑</span>
  </span>
</template>
<style>
.avatar.av-sub{box-shadow:0 0 0 2px #7b8cff,0 0 8px #9fb0ff88}
</style>
