<script setup>
import { computed, ref } from 'vue'
import { useGame } from '../store'
import { COS_TITLES, NAME_COST } from '../data'
import { title as heroTitle } from '../engine/engine'
const g = useGame(), S = g.S
const name = ref(S.name)
const lvlTitle = computed(() => heroTitle({ ...S, ttl: '' }))
const titles = computed(() => (S.titles || []).filter(id => COS_TITLES[id]).map(id => ({ id, n: COS_TITLES[id].n })))
const paid = computed(() => (S.nameN || 0) > 0)
const dis = computed(() => name.value.trim().length < 2 || name.value.trim() === S.name || (paid.value && S.gems < NAME_COST))
</script>
<template>
  <div class="mhead"><h3>Профиль</h3><button class="mclose" @click="g.modal = null">✕</button></div>
  <div class="card" style="margin:0 0 8px"><div class="mut">Так вас видят другие</div><b>{{ g.title }} · {{ S.name }}</b></div>
  <div class="card" style="margin:0 0 8px"><h3>Ник</h3>
    <input v-model="name" maxlength="16" style="margin:6px 0" placeholder="Ник (2–16 символов)" />
    <button class="btn y" style="width:100%" :disabled="dis" @click="g.act('editProfile', name.trim())"><template v-if="paid">Сохранить ник · {{ NAME_COST }} <Icon name="diamond" :size="14" /></template><template v-else>Сохранить ник · бесплатно</template></button>
    <div class="mut" style="margin-top:4px">Первая смена бесплатная, дальше {{ NAME_COST }} <Icon name="diamond" :size="14" /><template v-if="paid && S.gems < NAME_COST"> · не хватает алмазов</template></div></div>
  <div class="card" style="margin:0"><h3>Звание</h3>
    <div class="mut">Звание показывается рядом с ником в рейтинге и на арене. Новые звания — за достижения, боссов и бестиарий.</div>
    <div class="item"><div class="col">{{ lvlTitle }} <span class="mut">(по уровню)</span></div><button class="btn s g" :disabled="!S.ttl" @click="g.act('setTitle', '')">{{ S.ttl ? 'Надеть' : 'Надето' }}</button></div>
    <div v-for="t in titles" :key="t.id" class="item"><div class="col">{{ t.n }}</div><button class="btn s g" :disabled="S.ttl === t.id" @click="g.act('setTitle', t.id)">{{ S.ttl === t.id ? 'Надето' : 'Надеть' }}</button></div>
    <div v-if="!titles.length" class="mut" style="margin-top:6px">Особых званий пока нет.</div>
  </div>
</template>
