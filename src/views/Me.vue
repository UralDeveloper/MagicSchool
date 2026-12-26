<script setup>
import AdReward from '../components/AdReward.vue'
import { computed } from 'vue'
import { useGame } from '../store'
import { ITEMS, RECIPES, SCHOOL, DAY_LIM } from '../data'
import { LAST_CHANGE, VERSION } from '../changelog.js'
const newCl = computed(() => Number(localStorage.getItem('ms_cl_seen') || 0) < LAST_CHANGE)
import { fmt } from '../utils'
import { dayLeft } from '../engine/engine'
import Avatar from '../components/Avatar.vue'
import Soon from '../components/Soon.vue'
import Rating from '../components/Rating.vue'
import HeroGear from '../components/HeroGear.vue'
import Cosmetics from '../components/Cosmetics.vue'
import { COS } from '../cosmetics'
import Pets from '../components/Pets.vue'
import { talLeft } from '../talents'
import { achReady } from '../ach'
const g = useGame(), S = g.S
const achReadyN = computed(() => g.on('ach') ? achReady(S) : 0)
const meTabs = computed(() => [['prof', 'Профиль', 'chest'], ...(g.on('gear') ? [['hero', 'Герой', 'jewelry']] : []), ...(g.on('pets') ? [['pets', 'Питомцы', 'gift']] : [])])
const sub = computed({ get: () => (meTabs.value.some(t => t[0] === g.subs.me) ? g.subs.me : 'prof'), set: v => g.subs.me = v })
const done = computed(() => S.daily === new Date().toDateString())
const reset = () => { if (confirm('Начать заново? Прогресс будет удалён.')) g.act('reset') }
</script>
<template>
  <div class="pbanner" :style="S.cos && S.cos.act.bg ? { background: COS[S.cos.act.bg].css } : undefined">
    <div class="av"><Avatar self :size="64" /></div>
    <div class="pi"><b>{{ S.name }}</b> <button class="mclose" style="position:static;font-size:14px;padding:2px 8px" title="Редактировать профиль" @click="g.modal = { type: 'profile' }">✏️</button><div>{{ g.title }} · ур. {{ S.lvl }}</div><div class="mut">{{ g.FAC[S.fac].n }} · <Icon name="gold-star" :size="14" /> {{ S.rep }}</div></div>
  </div>
  <div class="mut" style="margin:-4px 4px 10px">{{ g.FAC[S.fac].d }}</div>
  <Soon />
  <div v-if="S.ev && S.ev.own && S.ev.own.owl" class="card owl-card"><GI n="ev-owl" :s="54" fb="🦉" /><div><h3>Снежная сова</h3><div class="mut">Фамильяр Праздника Лунариса сопровождает вас</div></div></div>
  <div v-if="meTabs.length > 1" class="tabs">
    <button v-for="n in meTabs" :key="n[0]" :class="{ on: sub === n[0] }" @click="sub = n[0]"><GI v-if="n[0] === 'pets'" n="ui-pets" :s="22" fb="🐾" /><Icon v-else :name="n[2]" :size="22" /> {{ n[1] }}</button>
  </div>
  <HeroGear v-if="sub === 'hero'" />
  <Pets v-else-if="sub === 'pets'" />
  <template v-else>
  <Cosmetics />
  <div v-if="g.on('changelog')" class="card row sp"><div><h3><Icon name="scroll" :size="24" /> Обновления <i v-if="newCl" class="gdot" style="position:static;display:inline-block;margin-left:4px"></i></h3><div class="mut">Версия {{ VERSION }} · что нового вышло</div></div><button class="btn y" @click="g.modal = { type: 'changelog' }">Открыть</button></div>
  <div class="card row sp"><div><h3><Icon name="quests" :size="24" /> Достижения <i v-if="achReadyN" class="gdot" style="position:static;display:inline-block;margin-left:4px"></i></h3><div class="mut">Достижения, коллекции, ранги и бестиарий<span v-if="achReadyN"> · наград: {{ achReadyN }}</span></div></div><button class="btn y" @click="g.modal = { type: 'ach' }">Открыть</button></div>
  <div v-if="g.on('almanac')" class="card row sp"><div><h3><Icon name="book" :size="24" /> Альманах</h3><div class="mut">Где добыть травы, материалы, зелья и снаряжение</div></div><button class="btn y" @click="g.modal = { type: 'almanac' }">Открыть</button></div>
  <div class="card row sp"><div><h3><Icon name="book" :size="24" /> Таланты</h3><div class="mut">Очков: {{ talLeft(S) }} · факультетские ветки, смена факультета</div></div><button class="btn y" @click="g.modal = { type: 'talents' }">Открыть</button></div>
  <div class="card row sp"><div><h3><Icon name="gift" :size="24" /> Ежедневный бонус</h3><div class="mut">Серия: {{ S.streak }} дн.</div></div><button class="btn y" :disabled="done" @click="g.act('daily')">{{ done ? 'Получено' : 'Забрать' }}</button></div>
  <div class="card row sp"><div><h3><Icon name="energy" :size="24" /> Энергия</h3><div class="mut">+{{ SCHOOL.energyAmt }} энергии за {{ SCHOOL.energyGems }} <Icon name="diamond" :size="14" /> · {{ DAY_LIM.buyEnergy }} раз в сутки</div></div><button class="btn g" :disabled="dayLeft(S, 'buyEnergy', DAY_LIM.buyEnergy, Date.now()) < 1" @click="g.act('buyEnergy')">Купить</button></div>
  <AdReward :kinds="['energy']" title="Энергия за рекламу" />
  <div class="card"><h3><Icon name="inventory" :size="24" /> Склад</h3>
    <div v-for="(n, id) in S.inv" :key="id" class="item">
      <GI :n="id" :s="34" :fb="ITEMS[id].e" /><div class="col">{{ ITEMS[id].n }} ×{{ n }}</div>
      <button v-if="RECIPES[id] && (RECIPES[id].use || RECIPES[id].hp || RECIPES[id].mp || RECIPES[id].luck)" class="btn s g" @click="g.act('use', id)">Выпить</button>
      <button class="btn s g" @click="g.modal = { type: 'list', id }"><GI n="ui-auction" :s="20" fb="🔨" /></button>
    </div>
    <div v-if="!Object.keys(S.inv).length" class="mut">Пусто</div>
  </div>
  <Rating />
  <div class="card"><h3><Icon name="quests" :size="24" /> Статистика</h3><div class="mut">Продано предметов: {{ S.stats.sold }}<br>Заработано: {{ fmt(S.stats.earned) }} <Icon name="pouch" :size="14" /><br>Создано: {{ S.stats.crafted }}<br>Заказов: {{ S.stats.orders }}</div></div>
  <button class="btn g" style="width:100%" @click="reset">Начать заново</button>
  </template>
</template>
