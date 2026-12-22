<script setup>
import { ref, computed } from 'vue'
import { useGame } from '../store'
import { ACH, achRank, achGold, achGems, besList, BES_STEPS, BES_GOLD, MECH_TXT } from '../achievements.js'
import { ACHS, AC, COLS, BONUS_N, AC_BONUS, achTier, achTaken, achReward, achPoints, achMaxPoints, achBonus, achReady, colEntries, colHas, colCount, colStage, colTaken, colReward } from '../ach.js'
import { elTags } from '../elements.js'
import { GEAR_DROPS } from '../data'
import { lootList, gearList } from '../almanac.js'
import { pic } from '../monpic.js'
import { fmt } from '../utils'
import Icon from './Icon.vue'
const g = useGame(), S = g.S
const tab = ref(g.on('ach') ? 'new' : 'rank')
const only = ref(false)
const ready = computed(() => achReady(S))
const rowsN = computed(() => ACHS.map(a => {
  const v = a.g(S), r = achTier(S, a), k = achTaken(S, a), next = a.th[r], prev = r ? a.th[r - 1] : 0
  return { ...a, v, r, k, next, can: r - k, pct: next ? Math.max(0, Math.min(100, Math.round((v - prev) / (next - prev) * 100))) : 100 }
}).filter(a => !only.value || a.can > 0))
const pts = computed(() => achPoints(S)), bonus = computed(() => achBonus(S))
const nextB = computed(() => AC_BONUS.find(b => pts.value < b.pts))
const bonusTxt = computed(() => Object.entries(bonus.value).filter(([, v]) => v).map(([k, v]) => '+' + v + '% ' + BONUS_N[k]).join(', ') || 'пока нет')
const cols = computed(() => COLS.map(c => { const n = colCount(S, c), st = colStage(S, c), tk = colTaken(S, c); return { ...c, ...n, st, tk, can: st - tk, pct: n.all ? Math.round(n.have / n.all * 100) : 0 } }).filter(c => !only.value || c.can > 0))
const colOpen = ref('')
const items = c => colEntries(c.id).map(x => ({ ...x, got: colHas(S, c.id, x.id) }))
const rewTxt = r => r.gold + ' 🪙' + (r.gems ? ' +' + r.gems + ' 💎' : '')
const claim = id => g.act('achClaim', id), claimCol = id => g.act('colClaim', id)
const rows = computed(() => ACH.map(a => {
  const v = a.g(S), r = achRank(S, a), got = (S.ach || {})[a.id] || 0, next = a.th[r]
  const prev = r ? a.th[r - 1] : 0
  return { ...a, v, r, got, next, pct: next ? Math.max(0, Math.min(100, Math.round((v - prev) / (next - prev) * 100))) : 100 }
}))
const total = computed(() => rows.value.reduce((s, x) => s + x.got, 0))
const mons = computed(() => besList().map(m => {
  const w = (S.bes || {})[m.key] || 0, nx = BES_STEPS.find(t => t > w)
  return { ...m, w, nx, loot: w >= 10 ? lootList(m.loot) : [], gear: w >= 10 ? gearList(m.boss ? m.gear : GEAR_DROPS[m.id]) : [], mech: (m.mech || []).map(x => MECH_TXT[x.t] || x.t) }
}))
const open = ref('')
const monsOf = boss => mons.value.filter(m => !!m.boss === boss)
const tags = m => elTags(m)
</script>
<template>
  <div class="mhead"><h3>{{ tab === 'rank' ? 'Ранги' : tab === 'col' ? 'Коллекции' : 'Достижения' }}</h3><button class="mclose" @click="g.modal = null">✕</button></div>
  <div class="tabs">
    <template v-if="g.on('ach')">
      <button :class="{ on: tab === 'new' }" data-hint="ach-tab" @click="tab = 'new'">🏅 Достижения</button>
      <button :class="{ on: tab === 'col' }" @click="tab = 'col'">🗃️ Коллекции</button>
    </template>
    <button :class="{ on: tab === 'rank' }" @click="tab = 'rank'">🎖️ Ранги</button>
  </div>
  <template v-if="tab === 'new' && g.on('ach')">
    <div class="alm">
      <div class="row sp"><b><GI n="ach-points" :s="20" fb="⭐" /> Очки достижений: {{ pts }} / {{ achMaxPoints() }}</b><span class="tag">{{ ready }} к получению</span></div>
      <div class="mut" style="font-size:12px">Постоянные бонусы: {{ bonusTxt }} (не больше {{ AC.cap }}% каждого вида).<span v-if="nextB"> Следующий: {{ nextB.pts }} очков, +{{ nextB.v }}% {{ BONUS_N[nextB.k] }}.</span></div>
      <div class="row" style="gap:8px;margin-top:6px"><button class="btn s y" :disabled="!ready" data-hint="ach-all" @click="claim('all')">Забрать всё</button><label class="mut" style="font-size:13px"><input type="checkbox" v-model="only"> можно забрать</label></div>
    </div>
    <div v-for="a in rowsN" :key="a.id" class="alm" :data-hint="'ach:' + a.id">
      <div class="row sp"><b><GI :n="'ach-' + a.id" :s="28" :fb="a.e" /> {{ a.n }}</b><span class="tag">{{ a.k }}/3</span></div>
      <div class="mut" style="font-size:12px">{{ a.d }}: {{ fmt(a.v) }}<span v-if="a.next"> / {{ fmt(a.next) }}</span></div>
      <div class="bar" style="margin:4px 0"><i :style="{ width: a.pct + '%' }"></i></div>
      <div class="mut" style="font-size:12px">
        <span v-for="t in 3" :key="t" :style="{ opacity: a.k >= t || a.r >= t ? 1 : .55, marginRight: '8px', whiteSpace: 'nowrap', color: a.r >= t && a.k < t ? 'var(--ac2)' : '' }">{{ a.k >= t ? '✔' : a.r >= t ? '🎁' : '○' }} <GI :n="'ach-tier-' + (t - 1)" :s="16" fb="" />{{ AC.tiers[t - 1] }} {{ fmt(a.th[t - 1]) }}: {{ rewTxt(achReward(a, t - 1)) }} · {{ AC.pts[t - 1] }} оч.<template v-if="t === 3"><template v-if="a.egg !== undefined"> · 🥚</template> · титул «{{ a.t }}»</template></span>
      </div>
      <button v-if="a.can" class="btn s y" style="margin-top:6px" @click="claim(a.id)">Забрать ({{ a.can }})</button>
    </div>
  </template>
  <template v-else-if="tab === 'col' && g.on('ach')">
    <div class="mut" style="margin-bottom:6px">Предметы, питомцы и титулы отмечаются при получении, монстры — после первой победы. За 50% и 100% коллекции — награда, за полную — ещё постоянный бонус +1%.</div>
    <label class="mut" style="font-size:13px"><input type="checkbox" v-model="only"> можно забрать</label>
    <div v-for="c in cols" :key="c.id" class="alm" :data-hint="'col:' + c.id">
      <div class="row sp" @click="colOpen = colOpen === c.id ? '' : c.id"><b><GI :n="'col-' + c.id" :s="28" :fb="c.e" /> {{ c.n }}</b><span class="tag">{{ c.have }}/{{ c.all }}</span></div>
      <div class="bar" style="margin:4px 0"><i :style="{ width: c.pct + '%' }"></i></div>
      <div class="mut" style="font-size:12px">
        <span :style="{ opacity: c.tk >= 1 ? 1 : .6, marginRight: '8px' }">{{ c.tk >= 1 ? '✔' : c.st >= 1 ? '🎁' : '○' }} 50%: {{ rewTxt(colReward(1)) }}</span>
        <span :style="{ opacity: c.tk >= 2 ? 1 : .6 }">{{ c.tk >= 2 ? '✔' : c.st >= 2 ? '🎁' : '○' }} 100%: {{ rewTxt(colReward(2)) }} · +1% {{ BONUS_N[c.bonus] }}</span>
      </div>
      <button v-if="c.can" class="btn s y" style="margin-top:6px" @click="claimCol(c.id)">Забрать ({{ c.can }})</button>
      <template v-if="colOpen === c.id">
        <template v-if="c.id === 'mon' || c.id === 'bos'">
          <div class="mut" style="font-size:12px;margin:4px 0">Слабость открывается после {{ AC.weak }} побед, сопротивление — после {{ AC.res }}, механики — после 5, дроп — после 10.</div>
          <div v-for="m in monsOf(c.id === 'bos')" :key="m.key" class="alm" @click.stop="open = open === m.key ? '' : m.key">
            <div class="row">
              <div style="width:44px;text-align:center;font-size:30px"><img v-if="m.w > 0 && pic(m.pic)" :src="pic(m.pic)" style="width:44px;height:44px;object-fit:contain" draggable="false"><span v-else-if="m.w > 0">{{ m.e }}</span><GI v-else n="ach-unknown" :s="40" fb="❔" /></div>
              <div class="col"><b>{{ m.w > 0 ? m.n : '???' }}</b><div class="mut" style="font-size:12px">{{ m.zn }} · побед: {{ m.w }}<span v-if="m.nx"> · следующее открытие на {{ m.nx }}</span></div></div>
              <span class="tag">{{ m.w >= 50 ? '★' : m.w >= 25 ? '✔' : '' }}</span>
            </div>
            <template v-if="open === m.key">
              <div v-if="m.w >= 1" class="mut" style="font-size:12px;margin-top:4px">{{ m.d }}</div>
              <div class="mut" style="font-size:12px;margin-top:4px">
                <template v-if="m.w >= AC.weak"><span v-for="t in tags(m).weak" :key="t.k" style="margin-right:8px">🎯 слабость: {{ t.e }} {{ t.n }} +{{ t.p }}%</span><span v-if="!tags(m).weak.length">слабостей нет</span></template><span v-else>🎯 слабость: ??? (ещё {{ AC.weak - m.w }} побед)</span><br>
                <template v-if="m.w >= AC.res"><span v-for="t in tags(m).res" :key="t.k" style="margin-right:8px">🛡️ сопротивление: {{ t.e }} {{ t.n }} {{ t.p }}%</span><span v-if="!tags(m).res.length">сопротивлений нет</span></template><span v-else>🛡️ сопротивление: ??? (ещё {{ AC.res - m.w }} побед)</span>
              </div>
              <div v-if="m.w >= 5" class="mut" style="font-size:12px;margin-top:4px">❤️ {{ m.hp }} · ⚔️ {{ m.atk[0] }}–{{ m.atk[1] }} · 🪙 {{ m.gold[0] }}–{{ m.gold[1] }} · ✨ {{ m.xp }}<span v-if="m.mech.length"> · {{ m.mech.join(', ') }}</span></div>
              <div v-if="m.w >= 10" class="mut" style="font-size:12px;margin-top:4px">Дроп:
                <span v-for="l in m.loot" :key="l.id" style="margin-right:8px">{{ l.e }} {{ l.n }} {{ l.pct }}</span>
                <span v-for="l in m.gear" :key="l.id" style="margin-right:8px">{{ l.e }} {{ l.n }} {{ l.pct }}</span>
              </div>
            </template>
          </div>
        </template>
        <div v-else class="mut" style="font-size:13px;margin-top:6px;line-height:1.7"><span v-for="x in items(c)" :key="x.id" style="margin-right:10px;white-space:nowrap" :style="{ opacity: x.got ? 1 : .45 }">{{ x.got ? x.e : '❔' }} {{ x.got ? x.n : '???' }}</span></div>
      </template>
    </div>
  </template>
  <template v-else-if="tab === 'rank'">
    <div class="mut" style="margin-bottom:6px">Получено рангов: {{ total }} из {{ ACH.length * 5 }}. За ранг: золото, за 3 и 5 ранги ещё 💎, за 5 ранг — титул.</div>
    <div v-for="a in rows" :key="a.id" class="alm">
      <div class="row sp"><b>{{ a.e }} {{ a.n }}</b><span class="tag">ранг {{ a.r }}/5</span></div>
      <div class="mut" style="font-size:12px">{{ a.d }}: {{ fmt(a.v) }}<span v-if="a.next"> / {{ fmt(a.next) }}</span></div>
      <div class="bar" style="margin:4px 0"><i :style="{ width: a.pct + '%' }"></i></div>
      <div class="mut" style="font-size:12px">
        <span v-for="r in 5" :key="r" :style="{ opacity: a.got >= r ? 1 : .55, marginRight: '8px', whiteSpace: 'nowrap' }">{{ a.got >= r ? '✔' : '○' }} {{ fmt(a.th[r - 1]) }}: {{ achGold(r) }} 🪙<template v-if="achGems(r)"> +1 💎</template><template v-if="r === 5"> + титул «{{ a.t }}»</template></span>
      </div>
    </div>
  </template>
</template>
