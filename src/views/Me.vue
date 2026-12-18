<script setup>
import { computed } from 'vue'
import { useGame } from '../store'
import { ITEMS, RECIPES } from '../data'
import { fmt } from '../utils'
const g = useGame(), S = g.S
const done = computed(() => S.daily === new Date().toDateString())
const reset = () => { if (confirm('Начать заново? Прогресс будет удалён.')) g.act('reset') }
</script>
<template>
  <div class="card"><div class="row sp">
    <div><h3>{{ g.FAC[S.fac].e }} {{ S.name }}</h3><div class="mut">{{ g.title }} · факультет {{ g.FAC[S.fac].n }}<br>{{ g.FAC[S.fac].d }}</div></div>
    <div style="text-align:right">⭐ {{ S.rep }}<br><span class="mut">репутация</span></div>
  </div></div>
  <div class="card row sp"><div><h3>🎁 Ежедневный бонус</h3><div class="mut">Серия: {{ S.streak }} дн.</div></div><button class="btn y" :disabled="done" @click="g.act('daily')">{{ done ? 'Получено' : 'Забрать' }}</button></div>
  <div class="card row sp"><div><h3>⚡ Энергия</h3><div class="mut">+50 энергии за 3 💎</div></div><button class="btn g" @click="g.act('buyEnergy')">Купить</button></div>
  <div class="card"><h3>🎒 Склад</h3>
    <div v-for="(n, id) in S.inv" :key="id" class="item">
      <span class="ic">{{ ITEMS[id].e }}</span><div class="col">{{ ITEMS[id].n }} ×{{ n }}</div>
      <button v-if="RECIPES[id] && (RECIPES[id].use || RECIPES[id].hp || RECIPES[id].mp || RECIPES[id].luck)" class="btn s g" @click="g.act('use', id)">Выпить</button>
      <button class="btn s g" @click="g.modal = { type: 'list', id }">🔨</button>
    </div>
    <div v-if="!Object.keys(S.inv).length" class="mut">Пусто</div>
  </div>
  <div class="card"><h3>📊 Статистика</h3><div class="mut">Продано предметов: {{ S.stats.sold }}<br>Заработано: {{ fmt(S.stats.earned) }} 🪙<br>Создано: {{ S.stats.crafted }}<br>Заказов: {{ S.stats.orders }}</div></div>
  <button class="btn g" style="width:100%" @click="reset">Начать заново</button>
</template>
