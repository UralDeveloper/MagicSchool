<script setup>
import { computed } from 'vue'
import { useGame } from '../store'
import { FAC } from '../data'
import { TAL_GEN, TAL_BR, TAL_KEYS, TALENTS, TAL_KEY_LVL, TAL_R5, FAC_LVL, talLeft, talPoints, talRank, talBlock, talSpent, resetCost, facCost, facReadyAt, facBlock, keyOwned, branchPts } from '../talents'
const g = useGame(), S = g.S
const left = computed(() => talLeft(S)), total = computed(() => talPoints(S.lvl))
const rank = id => talRank(S, id)
const why = id => talBlock(S, id)
const pips = t => Array.from({ length: t.max }, (_, i) => i < rank(t.id))
const desc = t => t.d(Math.max(1, rank(t.id)))
const gen = Object.keys(TAL_GEN).map(id => TALENTS[id])
const branches = computed(() => TAL_BR[S.fac].map((b, i) => TALENTS[S.fac + (i + 1)]))
const keys = computed(() => Object.keys(TAL_KEYS).filter(k => TAL_KEYS[k].fac === S.fac).map(k => TALENTS[k]))
const rcost = computed(() => resetCost(S))
const fcost = computed(() => facCost(S))
const wait = computed(() => Math.max(0, facReadyAt(S) - g.clock))
const dh = ms => { const h = Math.ceil(ms / 36e5); return h >= 24 ? Math.floor(h / 24) + ' д ' + (h % 24) + ' ч' : h + ' ч' }
const inFight = computed(() => !!(S.fight && !S.fight.over))
const others = Object.keys(FAC).filter(k => k !== S.fac)
const changeWhy = f => inFight.value ? 'Идёт бой' : facBlock(S, f) || (wait.value > 0 ? 'Через ' + dh(wait.value) : S.gold < fcost.value ? 'Нужно ' + fcost.value + ' 🪙' : '')
const change = f => { if (confirm('Перейти на факультет «' + FAC[f].n + '»? Таланты будут сброшены, очки вернутся.' + (fcost.value ? ' Стоимость: ' + fcost.value + ' 🪙.' : ' Первая смена бесплатна.'))) g.act('changeFaculty', f) }
const reset = () => { if (confirm('Сбросить все таланты?' + (rcost.value ? ' Стоимость: ' + rcost.value + ' 🪙.' : ' Первый сброс бесплатен.'))) g.act('resetTalents') }
const keyState = t => rank(t.id) ? 'изучен' : t.soon ? 'скоро' : keyOwned(S) ? 'выбран другой' : ''
</script>
<template>
  <div class="mhead"><h3>Таланты</h3><button class="mclose" @click="g.modal = null">✕</button></div>
  <div class="card row sp" style="margin-top:0">
    <div><b>Очков: {{ left }}</b> из {{ total }}<div class="mut">1 очко за уровень начиная с 3-го. Ключевой талант стоит 2 очка.</div></div>
    <span class="tag">{{ FAC[S.fac].e }} {{ FAC[S.fac].n }}</span>
  </div>

  <div class="card"><h3>Общие таланты</h3>
    <div v-for="t in gen" :key="t.id" class="item">
      <div class="ic">{{ t.e }}</div>
      <div class="col"><b>{{ t.n }}</b> <span class="mut">{{ pips(t).map(p => p ? '●' : '○').join('') }}</span><div class="mut">{{ desc(t) }}</div><div v-if="rank(t.id) < t.max && why(t.id) && left > 0" class="mut" style="font-size:11px">{{ why(t.id) }}</div></div>
      <button class="btn s g" :disabled="!!why(t.id) || inFight" :title="why(t.id)" @click="g.act('learnTalent', t.id)">+</button>
    </div>
  </div>

  <div class="card"><h3>{{ FAC[S.fac].e }} Ветки факультета «{{ FAC[S.fac].n }}»</h3>
    <div class="mut">5-й ранг требует уровня {{ TAL_R5 }}.</div>
    <div v-for="t in branches" :key="t.id" class="item">
      <div class="ic">{{ t.e }}</div>
      <div class="col"><b>{{ t.n }}</b> <span class="mut">{{ pips(t).map(p => p ? '●' : '○').join('') }}</span><div class="mut">{{ desc(t) }} за ранг{{ rank(t.id) ? ' · сейчас: ' + t.d(rank(t.id)) : '' }}</div><div v-if="rank(t.id) < t.max && why(t.id) && left > 0" class="mut" style="font-size:11px">{{ why(t.id) }}</div></div>
      <button class="btn s g" :disabled="!!why(t.id) || inFight" :title="why(t.id)" @click="g.act('learnTalent', t.id)">+</button>
    </div>
  </div>

  <div class="card"><h3>Ключевые таланты</h3>
    <div class="mut">С {{ TAL_KEY_LVL }} уровня, нужно 5 очков в своей ветке. Можно выбрать только один.</div>
    <div v-for="t in keys" :key="t.id" class="item" :class="{ lock: t.soon }">
      <div class="ic">{{ t.e }}</div>
      <div class="col"><b>{{ t.n }}</b> <span class="tag">ветка «{{ TAL_BR[S.fac][t.branch].n }}» {{ branchPts(S, S.fac, t.branch) }}/5</span><div class="mut">{{ t.d() }}</div><div v-if="!rank(t.id) && !t.soon && why(t.id) && left > 1" class="mut" style="font-size:11px">{{ why(t.id) }}</div></div>
      <span v-if="keyState(t)" class="tag" :class="{ up: rank(t.id) }">{{ keyState(t) }}</span>
      <button v-else class="btn s y" :disabled="!!why(t.id) || inFight" :title="why(t.id)" @click="g.act('learnTalent', t.id)">2 оч.</button>
    </div>
  </div>

  <div class="card"><h3>Управление</h3>
    <div class="row sp"><div>Сбросить таланты<div class="mut">{{ rcost ? rcost + ' 🪙 (100 × уровень)' : 'первый сброс бесплатный' }} · только вне боя</div></div>
      <button class="btn s g" :disabled="!talSpent(S) || inFight || S.gold < rcost" @click="reset">Сброс</button></div>
    <div style="margin-top:10px"><b>Сменить факультет</b>
      <div class="mut">С {{ FAC_LVL }} уровня. {{ fcost ? fcost + ' 🪙 (500 × уровень)' : 'первая смена бесплатна' }}, затем раз в 7 дней. Таланты сбрасываются, очки возвращаются; заклинания прежнего факультета перестают работать.</div>
      <div class="row wrap" style="gap:6px;margin-top:6px">
        <button v-for="f in others" :key="f" class="btn s g" :disabled="!!changeWhy(f)" :title="changeWhy(f)" @click="change(f)">{{ FAC[f].e }} {{ FAC[f].n }}<br><span class="mut" style="font-size:11px">{{ changeWhy(f) || 'перейти' }}</span></button>
      </div>
    </div>
  </div>
</template>
