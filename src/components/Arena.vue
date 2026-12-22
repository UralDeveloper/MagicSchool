<script setup>
import { gearCap } from '../engine/engine'
import Rich from './Rich.vue'
// портреты соперников: src/assets/arena/arena-bot-<n>.webp (боты) и arena-<факультет>.webp (игроки); нет файла — эмодзи
const pics = import.meta.glob('../assets/arena/*.{webp,png,jpg,jpeg}', { eager: true, query: '?url', import: 'default' })
const apic = id => Object.entries(pics).find(([k]) => k.split('/').pop().split('.')[0] === id)?.[1]

import { computed, ref, watch, nextTick, onMounted } from 'vue'
import { useGame } from '../store'
import api from '../api'
import { FAC, RECIPES, ITEMS, EQUIP, SLOTS, STAT, RARITY, ARENA, LEAGUES, ARENA_SHOP, leagueIdx, gearStats } from '../data'
import { duelCups, duelRewards } from '../engine/engine'
import { tm, fmt } from '../utils'
import Avatar from './Avatar.vue'

const g = useGame(), S = g.S, ui = g.fightUi, d = g.duel
const cap = computed(() => gearCap(g.S))
const R = computed(() => S.arena || null)                 // старый сервер без арены: просто ничего не показываем
const sub = computed({ get: () => g.subs.arena || 'duel', set: v => g.subs.arena = v })
const open = computed(() => S.lvl >= ARENA.lvl)
const li = computed(() => leagueIdx(R.value.cups)), lg = computed(() => LEAGUES[li.value]), nl = computed(() => LEAGUES[li.value + 1] || null)
const prog = computed(() => nl.value ? (R.value.cups - lg.value.min) / (nl.value.min - lg.value.min) * 100 : 100)
const tkLeft = computed(() => R.value.tk >= ARENA.tk ? 0 : Math.max(0, R.value.tt + ARENA.tkMs - g.clock))
const tokens = computed(() => S.arenaTokens || 0)
const cands = computed(() => (R.value && R.value.cand) || [])
const left = c => ARENA.day - ((R.value.vs && R.value.vs[c.sid]) || 0)
const pv = c => ({ w: duelCups(R.value.cups, c.cups, true), l: duelCups(R.value.cups, c.cups, false), r: duelRewards(R.value.cups, c, true) })

// расходники на бой (до двух)
const potions = computed(() => Object.keys(S.inv).filter(k => RECIPES[k] && (RECIPES[k].hp || RECIPES[k].mp || RECIPES[k].evade)))
const picked = ref([])
const cnt = k => picked.value.filter(x => x === k).length
const pick = k => { if (picked.value.length < 2 && cnt(k) < g.have(k)) picked.value.push(k) }
const unpick = i => picked.value.splice(i, 1)
async function fight(c) {
  const p = picked.value.filter(k => g.have(k) >= cnt(k)); picked.value = []
  await g.act('arenaFight', c.sid, p[0] || null, p[1] || null)
}
let asked = false
function ensureList() { if (R.value && open.value && !cands.value.length && !d.on && !asked) { asked = true; g.act('arenaFind').finally(() => setTimeout(() => { asked = false }, 5000)) } }
onMounted(ensureList); watch(() => [R.value && R.value.cand, d.on, S.lvl], ensureList)

// запись боя
const b = computed(() => d.bars || { me: [1, 1, 1, 1, 0, 0], op: [1, 1, 1, 1, 0, 0] })
const opPic = computed(() => d.op ? (d.op.bot ? apic('arena-bot-' + d.op.bi) : null) || apic('arena-' + d.op.fac) : null)
const evs = t => ui.events.filter(e => e.target === t)
const logEl = ref(null)
watch(() => d.log.length, () => nextTick(() => { if (logEl.value) logEl.value.scrollTop = logEl.value.scrollHeight }), { flush: 'post' })
const done = () => { d.on = false; d.res = null; d.log = []; d.bars = null }

// магазин
const gearShop = Object.entries(EQUIP).filter(([, it]) => it.arena).map(([id, it]) => ({ id, ...it })).sort((a, b) => a.tok - b.tok)
const gline = it => Object.entries(gearStats({ id: it.id, up: 0 })).map(([k, v]) => STAT[k].e + '+' + v + STAT[k].s).join(' ')
const consum = Object.entries(ARENA_SHOP).map(([id, o]) => ({ id, ...o }))

// топ
const top = ref([]), tstate = ref(api.remote ? 'load' : 'off')
const loadTop = async () => { tstate.value = 'load'; try { const r = await api.top(); top.value = r.arena || []; tstate.value = 'ok' } catch (e) { tstate.value = 'err' } }
watch(sub, v => { if (v === 'top' && api.remote) loadTop() })
const ago = t => { const m = Math.max(0, Math.round((g.clock - t) / 60000)); return m < 60 ? m + ' мин назад' : m < 1440 ? Math.round(m / 60) + ' ч назад' : Math.round(m / 1440) + ' дн назад' }
</script>
<template>
  <Banner title="Арена" sub="Дуэли за кубки и жетоны" icon="trophy" />
  <div v-if="!R" class="card"><div class="mut">Арена появится после обновления сервера. Попробуйте позже.</div></div>
  <div v-else-if="!open" class="card"><h3><GI n="ui-arena" :s="30" fb="🏟️" /> Арена закрыта</h3><div class="mut">Дуэли с другими магами открываются с {{ ARENA.lvl }} уровня героя. Сейчас у вас {{ S.lvl }}.</div></div>
  <template v-else>
    <div class="card">
      <div class="lg-head">
        <GI :n="'league-' + lg.id" :s="56" :fb="lg.e" />
        <div class="col"><b>{{ lg.n }}</b> <span class="lg-cups">{{ R.cups }}</span> <span class="mut">кубков</span>
          <div class="bar"><i :style="{ width: prog + '%' }"></i></div>
          <div class="mut" style="font-size:12px">{{ nl ? 'До лиги «' + nl.n + '»: ' + (nl.min - R.cups) : 'Высшая лига' }} · побед {{ R.w }} / поражений {{ R.l }}</div></div>
      </div>
      <div class="row sp" style="margin-top:8px">
        <span><GI n="ui-ticket" :s="20" fb="🎟️" /> Билеты: <b>{{ R.tk }}/{{ ARENA.tk }}</b><span v-if="tkLeft" class="mut"> · +1 через {{ tm(tkLeft) }}</span></span>
        <span class="tag"><GI n="ui-token" :s="16" fb="🪙" /> {{ fmt(tokens) }}</span>
      </div>
    </div>
    <div v-if="!d.on" class="tabs">
      <button v-for="n in [['duel', 'Бой'], ['shop', 'Магазин'], ['log', 'Защита'], ['top', 'Топ']]" :key="n[0]" :class="{ on: sub === n[0] }" @click="sub = n[0]">{{ n[1] }}</button>
    </div>

    <!-- Запись боя -->
    <template v-if="d.on && d.op">
      <div class="arena z-pvp" :class="{ flash: ui.heroAnim.type === 'hurt' }" :key="'p' + (ui.heroAnim.type === 'hurt' ? ui.heroAnim.n : 0)">
        <div :key="ui.monAnim.n" class="monpic" :class="[ui.monAnim.type && 'a-' + ui.monAnim.type, { frozen: b.op[5] }]"><img v-if="opPic" :src="opPic" alt="" draggable="false"><div v-else class="big">{{ (FAC[d.op.fac] || FAC.fire).e }}</div></div>
        <div class="fxl"><span v-for="e in evs('mon')" :key="e.id" class="fnum" :class="[e.kind, 't-' + e.tone]" :style="{ left: e.x + '%' }">{{ e.kind === 'hit' ? '−' : '' }}{{ e.value }}</span></div>
        <div class="mname"><b>{{ d.op.n }}</b> <span class="tag">{{ d.op.bot ? '🤖 бот' : 'ур. ' + d.op.lvl }}</span><div class="bar hp"><i :style="{ width: b.op[0] / b.op[1] * 100 + '%' }"></i></div>
          <div class="mut">{{ b.op[0] }}/{{ b.op[1] }} · <GI n="ui-mana" :s="12" fb="🔷" />{{ b.op[2] }}<span v-if="b.op[4]"> · <GI n="ui-shield" :s="12" fb="🛡️" />{{ b.op[4] }}</span><span v-if="b.op[5]"> · ❄️</span></div></div>
      </div>
      <div class="hero" :key="'h' + ui.heroAnim.n" :class="ui.heroAnim.type && 'h-' + ui.heroAnim.type">
        <Avatar self :size="44" />
        <div class="col">
          <div class="bar hp"><i :style="{ width: b.me[0] / b.me[1] * 100 + '%' }"></i></div>
          <div class="row sp" style="font-size:12px;margin-top:2px"><span>{{ b.me[0] }}/{{ b.me[1] }}</span><span><GI n="ui-mana" :s="14" fb="🔷" /> {{ b.me[2] }}/{{ b.me[3] }}</span><span v-if="b.me[4]"><GI n="ui-shield" :s="14" fb="🛡️" /> {{ b.me[4] }}</span></div>
        </div>
        <div class="fxl"><span v-for="e in evs('hero')" :key="e.id" class="fnum" :class="[e.kind]" :style="{ left: e.x + '%' }">{{ e.kind === 'hit' || e.kind === 'block' ? '−' : '' }}{{ e.value }}</span></div>
      </div>
      <div v-if="d.res" class="card">
        <h3>{{ d.res.win ? '🏆 Победа!' : '💀 Поражение' }}</h3>
        <div style="line-height:1.7">
          <div>Кубки: <b :style="{ color: d.res.dc > 0 ? '#5fd39a' : d.res.dc < 0 ? '#ff5a70' : 'inherit' }">{{ d.res.dc > 0 ? '+' : '' }}{{ d.res.dc }}</b> (теперь {{ d.res.cups }})</div>
          <div>Награда: +{{ d.res.gold }} <Rich t="🪙" />, +{{ d.res.tok }} <GI n="ui-token" :s="16" fb="🪙" /> жетонов, +{{ d.res.xp }} опыта</div>
          <div v-if="d.res.weak" class="mut">Соперник заметно слабее: кубки не начислены, золота меньше.</div>
          <div v-if="d.res.used" class="mut">Израсходовано зелий: {{ d.res.used }}</div>
          <div v-if="d.res.up" style="color:var(--ac2)">{{ d.res.up > 0 ? 'Новая лига: ' : 'Вы перешли в лигу: ' }}<GI :n="'league-' + LEAGUES[d.res.league].id" :s="20" :fb="LEAGUES[d.res.league].e" /> {{ LEAGUES[d.res.league].n }}</div>
        </div>
        <button class="btn" style="width:100%;margin-top:8px" @click="done">Продолжить</button>
      </div>
      <div class="card"><div ref="logEl" class="log pv-log"><div v-for="(l, i) in d.log" :key="i">{{ l }}</div></div></div>
    </template>

    <!-- Бой: выбор соперника -->
    <template v-else-if="sub === 'duel'">
      <div class="card"><h3><Icon name="potions" :size="24" /> Расходники на бой ({{ picked.length }}/2)</h3>
        <div class="mut" style="font-size:12px">Зелья пьются по ситуации (лечение при низком здоровье, мана при нехватке); не выпитые остаются у вас.</div>
        <div class="pv-sel"><span v-for="(k, i) in picked" :key="i" class="chip on" @click="unpick(i)"><GI :n="k" :s="20" :fb="ITEMS[k].e" /> {{ ITEMS[k].n }} ✕</span><span v-if="!picked.length" class="mut">ничего не выбрано</span></div>
        <div style="margin-top:4px"><span v-for="k in potions" :key="k" class="chip" @click="pick(k)"><GI :n="k" :s="20" :fb="ITEMS[k].e" /> {{ ITEMS[k].n }} ×{{ S.inv[k] - cnt(k) }}</span></div>
        <div v-if="!potions.length" class="mut">В запасе нет подходящих зелий (лечения, маны, невидимости).</div>
      </div>
      <div class="card"><div class="row sp"><h3>Соперники</h3><button class="btn s g" :disabled="ui.busy" @click="g.act('arenaFind')"><Icon name="refresh" :size="16" /> Обновить</button></div>
        <div v-for="c in cands" :key="c.sid" class="pv-cand">
          <div class="ava">{{ (FAC[c.fac] || FAC.fire).e }}</div>
          <div class="col"><b>{{ c.name }}</b> <span v-if="c.bot" class="tag">🤖 бот</span>
            <div class="mut" style="font-size:12px"><template v-if="c.tt">{{ c.tt }} · </template>ур. {{ c.lvl }} · <GI :n="'league-' + LEAGUES[leagueIdx(c.cups)].id" :s="16" :fb="LEAGUES[leagueIdx(c.cups)].e" /> {{ c.cups }} · ❤️{{ c.hp }} ✨{{ c.sp }}% 🛡️{{ c.def }}</div>
            <div class="mut" style="font-size:12px"><span style="color:#5fd39a">+{{ pv(c).w }}</span> / <span style="color:#ff5a70">{{ pv(c).l }}</span> кубков · +{{ pv(c).r.gold }} 🪙 · +{{ pv(c).r.tok }} жет. · осталось сегодня {{ left(c) }}</div></div>
          <button class="btn s" :disabled="ui.busy || R.tk < 1 || left(c) < 1" @click="fight(c)">В бой</button>
        </div>
        <div v-if="!cands.length" class="mut">Ищем соперников…</div>
        <div v-if="R.tk < 1" class="mut" style="margin-top:6px">Нет билетов: следующий через {{ tm(tkLeft) }}</div>
      </div>
    </template>

    <!-- Магазин -->
    <template v-else-if="sub === 'shop'">
      <div class="card"><div class="mut">Жетоны арены: <b>{{ fmt(tokens) }}</b>. Снаряжение арены нельзя создать в мастерской, только купить здесь. Сумка: {{ S.gear.length }}/{{ cap }}.</div></div>
      <div v-for="it in gearShop" :key="it.id" class="card" :data-hint="'arenashop:' + it.id" :style="{ borderColor: RARITY[it.rarity].c }">
        <div class="row"><GI :n="'gear-' + it.id" :s="48" :fb="it.e" />
          <div class="col"><b :style="{ color: RARITY[it.rarity].c }">{{ it.n }}</b>
            <div class="mut"><GI :n="'rarity-' + it.rarity" :s="14" fb="" /> {{ RARITY[it.rarity].n }} · {{ SLOTS[it.slot].n }} · ур. {{ it.lvl }}</div><div>{{ gline(it) }}</div></div>
          <button class="btn s" :disabled="tokens < it.tok || S.gear.length >= cap" @click="g.act('arenaBuy', it.id)">{{ it.tok }} <GI n="ui-token" :s="14" fb="🪙" /></button>
        </div>
      </div>
      <div class="card"><h3>Расходники и редкости</h3>
        <div v-for="o in consum" :key="o.id" class="item" :data-hint="'arenashop:' + o.id"><GI :n="o.item" :s="34" :fb="ITEMS[o.item].e" />
          <div class="col">{{ ITEMS[o.item].n }} ×{{ o.qty }}<div class="mut" style="font-size:12px">у вас: {{ g.have(o.item) }}</div></div>
          <button class="btn s" :disabled="tokens < o.tok" @click="g.act('arenaBuy', o.id)">{{ o.tok }} <GI n="ui-token" :s="14" fb="🪙" /></button></div>
      </div>
    </template>

    <!-- Журнал защиты -->
    <template v-else-if="sub === 'log'">
      <div class="card"><h3>Журнал защиты</h3>
        <div class="mut" style="font-size:12px;margin-bottom:4px">Другие игроки сражаются с вашим «снимком» (уровень, снаряжение, заклинания на последнее действие). Вы ничего не теряете.</div>
        <div v-for="(x, i) in (R.def || []).slice().reverse()" :key="i" class="item"><span style="font-size:22px">{{ x.win ? '🏆' : '💀' }}</span>
          <div class="col">{{ x.who }}<div class="mut" style="font-size:12px">{{ x.win ? 'вы отбились' : 'победил вас' }} · {{ ago(x.t) }}</div></div></div>
        <div v-if="!(R.def || []).length" class="mut">Пока никто не вызывал вас на дуэль.</div>
      </div>
    </template>

    <!-- Топ -->
    <template v-else>
      <div class="card"><div class="row sp"><h3><Icon name="trophy" :size="24" /> Топ арены</h3><button v-if="api.remote" class="btn s g" @click="loadTop"><Icon name="refresh" :size="16" /></button></div>
        <div v-if="tstate === 'off'" class="mut">Топ доступен при игре через Telegram.</div>
        <div v-else-if="tstate === 'load'" class="mut">Загрузка…</div>
        <div v-else-if="tstate === 'err'" class="mut">Не удалось загрузить топ.</div>
        <template v-else>
          <div v-for="(p, i) in top" :key="i" class="item" :class="{ meRow: p.me }">
            <span class="rk">{{ i + 1 }}</span><Avatar :photo="p.photo" :fac="p.fac" :size="34" />
            <div class="col">{{ p.name }}<div class="mut"><template v-if="p.title">{{ p.title }} · </template>ур. {{ p.level }} · {{ p.w || 0 }}/{{ p.l || 0 }}</div></div>
            <span class="tag"><GI :n="'league-' + LEAGUES[leagueIdx(p.cups)].id" :s="16" :fb="LEAGUES[leagueIdx(p.cups)].e" /> {{ p.cups }}</span>
          </div>
          <div v-if="!top.length" class="mut">Пока никто не сражался.</div>
        </template>
      </div>
    </template>
  </template>
</template>
