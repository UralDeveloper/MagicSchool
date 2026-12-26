<script setup>
import { computed } from 'vue'
import { useGame } from '../store'
import { RAID } from '../raid'
import { xpNeed, ARENA, BOSS_LVL, bossSlot, bossEnd, bossOf, BOSSES } from '../data'
import { Q_DONE } from '../quests.js'
import { useQuestGroups } from '../questsView.js'
import { CHANGELOG, VERSION } from '../changelog.js'
import { dh, fmt } from '../utils'
import { achReady } from '../ach'
import Icon from '../components/Icon.vue'
import Avatar from '../components/Avatar.vue'
import GI from '../components/GI.vue'
import AdReward from '../components/AdReward.vue'
const g = useGame(), S = g.S
const groups = useQuestGroups()
const step = computed(() => g.on('guide') ? g.steps.find(s => !S.guide.done[s.id]) : null)
const stepNo = computed(() => step.value ? g.steps.indexOf(step.value) + 1 : 0)
const dailyDone = computed(() => S.daily === new Date(g.clock).toDateString())

// охота и энергия
const hp = computed(() => Math.round(S.hp / g.maxHp * 100))
// босс: слот меняется раз в 4 часа, одна попытка на слот
const boss = computed(() => {
  if (!g.on('bosses')) return null
  if (S.lvl < BOSS_LVL) return { t: 'С ' + BOSS_LVL + ' уровня', ok: false }
  const sl = bossSlot(g.clock), used = !!(S.boss && S.boss.slot === sl && S.boss.done)
  if (used) return { t: 'Следующий через ' + dh(bossEnd(sl) - g.clock), ok: false }
  return { t: BOSSES[bossOf(sl)].n + ' · ещё ' + dh(bossEnd(sl) - g.clock), ok: true }
})
const raid = computed(() => {
  const R = g.raid && g.raid.raid; if (!g.on('raid')) return null
  if (S.lvl < RAID.lvl) return { t: 'С ' + RAID.lvl + ' уровня', s: '', hot: false }
  if (R && R.live && g.clock < R.end) return { t: 'Босс: ' + Math.round(Math.max(0, 100 - R.dmg / R.hp * 100)) + '% здоровья', s: 'Попыток: ' + Math.max(0, R.att) + ' · ещё ' + dh(R.end - g.clock), hot: R.att > 0 || R.due.length > 0 }
  if (R && R.due.length) return { t: 'Есть награды', s: 'Заберите в «Рейде»', hot: true }
  const n = g.raid && g.raid.next
  return { t: 'Следующий через', s: n ? dh(n.start - g.clock) : 'по расписанию', hot: false }
})
const arena = computed(() => g.on('arena') && S.arena && S.lvl >= ARENA.lvl ? S.arena : null)
const q = computed(() => S.q ? groups.value.map(x => ({ title: x.title, n: Math.min(x.n, Q_DONE), done: x.list.filter(i => i.done).length, ready: x.list.filter(i => !i.done && i.have >= i.need).length })) : null)
// сад, лаборатория и заказы: берём прямо из состояния
const plotsReady = computed(() => S.plots.filter(p => p && p.ready <= g.clock).length)
const labReady = computed(() => (S.queue || []).filter(x => x && x.ready <= g.clock).length)
const ordersReady = computed(() => (S.orders || []).filter(o => o.exp > g.clock && g.have(o.id) >= o.qty).length)
const craftTxt = computed(() => {
  const a = []
  if (plotsReady.value) a.push('урожай: ' + plotsReady.value)
  if (labReady.value) a.push('зелья: ' + labReady.value)
  if (ordersReady.value) a.push('заказы: ' + ordersReady.value)
  return a.length ? a.join(' · ') : 'Ничего не созрело'
})
const craftHot = computed(() => plotsReady.value + labReady.value + ordersReady.value > 0)
const achN = computed(() => g.on('ach') ? achReady(S) : 0)
const biz = computed(() => g.bizPending)
const news = computed(() => CHANGELOG.filter(c => !c.feature || g.on(c.feature)).slice(0, 1))
function go(tab, subs) { if (subs) for (const [k, v] of Object.entries(subs)) g.subs[k] = v; g.tab = tab }
</script>
<template>
  <div class="card hhero" @click="go('me')">
    <Avatar self :size="54" />
    <div class="col"><b class="hname">{{ S.name }}</b><div class="mut">{{ g.title }}</div>
      <div class="row" style="gap:6px;margin-top:5px"><span class="lvl" style="margin:0">ур. {{ S.lvl }}</span><div class="col"><div class="bar"><i :style="{ width: Math.min(100, S.xp / xpNeed(S.lvl) * 100) + '%' }"></i></div></div></div>
    </div>
  </div>

  <button v-if="g.evOn" class="wev-banner winter-event-banner" data-hint="winter-event" @click="g.tab = 'event'"><GI n="winter-event-banner" :s="320" fb="❄️" /><span class="wev-cap">❄️ Праздник Лунариса<small>Событие: Король Вечной Зимы, кликер, награды и магазин</small></span></button>

  <button v-if="step" class="card hgoal" @click="go(step.tab)">
    <small class="mut">Ближайшая цель {{ stepNo }}/{{ g.steps.length }}</small>
    <b>{{ step.title }}</b>
  </button>

  <div class="hhead">Продолжить</div>
  <div class="hgrid">
    <button class="hcard" @click="go('hunt', { hunt: 'hunt' })"><Icon name="trophy" :size="30" /><b>Охота</b><span><Icon name="energy" :size="13" /> {{ S.energy }}/{{ g.maxEn }}</span><span><Icon name="health-potion" :size="13" /> {{ hp }}% здоровья</span></button>
    <button v-if="boss" class="hcard" :class="{ hot: boss.ok }" @click="go('hunt', { hunt: 'hunt' })"><GI n="ui-boss" :s="30" fb="👹" /><b>Босс</b><span>{{ boss.ok ? 'Доступен' : 'Ждём' }}</span><span class="mut">{{ boss.t }}</span></button>
    <button v-if="raid" class="hcard" :class="{ hot: raid.hot }" @click="go('hunt', { hunt: 'raid' })"><GI n="ui-boss" :s="30" fb="🐲" /><b>Рейд</b><span>{{ raid.t }}</span><span class="mut">{{ raid.s }}</span></button>
    <button v-if="arena" class="hcard" :class="{ hot: arena.tk > 0 }" @click="go('hunt', { hunt: 'arena' })"><GI n="ui-arena" :s="30" fb="⚔️" /><b>Арена</b><span><GI n="ui-ticket" :s="14" fb="🎟️" /> {{ arena.tk }}/{{ ARENA.tk }}</span><span class="mut">Кубки: {{ arena.cups }}</span></button>
    <button v-if="g.on('clicker')" class="hcard" @click="g.tab = 'clicker'"><Icon name="crystal" :size="30" /><b>Кристалл</b><span><Icon name="energy" :size="13" /> {{ Math.floor(g.ckEnergy) }}</span><span class="mut">Осколки: {{ fmt(g.ckShards) }}</span></button>
    <button v-if="q" class="hcard" :class="{ hot: q.some(x => x.ready) }" @click="go('school')"><Icon name="quests" :size="30" /><b>Задания</b><span v-for="x in q" :key="x.title">{{ x.title }}: {{ x.n }}/{{ Q_DONE }}<template v-if="x.ready"> (+{{ x.ready }})</template></span></button>
    <button class="hcard" :class="{ hot: craftHot }" @click="go('craft', { craft: plotsReady ? 'garden' : labReady ? 'lab' : ordersReady ? 'orders' : 'garden' })"><Icon name="craft" :size="30" /><b>Ремесло</b><span>{{ craftTxt }}</span></button>
    <button v-if="achN > 0" class="hcard hot" @click="g.tab = 'me'; g.modal = { type: 'ach' }"><Icon name="quests" :size="30" /><b>Достижения</b><span>Наград к получению: {{ achN }}</span></button>
    <button v-if="biz > 0" class="hcard hot" @click="g.tab = 'biz'"><Icon name="business" :size="30" /><b>Бизнес</b><span>Доход ждёт: {{ fmt(biz) }}</span></button>
    <button v-if="!dailyDone" class="hcard hot" @click="g.tab = 'me'"><Icon name="gift" :size="30" /><b>Бонус дня</b><span>Можно забрать</span><span class="mut">Серия: {{ S.streak }} дн.</span></button>
  </div>

  <AdReward />

  <template v-if="g.on('changelog') && news.length">
    <div class="hhead">Новости</div>
    <div v-for="c in news" :key="c.id" class="card hnews">
      <div class="row sp"><b>{{ c.title }}</b><span class="tag">v{{ c.v }}</span></div>
      <div class="mut" style="margin-top:4px">{{ c.items[0] }}</div>
      <button class="btn s g" style="margin-top:8px" @click="g.modal = { type: 'changelog' }">Все обновления</button>
    </div>
  </template>
</template>
<style>
.hhero{display:flex;align-items:center;gap:12px;cursor:pointer}
.hname{font-size:17px;color:var(--ac2)}
.hgoal{display:block;background-color:transparent;width:100%;text-align:left;color:var(--tx);font:inherit;border:1.5px solid #d9a85a77}
.hgoal b{display:block}
.hhead{margin:4px 2px 8px;font-size:14px;font-weight:700;color:var(--ac2)}
.hgrid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px}
.hcard{display:flex;flex-direction:column;align-items:flex-start;gap:3px;padding:10px;min-width:0;text-align:left;font:inherit;font-size:12px;color:var(--tx);background:var(--card);border:1.5px solid #ffffff22;border-radius:12px}
.hcard b{font-size:14px}.hcard span{display:flex;align-items:center;gap:4px;flex-wrap:wrap}
.hcard.hot{border-color:#ffd36b99;background:var(--card2)}
.hcard:active{transform:scale(.97)}
</style>
