<script setup>
import { ref } from 'vue'
import { useGame } from '../store'
const g = useGame()
const name = ref(g.tgUser?.first_name || ''), fac = ref('fire')
</script>
<template>
  <div id="modal" class="center"><div class="box">
    <h2 style="margin:0 0 6px">Добро пожаловать в Lunaris Academy</h2>
    <div class="mut">Создайте своего волшебника</div>
    <label>Имя</label><input v-model="name" maxlength="16" placeholder="Например, Мерлин">
    <label>Факультет</label>
    <div class="fac">
      <div v-for="(f, k) in g.FAC" :key="k" :class="{ on: k === fac }" @click="fac = k">
        <GI :n="'fac-' + k" :s="48" :fb="f.e" /><br>{{ f.n }}<div class="mut" style="font-size:11px;background:none;padding:2px 0">{{ f.d }}</div>
      </div>
    </div>
    <button class="btn" style="width:100%" @click="g.create(name, fac)">Начать обучение</button>
  </div></div>
</template>
