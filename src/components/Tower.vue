<script setup>
import { computed, ref, watch } from 'vue'
import { useGame } from '../store'
import api from '../api'
import { ITEMS, EQUIP, SLOTS, STAT, RARITY, TW, TW_STEP, TOWER_SHOP, mechText, gearStats } from '../data'
import { gearCap } from '../engine/engine'
import { MODS, AFFIXES, towerMonster, startMax, modFx, isBossFloor, isPickFloor } from '../tower'
import { fmt } from '../utils'
import Avatar from './Avatar.vue'
import Banner from './Banner.vue'

const g = useGame(), S = g.S
const T = computed(() => S.tower || { best: 0, run: null, week: 0, wbest: 0, coins: 0, claimed: [], runsToday: 0, day: 0 })
const R = computed(() => T.value.run)
const open = computed(() => S.lvl >= TW.lvl)
const sub = computed({ get: () => g.subs.tower || 'run', set: v => g.subs.tower = v })
const cap = computed(() => gearCap(S))
const runsLeft = computed(() => TW.perDay - (T.value.day === Math.floor(g.clock / 864e5) ? T.value.runsToday : 0))
const starts = computed(() => { const a = [], m = startMax(T.value.best); for (let f = 1; f <= m; f += TW_STEP) a.push(f); return a })
const from = ref(1)
watch(starts, a => { if (!a.includes(from.value)) from.value = a[a.length - 1] }, { immediate: true })
const fx = computed(() => modFx(R.value ? R.value.mods : []))
const mon = computed(() => R.value ? towerMonster(R.value.floor, fx.value.ehp) : null)
const itemsMax = computed(() => TW.items + fx.value.pot)
const modList = computed(() => { const c = {}; for (const id of R.value ? R.value.mods : []) c[id] = (c[id] || 0) + 1; return Object.entries(c).map(([id, n]) => ({ id, n, ...MODS[id] })) })
const why = computed(() => !open.value ? 'Откроется на ' + TW.lvl + ' уровне' : R.value ? 'Забег уже идёт' : runsLeft.value < 1 ? 'Лимит забегов на сегодня исчерпан' : S.hp < 1 ? 'Вы без сил — восстановитесь' : S.energy < TW.energy ? 'Не хватает энергии' : '')
const gline = it => Object.entries(gearStats({ id: it.id, up: 0 })).map(([k, v]) => STAT[k].e + '+' + v + STAT[k].s).join(' ')
const gearShop = Object.entries(EQUIP).filter(([, it]) => it.tower).map(([id, it]) => ({ id, ...it })).sort((a, b) => a.tc - b.tc)
const consum = Object.entries(TOWER_SHOP).map(([id, o]) => ({ id, ...o }))

const top = ref([]), tstate = ref(api.remote ? 'load' : 'off')
const loadTop = async () => { tstate.value = 'load'; try { const r = await api.top(); top.value = r.tower || []; tstate.value = 'ok' } catch (e) { tstate.value = 'err' } }
watch(sub, v => { if (v === 'top' && api.remote) loadTop() })
</script>
<template>
  <Banner title="Башня" sub="Бесконечные этажи, монеты и рейтинг недели" icon="trophy" />
  <div v-if="!open" class="card"><h3>🗼 Башня закрыта</h3><div class="mut">Бесконечные этажи открываются с {{ TW.lvl }} уровня героя. Сейчас у вас {{ S.lvl }}.</div></div>
  <template v-else>
    <div class="card" data-hint="tower">
      <div class="row sp"><h3><GI n="ui-tower" :s="24" fb="🗼" /> Башня</h3><span class="tag">лучший этаж {{ T.best }}</span></div>
      <div class="mut">За неделю: <b>{{ T.wbest }}</b> эт. · <GI n="tower-coin" :s="16" fb="🗼" /> Монеты башни: <b>{{ fmt(T.coins) }}</b> · Забегов сегодня: <b>{{ Math.max(0, runsLeft) }}</b> из {{ TW.perDay }}</div>
    </div>
    <div class="tabs">
      <button v-for="n in [['run', 'Забег'], ['shop', 'Магазин'], ['top', 'Топ недели']]" :key="n[0]" :class="{ on: sub === n[0] }" @click="sub = n[0]">{{ n[1] }}</button>
    </div>

    <template v-if="sub === 'run'">
      <div v-if="!R" class="card">
        <h3>Новый забег</h3>
        <div class="mut">Забег стоит <b>{{ TW.energy }}</b> энергии. Здоровье и мана между этажами не восстанавливаются полностью (только +{{ Math.round(TW.heal * 100) }}% здоровья за этаж, естественное восстановление стоит), зелья — не больше {{ TW.items }} в боях за забег. Каждые {{ TW_STEP }} этажей — босс и чекпоинт: монеты башни зачисляются на счёт, при гибели достаётся {{ Math.round(TW.deathKeep * 100) }}% накопленных. Раз в 5 этажей — выбор благословения.</div>
        <div class="row" style="margin-top:8px"><span class="mut">Стартовый этаж:</span>
          <div class="col"><select v-model.number="from"><option v-for="f in starts" :key="f" :value="f">{{ f }}</option></select></div></div>
        <div class="mut" style="font-size:12px">Начать можно с первого этажа каждой десятки, не выше начала последней пройденной десятки.</div>
        <div class="row" style="margin-top:8px"><button class="btn col" :disabled="!!why" @click="g.act('towerStart', from)">⚔️ Начать забег</button></div>
        <div v-if="why" class="mut" style="margin-top:4px">{{ why }}</div>
      </div>
      <template v-else>
        <div class="card">
          <div class="row sp"><h3>Этаж {{ R.floor }}</h3><span class="tag"><GI v-if="isBossFloor(R.floor)" n="tw-boss" :s="16" fb="👑" /><GI v-else-if="isPickFloor(R.floor)" n="tw-pick" :s="16" fb="" /> {{ isBossFloor(R.floor) ? 'босс' : isPickFloor(R.floor) ? 'выбор после боя' : 'бой' }}</span></div>
          <div class="mut">Старт с {{ R.sf }} · монеты в забеге: <b>{{ R.pc }}</b> · расходники {{ R.items }}/{{ itemsMax }} · ❤️ {{ S.hp }}/{{ g.maxHp }} · 🔷 {{ S.mp }}/{{ g.maxMp }}</div>
          <div v-if="mon && !R.choice" class="rdet" style="margin-top:6px">
            <b>{{ mon.e }} {{ mon.n }}</b> <span v-for="a in mon.aff" :key="a" class="chip" :title="AFFIXES[a].n"><GI :n="'tw-aff-' + a" :s="16" :fb="AFFIXES[a].e" /> {{ AFFIXES[a].n }}</span>
            <div class="mut">❤️ {{ mon.hp }} · урон {{ mon.atk[0] }}–{{ mon.atk[1] }} · 🪙 {{ mon.gold[0] }}–{{ mon.gold[1] }} · ★ {{ mon.xp }}</div>
            <ul v-if="mon.boss" class="mech"><li v-for="(m, i) in mon.mech" :key="i">{{ mechText(m) }}</li></ul>
          </div>
          <div v-if="R.choice" style="margin-top:8px"><b>Благословение на забег</b><div class="mut">Выберите одно из трёх, действует до конца забега.</div>
            <button v-for="id in R.choice" :key="id" class="btn g" style="width:100%;margin-top:6px;text-align:left" @click="g.act('towerPick', id)"><GI :n="'tw-' + id" :s="28" :fb="MODS[id].e" /> <b>{{ MODS[id].n }}</b><br><span class="mut" style="font-size:12px">{{ MODS[id].d }}</span></button></div>
          <div class="row" style="margin-top:8px">
            <button v-if="!R.choice" class="btn col" :disabled="S.hp < 1" @click="g.act('towerFight')">⚔️ В бой</button>
            <button class="btn g col" @click="g.act('towerLeave')">Завершить забег</button>
          </div>
          <div class="mut" style="font-size:12px;margin-top:4px">При выходе все монеты забега ({{ R.pc }}) зачисляются.</div>
        </div>
        <div v-if="modList.length" class="card"><h3>Благословения забега</h3>
          <div v-for="m in modList" :key="m.id" class="item"><GI :n="'tw-' + m.id" :s="28" :fb="m.e" /><div class="col">{{ m.n }}<template v-if="m.n > 1"> ×{{ m.n }}</template><div class="mut" style="font-size:12px">{{ m.d }}</div></div></div>
        </div>
      </template>
    </template>

    <template v-else-if="sub === 'shop'">
      <div class="card"><div class="mut">Монеты башни: <b>{{ fmt(T.coins) }}</b>. Их дают за этажи и боссов башни. Снаряжение башни нельзя создать в мастерской. Сумка: {{ S.gear.length }}/{{ cap }}.</div></div>
      <div v-for="it in gearShop" :key="it.id" class="card" :data-hint="'tower:' + it.id" :style="{ borderColor: RARITY[it.rarity].c }">
        <div class="row"><GI :n="'gear-' + it.id" :s="48" :fb="it.e" />
          <div class="col"><b :style="{ color: RARITY[it.rarity].c }">{{ it.n }}</b>
            <div class="mut"><GI :n="'rarity-' + it.rarity" :s="14" fb="" /> {{ RARITY[it.rarity].n }} · {{ SLOTS[it.slot].n }} · ур. {{ it.lvl }}</div><div>{{ gline(it) }}</div></div>
          <button class="btn s" :disabled="T.coins < it.tc || S.gear.length >= cap" @click="g.act('towerBuy', it.id)">{{ it.tc }} <GI n="tower-coin" :s="16" fb="🗼" /></button>
        </div>
      </div>
      <div class="card"><h3>Расходники</h3>
        <div v-for="o in consum" :key="o.id" class="item" :data-hint="'tower:' + o.id"><GI :n="o.item" :s="34" :fb="ITEMS[o.item].e" />
          <div class="col">{{ ITEMS[o.item].n }} ×{{ o.qty }}<div class="mut" style="font-size:12px">у вас: {{ g.have(o.item) }}</div></div>
          <button class="btn s" :disabled="T.coins < o.tc" @click="g.act('towerBuy', o.id)">{{ o.tc }} <GI n="tower-coin" :s="16" fb="🗼" /></button></div>
      </div>
    </template>

    <template v-else>
      <div class="card"><div class="row sp"><h3>Топ недели</h3><button v-if="api.remote" class="btn s g" @click="loadTop">⟳</button></div>
        <div class="mut" style="font-size:12px;margin-bottom:4px">Лучший этаж за неделю (с понедельника 00:00 UTC), сбрасывается каждую неделю.</div>
        <div v-if="tstate === 'off'" class="mut">Топ доступен при игре через Telegram.</div>
        <div v-else-if="tstate === 'load'" class="mut">Загрузка…</div>
        <div v-else-if="tstate === 'err'" class="mut">Не удалось загрузить топ.</div>
        <template v-else>
          <div v-for="(p, i) in top" :key="i" class="item" :class="{ meRow: p.me }">
            <span class="rk">{{ i + 1 }}</span><Avatar :photo="p.photo" :fac="p.fac" :size="34" />
            <div class="col">{{ p.name }}<div class="mut"><template v-if="p.title">{{ p.title }} · </template>ур. {{ p.level }} · рекорд {{ p.best }}</div></div>
            <span class="tag"><GI n="tower-coin" :s="14" fb="🗼" /> {{ p.wbest }}</span>
          </div>
          <div v-if="!top.length" class="mut">На этой неделе в башню ещё никто не поднимался.</div>
        </template>
      </div>
    </template>
  </template>
</template>
