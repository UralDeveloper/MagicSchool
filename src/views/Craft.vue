<script setup>
import { gearCap, profLv, profB, discCost } from '../engine/engine'
import { computed, ref } from 'vue'
import { fmt } from '../utils'
import { CATS, entries, sources } from '../almanac.js'
// клик по ингредиенту: переходим к ближайшему доступному месту, где его добыть (как из Альманаха)
const fetchIng = id => { const e = CATS.flatMap(c => entries(c[0])).find(x => x.id === id && (x.cat === 'herb' || x.cat === 'mat')); if (!e) return; const rows = sources(g, e).filter(r => r.t), r = rows.find(r => !r.lock) || rows[0]; if (r) g.goTo(r.t) }
import { useGame } from '../store'
import { HERBS, RECIPES, ITEMS, SK, EQUIP, SLOTS, STAT, RARITY, QR, gearStats, SCHOOL, qOf, modsOf, modValue, qualName, qualColor, reforgeCost, enchantCost, canEnchant, PROF } from '../data'
import Prof from '../components/Prof.vue'
import { tm } from '../utils'
const g = useGame(), S = g.S
const cap = computed(() => gearCap(g.S))
const openR = ref(''), tog = k => openR.value = openR.value === k ? '' : k
const sub = computed({ get: () => ((g.subs.craft === 'gear' && !g.on('gear')) || (g.subs.craft === 'prof' && !g.on('prof')) ? 'garden' : g.subs.craft) || 'garden', set: v => g.subs.craft = v })
const slots = computed(() => 1 + Math.floor(S.sk.potion.l / 3))
const plotCost = computed(() => Math.floor(100 * Math.pow(2.5, S.plots.length - 2)))
const canGear = it => S.lvl >= it.lvl && (!it.pf || profLv(S, it.pf[0]) >= it.pf[1]) && S.gold >= it.gold && S.gear.length < cap.value && Object.entries(it.mat).every(([i, n]) => g.have(i) >= n)
const gline = it => Object.entries(gearStats({ id: it.id, up: 0 })).map(([k, v]) => STAT[k].e + '+' + v + STAT[k].s).join(' ')
// мастерская: перековка и зачарование (надетые и сумка)
const smSel = computed({ get: () => g.subs.smithSel || null, set: v => { g.subs.smithSel = v; pin.value = -1 } })
const pin = ref(-1)
const owned = computed(() => [...Object.entries(S.equip).filter(([, v]) => v).map(([k, v]) => ({ key: 's:' + k, ref: k, inst: v, eq: true })), ...S.gear.map((v, i) => ({ key: 'b:' + i, ref: i, inst: v, eq: false }))])
const smCur = computed(() => owned.value.find(o => o.key === smSel.value) || null)
const matLine = c => Object.entries(c.mat).map(([k, n]) => ({ k, n }))
const rfC = c => discCost(c, profB(S, 'ench', 'rf'))
const okCost = c => S.gold >= c.gold && Object.entries(c.mat).every(([k, n]) => g.have(k) >= n)
const modTxt = (inst, m) => STAT[m[0]].e + '+' + modValue(inst, m[1]) + STAT[m[0]].s + ' ' + STAT[m[0]].n
const gearList = Object.entries(EQUIP).filter(([, it]) => !it.arena && !it.clicker && !it.boss && !it.tower).map(([id, it]) => ({ id, ...it })).sort((a, b) => a.lvl - b.lvl)
const can = r => S.sk[r.skill].l >= r.lvl && Object.entries(r.ing).every(([i, n]) => g.have(i) >= n)
</script>
<template>
  <Banner title="Мастерская" sub="Травы, зелья и заказы" icon="craft" />
  <div class="tabs">
    <button v-for="n in [['garden', 'Сад', 'herb'], ['lab', 'Лаборатория', 'potions'], ['gear', 'Снаряжение', 'smithing'], ['prof', 'Профессии', 'jewelry'], ['orders', 'Заказы', 'quests']].filter(x => (x[0] !== 'gear' || g.on('gear')) && (x[0] !== 'prof' || g.on('prof')))" :key="n[0]" :class="{ on: sub === n[0] }" @click="sub = n[0]"><GI v-if="n[0] === 'prof'" n="ui-prof" :s="22" fb="⚒️" /><Icon v-else :name="n[2]" :size="22" /> {{ n[1] }}</button>
  </div>

  <template v-if="sub === 'garden'">
    <div class="grid" data-hint="garden">
      <div v-for="(p, i) in S.plots" :key="i" class="plot">
        <template v-if="!p">
          <div class="mut">Пусто</div>
          <template v-for="(v, k) in HERBS" :key="k"><span v-if="v.lvl <= S.sk.herb.l" class="chip" :data-hint="'plant:' + k" @click="g.act('plant', i, k)"><GI :n="k" :s="22" :fb="v.e" /> {{ v.seed }}<Icon name="pouch" :size="14" /></span></template>
        </template>
        <template v-else-if="p.ready - g.clock > 0">
          <div class="e"><GI :n="p.h" :s="48" :fb="HERBS[p.h].e" /></div><b>{{ HERBS[p.h].n }}</b>
          <div class="bar"><i :style="{ width: (p.t - (p.ready - g.clock)) / p.t * 100 + '%' }"></i></div>
          <div class="mut">{{ tm(p.ready - g.clock) }}</div>
          <button class="btn s g" @click="g.act('fast', 'plot', i)"><GI n="ui-fast" :s="16" fb="⏩" /> 1<Icon name="diamond" :size="14" /></button>
        </template>
        <template v-else>
          <div class="e"><GI :n="p.h" :s="56" :fb="HERBS[p.h].e" /></div><b>{{ HERBS[p.h].n }}</b>
          <div><button class="btn s ok" @click="g.act('harvest', i)">Собрать</button></div>
        </template>
      </div>
    </div>
    <button v-if="S.plots.length < SCHOOL.plotsGold" class="btn g" style="width:100%;margin-top:10px" @click="g.act('buyPlot')"><Icon name="add" :size="16" /> Грядка — {{ plotCost.toLocaleString('ru') }} <Icon name="pouch" :size="14" /></button>
    <div class="mut" style="margin-top:8px">Новые травы открываются с ростом навыка «Травничество»</div>
  </template>

  <template v-else-if="sub === 'lab'">
    <div class="card"><h3><Icon name="alchemy" :size="24" /> Котлы ({{ S.queue.length }}/{{ slots }})</h3>
      <div v-for="(q, i) in S.queue" :key="i" class="item">
        <GI :n="q.r" :s="34" :fb="RECIPES[q.r].e" />
        <div class="col">{{ RECIPES[q.r].n }}<div class="mut">{{ q.ready > g.clock ? tm(q.ready - g.clock) : 'готово' }}</div></div>
        <button v-if="q.ready > g.clock" class="btn s g" @click="g.act('fast', 'q', i)"><GI n="ui-fast" :s="16" fb="⏩" /> 1<Icon name="diamond" :size="14" /></button>
        <button v-else class="btn s ok" @click="g.act('collect', i)">Забрать</button>
      </div>
      <div v-if="!S.queue.length" class="mut">Котлы пусты</div>
    </div>
    <div v-for="(r, k) in RECIPES" :key="k" class="card" :class="{ lock: S.sk[r.skill].l < r.lvl }" :data-hint="'recipe:' + k">
      <div class="row" style="cursor:pointer" @click="tog('r' + k)"><GI :n="k" :s="44" :fb="r.e" />
        <div class="col"><b>{{ r.n }}</b> <span class="tag"><Icon :name="r.skill === 'spell' ? 'book' : 'potions'" :size="14" /> ур. {{ r.lvl }}</span>
          <div class="mut"><span v-for="(n, i) in r.ing" :key="i" style="margin-right:8px"><GI :n="i" :s="18" :fb="ITEMS[i].e" />{{ g.have(i) }}/{{ n }}</span>· ⏱{{ r.time }}с · <Icon name="energy" :size="14" />5</div>
        </div>
        <button class="btn s" :disabled="!can(r)" @click.stop="g.act('brew', k)">Создать</button>
      </div>
      <div v-if="openR === 'r' + k" class="rdet">
        <div class="mut">Нужно (нажмите на ингредиент, чтобы перейти к месту добычи):</div>
        <div class="ings"><div v-for="(n, i) in r.ing" :key="i" class="ing" :class="{ no: g.have(i) < n }" @click.stop="fetchIng(i)"><GI :n="i" :s="52" :fb="ITEMS[i].e" /><b>{{ ITEMS[i].n }}</b><span>{{ g.have(i) }}/{{ n }}</span></div></div>
        <div class="mut">Время: {{ r.time }} с · Энергия: <Icon name="energy" :size="14" /> 5 · Цена на рынке ~{{ g.price(k) }} <Icon name="pouch" :size="14" /></div>
      </div>
    </div>
  </template>

  <Prof v-else-if="sub === 'prof'" />

  <template v-else-if="sub === 'gear'">
    <div class="mut" style="margin-bottom:8px">Создаётся мгновенно из материалов с охоты. Надевать и улучшать — в «Профиль → Герой». В сумке {{ S.gear.length }}/{{ cap }}.</div>
    <div v-for="it in gearList" :key="it.id" class="card" :class="{ lock: S.lvl < it.lvl }" :data-hint="'craftgear:' + it.id">
      <div class="row" style="cursor:pointer" @click="tog('g' + it.id)"><GI :n="'gear-' + it.id" :s="44" :fb="it.e" />
        <div class="col"><b :style="{ color: RARITY[it.rarity].c }">{{ it.n }}</b> <span class="tag">{{ SLOTS[it.slot].n }} · ур. {{ it.lvl }}</span><span v-if="it.pf" class="tag" :style="profLv(S, it.pf[0]) < it.pf[1] ? { color: '#ff7a7a' } : {}">{{ PROF[it.pf[0]].n }} {{ it.pf[1] }}</span>
          <div class="gst">{{ gline(it) }}</div>
          <div class="mut"><span v-for="(n, i) in it.mat" :key="i" style="margin-right:8px"><GI :n="i" :s="18" :fb="ITEMS[i].e" />{{ g.have(i) }}/{{ n }}</span>· {{ it.gold }}<Icon name="pouch" :size="14" /></div>
        </div>
        <button class="btn s" :disabled="!canGear(it)" @click.stop="g.act('craftGear', it.id)">Создать</button>
      </div>
      <div v-if="openR === 'g' + it.id" class="rdet">
        <div class="mut">Нужно (нажмите на ингредиент, чтобы перейти к месту добычи):</div>
        <div class="ings"><div v-for="(n, i) in it.mat" :key="i" class="ing" :class="{ no: g.have(i) < n }" @click.stop="fetchIng(i)"><GI :n="i" :s="52" :fb="ITEMS[i].e" /><b>{{ ITEMS[i].n }}</b><span>{{ g.have(i) }}/{{ n }}</span></div>
          <div class="ing" :class="{ no: S.gold < it.gold }"><Icon name="pouch" :size="40" /><b>Золото</b><span>{{ fmt(S.gold) }}/{{ it.gold }}</span></div></div>
        <div class="mut">{{ gline(it) }} · мин. уровень {{ it.lvl }}</div>
      </div>
    </div>
    <div class="card"><h3>Мастерская: перековка и зачарование</h3>
      <div class="mut" style="margin-bottom:6px">Редкость создаваемого снаряжения растёт с мастерством. Перековка меняет моды (один можно закрепить), зачарование добавляет мод.</div>
      <div v-for="o in owned" :key="o.key" class="item" :style="{ borderLeft: '3px solid ' + qualColor(o.inst), background: smSel === o.key ? 'rgba(255,255,255,.06)' : '' }" @click="smSel = o.key">
        <GI :n="'gear-' + o.inst.id" :s="30" :fb="EQUIP[o.inst.id].e" />
        <div class="col"><span :style="{ color: qualColor(o.inst) }">{{ EQUIP[o.inst.id].n }}{{ o.inst.up ? ' +' + o.inst.up : '' }}</span><div class="gst"><GI :n="'rarity-' + ['common', 'uncommon', 'rare', 'epic', 'legendary'][qOf(o.inst)]" :s="14" fb="" /> {{ qualName(o.inst) }} · модов {{ modsOf(o.inst).length }}</div></div>
        <span v-if="o.eq" class="tag">надет</span>
      </div>
      <div v-if="smCur" style="margin-top:8px">
        <b :style="{ color: qualColor(smCur.inst) }">{{ EQUIP[smCur.inst.id].n }} · {{ qualName(smCur.inst) }}</b>
        <div v-for="(m, i) in modsOf(smCur.inst)" :key="m[0]" class="row" style="cursor:pointer" @click="pin = pin === i ? -1 : i"><span>{{ pin === i ? '🔒' : '◇' }}</span><span class="col">{{ modTxt(smCur.inst, m) }}</span></div>
        <div v-if="!modsOf(smCur.inst).length" class="mut">Модов нет. Зачарование добавит первый.</div>
        <div v-else class="mut">Нажмите на мод, чтобы закрепить его при перековке.</div>
        <div class="row" style="margin-top:6px">
          <button class="btn s col" :disabled="!modsOf(smCur.inst).length || !okCost(rfC(reforgeCost(smCur.inst, pin >= 0))) || !!S.fight" @click="g.act('reforgeGear', smCur.ref, pin >= 0 ? pin : -1); pin = -1"><GI n="ui-reforge" :s="16" fb="" /> Перековать {{ rfC(reforgeCost(smCur.inst, pin >= 0)).gold }}<Icon name="pouch" :size="14" /> + <template v-for="x in matLine(rfC(reforgeCost(smCur.inst, pin >= 0)))" :key="x.k"><GI :n="x.k" :s="16" :fb="ITEMS[x.k].e" />{{ g.have(x.k) }}/{{ x.n }}</template></button>
          <button class="btn s col" :disabled="!canEnchant(smCur.inst) || !okCost(rfC(enchantCost(smCur.inst))) || !!S.fight" @click="g.act('enchantGear', smCur.ref)"><GI n="ui-enchant" :s="16" fb="" /> Зачаровать {{ rfC(enchantCost(smCur.inst)).gold }}<Icon name="pouch" :size="14" /> + <template v-for="x in matLine(rfC(enchantCost(smCur.inst)))" :key="x.k"><GI :n="x.k" :s="16" :fb="ITEMS[x.k].e" />{{ g.have(x.k) }}/{{ x.n }}</template></button>
        </div>
        <div v-if="!canEnchant(smCur.inst)" class="mut" style="margin-top:4px">Для этой редкости достигнут предел модов ({{ QR.maxMods[qOf(smCur.inst)] }}).</div>
      </div>
    </div>
  </template>

  <template v-else>
    <div class="row sp" style="margin-bottom:8px"><span class="mut">Выполнено: {{ S.stats.orders }} · Репутация <Icon name="gold-star" :size="14" />{{ S.rep }}</span><button class="btn s g" @click="g.act('reroll')"><Icon name="refresh" :size="14" /> {{ SCHOOL.rerollGems }}<Icon name="diamond" :size="14" /></button></div>
    <div v-for="(o, i) in S.orders" :key="o.who + o.exp" class="card"><div class="row">
      <GI :n="o.id" :s="44" :fb="ITEMS[o.id].e" />
      <div class="col"><b>{{ ITEMS[o.id].n }} ×{{ o.qty }}</b>
        <div class="mut">{{ o.who }} · осталось {{ tm(o.exp - g.clock) }}</div>
        <div>Награда: <b style="color:var(--ac2)">{{ o.pay }} <Icon name="pouch" :size="14" /></b> · у вас {{ g.have(o.id) }}</div></div>
      <button class="btn s" :class="{ ok: g.have(o.id) >= o.qty }" :disabled="g.have(o.id) < o.qty" @click="g.act('deliver', i)">Сдать</button>
    </div></div>
  </template>
</template>
