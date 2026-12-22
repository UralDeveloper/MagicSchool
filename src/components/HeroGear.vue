<script setup>
import { gearCap } from '../engine/engine'
import { computed } from 'vue'
import { useGame } from '../store'
import { SLOTS, STAT, RARITY, EQUIP, GEAR_MAX_UP, ITEMS, gearStats, gearBase, upCost, gearValue, qOf, modsOf, modValue, qualName, qualColor } from '../data'
const g = useGame(), S = g.S
const cap = computed(() => gearCap(g.S))
const T = computed(() => g.gearTotals)
const line = inst => Object.entries(gearStats(inst)).map(([k, v]) => STAT[k].e + '+' + v + STAT[k].s).join(' ')
const col = inst => qualColor(inst)
const modLine = inst => modsOf(inst).map(([k, v]) => STAT[k].e + '+' + modValue(inst, v) + STAT[k].s + ' ' + STAT[k].n)
const baseLine = inst => Object.entries(gearBase(inst)).map(([k, v]) => STAT[k].e + '+' + v + STAT[k].s).join(' ')
// сравнение с надетым в том же слоте: [{k, d}]
const diff = inst => {
  const cur = S.equip[EQUIP[inst.id].slot]; if (!cur || cur === inst) return []
  const a = gearStats(inst), b = gearStats(cur), o = []
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const d = (a[k] || 0) - (b[k] || 0); if (d) o.push({ k, d }) }
  return o
}
const title = inst => EQUIP[inst.id].n + (inst.up ? ' +' + inst.up : '')
const cost = inst => upCost(inst)
const matOf = inst => Object.entries(cost(inst).mat)[0]
const canUp = inst => { if (inst.up >= GEAR_MAX_UP) return false; const c = cost(inst), [k, n] = matOf(inst); return S.gold >= c.gold && g.have(k) >= n }
const sel = computed({ get: () => g.subs.gearSel || null, set: v => g.subs.gearSel = v })   // 's:slot' | 'b:index'
const cur = computed(() => {
  const v = sel.value; if (!v) return null
  if (v[0] === 's') { const i = S.equip[v.slice(2)]; return i ? { inst: i, ref: v.slice(2), eq: true } : null }
  const i = S.gear[+v.slice(2)]; return i ? { inst: i, ref: +v.slice(2), eq: false } : null
})
const lock = inst => S.lvl < EQUIP[inst.id].lvl
const inFight = computed(() => !!S.fight)
// причины, по которым кнопки неактивны
const whyNot = c => {
  const r = [], inst = c.inst
  if (inFight.value) r.push(c.eq ? 'Снять снаряжение нельзя во время боя' : 'Надеть снаряжение нельзя во время боя')
  if (!c.eq && lock(inst)) r.push('Надеть: нужен уровень героя ' + EQUIP[inst.id].lvl + ' (сейчас ' + S.lvl + ')')
  if (inst.up >= GEAR_MAX_UP) r.push('Улучшить: достигнут максимум +' + GEAR_MAX_UP)
  else if (!canUp(inst)) {
    const cs = cost(inst), [k, n] = matOf(inst), p = []
    if (S.gold < cs.gold) p.push('золота ещё ' + (cs.gold - S.gold))
    if (g.have(k) < n) p.push(ITEMS[k].n + ': ' + g.have(k) + '/' + n)
    r.push('Улучшить: не хватает — ' + p.join(', '))
  }
  return r
}
const sell = i => { g.act('sellGear', i); sel.value = null }
</script>
<template>
  <div class="card"><h3>Снаряжение</h3>
    <div class="gslots">
      <div v-for="(sl, k) in SLOTS" :key="k" class="gslot" :style="S.equip[k] ? { borderColor: col(S.equip[k]) } : null" @click="sel = S.equip[k] ? 's:' + k : null">
        <template v-if="S.equip[k]"><GI :n="'gear-' + S.equip[k].id" :s="40" :fb="EQUIP[S.equip[k].id].e" /><div class="gn" :style="{ color: col(S.equip[k]) }">{{ title(S.equip[k]) }}</div><div class="gst">{{ line(S.equip[k]) }}</div></template>
        <template v-else><GI :n="'gear-slot-' + k" :s="40" :fb="sl.e" /><div class="mut gn">{{ sl.n }}: пусто</div></template>
      </div>
    </div>
  </div>
  <div class="card"><h3>Характеристики</h3>
    <div class="mut" style="line-height:1.6">
      ❤️ Здоровье: {{ g.maxHp }} · 🔷 Мана: {{ g.maxMp }}<br>
      ✨ Сила заклинаний: +{{ T.sp }}% · 💥 Крит: {{ T.crit }}%<br>
      🛡️ Защита: {{ T.def }} (−{{ Math.round(g.defCut * 100) }}% урона) · 💨 Уворот: {{ T.dodge }}%
    </div>
  </div>
  <div v-if="cur" class="card" :style="{ borderColor: col(cur.inst) }">
    <div class="row"><GI :n="'gear-' + cur.inst.id" :s="48" :fb="EQUIP[cur.inst.id].e" />
      <div class="col"><b :style="{ color: col(cur.inst) }">{{ title(cur.inst) }}</b>
        <div class="mut"><span :style="{ color: col(cur.inst) }"><GI :n="'rarity-' + ['common', 'uncommon', 'rare', 'epic', 'legendary'][qOf(cur.inst)]" :s="14" fb="" /> {{ qualName(cur.inst) }}</span> · {{ SLOTS[EQUIP[cur.inst.id].slot].n }} · ур. {{ EQUIP[cur.inst.id].lvl }}</div>
        <div>{{ baseLine(cur.inst) }}</div>
        <div v-for="(t, i) in modLine(cur.inst)" :key="i" class="gst" :style="{ color: col(cur.inst) }">◆ {{ t }}</div></div></div>
    <div v-if="!cur.eq && diff(cur.inst).length" class="mut" style="margin:4px 0">Сравнение с надетым:
      <span v-for="x in diff(cur.inst)" :key="x.k" :style="{ color: x.d > 0 ? '#5fd08a' : '#ff6b6b', marginRight: '8px' }">{{ STAT[x.k].e }}{{ x.d > 0 ? '+' : '' }}{{ x.d }}{{ STAT[x.k].s }}</span></div>
    <div v-if="cur.inst.up < GEAR_MAX_UP" class="mut" style="margin:6px 0">Улучшение до +{{ cur.inst.up + 1 }}: {{ cost(cur.inst).gold }} <Icon name="pouch" :size="14" /> + <GI :n="matOf(cur.inst)[0]" :s="18" :fb="ITEMS[matOf(cur.inst)[0]].e" />{{ g.have(matOf(cur.inst)[0]) }}/{{ matOf(cur.inst)[1] }}</div>
    <div v-else class="mut" style="margin:6px 0">Максимальное улучшение</div>
    <div class="row">
      <button v-if="cur.eq" class="btn s g col" :disabled="inFight" @click="g.act('unequip', cur.ref); sel = null">Снять</button>
      <button v-else class="btn s ok col" :disabled="inFight || lock(cur.inst)" @click="g.act('equip', cur.ref); sel = null">Надеть</button>
      <button class="btn s col" :disabled="!canUp(cur.inst)" @click="g.act('upgradeGear', cur.ref)">Улучшить</button>
      <button v-if="!cur.eq" class="btn s g col" @click="sell(cur.ref)">Продать {{ gearValue(cur.inst) }}</button>
    </div>
    <div v-for="(w, wi) in whyNot(cur)" :key="wi" class="mut" style="margin-top:4px;color:#ffb86b">⚠ {{ w }}</div>
  </div>
  <div class="card"><h3>Сумка ({{ S.gear.length }}/{{ cap }})</h3>
    <div v-for="(it, i) in S.gear" :key="i" class="item" :class="{ lock: lock(it) }" :style="qOf(it) ? { borderLeft: '3px solid ' + col(it) } : null" @click="sel = 'b:' + i">
      <GI :n="'gear-' + it.id" :s="34" :fb="EQUIP[it.id].e" />
      <div class="col"><span :style="{ color: col(it) }">{{ title(it) }}</span><div class="gst">{{ line(it) }}</div></div>
      <span v-if="qOf(it)" class="tag" :style="{ color: col(it) }"><GI :n="'rarity-' + ['common', 'uncommon', 'rare', 'epic', 'legendary'][qOf(it)]" :s="14" fb="" /> {{ qualName(it) }}</span><span class="tag">{{ lock(it) ? '🔒 ' : '' }}ур. {{ EQUIP[it.id].lvl }}</span>
    </div>
    <div v-if="!S.gear.length" class="mut">Пусто. Снаряжение создаётся в «Ремесло → Снаряжение» и изредка выпадает с монстров.</div>
  </div>
</template>
