<script setup>
import { computed, ref, watch, nextTick } from 'vue'
import { useGame } from '../store'
import Rich from '../components/Rich.vue'
import { ZONES, SPELLS, RECIPES, ITEMS } from '../data'
import Avatar from '../components/Avatar.vue'
import FightResult from '../components/FightResult.vue'
import Encounter from '../components/Encounter.vue'
import Arena from '../components/Arena.vue'
import Tower from '../components/Tower.vue'
import Raid from '../components/Raid.vue'
import Soon from '../components/Soon.vue'
import BossCard from '../components/BossCard.vue'
import Dungeons from '../components/Dungeons.vue'
import { pic } from '../monpic'
import { zoneInfo } from '../almanac'
import { elTags, monStatuses, heroStatuses } from '../elements'
import { spellOk, spMp } from '../talents'
const openZ = ref(''), togZ = k => openZ.value = openZ.value === k ? '' : k
const zinfo = Object.fromEntries(Object.keys(ZONES).map(k => [k, zoneInfo(k)]))
const mpic = m => pic(m.boss ? 'boss-' + m.id : m.id)

const g = useGame(), S = g.S
const ui = g.fightUi
const evs = t => ui.events.filter(e => e.target === t)
const f = computed(() => S.fight)
const cd = s => (S.fight && S.fight.cd && S.fight.cd[s.id] || 0) - 0
const mine = computed(() => SPELLS.filter(s => S.sk.spell.l >= s.lvl && spellOk(S, s)))
const scrolls = computed(() => SPELLS.filter(s => s.scroll && g.have(s.scroll)))
const potions = computed(() => Object.keys(S.inv).filter(k => RECIPES[k] && (RECIPES[k].hp || RECIPES[k].mp || RECIPES[k].use || RECIPES[k].evade || RECIPES[k].luck)))
const mode = computed({ get: () => ((g.subs.hunt === 'arena' && !g.on('arena')) || (g.subs.hunt === 'tower' && !g.on('tower')) || (g.subs.hunt === 'raid' && !g.on('raid')) ? 'hunt' : g.subs.hunt) || 'hunt', set: v => g.subs.hunt = v })
const logEl = ref(null)
watch(() => f.value && f.value.log.length, () => nextTick(() => { if (logEl.value) logEl.value.scrollTop = logEl.value.scrollHeight }), { flush: 'post' })
const dmg = s => Math.round(s.v + s.per * S.sk.spell.l)
</script>
<template>
  <Encounter />
  <Soon v-if="!f" :keys="['arena', 'bosses', 'tower', 'raid']" />
  <div v-if="!f" class="tabs">
    <button :class="{ on: mode === 'hunt' }" @click="mode = 'hunt'"><GI n="ui-attack" :s="20" fb="⚔️" /> Охота</button>
    <button v-if="g.on('arena')" data-hint="arena" :class="{ on: mode === 'arena' }" @click="mode = 'arena'"><GI n="ui-arena" :s="20" fb="🏟️" /> Арена</button>
    <button v-if="g.on('tower')" data-hint="tower" :class="{ on: mode === 'tower' }" @click="mode = 'tower'"><GI n="ui-tower" :s="20" fb="🗼" /> Башня</button>
    <button v-if="g.on('raid')" data-hint="raid" :class="{ on: mode === 'raid' }" @click="mode = 'raid'"><GI n="ui-raid" :s="20" fb="🐲" /> Рейд</button>
    <button :class="{ on: mode === 'dg' }" @click="mode = 'dg'">🕳️ Подземелья</button>
  </div>
  <Banner v-if="!f && mode === 'hunt'" title="Охота" sub="Монстры, добыча и опыт" icon="trophy" />
  <Banner v-if="!f && mode === 'dg'" title="Подземелья" sub="Забеги по этапам за сундук" icon="chest" />
  <Arena v-if="!f && mode === 'arena'" />
  <Dungeons v-if="!f && mode === 'dg'" />
  <Tower v-if="!f && mode === 'tower'" />
  <Raid v-if="!f && mode === 'raid'" />
  <!-- Бой -->
  <template v-if="f">
    <div class="arena" :class="['z-' + f.zone, { bossfight: f.boss, flash: ui.heroAnim.type === 'hurt' }]" :key="'a' + (ui.heroAnim.type === 'hurt' ? ui.heroAnim.n : 0)">
      <div :key="ui.monAnim.n" class="monpic" :class="[ui.monAnim.type && 'a-' + ui.monAnim.type, { frozen: f.frozen > 0 }]">
        <img v-if="mpic(f.mon)" :src="mpic(f.mon)" draggable="false">
        <div v-else class="big">{{ f.mon.e }}</div>
      </div>
      <div class="fxl"><span v-for="e in evs('mon')" :key="e.id" class="fnum" :class="[e.kind, 't-' + e.tone]" :style="{ left: e.x + '%' }">{{ e.kind === 'hit' ? '−' : '' }}{{ e.value }}</span></div>
      <div v-if="f.mon.warn && !f.over" class="bwarn">{{ f.mon.warn }}</div>
      <div class="mname"><b><template v-if="f.boss">👑 </template>{{ f.mon.n }}</b><div class="bar hp"><i :style="{ width: (f.raid ? 100 : f.mon.cur / f.mon.hp * 100) + '%' }"></i></div><div class="mut"><template v-if="f.raid">🐲 Нанесено: {{ f.raid.d }} · раунд {{ Math.min(f.raid.rd + 1, f.raid.max) }}/{{ f.raid.max }}</template><template v-else>{{ f.mon.cur }}/{{ f.mon.hp }}</template><span v-if="f.frozen"> · <GI n="ui-frozen" :s="14" fb="❄️" /> заморожен</span><span v-if="f.mon.armor > 0"> · 🛡️ барьер {{ f.mon.armor }}</span><span v-if="f.mon.enr"> · 😡 ярость</span><span v-if="f.dots && f.dots.burn"> · 🔥 горит</span><span v-if="f.dots && f.dots.poison"> · ☠️ яд</span><span v-if="f.b && f.b.vuln"> · 💢 уязвим</span><span v-if="f.b && f.b.weak"> · 🌿 опутан</span></div>
        <div class="mut stl"><span v-for="x in elTags(f.mon).weak" :key="'w' + x.k" class="eltag w" :title="'Слабость: ' + x.n + ' +' + x.p + '%'"><GI :n="'el-' + x.k" :s="14" :fb="x.e" />+{{ x.p }}%</span><span v-for="x in elTags(f.mon).res" :key="'r' + x.k" class="eltag r" :title="'Сопротивление: ' + x.n + ' ' + x.p + '%'"><GI :n="'el-' + x.k" :s="14" :fb="x.e" />{{ x.p }}%</span><span v-for="x in monStatuses(f)" :key="x.n" class="stat" :title="x.n"><GI :n="'st-' + x.k" :s="14" :fb="x.e" />{{ x.t }}</span></div></div>
    </div>
    <div class="hero" :key="'h' + ui.heroAnim.n" :class="ui.heroAnim.type && 'h-' + ui.heroAnim.type">
      <Avatar self :size="44" />
      <div class="col">
        <div class="bar hp"><i :style="{ width: S.hp / g.maxHp * 100 + '%' }"></i></div>
        <div class="row sp" style="font-size:12px;margin-top:2px"><span>{{ S.hp }}/{{ g.maxHp }}</span><span><GI n="ui-mana" :s="14" fb="🔷" /> {{ S.mp }}/{{ g.maxMp }}</span><span v-if="f.shield"><GI n="ui-shield" :s="14" fb="🛡️" /> {{ f.shield }}</span><span v-if="f.evade"><GI n="ui-evade" :s="14" fb="💨" /> ×{{ f.evade }}</span><span v-for="x in heroStatuses(f)" :key="'hs' + x.n" class="stat" :title="x.n"><GI :n="'st-' + x.k" :s="14" :fb="x.e" />{{ x.t }}</span><span v-for="(b, k) in (f.b || {})" :key="k">{{ ({ amp: '⬆️', fire: '🔥', skin: '🗿', dodge: '🌬️', vuln: '', weak: '' })[k] }}{{ ['amp', 'fire', 'skin', 'dodge'].includes(k) ? (b.n + 'х') : '' }}</span></div>
      </div>
      <div class="fxl"><span v-for="e in evs('hero')" :key="e.id" class="fnum" :class="[e.kind]" :style="{ left: e.x + '%' }">{{ e.kind === 'hit' ? '−' : e.kind === 'block' ? '−' : '' }}{{ e.value }}</span></div>
    </div>

    <FightResult />
    <template v-if="!f.over">
      <div class="card"><h3>Действия</h3><div class="acts">
        <button class="btn s" :disabled="ui.busy" @click="g.act('attack')"><GI n="ui-attack" :s="18" fb="🗡️" /> Атака</button>
        <button v-for="s in mine" :key="s.id" class="btn s g" :disabled="ui.busy || S.mp < spMp(S, s) || cd(s) > 0" @click="g.act('cast', s.id, false)"><GI :n="'spell-' + s.id" :s="20" :fb="s.e" /> {{ s.n }}<br><span class="mut" style="font-size:11px"><GI n="ui-mana" :s="12" fb="🔷" />{{ spMp(S, s) }}<template v-if="s.kind === 'dmg' || s.kind === 'heal' || s.kind === 'shield'"> · {{ dmg(s) }}</template> · <template v-if="cd(s) > 0">⏳{{ cd(s) }}</template><template v-else>КД {{ s.cd }}</template></span></button>
        <button class="btn s g" :disabled="ui.busy" @click="g.act('flee')"><GI n="ui-flee" :s="18" fb="🏃" /> Бежать</button>
      </div></div>
      <div v-if="scrolls.length" class="card"><h3><Icon name="scroll" :size="24" /> Свитки</h3><div class="acts">
        <button v-for="s in scrolls" :key="s.id" class="btn s y" :disabled="ui.busy" @click="g.act('cast', s.id, true)"><GI :n="s.scroll" :s="20" :fb="s.e" /> {{ s.n }} ×{{ g.have(s.scroll) }}</button>
      </div></div>
      <div v-if="potions.length" class="card"><h3><Icon name="potions" :size="24" /> Зелья</h3><div class="acts">
        <button v-for="k in potions" :key="k" class="btn s g" :disabled="ui.busy" @click="g.act('item', k)"><GI :n="k" :s="20" :fb="ITEMS[k].e" /> {{ ITEMS[k].n }} ×{{ S.inv[k] }}</button>
      </div></div>
    </template>
    <div class="card"><div ref="logEl" class="log"><div v-for="(l, i) in f.log" :key="i">{{ l }}</div></div></div>
  </template>

  <!-- Выбор зоны -->
  <template v-else-if="mode === 'hunt'">
    <BossCard v-if="g.on('bosses')" />
    <div class="card"><div class="mut">Охота стоит 8 энергии, добыча 6 (с шансом засады). Заклинания и щит работают только в бою. Здоровье и мана восстанавливаются со временем, быстрее — зельями.<span v-if="S.luck"><br>🍀 Удача: следующая победа даёт двойную добычу</span></div></div>
    <div v-for="(z, k) in ZONES" :key="k" class="card" :class="{ lock: S.lvl < z.lvl }" :data-hint="'zone:' + k">
      <div style="cursor:pointer" @click="togZ(k)">
        <div class="row sp"><h3><GI :n="'zone-' + k" :s="34" :fb="z.e" /> {{ z.n }}</h3><span class="tag">{{ S.lvl < z.lvl ? '🔒 ' : '' }}ур. {{ z.lvl }} {{ openZ === k ? '▴' : '▾' }}</span></div>
        <div class="mut">Монстры: <span v-for="m in z.mons" :key="m.id" class="mchip"><img v-if="pic(m.id)" :src="pic(m.id)" class="mthumb"><template v-else>{{ m.e }}</template> {{ m.n }}</span><br>Ресурсы: <GI v-for="r in z.gather" :key="r[0]" :n="r[0]" :s="22" :fb="ITEMS[r[0]].e" /></div>
      </div>
      <div v-if="openZ === k" class="rdet">
        <div class="mut">{{ zinfo[k].d }}</div>
        <div class="mut" style="margin-top:4px">Нужен уровень героя: <b>{{ z.lvl }}</b> · Охота <Icon name="energy" :size="14" /> 8, добыча <Icon name="energy" :size="14" /> 6 (20% засады)</div>
        <div v-for="m in zinfo[k].mons" :key="m.id" class="zmon">
          <div class="row"><div class="zthumb"><img v-if="pic(m.id)" :src="pic(m.id)" draggable="false"><span v-else>{{ m.e }}</span></div>
            <div class="col"><b>{{ m.n }}</b><div class="mut">❤️ {{ m.hp }} · урон {{ m.atk }} · ★ {{ m.xp }} · 🪙 {{ m.gold }}</div><div class="mut stl"><span v-for="x in elTags(m).weak" :key="'w' + x.k" class="eltag w" :title="'Слабость: ' + x.n"><GI :n="'el-' + x.k" :s="14" :fb="x.e" />+{{ x.p }}%</span><span v-for="x in elTags(m).res" :key="'r' + x.k" class="eltag r" :title="'Сопротивление: ' + x.n"><GI :n="'el-' + x.k" :s="14" :fb="x.e" />{{ x.p }}%</span></div></div></div>
          <div class="ings">
            <div v-for="x in m.loot" :key="x.id" class="ing"><GI :n="x.id" :s="44" :fb="x.e" /><b>{{ x.n }}</b><span class="dp">{{ x.pct }} · ×{{ x.range }}</span></div>
            <div v-for="x in m.gear" :key="x.id" class="ing"><GI :n="'gear-' + x.id" :s="44" :fb="x.e" /><b :style="{ color: x.color }">{{ x.n }}</b><span class="dp">{{ x.pct }}</span></div>
          </div>
        </div>
        <div class="mut"><b>Добыча</b> (1–2 ресурса за раз):</div>
        <div class="ings"><div v-for="x in zinfo[k].gather" :key="x.id" class="ing"><GI :n="x.id" :s="44" :fb="x.e" /><b>{{ x.n }}</b><span class="dp">×{{ x.range }}</span></div></div>
      </div>
      <div class="row" style="margin-top:8px">
        <button class="btn col" :data-hint="'hunt:' + k" :disabled="S.lvl < z.lvl" @click.stop="g.act('hunt', k)"><GI n="ui-attack" :s="20" fb="⚔️" /> Охота</button>
        <button class="btn g col" :data-hint="'gather:' + k" :disabled="S.lvl < z.lvl" @click.stop="g.act('gather', k)"><GI n="ui-gather" :s="20" fb="⛏️" /> Добыча</button>
      </div>
    </div>
  </template>
</template>
