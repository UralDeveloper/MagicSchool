<script setup>
import { ref, watch, computed } from 'vue'
import { useGame } from '../store'
import { ITEMS } from '../data'
import Select from './Select.vue'
import NumberInput from './NumberInput.vue'
const g = useGame()
const id = ref(g.modal.id || Object.keys(g.S.inv)[0]), qty = ref(1), p = ref(g.price(id.value)), dur = ref(120)
const items = computed(() => Object.entries(g.S.inv).map(([k, n]) => ({ value: k, icon: k, fb: ITEMS[k].e, label: `${ITEMS[k].n} (×${n})` })))
const times = [{ value: 60, label: '1 минута' }, { value: 120, label: '2 минуты' }, { value: 240, label: '4 минуты' }]
watch(id, v => { p.value = g.price(v) * 1; qty.value = 1 })
</script>
<template>
  <div class="mhead"><h3>Выставить на аукцион</h3><button class="mclose" @click="g.modal = null">✕</button></div>
  <label>Предмет</label><Select v-model="id" :options="items" />
  <label>Количество</label><NumberInput v-model="qty" :min="1" :max="g.have(id)" />
  <label>Стартовая цена (всего) <Icon name="pouch" :size="14" /></label><NumberInput v-model="p" :min="1" :step="5" />
  <label>Длительность</label><Select v-model="dur" :options="times" />
  <div class="mut" style="margin:2px 0 12px">Комиссия аукциона 5%</div>
  <div class="row"><button class="btn g col" @click="g.modal = null">Отмена</button><button class="btn col" @click="g.act('addLot', id, qty, p, dur)">Выставить</button></div>
</template>
