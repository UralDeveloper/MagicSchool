<script setup>
import { computed } from 'vue'
import { useGame } from '../store'
import { ZONES, SPELLS, RECIPES, ITEMS } from '../data'
const g = useGame(), S = g.S
const f = computed(() => S.fight)
const mine = computed(() => SPELLS.filter(s => S.sk.spell.l >= s.lvl))
const scrolls = computed(() => SPELLS.filter(s => s.scroll && g.have(s.scroll)))
const potions = computed(() => Object.keys(S.inv).filter(k => RECIPES[k] && (RECIPES[k].hp || RECIPES[k].mp || RECIPES[k].use || RECIPES[k].evade || RECIPES[k].luck)))
const dmg = s => Math.round(s.v + s.per * S.sk.spell.l)
</script>
<template>
  <Banner v-if="!f" title="Охота" sub="Монстры, добыча и опыт" icon="trophy" />
  <!-- Бой -->
  <template v-if="f">
    <div class="card mon">
      <div class="big">{{ f.mon.e }}</div><b>{{ f.mon.n }}</b>
      <div class="bar hp" style="margin:6px 0"><i :style="{ width: f.mon.cur / f.mon.hp * 100 + '%' }"></i></div>
      <div class="mut">❤️ {{ f.mon.cur }}/{{ f.mon.hp }}<span v-if="f.frozen"> · ❄️ заморожен</span></div>
    </div>
    <div class="row sp" style="margin-bottom:8px;font-size:13px">
      <span>❤️ {{ S.hp }}/{{ g.maxHp }}</span><span>🔷 {{ S.mp }}/{{ g.maxMp }}</span>
      <span v-if="f.shield">🛡️ {{ f.shield }}</span><span v-if="f.evade">💨 ×{{ f.evade }}</span>
    </div>
    <div class="card log"><div v-for="(l, i) in f.log" :key="i">{{ l }}</div></div>

    <div v-if="f.over" class="card">
      <h3>{{ f.over === 'win' ? '🏆 Победа!' : f.over === 'lose' ? '💀 Поражение' : '🏃 Бегство' }}</h3>
      <div class="mut" style="margin-bottom:8px">{{ f.reward || 'Бой окончен' }}</div>
      <button class="btn" style="width:100%" @click="g.act('closeFight')">Продолжить</button>
    </div>
    <template v-else>
      <div class="card"><h3>Действия</h3><div class="acts">
        <button class="btn s" @click="g.act('attack')">🗡️ Атака</button>
        <button v-for="s in mine" :key="s.id" class="btn s g" :disabled="S.mp < s.mp" @click="g.act('cast', s.id, false)">{{ s.e }} {{ s.n }}<br><span class="mut" style="font-size:11px">🔷{{ s.mp }}<template v-if="s.kind === 'dmg'"> · {{ dmg(s) }}</template></span></button>
        <button class="btn s g" @click="g.act('flee')">🏃 Бежать</button>
      </div></div>
      <div v-if="scrolls.length" class="card"><h3><Icon name="scroll" :size="24" /> Свитки</h3><div class="acts">
        <button v-for="s in scrolls" :key="s.id" class="btn s y" @click="g.act('cast', s.id, true)">{{ s.e }} {{ s.n }} ×{{ g.have(s.scroll) }}</button>
      </div></div>
      <div v-if="potions.length" class="card"><h3><Icon name="potions" :size="24" /> Зелья</h3><div class="acts">
        <button v-for="k in potions" :key="k" class="btn s g" @click="g.act('item', k)">{{ ITEMS[k].e }} {{ ITEMS[k].n }} ×{{ S.inv[k] }}</button>
      </div></div>
    </template>
  </template>

  <!-- Выбор зоны -->
  <template v-else>
    <div class="card"><div class="mut">Охота стоит ⚡8, добыча ⚡6 (с шансом засады). Заклинания и щит работают только в бою. Здоровье и мана восстанавливаются со временем, быстрее — зельями.<span v-if="S.luck"><br>🍀 Удача: следующая победа даёт двойную добычу</span></div></div>
    <div v-for="(z, k) in ZONES" :key="k" class="card" :class="{ lock: S.lvl < z.lvl }">
      <div class="row sp"><h3>{{ z.e }} {{ z.n }}</h3><span class="tag">{{ S.lvl < z.lvl ? '🔒 ' : '' }}ур. {{ z.lvl }}</span></div>
      <div class="mut">Монстры: {{ z.mons.map(m => m.e + ' ' + m.n).join(', ') }}<br>Ресурсы: {{ z.gather.map(r => ITEMS[r[0]].e).join(' ') }}</div>
      <div class="row" style="margin-top:8px">
        <button class="btn col" :disabled="S.lvl < z.lvl" @click="g.act('hunt', k)">⚔️ Охота</button>
        <button class="btn g col" :disabled="S.lvl < z.lvl" @click="g.act('gather', k)">⛏️ Добыча</button>
      </div>
    </div>
  </template>
</template>
