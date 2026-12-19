<script setup>
import { computed } from 'vue'
import { useGame } from '../store'
import { HERBS, ITEMS } from '../data'
import { tm } from '../utils'
import Soon from '../components/Soon.vue'
import GemShop from '../components/GemShop.vue'
const g = useGame(), S = g.S
const sub = computed({ get: () => (g.subs.market === 'gems' && !g.on('gemshop') ? 'shop' : g.subs.market) || 'shop', set: v => g.subs.market = v })
const mine = computed(() => g.lots.filter(l => l.mine))
const oth = computed(() => g.lots.filter(l => !l.mine))
const first = computed(() => Object.keys(S.inv)[0])
</script>
<template>
  <Banner title="Торговля" sub="Рынок и аукцион" icon="market" />
  <div class="tabs"><button :class="{ on: sub === 'shop' }" @click="sub = 'shop'"><Icon name="market" :size="22" /> Рынок</button><button :class="{ on: sub === 'auc' }" @click="sub = 'auc'"><GI n="ui-auction" :s="22" fb="🔨" /> Аукцион</button><button v-if="g.on('gemshop')" :class="{ on: sub === 'gems' }" @click="sub = 'gems'"><Icon name="diamond" :size="22" /> Алмазы</button></div>
  <Soon :keys="['gemshop']" />
  <GemShop v-if="sub === 'gems'" />

  <template v-else-if="sub === 'shop'">
    <div class="card"><h3>Продать</h3>
      <div v-for="(n, id) in S.inv" :key="id" class="item">
        <GI :n="id" :s="34" :fb="ITEMS[id].e" />
        <div class="col">{{ ITEMS[id].n }} ×{{ n }}<div class="mut">{{ g.price(id) }} <Icon name="pouch" :size="14" /> <span :class="g.trend(id) >= 0 ? 'up' : 'dn'">{{ g.trend(id) >= 0 ? '▲' : '▼' }}</span></div></div>
        <button class="btn s" @click="g.act('sell', id, false)">1</button><button class="btn s y" @click="g.act('sell', id, true)">Все</button>
      </div>
      <div v-if="!first" class="mut">Склад пуст</div>
    </div>
    <div class="card"><h3>Купить травы</h3>
      <div v-for="(v, id) in HERBS" :key="id" class="item" :data-hint="'buyherb:' + id">
        <GI :n="id" :s="34" :fb="v.e" />
        <div class="col">{{ v.n }}<div class="mut">рынок {{ g.price(id) }} <span :class="g.trend(id) >= 0 ? 'up' : 'dn'">{{ g.trend(id) >= 0 ? '▲' : '▼' }}</span></div></div>
        <button class="btn s g" @click="g.act('buy', id)">{{ Math.round(g.price(id) * 1.35) }} <Icon name="pouch" :size="14" /></button>
      </div>
    </div>
  </template>

  <template v-else>
    <div class="card"><div class="row sp"><h3>Мои лоты</h3><button class="btn s" :disabled="!first" @click="g.modal = { type: 'list', id: first }">+ Выставить</button></div>
      <div v-for="l in mine" :key="l.uid" class="item">
        <GI :n="l.id" :s="34" :fb="ITEMS[l.id].e" />
        <div class="col">{{ ITEMS[l.id].n }} ×{{ l.qty }}<div class="mut">{{ l.has ? 'ставка ' + l.bid : 'от ' + l.bid }} <Icon name="pouch" :size="14" /> · {{ tm(l.end - g.clock) }}</div></div>
        <span v-if="l.has" class="tag up">есть ставка</span><button v-else class="btn s g" @click="g.act('cancelLot', l.uid)">Снять</button>
      </div>
      <div v-if="!mine.length" class="mut">Нет лотов. Выставьте предмет со склада.</div>
    </div>
    <div class="card" data-hint="auction"><h3>Торги</h3>
      <div v-for="l in oth" :key="l.uid" class="item">
        <GI :n="l.id" :s="34" :fb="ITEMS[l.id].e" />
        <div class="col">{{ ITEMS[l.id].n }} ×{{ l.qty }}<div class="mut">{{ l.seller }} · ⏱{{ tm(l.end - g.clock) }} · цена ~{{ g.lotValue(l) }}</div>
          <div><span v-if="l.lead" class="up">Ваша ставка {{ l.bid }}</span><template v-else>Ставка {{ l.bid }}</template> <Icon name="pouch" :size="14" /> <span v-if="g.nextBid(l) < g.lotValue(l) * .9" class="tag up">выгодно</span></div></div>
        <span v-if="l.lead" class="tag up">лидер</span><button v-else class="btn s y" @click="g.act('bid', l.uid)">{{ g.nextBid(l) }} <Icon name="pouch" :size="14" /></button>
      </div>
    </div>
  </template>
</template>
