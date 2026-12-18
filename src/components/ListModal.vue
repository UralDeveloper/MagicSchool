<script setup>
import { ref, watch } from 'vue'
import { useGame } from '../store'
import { ITEMS } from '../data'
const g = useGame()
const id = ref(g.modal.id || Object.keys(g.S.inv)[0]), qty = ref(1), p = ref(g.price(id.value)), dur = ref(120)
watch(id, v => { p.value = g.price(v); qty.value = 1 })
</script>
<template>
  <h3>Выставить на аукцион</h3>
  <label>Предмет</label>
  <select v-model="id"><option v-for="(n, k) in g.S.inv" :key="k" :value="k">{{ ITEMS[k].e }} {{ ITEMS[k].n }} (×{{ n }})</option></select>
  <label>Количество</label><input v-model.number="qty" type="number" min="1" inputmode="numeric">
  <label>Стартовая цена (всего), <Icon name="pouch" :size="14" /></label><input v-model.number="p" type="number" min="1" inputmode="numeric">
  <label>Длительность</label>
  <select v-model.number="dur"><option :value="60">1 минута</option><option :value="120">2 минуты</option><option :value="240">4 минуты</option></select>
  <div class="mut" style="margin-bottom:10px">Комиссия аукциона 5%</div>
  <div class="row"><button class="btn g col" @click="g.modal = null">Отмена</button><button class="btn col" @click="g.act('addLot', id, qty, p, dur)">Выставить</button></div>
</template>
