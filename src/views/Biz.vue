<script setup>
import { computed } from 'vue'
import { useGame } from '../store'
import { BIZ } from '../data'
import { fmt } from '../utils'
const g = useGame(), S = g.S
const inc = computed(() => Object.keys(S.biz).reduce((a, id) => a + g.bizInc(id), 0))
</script>
<template>
  <div class="card"><div class="row sp">
    <div><h3>💼 Доход</h3><div class="mut">{{ inc }} 🪙/мин · копится до 2 часов</div></div>
    <button class="btn y" :disabled="g.bizPending < 1" @click="g.act('collectBiz')">Забрать {{ fmt(g.bizPending) }} 🪙</button>
  </div></div>
  <div v-for="(b, id) in BIZ" :key="id" class="card" :class="{ lock: S.lvl < b.lvl }"><div class="row">
    <span class="ic" style="font-size:34px">{{ b.e }}</span>
    <div class="col"><b>{{ b.n }}</b> <span v-if="S.biz[id]" class="tag">ур. {{ S.biz[id] }}</span>
      <div class="mut">{{ S.lvl < b.lvl ? '🔒 нужен ур. ' + b.lvl : '+' + b.inc + ' 🪙/мин за уровень' + (S.biz[id] ? ' · сейчас ' + g.bizInc(id) : '') }}</div></div>
    <button class="btn s" :disabled="S.lvl < b.lvl" @click="g.act('buyBiz', id)">{{ S.biz[id] ? 'Улучшить' : 'Открыть' }}<br>{{ fmt(g.bizCost(id)) }} 🪙</button>
  </div></div>
</template>
