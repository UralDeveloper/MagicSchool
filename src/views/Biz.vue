<script setup>
import { computed } from 'vue'
import { useGame } from '../store'
import { BIZ, BIZ_MAX, BIZ_HOURS } from '../data'
import { fmt } from '../utils'
const g = useGame(), S = g.S
const inc = computed(() => Object.keys(S.biz).reduce((a, id) => a + g.bizInc(id), 0))
</script>
<template>
  <Banner title="Бизнес" sub="Пассивный доход" icon="business" />
  <div class="card"><div class="row sp">
    <div><h3><Icon name="chest" :size="24" /> Доход</h3><div class="mut">{{ inc }} <Icon name="pouch" :size="14" />/час · копится до {{ BIZ_HOURS }} часов</div></div>
    <button class="btn y" :disabled="g.bizPending < 1" @click="g.act('collectBiz')">Забрать {{ fmt(g.bizPending) }} <Icon name="pouch" :size="14" /></button>
  </div></div>
  <div v-for="(b, id) in BIZ" :key="id" class="card" :class="{ lock: S.lvl < b.lvl }"><div class="row">
    <GI :n="'biz-' + id" :s="48" :fb="b.e" />
    <div class="col"><b>{{ b.n }}</b> <span v-if="S.biz[id]" class="tag">ур. {{ S.biz[id] }}</span>
      <div class="mut"><template v-if="S.lvl < b.lvl">🔒 нужен ур. {{ b.lvl }}</template><template v-else>+{{ b.inc }} <Icon name="pouch" :size="14" />/час за уровень<template v-if="S.biz[id]"> · сейчас {{ g.bizInc(id) }}</template></template></div></div>
    <button class="btn s" :disabled="S.lvl < b.lvl || S.biz[id] >= BIZ_MAX" @click="g.act('buyBiz', id)"><template v-if="S.biz[id] >= BIZ_MAX">Максимум</template><template v-else>{{ S.biz[id] ? 'Улучшить' : 'Открыть' }}<br>{{ fmt(g.bizCost(id)) }} <Icon name="pouch" :size="14" /></template></button>
  </div></div>
</template>
