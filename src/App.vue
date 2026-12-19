<script setup>
import { onMounted, ref, nextTick, watch, computed } from 'vue'
import { useGame } from './store'
import Icon from './components/Icon.vue'
import TopBar from './components/TopBar.vue'
import Welcome from './components/Welcome.vue'
import ListModal from './components/ListModal.vue'
import GuideModal from './components/GuideModal.vue'
import Changelog from './components/Changelog.vue'
import Almanac from './components/Almanac.vue'
import Achievements from './components/Achievements.vue'
import QuestsModal from './components/QuestsModal.vue'
import ProfileEdit from './components/ProfileEdit.vue'
import Talents from './components/Talents.vue'
import NewsModal from './components/NewsModal.vue'
import Rich from './components/Rich.vue'
import GoalBar from './components/GoalBar.vue'
import LoadScreen from './components/LoadScreen.vue'
import Home from './views/Home.vue'
import School from './views/School.vue'
import Hunt from './views/Hunt.vue'
import Craft from './views/Craft.vue'
import Market from './views/Market.vue'
import Biz from './views/Biz.vue'
import Me from './views/Me.vue'
import Clicker from './views/Clicker.vue'
import Winter from './views/Winter.vue'

const g = useGame()
const NAV_ALL = [['home', 'guild', 'Главная', Home], ['school', 'school', 'Школа', School], ['hunt', 'trophy', 'Бои', Hunt], ['craft', 'craft', 'Ремесло', Craft], ['market', 'market', 'Рынок', Market], ['biz', 'business', 'Бизнес', Biz], ['clicker', 'crystal', 'Кристалл', Clicker], ['me', 'chest', 'Профиль', Me], ['event', 'gift', 'Событие', Winter]]
const NAV = computed(() => NAV_ALL.filter(n => n[0] !== 'event' && (n[0] !== 'clicker' || g.on('clicker'))))
const cur = computed(() => (g.tab === 'event' && g.evOn ? NAV_ALL.find(n => n[0] === 'event') : null) || NAV.value.find(n => n[0] === g.tab) || NAV.value[0])
const view = ref(null), top = ref(null), nav = ref(null)
// экран загрузки: при старте в Telegram всегда; без Telegram (мгновенная загрузка) — один раз за сессию
const SEEN = 'ms_load_seen'
let seen = false; try { seen = !!sessionStorage.getItem(SEEN) } catch (e) {}
const loadOn = ref(g.loading || !seen)
const loadDone = () => { loadOn.value = false; try { sessionStorage.setItem(SEEN, '1') } catch (e) {} }
// активная вкладка всегда в зоне видимости панели
const showTab = () => nextTick(() => { const b = nav.value && nav.value.querySelector('button.on'); if (b) b.scrollIntoView({ inline: 'center', block: 'nearest' }) })
watch(() => [g.tab, g.ready, g.loading], showTab)
const hint = computed(() => { if (!g.on('guide')) return null; const s = g.steps.find(x => !g.S.guide.done[x.id]); return s && s.tab })
onMounted(() => g.init())
const fit = () => nextTick(() => { if (top.value) document.documentElement.style.setProperty('--topH', top.value.$el.offsetHeight + 'px') })
watch(() => g.ready, fit); onMounted(fit)
watch(() => g.tab, () => { if (view.value && !g.hint) view.value.scrollTop = 0 })

/* подсветка элемента по g.hint: рамка + плашка «Нажмите здесь»; снимается кликом, сменой вкладки, по таймеру */
const plaque = ref(null)
let hEl = null, hTimer = 0, hTry = 0
const hQuery = sel => sel ? document.querySelector('#view [data-hint="' + sel.replace(/"/g, '') + '"]') : null
function clearHint() {
  if (hEl) { hEl.classList.remove('hint-pulse'); hEl.removeEventListener('click', clearHint, true) }
  hEl = null; clearTimeout(hTimer); clearTimeout(hTry); plaque.value = null
  if (view.value) view.value.removeEventListener('scroll', place)
  if (g.hint) g.hint = null
}
function place() {
  if (!hEl || !document.contains(hEl)) return clearHint()
  const r = hEl.getBoundingClientRect(), W = window.innerWidth, minTop = (top.value ? top.value.$el.offsetHeight : 60) + 6
  const above = r.top - 44 >= minTop
  plaque.value = { text: plaque.value.text, x: Math.min(Math.max(r.left + r.width / 2, 135), W - 135), y: above ? r.top - 42 : Math.min(r.bottom + 10, window.innerHeight - 110) }
}
function showHint(h, n = 0) {
  if (g.hint !== h) return
  const el = hQuery(h.sel) || (n >= 8 ? hQuery(h.fb) : null)
  if (!el) { if (n < 12) hTry = setTimeout(() => showHint(h, n + 1), 80); else clearHint(); return }
  hEl = el; el.classList.add('hint-pulse'); el.addEventListener('click', clearHint, true)
  el.scrollIntoView({ block: 'center' })
  plaque.value = { text: 'Нажмите здесь: ' + h.text, x: 0, y: 0 }
  nextTick(() => { place(); if (view.value) view.value.addEventListener('scroll', place, { passive: true }) })
  hTimer = setTimeout(clearHint, Math.max(1500, h.until - Date.now()))
}
watch(() => g.hint, h => { const keep = g.hint; if (hEl) { hEl.classList.remove('hint-pulse'); hEl.removeEventListener('click', clearHint, true); hEl = null } clearTimeout(hTimer); clearTimeout(hTry); plaque.value = null; if (keep) nextTick(() => showHint(keep)) })
watch(() => { const h = g.hint; return !!h && (g.tab !== h.tab || Object.entries(h.subs).some(([k, v]) => g.subs[k] !== v)) }, bad => { if (bad) clearHint() })
watch(() => g.modal, m => { if (m) clearHint() })
</script>

<template>
  <div v-if="g.loading" class="loading"></div>
  <div v-else-if="g.banned" class="loading">{{ g.banned }}</div>
  <template v-else-if="g.ready">
    <TopBar ref="top" />
    <main id="view" ref="view"><GoalBar v-if="g.on('guide') && cur[0] !== 'home'" /><component :is="cur[3]" /></main>
    <nav id="nav" ref="nav">
      <button v-for="n in NAV" :key="n[0]" :class="{ on: n[0] === cur[0], hint: n[0] === hint && n[0] !== g.tab }" @click="g.tab = n[0]"><Icon :name="n[1]" :size="30" />{{ n[2] }}</button>
    </nav>
    <div v-if="g.modal" id="modal" @click.self="g.modal = null"><div class="box"><ListModal v-if="g.modal.type === 'list'" /><GuideModal v-else-if="g.modal.type === 'guide'" /><Changelog v-else-if="g.modal.type === 'changelog'" /><Almanac v-else-if="g.modal.type === 'almanac'" /><Achievements v-else-if="g.modal.type === 'ach'" /><Talents v-else-if="g.modal.type === 'talents'" /><QuestsModal v-else-if="g.modal.type === 'quests'" /><ProfileEdit v-else-if="g.modal.type === 'profile'" /></div></div>
    <div v-if="plaque" class="hint-plaque" :style="{ left: plaque.x + 'px', top: plaque.y + 'px' }">{{ plaque.text }}</div>
    <NewsModal v-if="!g.modal && g.on('guide') && g.news.length" />
  </template>
  <Welcome v-else />
  <LoadScreen v-if="loadOn" @done="loadDone" />
  <div id="toast"><div v-for="t in g.toasts" :key="t.id"><Rich :t="t.t" /></div></div>
</template>
