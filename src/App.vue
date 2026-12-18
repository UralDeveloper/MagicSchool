<script setup>
import { onMounted, ref, nextTick, watch } from 'vue'
import { useGame } from './store'
import Icon from './components/Icon.vue'
import TopBar from './components/TopBar.vue'
import Welcome from './components/Welcome.vue'
import ListModal from './components/ListModal.vue'
import School from './views/School.vue'
import Hunt from './views/Hunt.vue'
import Craft from './views/Craft.vue'
import Market from './views/Market.vue'
import Biz from './views/Biz.vue'
import Me from './views/Me.vue'

const g = useGame()
const NAV = [['school', 'school', 'Школа', School], ['hunt', 'trophy', 'Охота', Hunt], ['craft', 'craft', 'Ремесло', Craft], ['market', 'market', 'Рынок', Market], ['biz', 'business', 'Бизнес', Biz], ['me', 'chest', 'Профиль', Me]]
const view = ref(null), top = ref(null)
onMounted(() => g.init())
const fit = () => nextTick(() => { if (top.value) document.documentElement.style.setProperty('--topH', top.value.$el.offsetHeight + 'px') })
watch(() => g.ready, fit); onMounted(fit)
watch(() => g.tab, () => { if (view.value) view.value.scrollTop = 0 })
</script>

<template>
  <div v-if="g.loading" class="loading">🔮 Загрузка…</div>
  <template v-else-if="g.ready">
    <TopBar ref="top" />
    <main id="view" ref="view"><component :is="NAV.find(n => n[0] === g.tab)[3]" /></main>
    <nav id="nav">
      <button v-for="n in NAV" :key="n[0]" :class="{ on: n[0] === g.tab }" @click="g.tab = n[0]"><Icon :name="n[1]" :size="30" />{{ n[2] }}</button>
    </nav>
    <div v-if="g.modal" id="modal" @click.self="g.modal = null"><div class="box"><ListModal v-if="g.modal.type === 'list'" /></div></div>
  </template>
  <Welcome v-else />
  <div id="toast"><div v-for="t in g.toasts" :key="t.id">{{ t.t }}</div></div>
</template>
