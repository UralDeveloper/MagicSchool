<script setup>
import { computed, ref, onBeforeUnmount } from 'vue'
import { useGame } from '../store'
import { WINTER, WZONE, WBOSS, WCLICK, WUP, WSHOP, WSTORY, WDAILY, WWEEKLY, WACH, WMILES, WSKINS, COS_TITLES, EQUIP, RARITY, STAT, gearStats, winterBossStats, winterPhase, mechText, ITEMS } from '../data'
import { winterLeft, winterMax, winterCrit, winterPower, winterGlow } from '../engine/engine'
import { pic } from '../monpic'
import Pass from '../components/Pass.vue'
import { hap } from '../tg'
import { dh, fmt } from '../utils'
const g = useGame(), S = g.S
const V = computed(() => S.ev)
const phase = computed(() => winterPhase(g.clock))
const act = computed(() => phase.value === 'active')
const sub = computed({ get: () => g.subs.event || 'story', set: v => g.subs.event = v })
const TABS = [['story', '📜', 'Сюжет'], ['fight', '⚔️', 'Бои'], ['click', '🔮', 'Кликер'], ['shop', '🛍️', 'Магазин'], ['rew', '🎁', 'Награды'], ['pass', '🌙', 'Пропуск'], ['ach', '🏅', 'Достижения']]
const left = computed(() => (act.value ? WINTER.endAt : WINTER.shopEndAt) - g.clock)
const prog = k => k === 'story' ? V.value.story.length : k === 'owl' ? (V.value.own.owl ? 1 : 0) : (V.value.c[k] || 0)
const bar = (a, b) => Math.min(100, a / b * 100) + '%'
const boss = computed(() => winterBossStats(S.lvl))
const lvlMons = computed(() => WZONE.mons.map(m => ({ ...m, ok: S.lvl >= m.min })))
const noFight = computed(() => !act.value || !V.value.in || S.hp < 1 || !!S.fight)
const lowHp = computed(() => S.hp < g.maxHp * 0.5)
const dayEnd = computed(() => (Math.floor(g.clock / 864e5) + 1) * 864e5 - g.clock)
const buy = id => g.act('winterBuy', id)
const owned = id => V.value.shop[id] || 0
const enter = () => g.act('winterEnter')
/* кликер */
const pops = ref([]), hit = ref(false), pulse = ref(0), combo = ref(0)
let pid = 0, ht = 0
const sk = computed(() => V.value.opt.skin)
const crystal = computed(() => hit.value ? 'ev-crystal-hit' : 'ev-crystal')
const skinStyle = computed(() => { const k = WSKINS[sk.value] || {}; return { filter: 'drop-shadow(0 0 18px ' + (k.glow || '#7fdcffcc') + ')' + (k.hue ? ' hue-rotate(' + k.hue + 'deg)' : '') } })
const comboShow = computed(() => g.wk.cb > 1 && g.clock - g.wk.t < WCLICK.comboMs + 1000 ? g.wk.cb : 0)
const maxE = computed(() => winterMax(S))
function tap(e) {
  const p = g.tapWinter(); if (!p) return
  const r = e.currentTarget.getBoundingClientRect(), id = ++pid
  pops.value.push({ id, x: (e.clientX || r.left + r.width / 2) - r.left + (Math.random() * 40 - 20), y: (e.clientY || r.top + r.height / 2) - r.top - 20, v: p.v })
  if (pops.value.length > 14) pops.value.shift()
  setTimeout(() => { pops.value = pops.value.filter(x => x.id !== id) }, 800)
  pulse.value++; hap('light'); hit.value = true; clearTimeout(ht); ht = setTimeout(() => { hit.value = false }, 130)
}
const up = async id => { await g.flushWinter(); g.act('winterUp', id) }
const conv = async k => { await g.flushWinter(); g.act('winterConvert', k) }
const convMax = computed(() => Math.min(Math.floor(g.wkShards / WCLICK.rate), winterLeft(S, 'clicker', g.clock)))
const fullIn = computed(() => g.wkEnergy < maxE.value ? (maxE.value - g.wkEnergy) * WCLICK.regenMs - (g.clock - V.value.et) : 0)
const gearLine = id => Object.entries(gearStats({ id, up: 0 })).map(([k, v]) => STAT[k].e + '+' + v + STAT[k].s).join(' ')
const dq = computed(() => V.value.dq.map(id => WDAILY.find(x => x.id === id)).filter(Boolean))
const skins = computed(() => Object.entries(WSKINS).filter(([k]) => k === 'base' || V.value.own['sk_' + k]))
onBeforeUnmount(() => g.flushWinter())
</script>
<template>
  <div class="wev">
    <div class="wbanner"><GI n="winter-event-banner" :s="320" fb="❄️" /><button class="btn s g wback" @click="g.tab = 'home'">← Назад</button></div>
    <div class="card wcur">
      <div class="row sp"><b>{{ WINTER.n }}</b></div>
      <div class="row sp" style="margin-top:6px">
        <span class="cur2"><GI n="ev-snowflake" :s="22" fb="❄️" /> <b>{{ fmt(V.sf) }}</b> снежинок</span>
        <span class="cur2"><GI n="ev-crystal" :s="22" fb="🔮" /> <b>{{ fmt(g.wkShards) }}</b> осколков</span>
      </div>
      <div class="mut">{{ act ? 'До конца события: ' + dh(left) : 'Событие завершено. Магазин и награды ещё ' + dh(left) }}</div>
    </div>
    <div v-if="!V.in" class="card">
      <h3>Праздник Лунариса</h3>
      <div class="mut">Ледяное Сердце Лунариса треснуло, и Король Вечной Зимы послал в окрестности академии снежных духов, ледяных волков и морозных стражей. Собирайте лунные снежинки и осколки инея, победите Короля и верните празднику свет. Событие — с {{ WINTER.lvl }} уровня.</div>
      <button class="btn y" style="margin-top:8px;width:100%" :disabled="!act || S.lvl < WINTER.lvl" @click="enter">{{ S.lvl < WINTER.lvl ? 'С ' + WINTER.lvl + ' уровня' : act ? 'Войти в событие' : 'Событие недоступно' }}</button>
    </div>
    <template v-else>
      <div class="tabs"><button v-for="t in TABS" :key="t[0]" :class="{ on: sub === t[0] }" @click="sub = t[0]">{{ t[1] }} {{ t[2] }}</button></div>

      <div v-if="sub === 'story'" class="card"><h3>Сюжет: Корона Вечной Зимы</h3>
        <div class="mut">Выполняется само, награда выдаётся сразу. Всего 1000 ❄️ и зимняя рамка.</div>
        <div v-for="t in WSTORY" :key="t.id" class="item" :class="{ dim: V.story.includes(t.id) }">
          <span class="ic">{{ V.story.includes(t.id) ? '✅' : '📜' }}</span>
          <div class="col"><b>{{ t.n }}</b><div class="mut">{{ t.t }} · {{ Math.min(prog(t.k), t.need) }}/{{ t.need }}</div><div class="bar"><i :style="{ width: bar(prog(t.k), t.need) }"></i></div></div>
          <span class="tag">+{{ t.sf }} ❄️<template v-if="t.frame"> 🖼️</template></span>
        </div>
      </div>

      <template v-if="sub === 'fight'">
        <div class="card" data-hint="winter-zone"><h3>{{ WZONE.e }} {{ WZONE.n }}</h3>
          <div class="mut">{{ WZONE.d }}</div>
          <div v-for="m in lvlMons" :key="m.id" class="item" :class="{ lock: !m.ok }">
            <div class="wmon"><img v-if="pic(m.id)" :src="pic(m.id)" draggable="false"><span v-else>{{ m.e }}</span></div>
            <div class="col"><b>{{ m.n }}</b><div class="mut">❤️ {{ m.hp }} · урон {{ m.atk[0] }}–{{ m.atk[1] }} · с {{ m.min }} ур. · {{ m.mech.map(mechText).join('; ') }}</div></div>
          </div>
          <div class="mut" style="margin-top:6px">За победу {{ WINTER.mob[0] }}–{{ WINTER.mob[1] }} ❄️, лимит из боёв {{ WINTER.cap.battle }} в день (сегодня осталось <b>{{ winterLeft(S, 'battle', g.clock) }}</b>, сброс через {{ dh(dayEnd) }}). Шанс осколка реликта повышен.</div>
          <button class="btn" style="margin-top:8px;width:100%" :disabled="noFight || S.lvl < WINTER.lvl" @click="g.act('winterHunt')"><GI n="ui-attack" :s="20" fb="⚔️" /> В бой ({{ WINTER.huntEn }} энергии)</button>
        </div>
        <div class="card boss" data-hint="winter-boss"><h3><GI n="ui-boss" :s="22" fb="👑" /> {{ WBOSS.n }}</h3>
          <div class="row"><div class="wmon big"><img v-if="pic('boss-' + WBOSS.id)" :src="pic('boss-' + WBOSS.id)" draggable="false"><span v-else>{{ WBOSS.e }}</span></div>
          <div class="col"><div class="mut">❤️ {{ boss.hp }} · урон {{ boss.atk[0] }}–{{ boss.atk[1] }} · защита {{ WBOSS.def }} · лёд {{ WBOSS.iceRes }}%</div><div class="mut">С {{ WINTER.bossLvl }} ур., {{ WINTER.bossEn }} энергии, без ожидания</div></div></div>
          <div class="mut" style="margin-top:4px">{{ WBOSS.d }}</div>
          <ul class="mech"><li v-for="(m, i) in boss.mech" :key="i">{{ mechText(m) }}</li></ul>
          <div class="mut"><b>Награда:</b> {{ WINTER.bossFirst }} ❄️ за первую победу дня, {{ WINTER.bossRepeat }} ❄️ за повтор · 🪙 {{ WBOSS.gold[0] }}–{{ WBOSS.gold[1] }} · 💎 {{ WBOSS.gems[0] }}–{{ WBOSS.gems[1] }} · осколок реликта · 8% легендарное снаряжение события.</div>
          <div class="ings"><div v-for="x in WBOSS.gear" :key="x[0]" class="ing"><GI :n="'gear-' + x[0]" :s="44" :fb="EQUIP[x[0]].e" /><b :style="{ color: RARITY[EQUIP[x[0]].rarity].c }">{{ EQUIP[x[0]].n }}</b><span class="dp">{{ Math.round(x[1] * 100) }}% · {{ gearLine(x[0]) }}</span></div></div>
          <button class="btn" style="margin-top:8px;width:100%" :disabled="noFight || S.lvl < WINTER.bossLvl || lowHp" @click="g.act('winterBoss')"><GI n="ui-attack" :s="20" fb="⚔️" /> Сразиться с Королём</button>
          <div v-if="S.lvl < WINTER.bossLvl" class="mut">Откроется на {{ WINTER.bossLvl }} уровне</div><div v-else-if="lowHp" class="mut">Нужно хотя бы половина здоровья</div>
        </div>
      </template>

      <template v-if="sub === 'click'">
        <div class="card"><div class="row sp"><span>⚡ Энергия <b>{{ g.wkEnergy }}/{{ maxE }}</b></span><span class="mut">{{ fullIn > 0 ? 'полная через ' + dh(fullIn) : 'полная' }}</span></div>
          <div class="bar en" style="margin-top:4px"><i :style="{ width: g.wkEnergy / maxE * 100 + '%' }"></i></div>
          <div class="row sp" style="margin-top:6px"><span class="mut">+{{ winterPower(S) }} за клик · крит {{ Math.round(winterCrit(S) * 100) }}% ×{{ WCLICK.critX }}</span><span class="mut">1 энергия / {{ WCLICK.regenMs / 60000 }} мин</span></div></div>
        <div class="crys wcr" data-hint="winter-crystal">
          <div v-if="comboShow" class="wcombo">Серия ×{{ comboShow }}</div>
          <button class="crbtn wbtn" :class="{ dead: g.wkEnergy < 1 }" aria-label="Кристалл" @pointerdown.prevent="tap">
            <span :key="pulse" class="crimg" :style="skinStyle"><GI :n="crystal" :s="170" fb="🔮" /></span>
            <span v-for="p in pops" :key="p.id" class="pop" :style="{ left: p.x + 'px', top: p.y + 'px' }">+{{ p.v }}</span>
          </button>
          <div class="mut" style="text-align:center">Серия: пауза меньше 2 с — множитель ×1.2 с 11-го клика, ×1.5 с 26-го, ×2 с 51-го</div>
        </div>
        <div class="card"><h3>Конвертация</h3>
          <div class="mut">{{ WCLICK.rate }} осколков = 1 ❄️. Сегодня можно ещё <b>{{ winterLeft(S, 'clicker', g.clock) }}</b> из {{ WINTER.cap.clicker }}.</div>
          <div class="row" style="gap:6px;margin-top:6px"><button class="btn s g col" :disabled="convMax < 1" @click="conv(1)">1 ❄️</button><button class="btn s g col" :disabled="convMax < 10" @click="conv(10)">10 ❄️</button><button class="btn s y col" :disabled="convMax < 1" @click="conv(convMax)">Макс. ({{ convMax }})</button></div></div>
        <div class="card"><h3>Улучшения</h3>
          <div v-for="(o, id) in WUP" :key="id" class="item">
            <span class="ic">{{ o.e }}</span>
            <div class="col"><b>{{ o.n }}</b> <span class="tag">ур. {{ V.up[id] || 0 }}/{{ WCLICK.maxLvl }}</span><div class="mut">{{ o.d }}<template v-if="id === 'glow'"> · сейчас {{ winterGlow(S) }} в час</template></div></div>
            <button class="btn s y" :disabled="(V.up[id] || 0) >= WCLICK.maxLvl || g.wkShards < o.cost[V.up[id] || 0]" @click="up(id)"><template v-if="(V.up[id] || 0) >= WCLICK.maxLvl">Макс.</template><template v-else>{{ o.cost[V.up[id] || 0] }}</template></button>
          </div>
        </div>
        <div class="card"><h3>Контрольные награды</h3>
          <div class="mut">Всего собрано: {{ fmt(V.c.tot || 0) }} осколков</div>
          <div v-for="m in WMILES" :key="m.at" class="item" :class="{ dim: V.ms.includes(m.at) }"><span class="ic">{{ V.ms.includes(m.at) ? '✅' : '🔒' }}</span><div class="col">{{ m.at }} осколков</div>
            <span class="tag"><template v-if="m.sf">{{ m.sf }} ❄️</template><template v-else-if="m.chest">сундук праздника</template><template v-else-if="m.title">титул «{{ COS_TITLES[m.title].n }}»</template><template v-else>облик «{{ WSKINS[m.skin].n }}»</template></span></div>
        </div>
        <div class="card"><div class="mut">Осколки инея — отдельная валюта события: улучшения, конвертация в ❄️ и контрольные награды. После окончания события не переносятся.</div></div>
      </template>

      <div v-if="sub === 'shop'" class="card"><h3>Магазин события</h3>
        <div class="mut">Цены в лунных снежинках. {{ act ? '' : 'Событие закончилось, магазин ещё работает.' }}</div>
        <div v-for="(o, id) in WSHOP" :key="id" class="item" :data-hint="'wshop:' + id">
          <GI :n="o.gi || 'ev-snowflake'" :s="38" :fb="o.e" />
          <div class="col"><b>{{ o.n }}</b><div class="mut">{{ o.d || '' }}<template v-if="o.d"> · </template>куплено {{ owned(id) }}/{{ o.max }}</div></div>
          <button class="btn s y" :disabled="owned(id) >= o.max || V.sf < o.cost" @click="buy(id)"><template v-if="owned(id) >= o.max">Есть</template><template v-else>{{ o.cost }} ❄️</template></button>
        </div>
      </div>

      <template v-if="sub === 'rew'">
        <div class="card"><div class="row sp"><h3>Ежедневные</h3><span class="mut">{{ V.dd.length }}/{{ dq.length }} · сброс через {{ dh(dayEnd) }}</span></div>
          <div class="mut">{{ WINTER.daily }} ❄️ за задание и ещё {{ WINTER.dailyAll }} за все пять.</div>
          <div v-for="t in dq" :key="t.id" class="item" :class="{ dim: V.dd.includes(t.id) }"><span class="ic">{{ V.dd.includes(t.id) ? '✅' : '🗓️' }}</span><div class="col">{{ t.t }}<div class="bar"><i :style="{ width: bar(V.dp[t.k] || 0, t.need) }"></i></div></div><span class="mut">{{ Math.min(V.dp[t.k] || 0, t.need) }}/{{ t.need }}</span></div>
        </div>
        <div class="card"><h3>Еженедельные</h3>
          <div v-for="t in WWEEKLY" :key="t.id" class="item" :class="{ dim: V.wd.includes(t.id) }"><span class="ic">{{ V.wd.includes(t.id) ? '✅' : '📅' }}</span><div class="col">{{ t.t }}<div class="bar"><i :style="{ width: bar(V.wp[t.k] || 0, t.need) }"></i></div></div><span class="tag">{{ Math.min(V.wp[t.k] || 0, t.need) }}/{{ t.need }} · {{ t.sf }} ❄️</span></div>
        </div>
        <div class="card"><h3>Коллекция</h3>
          <div class="item"><GI n="ev-frame" :s="40" fb="🖼️" /><div class="col">Зимняя рамка профиля<div class="mut">{{ V.own.frame ? 'есть' : 'нет (900 ❄️ или сюжет)' }}</div></div><button v-if="V.own.frame" class="btn s g" @click="g.act('winterSet', 'frame', V.opt.frame ? 0 : 1)">{{ V.opt.frame ? 'Скрыть' : 'Надеть' }}</button></div>
          <div class="item"><span class="ic">👑</span><div class="col">Корона стужи<div class="mut">{{ V.own.crown ? 'есть' : 'нет (700 ❄️)' }}</div></div><button v-if="V.own.crown" class="btn s g" @click="g.act('winterSet', 'crown', V.opt.crown ? 0 : 1)">{{ V.opt.crown ? 'Скрыть' : 'Надеть' }}</button></div>
          <div class="item"><GI n="ev-owl" :s="40" fb="🦉" /><div class="col">Снежная сова<div class="mut">{{ V.own.owl ? 'с вами, видна в профиле' : 'нет (1200 ❄️)' }}</div></div></div>
          <div class="item"><GI n="ev-crystal" :s="40" fb="🔮" /><div class="col">Облик кристалла<div class="row wrap" style="gap:6px;margin-top:4px"><button v-for="s in skins" :key="s[0]" class="btn s" :class="sk === s[0] ? 'y' : 'g'" @click="g.act('winterSet', 'skin', s[0])">{{ s[1].n }}</button></div></div></div>
        </div>
      </template>

      <Pass v-if="sub === 'pass'" />

      <div v-if="sub === 'ach'" class="card"><h3>Достижения события</h3>
        <div v-for="a in WACH" :key="a.id" class="item" :class="{ dim: V.ach[a.id] }"><span class="ic">{{ V.ach[a.id] ? '🏅' : '🔒' }}</span>
          <div class="col"><b>{{ a.n }}</b><div class="mut">{{ a.t }}<template v-if="a.k !== 'all' && a.need > 1"> · {{ Math.min(prog(a.k), a.need) }}/{{ a.need }}</template></div></div>
          <span class="tag"><template v-if="a.sf">+{{ a.sf }} ❄️</template><template v-else-if="a.title">«{{ COS_TITLES[a.title].n }}»</template><template v-else>рамка</template></span></div>
      </div>
    </template>
  </div>
</template>
<style>
.wbanner{position:relative;margin:0 0 10px;border-radius:12px;overflow:hidden}.wbanner img{width:100%;height:auto;display:block}
.wback{position:absolute;left:8px;top:8px}
.cur2{display:inline-flex;align-items:center;gap:5px;font-size:14px}
.dim{opacity:.6}
.wmon{width:54px;height:54px;border-radius:10px;overflow:hidden;background:#0a1630;display:flex;align-items:center;justify-content:center;flex:none;font-size:30px}.wmon img{width:100%;height:100%;object-fit:cover}.wmon.big{width:86px;height:86px}
.wcr{position:relative}.wbtn{background:radial-gradient(circle,#7fdcff55,#7fdcff00 68%)!important}
.wcombo{position:absolute;right:6px;top:0;font-weight:800;color:#bfeaff;text-shadow:0 2px 4px #000c;z-index:2}
</style>
