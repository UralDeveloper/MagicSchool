<script setup>
import { computed } from 'vue'
import { useGame } from '../store'
import { ITEMS, EQUIP, ZONES } from '../data'
import Icon from './Icon.vue'
import Rich from './Rich.vue'
const g = useGame()
const f = computed(() => g.S.fight)
// старый бой без loot — показываем текстовую награду
const L = computed(() => f.value && f.value.loot || null)
const items = computed(() => Object.entries(L.value && L.value.items || {}))
const gear = computed(() => (L.value && L.value.gear || []).filter(x => EQUIP[x.id]))
const head = computed(() => ({ win: ['Победа!', 'trophy'], lose: ['Поражение', null], flee: ['Бегство', null] })[f.value.over] || ['Бой окончен', null])
const zone = computed(() => f.value && ZONES[f.value.zone])
const close = () => g.act('closeFight')
const again = () => g.act('continueHunt', f.value.zone)
const quick = () => g.act('quickHunt', f.value.zone)
</script>
<template>
  <div v-if="f && f.over && !g.fightUi.busy" id="modal" class="center"><div class="box" style="text-align:center">
    <div class="mut">{{ zone ? zone.n : 'Бой' }} · {{ f.mon.n }}</div>
    <h3 style="margin:6px 0 10px">{{ f.over === 'win' ? '🏆' : f.over === 'lose' ? '💀' : '🏃' }} {{ head[0] }}</h3>
    <template v-if="L">
      <div v-if="L.gold || L.xp || items.length || gear.length" class="loot">
        <div v-if="L.gold" class="li"><Icon name="pouch" :size="40" /><b>+{{ L.gold }}</b><span class="mut">золото</span></div>
        <div v-if="L.xp" class="li"><span style="font-size:34px;line-height:40px;color:#f5c542">★</span><b>+{{ L.xp }}</b><span class="mut">опыт</span></div>
        <div v-for="[id, n] in items" :key="id" class="li"><GI :n="id" :s="40" :fb="ITEMS[id] ? ITEMS[id].e : '📦'" /><b>×{{ n }}</b><span class="mut">{{ ITEMS[id] ? ITEMS[id].n : id }}</span></div>
        <div v-for="(x, i) in gear" :key="'g' + i" class="li"><GI :n="'gear-' + x.id" :s="40" :fb="EQUIP[x.id].e" /><b>{{ EQUIP[x.id].n }}</b><span class="mut">{{ x.sold ? 'сумка полна: +' + x.sold + ' 🪙' : 'снаряжение' }}</span></div>
      </div>
      <div v-else-if="f.over === 'win'" class="mut" style="margin-bottom:10px">Добычи нет</div>
      <div v-if="L.lost" class="mut" style="margin-bottom:10px"><Icon name="pouch" :size="20" style="vertical-align:-5px" /> Потеряно: <b>{{ L.lost }}</b></div>
      <div v-else-if="f.over === 'flee'" class="mut" style="margin-bottom:10px">Вы унесли ноги без потерь</div>
    </template>
    <div v-else class="mut" style="margin-bottom:10px"><Rich :t="f.reward || 'Бой окончен'" /></div>
    <div class="row"><button class="btn col" @click="again">Продолжить охоту</button></div>
    <div class="row" style="margin-top:6px"><button class="btn g col" @click="quick"><GI n="ui-fast" :s="18" fb="⚡" /> Быстрая охота</button><button class="btn g col" @click="close">Завершить</button></div>
  </div></div>
</template>
<style scoped>
.loot{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-bottom:12px}
.li{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:78px;max-width:100px;font-size:12px;line-height:1.2}
.li b{font-size:15px}
</style>
