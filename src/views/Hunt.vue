<script setup>
import { computed, ref, watch, nextTick } from 'vue'
import { useGame } from '../store'
import Rich from '../components/Rich.vue'
import { ZONES, SPELLS, RECIPES, ITEMS } from '../data'
import Avatar from '../components/Avatar.vue'
import Arena from '../components/Arena.vue'
// картинки монстров: src/assets/monsters/<id>.webp (если файла нет — показываем эмодзи на фоне зоны)
const pics = import.meta.glob('../assets/monsters/*.{webp,png,jpg,jpeg}', { eager: true, query: '?url', import: 'default' })
const pic = id => Object.entries(pics).find(([k]) => k.split('/').pop().split('.')[0] === id)?.[1]

const g = useGame(), S = g.S
const ui = g.fightUi
const evs = t => ui.events.filter(e => e.target === t)
const f = computed(() => S.fight)
const cd = s => (S.fight && S.fight.cd && S.fight.cd[s.id] || 0) - 0
const mine = computed(() => SPELLS.filter(s => S.sk.spell.l >= s.lvl))
const scrolls = computed(() => SPELLS.filter(s => s.scroll && g.have(s.scroll)))
const potions = computed(() => Object.keys(S.inv).filter(k => RECIPES[k] && (RECIPES[k].hp || RECIPES[k].mp || RECIPES[k].use || RECIPES[k].evade || RECIPES[k].luck)))
const mode = computed({ get: () => g.subs.hunt || 'hunt', set: v => g.subs.hunt = v })
const logEl = ref(null)
watch(() => f.value && f.value.log.length, () => nextTick(() => { if (logEl.value) logEl.value.scrollTop = logEl.value.scrollHeight }), { flush: 'post' })
const dmg = s => Math.round(s.v + s.per * S.sk.spell.l)
</script>
<template>
  <Banner v-if="!f && mode === 'hunt'" title="Охота" sub="Монстры, добыча и опыт" icon="trophy" />
  <div v-if="!f" class="tabs">
    <button :class="{ on: mode === 'hunt' }" @click="mode = 'hunt'"><GI n="ui-attack" :s="20" fb="⚔️" /> Охота</button>
    <button data-hint="arena" :class="{ on: mode === 'arena' }" @click="mode = 'arena'"><GI n="ui-arena" :s="20" fb="🏟️" /> Арена</button>
  </div>
  <Arena v-if="!f && mode === 'arena'" />
  <!-- Бой -->
  <template v-if="f">
    <div class="arena" :class="['z-' + f.zone, { flash: ui.heroAnim.type === 'hurt' }]" :key="'a' + (ui.heroAnim.type === 'hurt' ? ui.heroAnim.n : 0)">
      <div :key="ui.monAnim.n" class="monpic" :class="[ui.monAnim.type && 'a-' + ui.monAnim.type, { frozen: f.frozen > 0 }]">
        <img v-if="pic(f.mon.id)" :src="pic(f.mon.id)" draggable="false">
        <div v-else class="big">{{ f.mon.e }}</div>
      </div>
      <div class="fxl"><span v-for="e in evs('mon')" :key="e.id" class="fnum" :class="[e.kind, 't-' + e.tone]" :style="{ left: e.x + '%' }">{{ e.kind === 'hit' ? '−' : '' }}{{ e.value }}</span></div>
      <div class="mname"><b>{{ f.mon.n }}</b><div class="bar hp"><i :style="{ width: f.mon.cur / f.mon.hp * 100 + '%' }"></i></div><div class="mut">{{ f.mon.cur }}/{{ f.mon.hp }}<span v-if="f.frozen"> · <GI n="ui-frozen" :s="14" fb="❄️" /> заморожен</span></div></div>
    </div>
    <div class="hero" :key="'h' + ui.heroAnim.n" :class="ui.heroAnim.type && 'h-' + ui.heroAnim.type">
      <Avatar self :size="44" />
      <div class="col">
        <div class="bar hp"><i :style="{ width: S.hp / g.maxHp * 100 + '%' }"></i></div>
        <div class="row sp" style="font-size:12px;margin-top:2px"><span>{{ S.hp }}/{{ g.maxHp }}</span><span><GI n="ui-mana" :s="14" fb="🔷" /> {{ S.mp }}/{{ g.maxMp }}</span><span v-if="f.shield"><GI n="ui-shield" :s="14" fb="🛡️" /> {{ f.shield }}</span><span v-if="f.evade"><GI n="ui-evade" :s="14" fb="💨" /> ×{{ f.evade }}</span></div>
      </div>
      <div class="fxl"><span v-for="e in evs('hero')" :key="e.id" class="fnum" :class="[e.kind]" :style="{ left: e.x + '%' }">{{ e.kind === 'hit' ? '−' : e.kind === 'block' ? '−' : '' }}{{ e.value }}</span></div>
    </div>

    <div v-if="f.over" class="card">
      <h3>{{ f.over === 'win' ? '🏆 Победа!' : f.over === 'lose' ? '💀 Поражение' : '🏃 Бегство' }}</h3>
      <div class="mut" style="margin-bottom:8px"><Rich :t="f.reward || 'Бой окончен'" /></div>
      <button class="btn" style="width:100%" @click="g.act('closeFight')">Продолжить</button>
    </div>
    <template v-else>
      <div class="card"><h3>Действия</h3><div class="acts">
        <button class="btn s" :disabled="ui.busy" @click="g.act('attack')"><GI n="ui-attack" :s="18" fb="🗡️" /> Атака</button>
        <button v-for="s in mine" :key="s.id" class="btn s g" :disabled="ui.busy || S.mp < s.mp || cd(s) > 0" @click="g.act('cast', s.id, false)"><GI :n="'spell-' + s.id" :s="20" :fb="s.e" /> {{ s.n }}<br><span class="mut" style="font-size:11px"><GI n="ui-mana" :s="12" fb="🔷" />{{ s.mp }}<template v-if="s.kind === 'dmg'"> · {{ dmg(s) }}</template> · <template v-if="cd(s) > 0">⏳{{ cd(s) }}</template><template v-else>КД {{ s.cd }}</template></span></button>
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
    <div class="card"><div class="mut">Охота стоит 8 энергии, добыча 6 (с шансом засады). Заклинания и щит работают только в бою. Здоровье и мана восстанавливаются со временем, быстрее — зельями.<span v-if="S.luck"><br>🍀 Удача: следующая победа даёт двойную добычу</span></div></div>
    <div v-for="(z, k) in ZONES" :key="k" class="card" :class="{ lock: S.lvl < z.lvl }" :data-hint="'zone:' + k">
      <div class="row sp"><h3><GI :n="'zone-' + k" :s="34" :fb="z.e" /> {{ z.n }}</h3><span class="tag">{{ S.lvl < z.lvl ? '🔒 ' : '' }}ур. {{ z.lvl }}</span></div>
      <div class="mut">Монстры: <span v-for="m in z.mons" :key="m.id" class="mchip"><img v-if="pic(m.id)" :src="pic(m.id)" class="mthumb"><template v-else>{{ m.e }}</template> {{ m.n }}</span><br>Ресурсы: <GI v-for="r in z.gather" :key="r[0]" :n="r[0]" :s="22" :fb="ITEMS[r[0]].e" /></div>
      <div class="row" style="margin-top:8px">
        <button class="btn col" :data-hint="'hunt:' + k" :disabled="S.lvl < z.lvl" @click="g.act('hunt', k)"><GI n="ui-attack" :s="20" fb="⚔️" /> Охота</button>
        <button class="btn g col" :data-hint="'gather:' + k" :disabled="S.lvl < z.lvl" @click="g.act('gather', k)"><GI n="ui-gather" :s="20" fb="⛏️" /> Добыча</button>
      </div>
    </div>
  </template>
</template>
