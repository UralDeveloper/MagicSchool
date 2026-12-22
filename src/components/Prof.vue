<script setup>
import { computed, ref } from 'vue'
import { useGame } from '../store'
import { PROF, PF, PB_N, PSLOT, MATS, EQUIP, ITEMS, HERBS, RARITY, profNeed, profMul, profBonus } from '../data'
import { profLv } from '../engine/engine'
import { tm } from '../utils'
const g = useGame(), S = g.S
const P = computed(() => S.prof || { p: {}, main: '', sub: '', at: 0, n: 0 })
const open = computed(() => S.lvl >= PF.lvl)
const ids = Object.keys(PROF)
const lv = id => (P.value.p[id] ? P.value.p[id].l : 1)
const xp = id => (P.value.p[id] ? P.value.p[id].xp : 0)
const role = id => (P.value.main === id ? 'Основная ×' + PF.mainMul : P.value.sub === id ? 'Второстепенная ×' + PF.subMul : '')
const pickMain = ref(''), pickSub = ref('')
const pend = computed(() => ({ main: pickMain.value || P.value.main, sub: pickSub.value === '-' ? '' : (pickSub.value || P.value.sub) }))
const wait = computed(() => P.value.main ? Math.max(0, P.value.at + PF.chg.hours * 36e5 - g.clock) : 0)
const changed = computed(() => pend.value.main && (pend.value.main !== P.value.main || pend.value.sub !== P.value.sub))
const bad = computed(() => !pend.value.main || pend.value.main === pend.value.sub)
const k = computed(() => pend.value.main === P.value.main ? PF.chg.subK : 1)
const costG = computed(() => (P.value.main ? Math.round(PF.chg.gold * k.value) : 0)), costD = computed(() => (P.value.main ? Math.ceil(PF.chg.gems * k.value) : 0))
const apply = async pay => { await g.act('profSet', pend.value.main, pend.value.sub, pay); pickMain.value = pickSub.value = '' }
const fmtB = (key, v) => PB_N[key][2] === '%' ? '+' + Math.round(v * 1000) / 10 + '%' : '+' + Math.round(v * 10) / 10
// бонусы профессии: сейчас (с учётом роли) и на максимуме
const bonuses = id => Object.keys(PF.per[id] || {}).map(key => ({ key, now: profBonus(id, key, lv(id), profMul(P.value, id)), max: profBonus(id, key, PF.max, PF.mainMul) }))
const comps = id => Object.entries(MATS).filter(([, m]) => m.pc && m.pc.prof === id).map(([cid, m]) => ({ id: cid, ...m, ...m.pc })).sort((a, b) => a.pl - b.pl)
const gears = id => Object.entries(EQUIP).filter(([, it]) => it.pf && it.pf[0] === id).map(([gid, it]) => ({ id: gid, ...it })).sort((a, b) => a.pf[1] - b.pf[1])
const ingTxt = ing => Object.entries(ing).map(([i, n]) => (ITEMS[i] ? ITEMS[i].e + ITEMS[i].n : i) + ' ×' + n + ' (' + g.have(i) + ')').join(', ')
const canC = c => lv(c.prof) >= c.pl && S.gold >= c.gold && Object.entries(c.ing).every(([i, n]) => g.have(i) >= n)
const sel = ref('')
</script>
<template>
  <div v-if="!open" class="card"><h3>⚒️ Профессии закрыты</h3><div class="mut">Профессии открываются с {{ PF.lvl }} уровня героя. Сейчас у вас {{ S.lvl }}.</div></div>
  <template v-else>
    <div class="card" data-hint="prof">
      <h3><GI n="ui-prof" :s="22" fb="⚒️" /> Специализация</h3>
      <div class="mut" style="font-size:12px">Растить можно все профессии. Бонусы работают у основной (×{{ PF.mainMul }}) и второстепенной (×{{ PF.subMul }}). Рецепты открываются от уровня любой профессии. Компоненты других профессий покупайте на аукционе.</div>
      <div class="row" style="flex-wrap:wrap;margin-top:6px"><span class="mut">Основная:</span>
        <button v-for="id in ids" :key="id" class="btn s" :class="pend.main === id ? 'y' : 'g'" :disabled="!!(P.main && wait)" @click="pickMain = id"><GI :n="PROF[id].gi" :s="18" :fb="PROF[id].e" /> {{ PROF[id].n }}</button></div>
      <div class="row" style="flex-wrap:wrap;margin-top:6px"><span class="mut">Второстепенная:</span>
        <button class="btn s" :class="!pend.sub ? 'y' : 'g'" :disabled="!!(P.main && wait)" @click="pickSub = '-'">нет</button>
        <button v-for="id in ids" :key="id" class="btn s" :class="pend.sub === id ? 'y' : 'g'" :disabled="!!(P.main && wait) || pend.main === id" @click="pickSub = id"><GI :n="PROF[id].gi" :s="18" :fb="PROF[id].e" /> {{ PROF[id].n }}</button></div>
      <div v-if="P.main && wait" class="mut" style="margin-top:6px">Смена специализации через {{ tm(wait) }}</div>
      <div v-else-if="changed" class="row" style="margin-top:8px">
        <button v-if="!P.main" class="btn s ok" :disabled="bad" @click="apply('gold')">Выбрать (бесплатно)</button>
        <template v-else><button class="btn s g" :disabled="bad || S.gold < costG" @click="apply('gold')">Сменить · {{ costG }} 🪙</button>
          <button class="btn s y" :disabled="bad || S.gems < costD" @click="apply('gems')">Сменить · {{ costD }} 💎</button></template>
      </div>
      <div v-else-if="!P.main" class="mut" style="margin-top:6px">Выберите основную профессию — первый выбор бесплатный, потом смена платная, раз в {{ PF.chg.hours }} ч.</div>
    </div>

    <div v-for="id in ids" :key="id" class="card" :data-hint="'prof:' + id" :style="role(id) ? { borderColor: 'var(--ac2)' } : {}">
      <div class="row sp" style="cursor:pointer" @click="sel = sel === id ? '' : id">
        <div class="row"><GI :n="PROF[id].gi" :s="40" :fb="PROF[id].e" />
          <div class="col"><b>{{ PROF[id].n }} · ур. {{ lv(id) }}</b><div class="mut" style="font-size:12px">{{ PROF[id].d }}</div></div></div>
        <span v-if="role(id)" class="tag">{{ role(id) }}</span>
      </div>
      <div class="bar" style="margin:6px 0"><i :style="{ width: (lv(id) >= PF.max ? 100 : Math.round(xp(id) / profNeed(lv(id)) * 100)) + '%' }"></i></div>
      <div class="mut" style="font-size:12px">{{ lv(id) >= PF.max ? 'максимальный уровень' : 'опыт ' + xp(id) + '/' + profNeed(lv(id)) }}</div>
      <template v-if="sel === id">
        <div style="margin-top:8px"><b>Бонусы</b> <span class="mut" style="font-size:12px">{{ role(id) ? '(сейчас / на 20 ур. основной)' : '(не активны: выберите профессию специализацией)' }}</span></div>
        <div v-for="b in bonuses(id)" :key="b.key" class="row sp" style="font-size:13px"><span>{{ PB_N[b.key][0] }} {{ PB_N[b.key][1] }}</span><span>{{ fmtB(b.key, b.now) }} / {{ fmtB(b.key, b.max) }}</span></div>
        <div style="margin-top:8px"><b>Рецепты</b></div>
        <div v-for="c in comps(id)" :key="c.id" class="item" :class="{ lock: lv(id) < c.pl }" :data-hint="'profcomp:' + c.id">
          <GI :n="c.id" :s="34" :fb="c.e" />
          <div class="col"><span>{{ c.n }} <span class="tag">ур. {{ c.pl }}</span> <span class="mut">у вас {{ g.have(c.id) }}</span></span>
            <div class="mut" style="font-size:12px">{{ ingTxt(c.ing) }} · {{ c.gold }} 🪙</div></div>
          <button class="btn s" :disabled="!canC(c)" @click="g.act('profCraft', c.id)">Создать</button>
        </div>
        <template v-if="gears(id).length"><div class="mut" style="margin-top:6px;font-size:12px">Снаряжение (создаётся в «Снаряжение»):</div>
          <div v-for="it in gears(id)" :key="it.id" class="item" :class="{ lock: lv(id) < it.pf[1] }" style="cursor:pointer" @click="g.goTo({ tab: 'craft', subs: { craft: 'gear' }, sel: 'craftgear:' + it.id, text: 'создать «' + it.n + '»' })">
            <GI :n="'gear-' + it.id" :s="30" :fb="it.e" /><div class="col"><span :style="{ color: RARITY[it.rarity].c }">{{ it.n }}</span> <span class="mut" style="font-size:12px">ур. {{ it.pf[1] }} · {{ ingTxt(it.mat) }}</span></div></div></template>
      </template>
    </div>
  </template>
</template>
