<script setup>
import { computed } from 'vue'
import { useGame } from '../store'
import { EVENTS, RIDDLES, BUFF_N } from '../encounters'
import { EQUIP, QUAL, STAT, ZONES, gearStats } from '../data'
import { fmt } from '../utils'
const g = useGame(), S = g.S
const ev = computed(() => S.enc && S.enc.ev && !S.fight && g.on('encounters') ? S.enc.ev : null)
const def = computed(() => ev.value ? EVENTS[ev.value.id] : null)
const zone = computed(() => ev.value ? ZONES[ev.value.z] : null)
const gear = computed(() => ev.value && ev.value.off.gear ? ev.value.off.gear : null)
const gline = it => Object.entries(gearStats(it)).map(([k, v]) => STAT[k].e + '+' + v + STAT[k].s).join(' ')
const opts = computed(() => {
  const e = ev.value, d = def.value; if (!e) return []
  if (e.id === 'sphinx') return (e.off.a || []).map((a, i) => ({ i, t: a, h: '' }))
  return d.ch.map((c, i) => ({ i, t: c.t, h: c.h, hide: c.need && !e.off[c.need] })).filter(c => !c.hide)
})
// цена варианта (если есть): показываем игроку заранее, это не секрет
const price = i => {
  const e = ev.value, o = e.off
  if (e.id === 'trader') return i === 0 && o.gear ? o.gear.price + ' 🪙' : i === 1 && o.egg ? o.egg.price + ' 🪙' : ''
  if (['altar', 'casket', 'well'].includes(e.id)) return (e.id === 'altar' && i === 0) || (e.id === 'casket' && i === 1) || (e.id === 'well' && i === 0) ? o.price + ' 🪙' : e.id === 'well' && i === 1 ? '1 💎' : ''
  if (e.id === 'trap' && i === 0) return '⚡ 3'
  return ''
}
const pick = i => g.act('encChoose', i)
const leave = () => g.act('encClose')
const goOn = () => g.act('encClose', ev.value.z)
</script>
<template>
  <div v-if="ev && def" id="modal" class="center"><div class="box" style="text-align:center">
    <div class="mut">{{ zone.n }} · событие</div>
    <div style="line-height:0;margin:6px 0"><GI :n="'enc-' + ev.id" :s="72" :fb="def.e" /></div>
    <h3 style="margin:4px 0 8px">{{ def.n }}</h3>
    <div class="mut" style="margin-bottom:10px">{{ def.d }}</div>
    <template v-if="!ev.res">
      <div v-if="ev.id === 'sphinx'" style="margin-bottom:10px"><b>{{ RIDDLES[ev.off.q][0] }}</b></div>
      <div v-if="gear" class="alm" style="text-align:left;margin-bottom:8px"><b :style="gear.inst.q ? { color: QUAL[gear.inst.q].c } : null">{{ EQUIP[gear.inst.id].e }} {{ gear.inst.q ? QUAL[gear.inst.q].n + ' ' : '' }}{{ EQUIP[gear.inst.id].n }}</b><div class="mut">{{ gline(gear.inst) }}<template v-if="gear.inst.m"> · моды: {{ gear.inst.m.length }}</template></div></div>
      <div v-if="ev.id === 'trader' && ev.off.egg" class="mut" style="margin-bottom:8px">🥚 Яйцо: {{ QUAL[ev.off.egg.r].n.toLowerCase() }}</div>
      <div v-for="o in opts" :key="o.i" class="row" style="margin-top:6px"><button class="btn col" :disabled="g.fightUi.busy" @click="pick(o.i)">{{ o.t }}<template v-if="price(o.i)"> · {{ price(o.i) }}</template><br v-if="o.h"><span v-if="o.h" class="mut" style="font-size:11px">{{ o.h }}</span></button></div>
      <div class="row" style="margin-top:6px"><button class="btn g col" @click="leave">🚶 Уйти</button></div>
    </template>
    <template v-else>
      <div style="margin-bottom:10px">{{ ev.res.t }}</div>
      <div v-if="ev.res.g.length" class="loot"><div v-for="(x, i) in ev.res.g" :key="i" class="li"><b>{{ x }}</b></div></div>
      <div class="row"><button class="btn col" @click="goOn">Продолжить охоту</button></div>
      <div class="row" style="margin-top:6px"><button class="btn g col" @click="leave">Завершить</button></div>
    </template>
    <div v-if="S.enc.buffs.length" class="mut" style="margin-top:10px;font-size:12px">Действуют: <span v-for="(b, i) in S.enc.buffs" :key="i"><GI :n="b.v < 0 ? 'curse' : 'buff-' + b.k" :s="14" :fb="BUFF_N[b.k][0]" />{{ b.v > 0 ? '+' : '' }}{{ b.v }}{{ BUFF_N[b.k][2] }} ({{ b.n }}) </span></div>
  </div></div>
</template>
