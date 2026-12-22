<script setup>
import { computed } from 'vue'
import { useGame } from '../store'
import { ITEMS, EQUIP, ZONES, COS_TITLES, WZONE, QUAL } from '../data'
import Icon from './Icon.vue'
import Rich from './Rich.vue'
const g = useGame()
const f = computed(() => g.S.fight)
// старый бой без loot — показываем текстовую награду
const L = computed(() => f.value && f.value.loot || null)
const items = computed(() => Object.entries(L.value && L.value.items || {}))
const gear = computed(() => (L.value && L.value.gear || []).filter(x => EQUIP[x.id]))
const head = computed(() => ({ win: ['Победа!', 'trophy'], lose: ['Поражение', null], flee: ['Бегство', null], raid: ['Бой с рейд-боссом окончен', null] })[f.value.over] || ['Бой окончен', null])
const zone = computed(() => f.value && (f.value.zone === 'winter' ? WZONE : ZONES[f.value.zone]))
const ttl = computed(() => L.value && L.value.title && COS_TITLES[L.value.title] ? COS_TITLES[L.value.title].n : '')
const close = () => g.act('closeFight')
const again = () => g.act('continueHunt', f.value.zone)
const quick = () => g.act('quickHunt', f.value.zone)
const R = computed(() => g.S.tower && g.S.tower.run)
const nextFloor = () => g.act('towerFight')
const toPick = () => { g.act('closeFight'); g.subs.hunt = 'tower'; g.subs.tower = 'run' }
</script>
<template>
  <div v-if="f && f.over && !g.fightUi.busy" id="modal" class="center"><div class="box" style="text-align:center">
    <div class="mut">{{ f.raid ? '🐲 Рейд' : f.tw ? '🗼 Башня, этаж ' + f.tw.floor : f.enc ? f.enc.e + ' ' + f.enc.n : f.boss ? '👑 Босс' : f.dg ? '🕳️ Подземелье, этап ' + (f.dg.stage + 1) + '/' + f.dg.total : zone ? zone.n : 'Бой' }} · {{ f.mon.n }}</div>
    <h3 style="margin:6px 0 10px">{{ f.over === 'win' ? '🏆' : f.over === 'lose' ? '💀' : f.over === 'raid' ? '🐲' : '🏃' }} {{ head[0] }}</h3>
    <template v-if="L">
      <div v-if="L.gold || L.xp || L.gems || L.tc || L.egg !== undefined || L.sf || L.capped || items.length || gear.length" class="loot">
        <div v-if="L.gold" class="li"><Icon name="pouch" :size="40" /><b>+{{ L.gold }}</b><span class="mut">золото</span></div>
        <div v-if="L.xp" class="li"><span style="font-size:34px;line-height:40px;color:#f5c542">★</span><b>+{{ L.xp }}</b><span class="mut">опыт</span></div>
        <div v-if="L.sf || L.capped" class="li"><GI n="ev-snowflake" :s="40" fb="❄️" /><b>+{{ L.sf || 0 }}</b><span class="mut">{{ L.capped ? 'снежинки (дневной лимит)' : 'снежинки' }}</span></div>
        <div v-if="L.tc" class="li"><span style="font-size:34px;line-height:40px">🗼</span><b>+{{ L.tc }}</b><span class="mut">монеты башни</span></div>
        <div v-if="L.egg !== undefined" class="li"><span style="font-size:34px;line-height:40px">🥚</span><b :style="{ color: QUAL[L.egg].c }">яйцо</b><span class="mut">{{ QUAL[L.egg].n.toLowerCase() }}</span></div>
        <div v-if="L.gems" class="li"><Icon name="diamond" :size="40" /><b>+{{ L.gems }}</b><span class="mut">алмазы</span></div>
        <div v-if="ttl" class="li"><span style="font-size:34px;line-height:40px">🏷️</span><b>{{ ttl }}</b><span class="mut">новый титул</span></div>
        <div v-for="[id, n] in items" :key="id" class="li"><GI :n="id" :s="40" :fb="ITEMS[id] ? ITEMS[id].e : '📦'" /><b>×{{ n }}</b><span class="mut">{{ ITEMS[id] ? ITEMS[id].n : id }}</span></div>
        <div v-for="(x, i) in gear" :key="'g' + i" class="li"><GI :n="'gear-' + x.id" :s="40" :fb="EQUIP[x.id].e" /><b :style="x.q ? { color: QUAL[x.q].c } : null">{{ x.q ? QUAL[x.q].n + ' ' : '' }}{{ EQUIP[x.id].n }}</b><span class="mut">{{ x.sold ? 'сумка полна: +' + x.sold + ' 🪙' : 'снаряжение' }}</span></div>
      </div>
      <div v-else-if="f.over === 'win'" class="mut" style="margin-bottom:10px">Добычи нет</div>
      <div v-if="L.lost" class="mut" style="margin-bottom:10px"><Icon name="pouch" :size="20" style="vertical-align:-5px" /> Потеряно: <b>{{ L.lost }}</b></div>
      <div v-else-if="f.over === 'flee'" class="mut" style="margin-bottom:10px">Вы унесли ноги без потерь</div>
    </template>
    <div v-if="f.dg && f.over === 'win'" class="mut" style="margin-bottom:10px">{{ f.dg.done ? '🏁 Подземелье пройдено! Сундук выдан' + (f.dg.firstClear ? ', первое прохождение: +2 💎' : '') + (f.dg.first ? '' : ' (повторный, 50%)') : 'Следующий этап — в разделе «Подземелья»' }}</div>
    <div v-else-if="!L && !f.raid" class="mut" style="margin-bottom:10px"><Rich :t="f.reward || 'Бой окончен'" /></div>
    <div v-if="f.raid && L" class="mut" style="margin-bottom:10px">Нанесено урона: <b>{{ L.rd }}</b><template v-if="L.rt !== undefined"> · ваш вклад: <b>{{ L.rt }}</b></template><br>{{ f.reward }}</div>
    <div v-if="f.tw && L && L.ms" class="mut" style="margin-bottom:10px">🏅 Новая веха: этаж {{ L.ms }}</div>
    <div v-if="f.tw && L && L.bank" class="mut" style="margin-bottom:10px">Чекпоинт: на счёт зачислено {{ L.bank }} монет башни</div>
    <div v-if="f.tw" class="mut" style="margin-bottom:10px">{{ f.reward }}</div>
    <template v-if="f.tw">
      <div v-if="f.over === 'win' && R && R.choice" class="row"><button class="btn col" @click="toPick">Выбрать благословение</button></div>
      <div v-else-if="f.over === 'win' && R" class="row"><button class="btn col" @click="nextFloor">Следующий этаж ({{ R.floor }})</button></div>
      <div class="row" style="margin-top:6px"><button class="btn g col" @click="close">{{ R ? 'К башне' : 'Завершить' }}</button></div>
    </template>
    <template v-else-if="f.raid"><div class="row"><button class="btn col" @click="close">К рейду</button></div></template>
    <template v-else-if="f.boss || f.dg"><div class="row"><button class="btn col" @click="close">Завершить</button></div><div class="row" style="margin-top:6px"><button class="btn g col" @click="close">К списку</button></div></template>
    <template v-else>
      <div class="row"><button class="btn col" @click="again">Продолжить охоту</button></div>
      <div class="row" style="margin-top:6px"><button class="btn g col" @click="quick"><GI n="ui-fast" :s="18" fb="⚡" /> Быстрая охота</button><button class="btn g col" @click="close">Завершить</button></div>
    </template>
  </div></div>
</template>
<style scoped>
.loot{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-bottom:12px}
.li{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:78px;max-width:100px;font-size:12px;line-height:1.2}
.li b{font-size:15px}
</style>
