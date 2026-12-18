<script setup>
import { useGame } from '../store'
import { SK, SPELLS, LESSONS } from '../data'
import Icon from '../components/Icon.vue'
const ICO = { spell: 'book', potion: 'potions', herb: 'herb' }
const g = useGame(), S = g.S
const hint = (k, t) => t === 'lec' ? '⚡5' : t === 'prac' ? '⚡15 · 🪙10' : `⚡25 · 🪙30 · шанс ${Math.round(Math.min(.95, .5 + S.sk[k].l * .05) * 100)}%`
</script>
<template>
  <div v-for="(s, k) in SK" :key="k" class="card">
    <div class="row sp"><h3><Icon :name="ICO[k]" :size="26" /> {{ s.n }}</h3><span class="tag">ур. {{ S.sk[k].l }}</span></div>
    <div class="mut">{{ s.d }}</div>
    <div style="margin:8px 0"><div class="bar"><i :style="{ width: S.sk[k].xp / (S.sk[k].l * 40) * 100 + '%' }"></i></div></div>
    <div class="row wrap" style="gap:6px">
      <button v-for="(c, t) in LESSONS" :key="t" class="btn s g" @click="g.act('lesson', k, t)">{{ c[3] }}<br><span class="mut" style="font-size:11px">{{ hint(k, t) }}</span></button>
    </div>
  </div>
  <div class="card"><h3>📖 Книга заклинаний</h3>
    <div v-for="sp in SPELLS" :key="sp.id" class="item" :class="{ lock: S.sk.spell.l < sp.lvl }">
      <span class="ic">{{ sp.e }}</span><div class="col">{{ sp.n }}<div class="mut">{{ sp.d }} · 🔷{{ sp.mp }}<template v-if="sp.kind === 'dmg'"> · урон {{ Math.round(sp.v + sp.per * S.sk.spell.l) }}</template><template v-else-if="sp.kind === 'shield'"> · щит {{ Math.round(sp.v + sp.per * S.sk.spell.l) }}</template></div></div>
      <span v-if="S.sk.spell.l >= sp.lvl" class="tag up">изучено</span><span v-else class="tag">🔒 ур. {{ sp.lvl }}</span>
    </div>
    <div class="mut" style="margin-top:6px">Заклинания работают в бою на вкладке «Охота». Свитки кастуют заклинание без маны и без требования уровня.</div>
  </div>
</template>
