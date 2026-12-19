<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useGame } from '../store'
import api from '../api'
import pic from '../assets/load/loadscreen.webp'
import tiny from '../assets/load/loadscreen-tiny.txt?raw'

const emit = defineEmits(['done'])
const g = useGame()
const TIPS = [
  'Выполняйте ежедневные задания: любые три из пяти дают золото, опыт и алмазы.',
  'Босс сменяется каждые 4 часа, а попытка на каждого только одна. Идите на него с полным здоровьем.',
  'Билеты арены копятся сами. Не давайте им переполняться.',
  'Кристалл можно тапать, пока есть энергия: осколки сгорают в начале новой недели.',
  'Сад растёт и пока вы не в игре. Загляните, чтобы собрать урожай.',
  'Заказы жителей приносят золото и репутацию. Сверяйтесь с ними перед продажей на рынке.',
  'Улучшайте снаряжение: каждый уровень усиливает его бонусы.',
  'Забирайте ежедневный бонус каждый день: серия увеличивает награду.'
]
const tip = ref(Math.floor(Math.random() * TIPS.length)), tipOn = ref(true)
let tipT = 0
const p = ref(0.04), out = ref(false)
const pct = computed(() => Math.round(p.value * 100))
const flakes = Array.from({ length: 22 }, (_, i) => ({ l: (i * 47) % 100, s: 2 + (i * 5) % 4, d: 7 + (i * 3) % 6, t: -((i * 7) % 13), x: (i % 2 ? 1 : -1) * (10 + (i * 3) % 22) }))
const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

// картинки, без которых главный экран «прыгает»: навигация, фон, баннеры
const urls = Object.values({
  ...import.meta.glob('../assets/ui/navigation/*.webp', { eager: true, query: '?url', import: 'default' }),
  ...import.meta.glob('../assets/ui/backgrounds/*.webp', { eager: true, query: '?url', import: 'default' }),
  ...import.meta.glob('../assets/ui/buttons/*.webp', { eager: true, query: '?url', import: 'default' }),
  ...import.meta.glob('../assets/ui/badges/*.webp', { eager: true, query: '?url', import: 'default' })
})
const total = urls.length, imgDone = ref(0), apiDone = ref(false)
let t0 = Date.now(), fin = false, timers = []
const minMs = api.remote ? 1200 : 1000

function preload() {
  if (!total) return
  for (const u of urls) { const i = new Image(); const ok = () => { imgDone.value++ }; i.onload = ok; i.onerror = ok; i.src = u }
}
const target = computed(() => 0.08 + (apiDone.value ? 0.5 : 0) + (total ? 0.42 * imgDone.value / total : 0.42))
function finish() {
  if (fin) return; fin = true
  p.value = 1
  timers.push(setTimeout(() => { out.value = true; timers.push(setTimeout(() => emit('done'), 520)) }, 260))
}
function check() {
  if (fin) return
  p.value = Math.max(p.value, Math.min(0.96, target.value))
  if (apiDone.value && imgDone.value >= total) timers.push(setTimeout(finish, Math.max(0, minMs - (Date.now() - t0))))
}
watch([apiDone, imgDone], check)
watch(() => g.loading, l => { if (!l) apiDone.value = true }, { immediate: true })
onMounted(() => {
  t0 = Date.now(); preload()
  tipT = setInterval(() => { tipOn.value = false; timers.push(setTimeout(() => { tip.value = (tip.value + 1) % TIPS.length; tipOn.value = true }, 260)) }, 3200)
  timers.push(setTimeout(finish, 9000))   // страховка: не держим экран дольше
  timers.push(setInterval(() => { if (!fin && p.value < 0.9) p.value += 0.005 }, 150))   // «дышит», пока ждём сервер
  check()
})
onBeforeUnmount(() => { clearInterval(tipT); timers.forEach(t => { clearTimeout(t); clearInterval(t) }) })
</script>
<template>
  <div class="ls" :class="{ out }" :style="{ backgroundColor: '#120d24', backgroundImage: 'url(' + tiny + ')' }" role="status" aria-live="polite">
    <img class="ls-pic" :src="pic" alt="" draggable="false" fetchpriority="high">
    <div class="ls-shade"></div>
    <div v-if="!reduce" class="ls-snow" aria-hidden="true"><i v-for="(f, i) in flakes" :key="i" :style="{ left: f.l + '%', width: f.s + 'px', height: f.s + 'px', animationDuration: f.d + 's', animationDelay: f.t + 's', '--dx': f.x + 'px' }"></i></div>
    <div class="ls-bot">
      <div class="ls-tip" :class="{ off: !tipOn }">{{ TIPS[tip] }}</div>
      <div class="ls-bar"><i :style="{ width: pct + '%' }"></i></div>
      <div class="ls-cap">Загрузка… {{ pct }}%</div>
    </div>
  </div>
</template>
<style>
.ls{position:fixed;inset:0;z-index:100;overflow:hidden;background-size:cover;background-position:center;transition:opacity .5s ease}
.ls.out{opacity:0;pointer-events:none}
.ls-pic{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 42%}
.ls-shade{position:absolute;inset:0;background:linear-gradient(#0000 62%,#0a0618cc 100%)}
.ls-snow{position:absolute;inset:0;pointer-events:none}
.ls-snow i{position:absolute;top:-10px;border-radius:50%;background:#fff;opacity:.8;animation:ls-fall linear infinite;will-change:transform}
@keyframes ls-fall{to{transform:translate3d(var(--dx),calc(100vh + 20px),0)}}
.ls-bot{position:absolute;left:0;right:0;bottom:0;padding:0 28px calc(env(safe-area-inset-bottom) + 34px);text-align:center;max-width:520px;margin:0 auto}
.ls-tip{min-height:40px;font-size:13px;line-height:1.35;color:#e6dcff;text-shadow:0 1px 4px #000;transition:opacity .26s}
.ls-tip.off{opacity:0}
.ls-bar{height:12px;margin:12px 0 8px;border-radius:9px;background:#0d0919cc;border:1.5px solid #d9a85a99;overflow:hidden;box-shadow:0 0 12px #a77bff55}
.ls-bar i{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#a77bff,#ffd36b);transition:width .35s ease-out}
.ls-cap{font-size:14px;font-weight:700;color:#ffd36b;text-shadow:0 2px 4px #000}
@media (prefers-reduced-motion:reduce){.ls,.ls-bar i,.ls-tip{transition:none}}
</style>
