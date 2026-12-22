<script setup>
import { computed } from 'vue'
import { useGame } from '../store'
import { ITEMS, EQUIP, COS_TITLES, QUAL, mechText } from '../data'
import { RAID, RAID_TH, RAID_PERS, RAID_TIERS, RAID_BOSSES, raidMonster } from '../raid'
import { elTags } from '../elements'
import { pic } from '../monpic'
import { dh, fmt } from '../utils'
import Banner from './Banner.vue'

const g = useGame(), S = g.S
const V = computed(() => g.raid || { next: null, raid: null })
const R = computed(() => V.value.raid)
const B = computed(() => R.value ? RAID_BOSSES[R.value.boss] : null)
const nb = computed(() => V.value.next ? RAID_BOSSES[V.value.next.boss] : null)
const pct = computed(() => R.value ? Math.min(100, R.value.dmg / R.value.hp * 100) : 0)
const open = computed(() => S.lvl >= RAID.lvl)
const mon = computed(() => R.value ? raidMonster(R.value.boss, S.lvl) : null)
const live = computed(() => !!R.value && R.value.live && g.clock < R.value.end)
const left = computed(() => R.value ? R.value.end - g.clock : 0)
const when = at => new Date(at).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
const why = computed(() => !open.value ? 'Рейды открываются с ' + RAID.lvl + ' уровня' : !live.value ? 'Рейд сейчас не идёт' : S.fight ? 'Сначала закончите бой' : R.value.att < 1 ? 'Попытки на сегодня закончились' : S.hp < g.maxHp * 0.5 ? 'Нужно хотя бы половина здоровья' : S.energy < RAID.energy ? 'Не хватает энергии (' + RAID.energy + ')' : '')
const rew = r => [r.gold && fmt(r.gold) + ' 🪙', r.gems && r.gems + ' 💎', ...Object.entries(r.items || {}).map(([k, n]) => ITEMS[k].e + '×' + n), r.gear && 'эксклюзив', r.egg !== undefined && '🥚 ' + QUAL[r.egg].n.toLowerCase(), r.title && '«' + COS_TITLES[r.title].n + '»'].filter(Boolean).join(' · ')
const gear = computed(() => B.value && EQUIP[B.value.gear])
const tierName = computed(() => R.value && R.value.pers ? RAID_PERS[R.value.pers.tier].n : '')
const claimable = computed(() => R.value ? R.value.due.length : 0)
</script>
<template>
  <Banner title="Рейд" sub="Общий босс для всех игроков" icon="trophy" />
  <div v-if="!open" class="card"><h3>🐲 Рейды закрыты</h3><div class="mut">Рейды на боссов открываются с {{ RAID.lvl }} уровня героя. Сейчас у вас {{ S.lvl }}.</div></div>
  <template v-else>
    <div v-if="!R || !live" class="card" data-hint="raid">
      <h3><GI n="ui-raid" :s="22" fb="🐲" /> Рейд-босс</h3>
      <div v-if="V.next && g.clock < V.next.start" class="mut">Следующий рейд: <b>{{ nb.e }} {{ nb.n }}</b><br>Начало {{ when(V.next.start) }} (через {{ dh(V.next.start - g.clock) }}), длится до {{ when(V.next.end) }}.</div>
      <div v-else class="mut">Сейчас рейда нет. Босс появляется по расписанию на 48 часов.</div>
      <div v-if="R && R.fin" class="mut" style="margin-top:6px">Прошлый рейд завершён: <b>{{ B.e }} {{ B.n }}</b>, общий урон {{ fmt(R.dmg) }} из {{ fmt(R.hp) }} ({{ Math.round(pct) }}%).</div>
    </div>
    <div v-if="R" class="card boss" data-hint="raid-boss">
      <div class="row">
        <div class="bpic" :class="'z-' + B.z"><img v-if="pic('boss-' + R.boss)" :src="pic('boss-' + R.boss)" draggable="false"><span v-else>{{ B.e }}</span></div>
        <div class="col">
          <div class="row sp"><b>{{ B.e }} {{ B.n }}</b><span class="tag">{{ live ? 'идёт' : 'завершён' }}</span></div>
          <div class="mut stl"><span v-for="x in elTags(B).weak" :key="'w' + x.k" class="eltag w" :title="'Слабость: ' + x.n"><GI :n="'el-' + x.k" :s="14" :fb="x.e" />+{{ x.p }}%</span><span v-for="x in elTags(B).res" :key="'r' + x.k" class="eltag r" :title="'Сопротивление: ' + x.n"><GI :n="'el-' + x.k" :s="14" :fb="x.e" />{{ x.p }}%</span></div>
          <div class="mut" v-if="live">⏳ до конца {{ dh(left) }}</div>
        </div>
      </div>
      <div class="bar hp" style="margin-top:8px"><i :style="{ width: (100 - pct) + '%' }"></i></div>
      <div class="mut">Здоровье общего босса: {{ fmt(Math.max(0, R.hp - R.dmg)) }} / {{ fmt(R.hp) }} ({{ Math.round(100 - pct) }}%) · участников: {{ R.n }}</div>
      <div class="row" style="margin-top:6px"><div class="col"><b><GI n="ui-raid-dmg" :s="20" fb="💥" /> Ваш вклад: {{ fmt(R.me.d) }}</b><div class="mut">{{ R.me.rank ? 'место ' + R.me.rank + ' из ' + R.n : 'вы ещё не били босса' }} · боёв: {{ R.me.f }}</div></div></div>
      <div class="mut" style="margin-top:4px">Попыток сегодня: <b>{{ Math.max(0, R.att) }}</b> (бесплатных {{ RAID.perDay }}<template v-if="R.x">, куплено {{ R.x }}</template>) · энергия на бой: {{ RAID.energy }}</div>
      <div class="row" style="margin-top:8px">
        <button class="btn col" data-hint="raid-fight" :disabled="!!why" @click="g.act('raidFight')">⚔️ В бой</button>
        <button v-if="live" class="btn g col" :disabled="R.x >= RAID.extraMax || S.gems < RAID.extraGems" @click="g.act('raidBuy')">+ попытка · {{ RAID.extraGems }} 💎</button>
      </div>
      <div v-if="why" class="mut" style="margin-top:4px">{{ why }}</div>
      <div v-if="claimable" class="row" style="margin-top:8px"><button class="btn col y" data-hint="raid-claim" @click="g.act('raidClaim')">🎁 Забрать награды ({{ claimable }})</button></div>
      <div class="rdet">
        <div class="mut">{{ B.d }}</div>
        <ul class="mech"><li v-for="(m, i) in B.mech" :key="i">{{ mechText(m) }}</li></ul>
        <div class="mut">Бой — {{ RAID.rounds }} раундов или до вашей гибели, победить босса нельзя: весь нанесённый урон идёт в общий пул и ваш вклад. Сила босса зависит от уровня героя (сейчас ❤️ {{ mon.hp }}, урон {{ mon.atk[0] }}–{{ mon.atk[1] }}).</div>
      </div>
    </div>

    <div class="card" data-hint="raid-th">
      <h3>Награды за общий прогресс</h3>
      <div class="mut">Получают все участники, нанёсшие урон. Если босса убьют — бонус всем.</div>
      <div v-for="(t, i) in RAID_TH" :key="t.p" class="row sp" style="margin-top:6px"><span><GI :n="'raid-chest-' + t.p" :s="28" fb="" /> {{ R && R.th[i] && R.th[i].cl ? '✅' : R && R.th[i] && R.th[i].hit ? '🎁' : '⬜' }} <b>{{ t.p }}%</b> общего здоровья</span><span class="mut" style="text-align:right">{{ rew(t) }}</span></div>
    </div>
    <div class="card">
      <h3>Награды по вкладу</h3>
      <div class="mut">Выдаются письмом после окончания рейда. Эксклюзив: <template v-if="gear">{{ gear.e }} {{ gear.n }}</template><template v-else>снаряжение босса</template>.</div>
      <div v-for="k in RAID_TIERS" :key="k" class="row sp" style="margin-top:6px"><span><template v-if="R && R.pers && R.pers.tier === k">👉 </template><GI :n="'raid-' + k" :s="26" fb="" /> <b>{{ RAID_PERS[k].n }}</b></span><span class="mut" style="text-align:right">{{ rew(RAID_PERS[k]) }}</span></div>
      <div v-if="R && R.pers" class="mut" style="margin-top:6px">Ваш итог: <b>{{ tierName }}</b>{{ R.pers.cl ? ', награда получена' : '' }}</div>
    </div>
    <div v-if="R" class="card" data-hint="raid-top">
      <h3>Топ-{{ RAID.top }} по вкладу</h3>
      <div v-if="!R.top.length" class="mut">Пока никто не бил босса.</div>
      <div v-for="(x, i) in R.top" :key="i" class="row sp" :style="x.me ? 'color:var(--ac2)' : ''"><span>{{ i + 1 }}. {{ x.n || 'Герой' }}</span><b>{{ fmt(x.d) }}</b></div>
    </div>
  </template>
</template>
