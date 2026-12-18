<script setup>
import { onMounted, ref, nextTick, watch, computed } from 'vue'
import { useGame } from './store'
import Icon from './components/Icon.vue'
import TopBar from './components/TopBar.vue'
import Welcome from './components/Welcome.vue'
import ListModal from './components/ListModal.vue'
import GuideModal from './components/GuideModal.vue'
import NewsModal from './components/NewsModal.vue'
import Rich from './components/Rich.vue'
import GoalBar from './components/GoalBar.vue'
import { STEPS } from './guide.js'
import School from './views/School.vue'
import Hunt from './views/Hunt.vue'
import Craft from './views/Craft.vue'
import Market from './views/Market.vue'
import Biz from './views/Biz.vue'
import Me from './views/Me.vue'

const g = useGame()
const NAV = [['school', 'school', 'Школа', School], ['hunt', 'trophy', 'Бои', Hunt], ['craft', 'craft', 'Ремесло', Craft], ['market', 'market', 'Рынок', Market], ['biz', 'business', 'Бизнес', Biz], ['me', 'chest', 'Профиль', Me]]
const view = ref(null), top = ref(null)
const hint = computed(() => { const s = STEPS.find(x => !g.S.guide.done[x.id]); return s && s.tab })
onMounted(() => g.init())
const fit = () => nextTick(() => { if (top.value) document.documentElement.style.setProperty('--topH', top.value.$el.offsetHeight + 'px') })
watch(() => g.ready, fit); onMounted(fit)
watch(() => g.tab, () => { if (view.value) view.value.scrollTop = 0 })
</script>

<template>
  <div v-if="g.loading" class="loading">Загрузка…</div>
  <template v-else-if="g.ready">
    <TopBar ref="top" />
    <main id="view" ref="view"><GoalBar /><component :is="NAV.find(n => n[0] === g.tab)[3]" /></main>
    <nav id="nav">
      <button v-for="n in NAV" :key="n[0]" :class="{ on: n[0] === g.tab, hint: n[0] === hint && n[0] !== g.tab }" @click="g.tab = n[0]"><Icon :name="n[1]" :size="30" />{{ n[2] }}</button>
    </nav>
    <div v-if="g.modal" id="modal" @click.self="g.modal = null"><div class="box"><ListModal v-if="g.modal.type === 'list'" /><GuideModal v-else-if="g.modal.type === 'guide'" /></div></div>
    <NewsModal v-if="!g.modal && g.S.guide.news.length" />
  </template>
  <Welcome v-else />
  <div id="toast"><div v-for="t in g.toasts" :key="t.id"><Rich :t="t.t" /></div></div>
</template>
