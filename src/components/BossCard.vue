<script setup>
import { computed, ref } from 'vue'
import { useGame } from '../store'
import { elTags } from '../elements'
import { BOSSES, BOSS_LVL, BOSS_MS, bossSlot, bossOf, bossEnd, bossStats, mechText, COS_TITLES } from '../data'
import { lootList, gearList } from '../almanac'
import { pic } from '../monpic'
import { dh } from '../utils'
const g = useGame(), S = g.S
const open = ref(false)
const slot = computed(() => bossSlot(g.clock))
const id = computed(() => bossOf(slot.value))
const b = computed(() => BOSSES[id.value])
const st = computed(() => bossStats(id.value, S.lvl))
const left = computed(() => bossEnd(slot.value) - g.clock)
const nextB = computed(() => BOSSES[bossOf(slot.value + 1)])
// S.boss читаем защитно: у старого сохранения поля может не быть
const used = computed(() => { const B = S.boss; return !!(B && typeof B === 'object' && B.slot === slot.value && B.done) })
const res = computed(() => (S.boss && S.boss.slot === slot.value && S.boss.res) || '')
const low = computed(() => S.lvl < BOSS_LVL)
const lowHp = computed(() => S.hp < g.maxHp * 0.5)
const why = computed(() => low.value ? 'Откроется на ' + BOSS_LVL + ' уровне' : used.value ? (res.value === 'win' ? 'Победа! Следующий босс через ' + dh(left.value) : 'Попытка использована, ждите следующего') : lowHp.value ? 'Нужно хотя бы половина здоровья' : '')
const loot = computed(() => lootList(b.value.loot)), gear = computed(() => gearList(b.value.gear))
const title = computed(() => b.value.title ? COS_TITLES[b.value.title].n : '')
const fmt = r => r[0] + '–' + r[1]
</script>
<template>
  <div class="card boss" :class="{ lock: low }" data-hint="boss">
    <div class="row" style="cursor:pointer" @click="open = !open">
      <div class="bpic" :class="'z-' + b.z"><img v-if="pic('boss-' + id)" :src="pic('boss-' + id)" draggable="false"><span v-else>{{ b.e }}</span></div>
      <div class="col">
        <div class="row sp"><b><GI n="ui-boss" :s="20" fb="👑" /> {{ b.n }}</b><span class="tag">{{ low ? '🔒 ' : '' }}босс</span></div>
        <div class="mut">❤️ {{ st.hp }} · урон {{ st.atk[0] }}–{{ st.atk[1] }} · {{ b.mech.map(mechText)[0] }}</div>
        <div class="mut stl"><span v-for="x in elTags(b).weak" :key="'w' + x.k" class="eltag w" :title="'Слабость: ' + x.n"><GI :n="'el-' + x.k" :s="14" :fb="x.e" />+{{ x.p }}%</span><span v-for="x in elTags(b).res" :key="'r' + x.k" class="eltag r" :title="'Сопротивление: ' + x.n"><GI :n="'el-' + x.k" :s="14" :fb="x.e" />{{ x.p }}%</span></div>
        <div class="mut">⏳ исчезнет через {{ dh(left) }} · дальше: {{ nextB.e }} {{ nextB.n }}</div>
      </div>
    </div>
    <div class="row" style="margin-top:8px">
      <button class="btn col" :disabled="low || used || lowHp" @click.stop="g.act('fightBoss')"><GI n="ui-attack" :s="20" fb="⚔️" /> Сразиться</button>
    </div>
    <div v-if="why" class="mut" style="margin-top:4px">{{ why }}</div>
    <div v-if="open" class="rdet">
      <div class="mut">{{ b.d }}</div>
      <div class="mut" style="margin-top:4px"><b>Приёмы:</b></div>
      <ul class="mech"><li v-for="(m, i) in b.mech" :key="i">{{ mechText(m) }}</li></ul>
      <div class="mut">Сила подстраивается под ваш уровень (сейчас ❤️ {{ st.hp }}). Одна попытка на окно в 4 часа, энергия не тратится.</div>
      <div class="mut" style="margin-top:6px"><b>Награда:</b> 🪙 {{ fmt(st.gold) }} · ★ {{ st.xp }} · 💎 {{ fmt(b.gems) }}<template v-if="title"> · титул «{{ title }}» (в первый раз)</template></div>
      <div class="ings">
        <div v-for="x in loot" :key="x.id" class="ing"><GI :n="x.id" :s="44" :fb="x.e" /><b>{{ x.n }}</b><span class="dp">{{ x.pct }} · ×{{ x.range }}</span></div>
        <div v-for="x in gear" :key="x.id" class="ing"><GI :n="'gear-' + x.id" :s="44" :fb="x.e" /><b :style="{ color: x.color }">{{ x.n }}</b><span class="dp">{{ x.pct }}</span></div>
      </div>
    </div>
  </div>
</template>
