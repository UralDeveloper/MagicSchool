<script setup>
import { computed, ref } from 'vue'
import { useGame } from '../store'
import { GEM_SHOP, GEM_SWAP, COS_TITLES, DAY_LIM, SCHOOL, gemRate, gemCost } from '../data'
import { gearCap, dayLeft } from '../engine/engine'
import { PACKS, packGems, isCosPack, packOpen } from '../shop'
import Sub from './Sub.vue'
import { WINTER } from '../data'
import api from '../api'
import { tg } from '../tg'
const g = useGame(), S = g.S
const rate = computed(() => gemRate())
const swapLeft = computed(() => dayLeft(S, 'gemsToGold', DAY_LIM.gemsToGold, Date.now()))
const list = Object.entries(GEM_SHOP).map(([id, o]) => ({ id, ...o, get d() { return GEM_SHOP[id].d } }))
const bought = id => (S.gb && S.gb[id]) || 0
const left = o => o.max ? o.max - bought(o.id) : null
const cost = o => gemCost(o, bought(o.id))
// почему нельзя купить прямо сейчас (подсказка на кнопке)
const lock = o => {
  if (o.max && bought(o.id) >= o.max) return 'Куплено'
  if (o.day && dayLeft(S, o.id, o.day, Date.now()) < 1) return 'Завтра'
  if (o.g.energy && S.energy >= g.maxEn) return 'Полная'
  if (o.g.luck && S.luck) return 'Действует'
  if (o.g.plot && S.plots.length >= SCHOOL.plotsMax) return 'Максимум'
  return ''
}
const canPay = !!tg && api.remote
const packs = computed(() => Object.entries(PACKS).filter(([id, p]) => !p.sub && !p.pass && !isCosPack(p) && packOpen(p, S, g.clock, WINTER) && !(p.once && S.pay && S.pay.once && S.pay.once[id]) && (!p.lvl || S.lvl >= p.lvl)).map(([id, p]) => ({ id, ...p, get: packGems(id, S), bonus: p.first && packGems(id, S) > p.gems })))
const busy = ref('')
async function buy(id) {
  if (busy.value) return
  busy.value = id
  try {
    const link = await api.invoice(id)
    tg.openInvoice(link, st => { busy.value = ''; if (st === 'paid') g.toast('⭐ Оплата прошла, зачисляем…') })
  } catch (e) { busy.value = ''; g.toast(e.message || 'Не удалось создать счёт') }
}
const titles = computed(() => (S.titles || []).map(id => ({ id, n: COS_TITLES[id].n })))
</script>
<template>
  <Sub />
  <div v-if="canPay" class="card"><h3>⭐ Купить за Telegram Stars</h3>
    <div class="item" v-for="p in packs" :key="p.id">
      <span style="font-size:28px">{{ p.e }}</span>
      <div class="col">{{ p.n }}<div class="mut"><template v-if="p.get">{{ p.get }} 💎</template><template v-else>косметика</template><template v-if="p.gold"> + {{ p.gold }} 🪙</template><b v-if="p.bonus"> · x2 за первую покупку</b></div></div>
      <button class="btn s y" :disabled="!!busy" @click="buy(p.id)">{{ p.stars }} ⭐</button>
    </div>
  </div>
  <div class="card"><div class="row sp"><h3><Icon name="diamond" :size="24" /> Обмен алмазов</h3><span class="cur"><Icon name="diamond" :size="18" />{{ S.gems }}</span></div>
    <div class="mut">Курс: 1 <Icon name="diamond" :size="14" /> = {{ rate }} <Icon name="pouch" :size="14" /> — фиксированный курс. Сегодня можно обменять ещё {{ swapLeft }}. Обмен в одну сторону.</div>
    <div class="swap">
      <button v-for="n in GEM_SWAP" :key="n" class="btn g" :disabled="S.gems < n || swapLeft < n" @click="g.act('gemsToGold', n)"><span>{{ n }} <Icon name="diamond" :size="14" /></span><small>+{{ (n * rate).toLocaleString('ru') }} <Icon name="pouch" :size="13" /></small></button>
    </div>
  </div>
  <div class="card"><h3><Icon name="gift" :size="24" /> Магазин алмазов</h3>
    <div class="mut">Алмазы редкие: их дают уровни, аттестации, задания и ежедневный бонус.</div>
    <div v-for="o in list" :key="o.id" class="item" :data-hint="'gem:' + o.id">
      <GI :n="'gem-' + o.id" :s="38" :fb="o.e" />
      <div class="col">{{ o.n }}<div class="mut">{{ o.d }}<span v-if="left(o) !== null"> · осталось {{ left(o) }}/{{ o.max }}</span></div></div>
      <button class="btn s y" :disabled="!!lock(o) || S.gems < cost(o)" @click="g.act('buyGem', o.id)"><template v-if="lock(o)">{{ lock(o) }}</template><template v-else>{{ cost(o) }} <Icon name="diamond" :size="14" /></template></button>
    </div>
    <div class="mut" style="margin-top:6px">Сумка снаряжения: {{ S.gear.length }}/{{ gearCap(S) }}. Грядок: {{ S.plots.length }}.</div>
  </div>
  <div v-if="titles.length" class="card"><h3>Мои титулы</h3>
    <div class="item"><div class="col">Обычный титул (по уровню)</div><button class="btn s g" :disabled="!S.ttl" @click="g.act('setTitle', '')">{{ S.ttl ? 'Надеть' : 'Надет' }}</button></div>
    <div v-for="t in titles" :key="t.id" class="item"><div class="col">{{ t.n }}</div><button class="btn s g" :disabled="S.ttl === t.id" @click="g.act('setTitle', t.id)">{{ S.ttl === t.id ? 'Надет' : 'Надеть' }}</button></div>
  </div>
</template>
<style>
.swap{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:8px}
.swap .btn{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 2px}
.swap .btn small{font-size:11px;color:var(--ac2)}
</style>
