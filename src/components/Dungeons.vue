<script setup>
import { computed } from 'vue'
import { useGame } from '../store'
import { ITEMS } from '../data'
import { DG, DIFFS, DUNGEONS, dgLevel, dgPlan } from '../dungeons'
const g = useGame(), S = g.S
const D = computed(() => S.dg || { run: null, day: -1, runs: 0, chest: { day: -1 }, first: {} })
const today = computed(() => Math.floor(g.clock / 864e5))
const left = computed(() => D.value.day === today.value ? Math.max(0, DG.perDay - D.value.runs) : DG.perDay)
const chestReady = computed(() => D.value.chest.day !== today.value)
const R = computed(() => D.value.run)
const live = computed(() => !!(S.fight && S.fight.dg && !S.fight.over))
const T = computed(() => R.value && DUNGEONS[R.value.id])
const plan = computed(() => R.value ? dgPlan(R.value.diff) : [])
const ico = { mob: '⚔️', elite: '💀', boss: '👑' }
const hpNow = computed(() => R.value ? Math.min(R.value.hp, g.maxHp) : 0)
const mpNow = computed(() => R.value ? Math.min(R.value.mp, g.maxMp) : 0)
const hoursLeft = computed(() => R.value ? Math.max(0, Math.ceil((R.value.exp - g.clock) / 36e5)) : 0)
const canGo = (id, df) => S.lvl >= dgLevel(id, df) && left.value > 0 && S.energy >= DG.energy
const abandon = () => { if (confirm('Бросить забег? Потраченная энергия не вернётся, сундука не будет.')) g.act('dgAbandon') }
</script>
<template>
  <div class="card">
    <div class="row sp"><h3>🕳️ Подземелья</h3><span class="tag">забегов сегодня: {{ left }}/{{ DG.perDay }}</span></div>
    <div class="mut">Забег стоит <b>{{ DG.energy }}</b> энергии. HP и мана переносятся между этапами, здоровье не восстанавливается, расходников не больше {{ DG.items }} на забег. Из боя уйти нельзя, между боями можно выйти и продолжить в течение {{ DG.hours }} ч. Сундук наград раз в сутки: <b>{{ chestReady ? 'доступен' : 'уже получен (повтор даёт 50% золота и опыта, без уникальной добычи)' }}</b>.</div>
  </div>

  <div v-if="R && T" class="card">
    <div class="row sp"><h3>{{ T.e }} {{ T.n }}</h3><span class="tag">{{ DIFFS[R.diff].e }} {{ DIFFS[R.diff].n }}</span></div>
    <div class="mut">Этап {{ R.stage + 1 }}/{{ plan.length }} · осталось {{ hoursLeft }} ч · расходников {{ R.items }}/{{ DG.items }}</div>
    <div class="row" style="gap:6px;margin:8px 0"><span v-for="(p, i) in plan" :key="i" class="tag" :style="{ opacity: i < R.stage ? .45 : 1, outline: i === R.stage ? '2px solid var(--ac)' : 'none' }">{{ i < R.stage ? '✔' : ico[p] }}</span></div>
    <div class="bar hp"><i :style="{ width: hpNow / g.maxHp * 100 + '%' }"></i></div>
    <div class="row sp mut" style="font-size:12px;margin:2px 0 8px"><span>❤️ {{ hpNow }}/{{ g.maxHp }}</span><span><GI n="ui-mana" :s="14" fb="🔷" /> {{ mpNow }}/{{ g.maxMp }}</span></div>
    <template v-if="R.ev">
      <div class="mut" style="margin-bottom:6px">🎲 Событие: тайник. Выберите награду.</div>
      <div class="row"><button class="btn col" @click="g.act('dgEvent', 'hp')">❤️ +{{ DG.eventHp * 100 }}% здоровья</button><button class="btn g col" @click="g.act('dgEvent', 'res')"><GI :n="T.res[0]" :s="20" :fb="ITEMS[T.res[0]].e" /> {{ ITEMS[T.res[0]].n }} ×{{ DG.eventRes }}</button></div>
    </template>
    <div v-else class="row">
      <button class="btn col" :disabled="!!S.fight" @click="g.act('dgFight')">{{ R.stage ? 'Продолжить' : 'В бой' }}</button>
      <button class="btn g col" :disabled="live" @click="g.act('dgLeave')">Выйти</button>
      <button class="btn g col" :disabled="live" @click="abandon">Бросить</button>
    </div>
  </div>

  <div v-for="(t, id) in DUNGEONS" :key="id" class="card" :class="{ lock: S.lvl < t.lvl }">
    <div class="row sp"><h3>{{ t.e }} {{ t.n }}</h3><span class="tag">{{ S.lvl < t.lvl ? '🔒 ' : '' }}ур. {{ t.lvl }}+</span></div>
    <div class="mut">Сундук: 🪙 {{ t.gold }} · ★ {{ t.xp }} · <GI :n="t.res[0]" :s="18" :fb="ITEMS[t.res[0]].e" /> {{ ITEMS[t.res[0]].n }} ×{{ t.res[1] }} (героика ×1.5, кошмар ×2)</div>
    <div v-for="(df, k) in DIFFS" :key="k" class="row sp" style="margin-top:6px">
      <div class="col"><b>{{ df.e }} {{ df.n }}</b> <span v-if="D.first[id + ':' + k]" class="tag">✔ пройдено</span><span v-else class="tag">первое прохождение +{{ DG.firstGems }} 💎</span>
        <div class="mut" style="font-size:12px">{{ df.stages }} этапов · ур. {{ dgLevel(id, k) }} · комплект {{ Math.round(df.gear * 100) }}% · пыль ×{{ df.dust }}</div></div>
      <button class="btn s" :disabled="!!R || !!S.fight || !canGo(id, k)" @click="g.act('dgStart', id, k)">Войти</button>
    </div>
  </div>
</template>
