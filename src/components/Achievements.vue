<script setup>
import { ref, computed } from 'vue'
import { useGame } from '../store'
import { ACH, achRank, achGold, achGems, besList, BES_STEPS, BES_GOLD, MECH_TXT } from '../achievements.js'
import { GEAR_DROPS } from '../data'
import { lootList, gearList } from '../almanac.js'
import { pic } from '../monpic.js'
import { fmt } from '../utils'
import Icon from './Icon.vue'
const g = useGame(), S = g.S
const tab = ref('ach')
const rows = computed(() => ACH.map(a => {
  const v = a.g(S), r = achRank(S, a), got = (S.ach || {})[a.id] || 0, next = a.th[r]
  const prev = r ? a.th[r - 1] : 0
  return { ...a, v, r, got, next, pct: next ? Math.max(0, Math.min(100, Math.round((v - prev) / (next - prev) * 100))) : 100 }
}))
const total = computed(() => rows.value.reduce((s, x) => s + x.got, 0))
const mons = computed(() => besList().map(m => {
  const w = (S.bes || {})[m.key] || 0, nx = BES_STEPS.find(t => t > w)
  return { ...m, w, nx, loot: w >= 10 ? lootList(m.loot) : [], gear: w >= 10 ? gearList(m.boss ? m.gear : GEAR_DROPS[m.id]) : [], mech: (m.mech || []).map(x => MECH_TXT[x.t] || x.t) }
}))
const open = ref('')
</script>
<template>
  <div class="mhead"><h3>{{ tab === 'ach' ? 'Достижения' : 'Бестиарий' }}</h3><button class="mclose" @click="g.modal = null">✕</button></div>
  <div class="tabs">
    <button :class="{ on: tab === 'ach' }" @click="tab = 'ach'">🏅 Достижения</button>
    <button :class="{ on: tab === 'bes' }" @click="tab = 'bes'">📖 Бестиарий</button>
  </div>
  <template v-if="tab === 'ach'">
    <div class="mut" style="margin-bottom:6px">Получено рангов: {{ total }} из {{ ACH.length * 5 }}. За ранг: золото, за 3 и 5 ранги ещё 💎, за 5 ранг — титул.</div>
    <div v-for="a in rows" :key="a.id" class="alm">
      <div class="row sp"><b>{{ a.e }} {{ a.n }}</b><span class="tag">ранг {{ a.r }}/5</span></div>
      <div class="mut" style="font-size:12px">{{ a.d }}: {{ fmt(a.v) }}<span v-if="a.next"> / {{ fmt(a.next) }}</span></div>
      <div class="bar" style="margin:4px 0"><i :style="{ width: a.pct + '%' }"></i></div>
      <div class="mut" style="font-size:12px">
        <span v-for="r in 5" :key="r" :style="{ opacity: a.got >= r ? 1 : .55, marginRight: '8px', whiteSpace: 'nowrap' }">{{ a.got >= r ? '✔' : '○' }} {{ fmt(a.th[r - 1]) }}: {{ achGold(r) }} 🪙<template v-if="achGems(r)"> +1 💎</template><template v-if="r === 5"> + титул «{{ a.t }}»</template></span>
      </div>
    </div>
  </template>
  <template v-else>
    <div class="mut" style="margin-bottom:6px">Побеждайте монстров, чтобы узнать о них больше: 1 победа — портрет и описание, 5 — механики, 10 — дроп, 25 — {{ BES_GOLD }} 🪙, 50 — титул.</div>
    <div v-for="m in mons" :key="m.key" class="alm" @click="open = open === m.key ? '' : m.key">
      <div class="row">
        <div style="width:44px;text-align:center;font-size:30px"><img v-if="m.w > 0 && pic(m.pic)" :src="pic(m.pic)" style="width:44px;height:44px;object-fit:contain" draggable="false"><span v-else>{{ m.w > 0 ? m.e : '❔' }}</span></div>
        <div class="col"><b>{{ m.w > 0 ? m.n : '???' }}</b><div class="mut" style="font-size:12px">{{ m.zn }} · побед: {{ m.w }}<span v-if="m.nx"> · следующее открытие на {{ m.nx }}</span></div></div>
        <span class="tag">{{ m.w >= 50 ? '★' : m.w >= 25 ? '✔' : '' }}</span>
      </div>
      <template v-if="open === m.key">
        <div v-if="m.w >= 1" class="mut" style="font-size:12px;margin-top:4px">{{ m.d }}</div>
        <div v-if="m.w >= 5" class="mut" style="font-size:12px;margin-top:4px">❤️ {{ m.hp }} · ⚔️ {{ m.atk[0] }}–{{ m.atk[1] }} · 🪙 {{ m.gold[0] }}–{{ m.gold[1] }} · ✨ {{ m.xp }}<span v-if="m.mech.length"> · {{ m.mech.join(', ') }}</span></div>
        <div v-if="m.w >= 10" class="mut" style="font-size:12px;margin-top:4px">Дроп:
          <span v-for="l in m.loot" :key="l.id" style="margin-right:8px">{{ l.e }} {{ l.n }} {{ l.pct }}</span>
          <span v-for="l in m.gear" :key="l.id" style="margin-right:8px">{{ l.e }} {{ l.n }} {{ l.pct }}</span>
        </div>
        <div v-if="m.w < 10" class="mut" style="font-size:12px;margin-top:4px">Новые сведения откроются после {{ m.nx }} побед.</div>
      </template>
    </div>
  </template>
</template>
