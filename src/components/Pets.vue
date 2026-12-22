<script setup>
import { computed, ref } from 'vue'
import { useGame } from '../store'
import { PT, PETS, PET_SHOP, PET_STAT, QUAL, ITEMS, HERBS, MATS, petNeed, petStat, petPower, petAbText, eggMs, speedCost, breedCost } from '../data'
import { incSlots, actSlots, petBonus, dayLeft } from '../engine/engine'
import { EL_ICO, EL_NAME } from '../elements'
import { dh, fmt } from '../utils'
const g = useGame(), S = g.S
const P = computed(() => S.pets || { own: [], act: [], eggs: [], inc: [], is: 0, as: 0, n: 1 })
const sub = computed({ get: () => g.subs.pets || 'own', set: v => g.subs.pets = v })
const open = computed(() => S.lvl >= PT.lvl)
const now = computed(() => g.clock)
const col = r => QUAL[r].c
const sorted = computed(() => P.value.own.slice().sort((a, b) => (P.value.act.includes(b.u) - P.value.act.includes(a.u)) || PETS[b.s].r - PETS[a.s].r || b.lv - a.lv))
const stats = p => Object.keys(PETS[p.s].p).map(k => PET_STAT[k][0] + ' +' + petStat(p.s, k, p.lv) + PET_STAT[k][2]).join(' · ')
const bonus = computed(() => { const b = petBonus(S); return Object.entries(b).filter(([, v]) => v).map(([k, v]) => PET_STAT[k][0] + ' +' + Math.round(v * 10) / 10 + PET_STAT[k][2]).join(' · ') })
const foodList = computed(() => Object.keys({ ...HERBS, ...MATS }).filter(id => g.have(id) > 0))
const feedOpen = ref(0), feedId = ref('')
const pickFeed = p => { feedOpen.value = feedOpen.value === p.u ? 0 : p.u; feedId.value = foodList.value[0] || '' }
const capLv = computed(() => Math.min(PT.maxLv, S.lvl))
const breedA = ref(0), breedB = ref(0)
const parents = computed(() => P.value.own.filter(p => p.lv >= PT.breedLvl))
const pa = computed(() => P.value.own.find(p => p.u === breedA.value)), pb = computed(() => P.value.own.find(p => p.u === breedB.value))
const bcost = computed(() => pa.value && pb.value ? breedCost(PETS[pa.value.s].r, PETS[pb.value.s].r) : 0)
const bwhy = computed(() => !pa.value || !pb.value ? 'Выберите двух питомцев' : pa.value.u === pb.value.u ? 'Нужны два разных питомца' : P.value.eggs.length >= PT.eggCap ? 'Сумка яиц полна' : S.gold < bcost.value ? 'Не хватает золота' : '')
const upChance = computed(() => pa.value && pb.value ? Math.round(Math.min(1, PT.up + (PETS[pa.value.s].r === PETS[pb.value.s].r ? PT.upSame : 0)) * 100) : 0)
const doBreed = async () => { await g.act('petBreed', breedA.value, breedB.value); breedA.value = breedB.value = 0 }
const eggName = e => QUAL[e.r].n.toLowerCase() + ' яйцо' + (e.el ? ' ' + EL_ICO[e.el] : '')
const left = e => Math.max(0, e.at - now.value)
const shop = Object.entries(PET_SHOP).map(([id, o]) => ({ id, ...o }))
const shopLeft = computed(() => dayLeft(S, 'petEgg', PT.shopDay, now.value))
const incCost = computed(() => PT.incGems * (P.value.is + 1))
</script>
<template>
  <div v-if="!open" class="card"><h3>🐾 Питомцы закрыты</h3><div class="mut">Фамильяры открываются с {{ PT.lvl }} уровня героя. Сейчас у вас {{ S.lvl }}.</div></div>
  <template v-else>
    <div class="card" data-hint="pets">
      <div class="row sp"><h3><GI n="ui-pets" :s="22" fb="🐾" /> Фамильяры</h3><span class="tag">{{ P.own.length }}/{{ PT.ownCap }} · яиц {{ P.eggs.length }}/{{ PT.eggCap }}</span></div>
      <div class="mut">Активных: {{ P.act.length }}/{{ actSlots(S) }}<span v-if="bonus"> · {{ bonus }}</span></div>
      <div v-if="actSlots(S) < PT.actMax" class="row" style="margin-top:6px"><button class="btn s y" :disabled="S.gems < PT.actGems" @click="g.act('petBuySlot', 'act')">+ слот активного · {{ PT.actGems }} 💎</button><span class="mut" style="font-size:12px">или со {{ PT.actLvl }} уровня героя</span></div>
    </div>
    <div class="tabs">
      <button v-for="n in [['own', 'Питомцы'], ['inc', 'Инкубатор'], ['breed', 'Скрещивание'], ['shop', 'Яйца']]" :key="n[0]" :class="{ on: sub === n[0] }" @click="sub = n[0]">{{ n[1] }}</button>
    </div>

    <template v-if="sub === 'own'">
      <div v-if="!P.own.length" class="card mut">Питомцев пока нет. Яйца падают с боссов, башни, событий и (редко) с обычной охоты, их можно купить во вкладке «Яйца».</div>
      <div v-for="p in sorted" :key="p.u" class="card" :style="{ borderColor: col(PETS[p.s].r) }">
        <div class="row sp">
          <div class="row"><GI :n="'pet-' + p.s" :s="44" :fb="PETS[p.s].e" />
            <div class="col"><b :style="{ color: col(PETS[p.s].r) }">{{ PETS[p.s].n }}</b><div class="mut" style="font-size:12px">{{ QUAL[PETS[p.s].r].n }} · <GI :n="'el-' + PETS[p.s].el" :s="14" :fb="EL_ICO[PETS[p.s].el]" /> {{ EL_NAME[PETS[p.s].el] }} · ур. {{ p.lv }}</div></div></div>
          <button class="btn s" :class="P.act.includes(p.u) ? 'y' : 'g'" @click="g.act('petActive', p.u)">{{ P.act.includes(p.u) ? 'Активен' : 'В бой' }}</button>
        </div>
        <div style="font-size:13px;margin-top:4px">{{ stats(p) }}</div>
        <div class="mut" style="font-size:12px"><GI :n="'pet-ab-' + PETS[p.s].ab.k" :s="16" :fb="{ dmg: '💥', heal: '💚', shield: '🛡️' }[PETS[p.s].ab.k]" /> Умение: {{ petAbText(p.s) }}, сила {{ petPower(p.s, p.lv) }}</div>
        <div class="bar" style="margin:6px 0"><i :style="{ width: (p.lv >= capLv ? 100 : Math.round(p.xp / petNeed(p.lv) * 100)) + '%' }"></i></div>
        <div class="row sp"><span class="mut" style="font-size:12px">{{ p.lv >= capLv ? (p.lv >= PT.maxLv ? 'максимальный уровень' : 'предел — уровень героя') : 'опыт ' + p.xp + '/' + petNeed(p.lv) }}</span>
          <button class="btn s g" :disabled="p.lv >= capLv" @click="pickFeed(p)">Кормить</button></div>
        <div v-if="feedOpen === p.u" class="row" style="margin-top:6px;flex-wrap:wrap">
          <template v-if="foodList.length">
            <select v-model="feedId"><option v-for="id in foodList" :key="id" :value="id">{{ ITEMS[id].e }} {{ ITEMS[id].n }} ×{{ g.have(id) }} (+{{ Math.max(1, Math.round(ITEMS[id].base * PT.feedK)) }})</option></select>
            <button class="btn s y" @click="g.act('petFeed', p.u, feedId, 1)">×1</button><button class="btn s y" @click="g.act('petFeed', p.u, feedId, Math.min(99, g.have(feedId)))">Все</button>
          </template>
          <span v-else class="mut">Нужны травы или материалы</span>
        </div>
      </div>
    </template>

    <template v-if="sub === 'inc'">
      <div class="card" data-hint="pets:incubator">
        <div class="row sp"><h3><GI n="ui-incubator" :s="22" fb="🥚" /> Инкубатор</h3><span class="tag">слотов {{ P.inc.length }}/{{ incSlots(S) }}</span></div>
        <div v-for="(e, i) in P.inc" :key="i" class="item">
          <GI :n="'egg-' + e.r" :s="36" fb="🥚" />
          <div class="col"><b :style="{ color: col(e.r) }">{{ eggName(e) }}</b><div class="mut" style="font-size:12px">{{ left(e) > 0 ? 'вылупится через ' + dh(left(e)) : 'готово!' }}</div></div>
          <button v-if="left(e) > 0" class="btn s g" :disabled="S.gems < speedCost(left(e))" @click="g.act('petSpeed', i)">⏩ {{ speedCost(left(e)) }} 💎</button>
          <button v-else class="btn s y" @click="g.act('petHatch', i)">Вылупить</button>
        </div>
        <div v-if="!P.inc.length" class="mut">Инкубатор пуст. Положите яйцо из сумки.</div>
        <button v-if="incSlots(S) < PT.incMax" class="btn s g" style="margin-top:8px" :disabled="S.gems < incCost" @click="g.act('petBuySlot', 'inc')">+ слот инкубатора · {{ incCost }} 💎</button>
      </div>
      <div class="card"><h3>Яйца в сумке</h3>
        <div v-for="(e, i) in P.eggs" :key="i" class="item"><GI :n="'egg-' + e.r" :s="32" fb="🥚" /><div class="col"><b :style="{ color: col(e.r) }">{{ eggName(e) }}</b><div class="mut" style="font-size:12px">вылупление {{ PT.hatchH[e.r] }} ч</div></div>
          <button class="btn s y" :disabled="P.inc.length >= incSlots(S)" @click="g.act('petStart', i)">В инкубатор</button></div>
        <div v-if="!P.eggs.length" class="mut">Нет яиц</div></div>
    </template>

    <template v-if="sub === 'breed'">
      <div class="card" data-hint="pets:breed">
        <h3><GI n="ui-breed" :s="22" fb="💞" /> Скрещивание</h3>
        <div class="mut">Два питомца ({{ PT.breedLvl }}+ уровня) расходуются и дают яйцо: редкость не ниже старшего родителя, с шансом {{ Math.round(PT.up * 100) }}% (+{{ Math.round(PT.upSame * 100) }}% при равной редкости) выше; стихия — от случайного родителя. Цена: {{ fmt(PT.breedGold) }} 🪙 × (1+редкость)².</div>
        <div class="row" style="margin-top:8px;flex-wrap:wrap">
          <select v-model="breedA"><option :value="0">Первый родитель</option><option v-for="p in parents" :key="p.u" :value="p.u">{{ PETS[p.s].e }} {{ PETS[p.s].n }} ур.{{ p.lv }}</option></select>
          <select v-model="breedB"><option :value="0">Второй родитель</option><option v-for="p in parents" :key="p.u" :value="p.u">{{ PETS[p.s].e }} {{ PETS[p.s].n }} ур.{{ p.lv }}</option></select>
        </div>
        <div v-if="pa && pb" class="mut" style="margin-top:6px">Шанс повышения редкости: {{ upChance }}% · цена {{ fmt(bcost) }} 🪙</div>
        <button class="btn y" style="margin-top:8px;width:100%" :disabled="!!bwhy" @click="doBreed">{{ bwhy || 'Скрестить' }}</button>
      </div>
    </template>

    <template v-if="sub === 'shop'">
      <div class="card" data-hint="pets:shop"><h3>🥚 Магазин яиц</h3>
        <div class="mut">Покупок сегодня осталось: {{ shopLeft }} из {{ PT.shopDay }} · монеты башни: {{ fmt((S.tower && S.tower.coins) || 0) }}</div>
        <div v-for="o in shop" :key="o.id" class="item" :data-hint="'pets:' + o.id"><GI :n="'egg-' + o.r" :s="34" fb="🥚" /><div class="col"><b :style="{ color: col(o.r) }">{{ QUAL[o.r].n }} яйцо</b><div class="mut" style="font-size:12px">вылупление {{ PT.hatchH[o.r] }} ч</div></div>
          <button class="btn s y" :disabled="shopLeft < 1 || (o.gems ? S.gems < o.gems : (S.tower.coins || 0) < o.tc)" @click="g.act('petBuyEgg', o.id)">{{ o.gems ? o.gems + ' 💎' : o.tc }}<GI v-if="!o.gems" n="tower-coin" :s="16" fb="🗼" /></button></div>
      </div>
    </template>
  </template>
</template>
