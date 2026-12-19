<script setup>
import { computed, ref, onBeforeUnmount } from 'vue'
import { useGame } from '../store'
import { CLICKER, CLICKER_SHOP, EQUIP, RARITY, STAT, clickerSet, weekEnd, weekOf, gearStats } from '../data'
import GI from '../components/GI.vue'
import { hap } from '../tg'
import { dh, fmt } from '../utils'
const art = import.meta.glob('../assets/ui/game/clicker-crystal.webp', { eager: true, query: '?url', import: 'default' })
const hasArt = Object.keys(art).length > 0
const g = useGame(), S = g.S
const C = computed(() => S.clicker || { e: CLICKER.max, et: 0, shards: 0, week: 0, bought: {} })
const now = computed(() => g.clock)
const week = computed(() => weekOf(now.value))
const burn = computed(() => weekEnd(week.value) - now.value)
const full = computed(() => g.ckEnergy < CLICKER.max ? Math.max(0, (CLICKER.max - g.ckEnergy) * CLICKER.ms - (now.value - C.value.et)) : 0)
const set = computed(() => clickerSet(week.value).map(id => ({ id, ...CLICKER_SHOP[id] })))
const bought = id => (C.value.week === week.value && C.value.bought[id]) || 0
const pops = ref([]), pulse = ref(0), hit = ref(false)
let ht = 0
// состояние кристалла: удар / разряжен / полный заряд / обычный
const crName = computed(() => hit.value ? 'clicker-crystal-hit' : g.ckEnergy < 20 ? 'clicker-crystal-low' : g.ckEnergy >= CLICKER.max ? 'clicker-crystal-full' : 'clicker-crystal')
let pid = 0
function tap(e) {
  const p = g.tap(); if (!p) return
  const r = e.currentTarget.getBoundingClientRect(), id = ++pid
  pops.value.push({ id, x: (e.clientX || r.left + r.width / 2) - r.left + (Math.random() * 40 - 20), y: (e.clientY || r.top + r.height / 2) - r.top - 20, v: p })
  if (pops.value.length > 14) pops.value.shift()
  setTimeout(() => { pops.value = pops.value.filter(x => x.id !== id) }, 800)
  pulse.value++; hap('light'); hit.value = true; clearTimeout(ht); ht = setTimeout(() => { hit.value = false }, 130)
}
const buy = async id => { await g.flushClicks(); g.act('clickBuy', id) }
const gearLine = id => Object.entries(gearStats({ id, up: 0 })).map(([k, v]) => STAT[k].e + '+' + v + STAT[k].s).join(' ')
onBeforeUnmount(() => g.flushClicks())
</script>
<template>
  <Banner title="Кристалл Луны" sub="Тапайте и копите осколки" icon="crystal" />
  <div class="card">
    <div class="row sp"><span><Icon name="energy" :size="16" /> Энергия кристалла <b>{{ g.ckEnergy }}/{{ CLICKER.max }}</b></span><span class="mut">{{ full ? 'полная через ' + dh(full) : 'полная' }}</span></div>
    <div class="bar en" style="margin-top:4px"><i :style="{ width: g.ckEnergy / CLICKER.max * 100 + '%' }"></i></div>
    <div class="row sp" style="margin-top:8px"><span class="shards"><GI n="clicker-shard" :s="22" fb="💠" /> <b data-t="shards">{{ fmt(g.ckShards) }}</b> осколков</span><span class="mut">+{{ g.ckPower }} за тап</span></div>
    <div class="mut">Осколки сгорят через {{ dh(burn) }} (в понедельник 00:00 UTC)</div>
  </div>
  <div class="crys" data-hint="crystal">
    <button class="crbtn" :class="{ dead: g.ckEnergy < 1 }" aria-label="Кристалл" @pointerdown.prevent="tap">
      <span :key="pulse" class="crimg"><GI v-if="hasArt" :n="crName" :s="150" fb="🔮" /><Icon v-else name="crystal" :size="150" /></span>
      <span v-for="p in pops" :key="p.id" class="pop" :style="{ left: p.x + 'px', top: p.y + 'px' }">+{{ p.v }}</span>
    </button>
    <div class="mut" style="text-align:center">{{ g.ckEnergy < 1 ? 'Кристалл разряжен: 1 клик восстанавливается за 2:24' : 'Нажимайте на кристалл' }}</div>
  </div>
  <div class="card"><div class="row sp"><h3>Магазин недели</h3><span class="mut">обновится через {{ dh(burn) }}</span></div>
    <div class="mut">{{ set.length }} товаров на эту неделю, лимит на игрока. Осколки со склада не переносятся.</div>
    <div v-for="o in set" :key="o.id" class="item" :data-hint="'cshop:' + o.id">
      <GI :n="o.gi || 'clicker-' + o.id" :s="38" :fb="o.e" />
      <div class="col"><span v-if="o.g.gear" :style="{ color: RARITY[EQUIP[o.g.gear].rarity].c }">{{ o.n }}</span><template v-else>{{ o.n }}</template>
        <div class="mut"><template v-if="o.g.gear">{{ gearLine(o.g.gear) }} · <span class="tag">кликер</span> · </template>осталось {{ o.max - bought(o.id) }}/{{ o.max }}</div></div>
      <button class="btn s y" :disabled="bought(o.id) >= o.max || g.ckShards < o.sh" @click="buy(o.id)"><template v-if="bought(o.id) >= o.max">Куплено</template><template v-else>{{ fmt(o.sh) }} <Icon name="crystal" :size="14" /></template></button>
    </div>
  </div>
</template>
<style>
.crys{position:relative;margin:6px 0 14px;user-select:none;-webkit-user-select:none;touch-action:manipulation}
.crbtn{display:block;margin:0 auto;width:220px;height:220px;border-radius:50%;border:0;position:relative;background:radial-gradient(circle,#b46bff55,#b46bff00 68%);cursor:pointer;-webkit-tap-highlight-color:transparent;overflow:visible}
.crbtn.dead{filter:grayscale(.8) brightness(.7)}
.crimg{display:inline-block;animation:crp .22s ease-out;filter:drop-shadow(0 0 18px #b46bffcc)}
.crimg .gi{display:block}
@keyframes crp{0%{transform:scale(.88)}60%{transform:scale(1.08)}100%{transform:scale(1)}}
.pop{position:absolute;pointer-events:none;color:#ffe08a;font-weight:800;font-size:22px;text-shadow:0 2px 4px #000c;animation:popup .8s ease-out forwards;z-index:3}
@keyframes popup{0%{opacity:1;transform:translateY(0) scale(.8)}100%{opacity:0;transform:translateY(-70px) scale(1.2)}}
.shards{display:inline-flex;align-items:center;gap:4px}
</style>
