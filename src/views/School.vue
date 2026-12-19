<script setup>
import { useGame } from '../store'
import { SK, SPELLS, LESSONS, examChance } from '../data'
import { dh } from '../utils'
import Icon from '../components/Icon.vue'
import Quests from '../components/Quests.vue'
import { spellOk, spMp } from '../talents'
import { computed } from 'vue'
const ICO = { spell: 'book', potion: 'potions', herb: 'herb' }
const g = useGame(), S = g.S
const wait = (k, t) => Math.max(0, ((S.lcd && S.lcd[k + '_' + t]) || 0) - g.clock)
const book = computed(() => SPELLS.filter(sp => spellOk(S, sp)))
const chance = k => Math.round(examChance(S.sk[k].l) * 100)
</script>
<template>
  <Banner title="Академия магии" sub="Учись, расти, становись сильнее" icon="school" />
  <button v-if="g.evOn" class="wev-banner winter-event-banner" data-hint="winter-event" @click="g.tab = 'event'"><GI n="winter-event-banner" :s="320" fb="❄️" /><span class="wev-cap">❄️ Праздник Лунариса<small>Событие: Король Вечной Зимы, кликер, награды и магазин</small></span></button>
  <Quests />
  <div v-for="(s, k) in SK" :key="k" class="card">
    <div class="row sp"><h3><Icon :name="ICO[k]" :size="26" /> {{ s.n }}</h3><span class="tag">ур. {{ S.sk[k].l }}</span></div>
    <div class="mut">{{ s.d }}</div>
    <div style="margin:8px 0"><div class="bar"><i :style="{ width: S.sk[k].xp / (S.sk[k].l * s.need) * 100 + '%' }"></i></div></div>
    <div class="row wrap" style="gap:6px">
      <button v-for="(c, t) in LESSONS" :key="t" class="btn s g" :disabled="wait(k, t) > 0" @click="g.act('lesson', k, t)">{{ c[3] }}<br><template v-if="wait(k, t) > 0"><span class="mut" style="font-size:11px">через {{ dh(wait(k, t)) }}</span></template><template v-else><span class="mut" style="font-size:11px"><Icon name="energy" :size="12" />{{ c[0] }}<template v-if="c[1]"> · <Icon name="pouch" :size="12" />{{ c[1] }}</template><template v-if="t === 'exam'"> · {{ chance(k) }}%</template></span></template></button>
    </div>
  </div>
  <div class="card"><h3><Icon name="book" :size="24" /> Книга заклинаний</h3>
    <div v-for="sp in book" :key="sp.id" class="item" :class="{ lock: S.sk.spell.l < sp.lvl }">
      <GI :n="'spell-' + sp.id" :s="36" :fb="sp.e" /><div class="col">{{ sp.n }}<div class="mut">{{ sp.d }} · <GI n="ui-mana" :s="13" fb="🔷" />{{ spMp(S, sp) }}<template v-if="sp.kind === 'dmg'"> · урон {{ Math.round(sp.v + sp.per * S.sk.spell.l) }}</template><template v-else-if="sp.kind === 'shield'"> · щит {{ Math.round(sp.v + sp.per * S.sk.spell.l) }}</template><template v-else-if="sp.kind === 'heal'"> · лечение {{ Math.round(sp.v + sp.per * S.sk.spell.l) }}</template><template v-if="sp.fac"> · {{ g.FAC[sp.fac].e }}</template></div></div>
      <span v-if="S.sk.spell.l >= sp.lvl" class="tag up">изучено</span><span v-else class="tag">🔒 ур. {{ sp.lvl }}</span>
    </div>
    <div class="mut" style="margin-top:6px">Заклинания работают в бою на вкладке «Бои». Свитки кастуют заклинание без маны и без требования уровня. Факультетские заклинания доступны только своему факультету, таланты — в Профиле.</div>
  </div>
</template>
