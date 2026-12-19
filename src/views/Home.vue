<script setup>
import { computed } from 'vue'
import { useGame } from '../store'
import { xpNeed } from '../data'
import { fmt } from '../utils'
const g = useGame(), S = g.S
const hour = new Date().getHours()
const hello = hour < 6 ? 'Доброй ночи' : hour < 12 ? 'Доброе утро' : hour < 18 ? 'Добрый день' : 'Добрый вечер'
const step = computed(() => g.on('guide') ? g.steps.find(s => !S.guide.done[s.id]) : null)
const go = t => { g.tab = t }
const tiles = computed(() => [
  ['school', 'school', 'Школа', 'Уроки, заклинания, экзамены'],
  ['hunt', 'trophy', 'Бои', 'Охота, арена, боссы'],
  ['craft', 'craft', 'Ремесло', 'Сад, лаборатория, заказы'],
  ['market', 'market', 'Рынок', 'Торговля, аукцион, алмазы'],
  ['biz', 'business', 'Бизнес', 'Пассивный доход'],
  ...(g.on('clicker') ? [['clicker', 'crystal', 'Кристалл', 'Тапай и копи осколки']] : []),
  ['me', 'chest', 'Профиль', 'Герой, снаряжение, таланты'],
])
</script>
<template>
  <Banner :title="hello + ', ' + S.name + '!'" sub="Добро пожаловать в Lunaris Academy" icon="guild" />
  <button v-if="g.evOn" class="wev-banner winter-event-banner" @click="g.tab = 'event'"><GI n="winter-event-banner" :s="320" fb="❄️" /><span class="wev-cap">❄️ Праздник Лунариса<small>Событие: Корона Вечной Зимы</small></span></button>
  <div v-if="step" class="card home-goal">
    <small class="mut">Задание {{ g.steps.indexOf(step) + 1 }}/{{ g.steps.length }}</small>
    <div class="row sp"><b>{{ step.title }}</b><button class="btn s" @click="go(step.tab)">Перейти</button></div>
  </div>
  <div class="card home-me">
    <div class="row sp"><span>Уровень {{ S.lvl }} · {{ g.title }}</span><span class="mut">{{ fmt(S.xp) }}/{{ fmt(xpNeed(S.lvl)) }} оп.</span></div>
    <div class="bar" style="margin:6px 0"><i :style="{ width: Math.min(100, S.xp / xpNeed(S.lvl) * 100) + '%' }"></i></div>
    <div class="row" style="gap:14px"><span><Icon name="pouch" :size="18" /> {{ fmt(S.gold) }}</span><span><Icon name="diamond" :size="18" /> {{ S.gems }}</span><span><Icon name="energy" :size="18" /> {{ S.energy }}/{{ g.maxEn }}</span></div>
  </div>
  <div class="grid home-grid">
    <button v-for="t in tiles" :key="t[0]" class="card home-tile" @click="go(t[0])"><Icon :name="t[1]" :size="40" /><b>{{ t[2] }}</b><small class="mut">{{ t[3] }}</small></button>
  </div>
</template>
