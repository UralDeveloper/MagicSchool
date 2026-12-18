<script setup>
import { computed } from 'vue'
import { useGame } from '../store'
import { HERBS, RECIPES, ITEMS, SK } from '../data'
import { tm } from '../utils'
const g = useGame(), S = g.S
const sub = computed({ get: () => g.subs.craft || 'garden', set: v => g.subs.craft = v })
const slots = computed(() => 1 + Math.floor(S.sk.potion.l / 3))
const plotCost = computed(() => Math.floor(100 * Math.pow(2.5, S.plots.length - 2)))
const can = r => S.sk[r.skill].l >= r.lvl && Object.entries(r.ing).every(([i, n]) => g.have(i) >= n)
</script>
<template>
  <Banner title="Мастерская" sub="Травы, зелья и заказы" icon="craft" />
  <div class="tabs">
    <button v-for="n in [['garden', 'Сад', 'herb'], ['lab', 'Лаборатория', 'potions'], ['orders', 'Заказы', 'quests']]" :key="n[0]" :class="{ on: sub === n[0] }" @click="sub = n[0]"><Icon :name="n[2]" :size="22" /> {{ n[1] }}</button>
  </div>

  <template v-if="sub === 'garden'">
    <div class="grid">
      <div v-for="(p, i) in S.plots" :key="i" class="plot">
        <template v-if="!p">
          <div class="mut">Пусто</div>
          <template v-for="(v, k) in HERBS" :key="k"><span v-if="v.lvl <= S.sk.herb.l" class="chip" @click="g.act('plant', i, k)">{{ v.e }} {{ v.seed }}<Icon name="pouch" :size="14" /></span></template>
        </template>
        <template v-else-if="p.ready - g.clock > 0">
          <div class="e">🌱</div><b>{{ HERBS[p.h].n }}</b>
          <div class="bar"><i :style="{ width: (p.t - (p.ready - g.clock)) / p.t * 100 + '%' }"></i></div>
          <div class="mut">{{ tm(p.ready - g.clock) }}</div>
          <button class="btn s g" @click="g.act('fast', 'plot', i)">⏩ 1💎</button>
        </template>
        <template v-else>
          <div class="e">{{ HERBS[p.h].e }}</div><b>{{ HERBS[p.h].n }}</b>
          <div><button class="btn s ok" @click="g.act('harvest', i)">Собрать</button></div>
        </template>
      </div>
    </div>
    <button v-if="S.plots.length < 8" class="btn g" style="width:100%;margin-top:10px" @click="g.act('buyPlot')">➕ Грядка — {{ plotCost.toLocaleString('ru') }} <Icon name="pouch" :size="14" /></button>
    <div class="mut" style="margin-top:8px">Новые травы открываются с ростом навыка «Травничество»</div>
  </template>

  <template v-else-if="sub === 'lab'">
    <div class="card"><h3><Icon name="alchemy" :size="24" /> Котлы ({{ S.queue.length }}/{{ slots }})</h3>
      <div v-for="(q, i) in S.queue" :key="i" class="item">
        <span class="ic">{{ RECIPES[q.r].e }}</span>
        <div class="col">{{ RECIPES[q.r].n }}<div class="mut">{{ q.ready > g.clock ? tm(q.ready - g.clock) : 'готово' }}</div></div>
        <button v-if="q.ready > g.clock" class="btn s g" @click="g.act('fast', 'q', i)">⏩ 1💎</button>
        <button v-else class="btn s ok" @click="g.act('collect', i)">Забрать</button>
      </div>
      <div v-if="!S.queue.length" class="mut">Котлы пусты</div>
    </div>
    <div v-for="(r, k) in RECIPES" :key="k" class="card" :class="{ lock: S.sk[r.skill].l < r.lvl }">
      <div class="row"><span class="ic" style="font-size:30px">{{ r.e }}</span>
        <div class="col"><b>{{ r.n }}</b> <span class="tag">{{ SK[r.skill].e }} ур. {{ r.lvl }}</span>
          <div class="mut"><span v-for="(n, i) in r.ing" :key="i" style="margin-right:8px">{{ ITEMS[i].e }}{{ g.have(i) }}/{{ n }}</span>· ⏱{{ r.time }}с · ~{{ g.price(k) }}<Icon name="pouch" :size="14" /></div>
        </div>
        <button class="btn s" :disabled="!can(r)" @click="g.act('brew', k)">Создать</button>
      </div>
    </div>
  </template>

  <template v-else>
    <div class="row sp" style="margin-bottom:8px"><span class="mut">Выполнено: {{ S.stats.orders }} · Репутация ⭐{{ S.rep }}</span><button class="btn s g" @click="g.act('reroll')">🔄 1💎</button></div>
    <div v-for="(o, i) in S.orders" :key="o.who + o.exp" class="card"><div class="row">
      <span class="ic" style="font-size:30px">{{ ITEMS[o.id].e }}</span>
      <div class="col"><b>{{ ITEMS[o.id].n }} ×{{ o.qty }}</b>
        <div class="mut">{{ o.who }} · осталось {{ tm(o.exp - g.clock) }}</div>
        <div>Награда: <b style="color:var(--ac2)">{{ o.pay }} <Icon name="pouch" :size="14" /></b> · у вас {{ g.have(o.id) }}</div></div>
      <button class="btn s" :class="{ ok: g.have(o.id) >= o.qty }" :disabled="g.have(o.id) < o.qty" @click="g.act('deliver', i)">Сдать</button>
    </div></div>
  </template>
</template>
