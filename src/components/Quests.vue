<script setup>
import { computed, ref } from 'vue'
import { useGame } from '../store'
import { Q_DONE, dailyList, weeklyList, dailyReward, dailyBonus, weeklyReward, weeklyBonus, dayOfQ, weekOfQ, dayEnd, weekEnd } from '../quests.js'
import { dh } from '../utils'
import Icon from './Icon.vue'
const g = useGame(), S = g.S
const open = ref(-1)   // какая группа раскрыта: 0 — ежедневные, 1 — еженедельные
// если период сменился, а действий ещё не было — показываем нулевой прогресс
const cur = (p, d, k, now) => (S.q && S.q[k] === now ? { p: S.q[p], d: S.q[d] } : { p: {}, d: [] })
const groups = computed(() => {
  const t = g.clock, L = S.lvl, dc = cur('dp', 'dd', 'day', dayOfQ(t)), wc = cur('wp', 'wd', 'wk', weekOfQ(t))
  const mk = (title, list, c, rw, bn, end) => ({ title, left: dh(end - t), n: c.d.length, rw: rw(L), bn: bn(L), list: list.map(x => ({ ...x, have: Math.min(x.need, c.p[x.kind] || 0), done: c.d.includes(x.id) })) })
  return [mk('Ежедневные', dailyList(L), dc, dailyReward, dailyBonus, dayEnd(t)), mk('Еженедельные', weeklyList(L), wc, weeklyReward, weeklyBonus, weekEnd(t))]
})
</script>
<template>
  <div v-if="S.q" class="card">
    <h3><Icon name="quests" :size="24" /> Задания</h3>
    <div class="mut">Выполните любые {{ Q_DONE }} из 5 — награда выдаётся сразу</div>
    <div v-for="(gr, gi) in groups" :key="gr.title" style="margin-top:10px">
      <button class="btn y" style="width:100%;display:flex;justify-content:space-between;align-items:center;gap:8px" @click="open = open === gi ? -1 : gi">
        <b>{{ gr.title }} задания</b><span style="font-size:12px">{{ Math.min(gr.n, Q_DONE) }}/{{ Q_DONE }} · {{ gr.left }} {{ open === gi ? '▲' : '▼' }}</span></button>
      <template v-if="open === gi">
      <div v-for="q in gr.list" :key="q.id" class="item" :class="{ lock: gr.n >= Q_DONE && !q.done }">
        <span style="font-size:22px">{{ q.e }}</span>
        <div class="col">{{ q.t }}<div class="bar" style="margin:4px 0"><i :style="{ width: q.have / q.need * 100 + '%' }"></i></div><div class="mut">{{ q.have }}/{{ q.need }}</div></div>
        <span v-if="q.done" class="tag up">✅</span>
      </div>
      <div class="mut">Каждое: +{{ gr.rw.gold }} 🪙, +{{ gr.rw.xp }} опыта. За {{ Q_DONE }}: <template v-if="gr.bn.gold">+{{ gr.bn.gold }} 🪙 </template>+{{ gr.bn.gems }} 💎<template v-if="gr.bn.dust"> +{{ gr.bn.dust }} ✨</template></div>
      </template>
    </div>
  </div>
</template>
