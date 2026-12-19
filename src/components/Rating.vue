<script setup>
import { ref, onMounted } from 'vue'
import { useGame } from '../store'
import api from '../api'
import Avatar from './Avatar.vue'
import { fmt } from '../utils'
const g = useGame(), list = ref([]), rank = ref(null), state = ref(api.remote ? 'load' : 'off')
const load = async () => { state.value = 'load'; try { const r = await api.top(); list.value = r.top; rank.value = r.rank; state.value = 'ok' } catch (e) { state.value = 'err' } }
onMounted(() => { if (api.remote) load() })
</script>
<template>
  <div class="card">
    <div class="row sp"><h3><Icon name="trophy" :size="24" /> Рейтинг игроков</h3><button v-if="api.remote" class="btn s g" @click="load"><Icon name="refresh" :size="16" /></button></div>
    <div v-if="state === 'off'" class="mut">Рейтинг доступен при игре через Telegram.</div>
    <div v-else-if="state === 'load'" class="mut">Загрузка…</div>
    <div v-else-if="state === 'err'" class="mut">Не удалось загрузить рейтинг.</div>
    <template v-else>
      <div v-if="rank" class="mut" style="margin-bottom:4px">Ваше место: <b style="color:var(--ac2)">{{ rank }}</b></div>
      <div v-for="(p, i) in list" :key="i" class="item" :class="{ meRow: p.me }">
        <span class="rk">{{ i + 1 }}</span>
        <Avatar :photo="p.photo" :fac="p.fac" :size="34" />
        <div class="col">{{ p.name }}<div class="mut"><template v-if="p.title">{{ p.title }} · </template>ур. {{ p.level }}</div></div>
        <span class="tag"><Icon name="pouch" :size="14" /> {{ fmt(p.gold) }}</span>
      </div>
      <div v-if="!list.length" class="mut">Пока никого нет.</div>
    </template>
  </div>
</template>
