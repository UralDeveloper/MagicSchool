// Тест случайных событий в охоте (движок без сервера). Запуск: node server/test/encounters.test.mjs
import assert from 'node:assert/strict'
import * as E from '../../src/engine/engine.js'
import { ENC, EVENTS, ZPOOL, RIDDLES } from '../../src/encounters.js'
import { ZONES, EQUIP } from '../../src/data.js'
import { ACTION_FEATURE } from '../../src/features.js'
import * as T from '../../src/tuning.js'

let n = 0; const ok = (c, m) => { assert.ok(c, m); console.log('ok', ++n, m) }
const T0 = Date.UTC(2026, 11, 22, 12)
const mk = (over = {}) => { const S = E.newState('Тест', 'fire', T0); S.lvl = 20; S.energy = 900; S.gold = 1e6; S.gems = 100; Object.assign(S, over); S.hp = E.maxHp(S); S.mp = E.maxMp(S); return S }
const run = (S, name, args = [], t = T0, extra = {}) => E.act(S, { lots: [] }, name, args, { now: t, rng: () => 0.5, me: 7, players: () => null, touch() {}, ...extra })
// время, при котором бросок шанса даёт (или не даёт) событие для данного счётчика
const findNow = (S, want, base = T0) => { for (let t = base; t < base + 5000; t++) if ((E.encRoll(S, t, 7) < ENC.chance) === want) return t; throw new Error('нет времени') }
const startEv = (S, z, id, t = T0) => { // вызвать событие нужного вида: подбираем время, при котором выпадает id
  for (let k = 0; k < 20000; k++) { const S2 = JSON.parse(JSON.stringify(S)); S2.enc.safe = 0; const tt = findNow(S2, true, t + k * 7); run(S2, 'hunt', [z], tt); if (S2.enc.ev && S2.enc.ev.id === id) return [S2, tt] }
  throw new Error('нет события ' + id)
}

ok(['encChoose', 'encClose'].every(a => ACTION_FEATURE[a] === 'encounters'), 'действия привязаны к функции encounters')
ok(Object.keys(EVENTS).length >= 10 && Object.keys(EVENTS).length <= 14, 'событий: ' + Object.keys(EVENTS).length)
ok(Object.keys(ZONES).every(z => ZPOOL[z] && Object.keys(ZPOOL[z]).every(k => EVENTS[k])), 'у каждой зоны свой пул событий')

/* шанс и серия */
{ const S = mk(); S.enc.cnt = 5; const tN = findNow(S, false), tY = findNow(S, true)
  const A = JSON.parse(JSON.stringify(S)); run(A, 'hunt', ['forest'], tN); ok(A.fight && !A.enc.ev, 'нет броска — обычный бой')
  const B = JSON.parse(JSON.stringify(S)); run(B, 'hunt', ['forest'], tY); ok(!B.fight && B.enc.ev && B.energy === 892 && B.enc.safe === ENC.safe, 'событие вместо боя, энергия потрачена, серия начата')
  ok(!run(B, 'hunt', ['forest'], tY).ok, 'пока событие не закрыто, охота недоступна')
  let st = 0; { const C = JSON.parse(JSON.stringify(B)); run(C, 'encClose', [], tY); for (let i = 0; i < ENC.safe; i++) { C.enc.cnt = B.enc.cnt + i; run(C, 'hunt', ['forest'], findNow(C, true, tY + 10)); if (C.enc.ev) st++; C.fight = null } ok(st === 0, 'после события ' + ENC.safe + ' охоты без событий'); C.enc.cnt = 77; run(C, 'hunt', ['forest'], findNow(C, true, tY + 10)); ok(!!C.enc.ev, 'потом события снова возможны') }
  const D = mk(); D.enc.cnt = 5; run(D, 'quickHunt', ['forest'], tY); ok(D.fight && !D.enc.ev && D.fight.over, 'быстрая охота: события нет')
  const L = mk({ lvl: 2 }); L.enc.cnt = 5; run(L, 'hunt', ['forest'], tY); ok(L.fight && !L.enc.ev, 'до открытия событий их нет')
  const F = mk(); F.enc.cnt = 5; run(F, 'hunt', ['forest'], tY, { encounters: false }); ok(F.fight && !F.enc.ev, 'функция выключена — событий нет')
  const Q = mk(); Q.enc.safe = 2; Q.enc.cnt = 5; run(Q, 'quickHunt', ['forest'], tN); ok(Q.enc.safe === 1, 'быстрая охота тоже идёт в серию')
  // частота ~ ENC.chance
  let hit = 0; for (let c = 0; c < 4000; c++) { const X = mk(); X.enc.cnt = c; if (E.encRoll(X, T0 + c * 13, 7) < ENC.chance) hit++ }
  ok(Math.abs(hit / 4000 - ENC.chance) < 0.03, 'частота события близка к настройке: ' + (hit / 40).toFixed(1) + '%')
  // продолжить из окна итога
  const G = mk(); G.enc.cnt = 5; run(G, 'hunt', ['forest'], tN); G.fight.mon.cur = 1; G.fight.mon.atk = [0, 0]; run(G, 'attack', [], tN); G.enc.safe = 0; G.enc.cnt = 5
  run(G, 'continueHunt', ['forest'], tY); ok(G.enc.ev && !G.fight, 'continueHunt: событие вместо нового боя') }

/* исход определяет сервер: не зависит от клиента, детерминирован, повтор невозможен */
{ const [S, t] = startEv(mk(), 'caves', 'chest')
  const a = JSON.parse(JSON.stringify(S)), b = JSON.parse(JSON.stringify(S))
  run(a, 'encChoose', [0], t + 100); run(b, 'encChoose', [0], t + 100)
  ok(JSON.stringify(a.enc.ev || a.fight) === JSON.stringify(b.enc.ev || b.fight) && a.gold === b.gold && a.hp === b.hp, 'одинаковый вход — одинаковый исход')
  const outs = new Set(); for (let k = 0; k < 400; k++) { const c = JSON.parse(JSON.stringify(S)); run(c, 'encChoose', [0], t + k, { rng: () => 0.01 * (k % 50) }); outs.add(c.fight ? 'mimic' : c.enc.ev.res.t) }
  ok(outs.size >= 3, 'исходы сундука разные по времени сервера, но не по rng клиента: ' + outs.size)
  const r1 = JSON.parse(JSON.stringify(S)), r2 = JSON.parse(JSON.stringify(S)); run(r1, 'encChoose', [0], t + 5, { rng: () => 0 }); run(r2, 'encChoose', [0], t + 5, { rng: () => 0.99 })
  ok(JSON.stringify(r1.enc) === JSON.stringify(r2.enc) && r1.gold === r2.gold, 'клиентский rng не влияет на исход')
  const x = JSON.parse(JSON.stringify(S)); run(x, 'encChoose', [0], t + 100); if (x.enc.ev) { const g = x.gold; ok(!run(x, 'encChoose', [0], t + 101).ok && x.gold === g, 'повторный выбор отклоняется') } else ok(true, 'выбор привёл к бою')
  ok(!run(JSON.parse(JSON.stringify(S)), 'encChoose', [9]).ok && !run(mk(), 'encChoose', [0]).ok, 'неверный выбор и выбор без события отклоняются')
  ok(!JSON.stringify(S.enc).includes('"correct"'), 'в состоянии нет ответов') }

/* каждое событие хотя бы одним вариантом */
const prep = (S, id) => { // подготовка ресурсов для вариантов
  S.inv.moon = 5; S.inv.heal = 2; S.gold = 1e6; S.energy = 500; S.gems = 50; S.hp = Math.round(E.maxHp(S) * 0.6); S.mp = Math.round(E.maxMp(S) * 0.5) }
const zOf = id => Object.keys(ZPOOL).find(z => ZPOOL[z][id] > 0)
const choices = id => id === 'sphinx' ? [0, 1, 2] : EVENTS[id].ch.map((_, i) => i)
for (const id of Object.keys(EVENTS)) {
  const z = zOf(id), [S0, t] = startEv(mk(), z, id); prep(S0, id)
  const results = new Set(); let fights = 0
  for (const i of choices(id)) for (let k = 0; k < 40; k++) { const S = JSON.parse(JSON.stringify(S0)); const r = run(S, 'encChoose', [i], t + 1 + k * 3)
    if (!r.ok) continue; if (S.fight) { fights++; results.add('fight') } else if (S.enc.ev && S.enc.ev.res) results.add(S.enc.ev.res.t) ; ok0(S) }
  ok(results.size >= 1, 'событие «' + id + '» разрешается хотя бы одним вариантом (исходов: ' + results.size + ')')
}
function ok0(S) { assert.ok(S.hp >= 1 && S.hp <= E.maxHp(S) && S.gold >= 0 && S.gems >= 0 && S.energy >= 0, 'ресурсы в норме') }

/* загадка: верный ответ даёт награду, неверный — урон */
{ const [S, t] = startEv(mk(), 'ruins', 'sphinx'), o = S.enc.ev.off, right = o.a.indexOf(RIDDLES[o.q][1]), bad = [0, 1, 2].find(i => i !== right)
  const a = JSON.parse(JSON.stringify(S)); a.hp = E.maxHp(a); const g = a.gold, x = a.xp, l = a.lvl; run(a, 'encChoose', [right], t + 1); ok(a.gold > g && (a.xp > x || a.lvl > l), 'верный ответ: золото и опыт')
  const b = JSON.parse(JSON.stringify(S)); b.hp = E.maxHp(b); const gb = b.gold; run(b, 'encChoose', [bad], t + 1); ok(b.gold === gb && b.hp < E.maxHp(b), 'неверный ответ: урон, без награды') }

/* баффы на N боёв */
{ const S = mk(); S.enc.buffs.push({ k: 'sp', v: 20, n: 2 }, { k: 'def', v: 5, n: 1 }, { k: 'gold', v: 50, n: 1 })
  const base = E.gearTotals(mk()); const t = E.gearTotals(S); ok(t.sp === base.sp + 20 && t.def === base.def + 5, 'бафф даёт силу и защиту')
  S.enc.cnt = 5; run(S, 'hunt', ['forest'], findNow(S, false)); S.fight.mon.cur = 1; S.fight.mon.atk = [0, 0]; run(S, 'attack'); ok(S.fight.over === 'win' && S.enc.buffs.length === 1 && S.enc.buffs[0].k === 'sp' && S.enc.buffs[0].n === 1, 'после боя баффы теряют по бою и сгорают')
  const P = mk(), Q = mk(); Q.enc.buffs.push({ k: 'xp', v: 100, n: 1 }); for (const X of [P, Q]) { X.enc.cnt = 5; run(X, 'hunt', ['forest'], findNow(X, false)); X.fight.mon.cur = 1; X.fight.mon.atk = [0, 0]; X.fight.mon.xp = 100; run(X, 'attack') }
  ok(Q.fight.loot.xp > P.fight.loot.xp, 'бафф опыта увеличивает опыт боя')
  const C = mk(); C.enc.buffs.push({ k: 'sp', v: -15, n: 4 }); ok(E.gearTotals(C).sp === base.sp - 15, 'проклятие снижает силу') }

/* ловушки: урон не убивает, обход тратит энергию, статусы в следующий бой */
{ const [S, t] = startEv(mk(), 'caves', 'trap'); S.hp = 3; const a = JSON.parse(JSON.stringify(S)); run(a, 'encChoose', [1], t + 1); ok(a.hp >= 1, 'ловушка не убивает')
  const b = JSON.parse(JSON.stringify(S)); b.hp = E.maxHp(b); const en = b.energy; run(b, 'encChoose', [0], t + 1); ok(b.energy === en - ENC.trapEn && b.hp === E.maxHp(b), 'обход: энергия, без урона')
  const c = JSON.parse(JSON.stringify(S)); c.energy = 0; ok(!run(c, 'encChoose', [0], t + 1).ok && c.enc.ev && !c.enc.ev.res, 'нет энергии — обход не удался, событие осталось')
  const d = mk(); d.enc.st = ['poison']; d.enc.cnt = 5; run(d, 'hunt', ['forest'], findNow(d, false)); ok(d.fight.hs && d.fight.hs.poison && !d.enc.st.length, 'статус от ловушки накладывается в следующем бою') }

/* элитный монстр и мимик */
{ const [S, t] = startEv(mk(), 'volcano', 'elite'); run(S, 'encChoose', [0], t + 1); ok(S.fight && S.fight.mon.elite && !S.enc.ev && S.fight.mon.hp > ZONES.volcano.mons.map(m => m.hp).reduce((a, b) => Math.min(a, b)), 'элита: усиленный монстр зоны')
  S.fight.mon.cur = 1; S.fight.mon.atk = [0, 0]; const gold = S.gold; run(S, 'attack'); ok(S.fight.over === 'win' && S.gold > gold, 'победа над элитой награждает') }

/* снаряжение редкости из ларца и торговца */
{ const [S, t] = startEv(mk(), 'ruins', 'casket'); const a = JSON.parse(JSON.stringify(S)); run(a, 'encChoose', [1], t + 1); ok(a.gear.length === 1 && a.gear[0].q >= 2 && EQUIP[a.gear[0].id], 'мастер ларца: редкое снаряжение с модами') 
  const [Tr, tt] = startEv(mk(), 'caves', 'trader'); ok(Tr.enc.ev.off.gear && Tr.enc.ev.off.gear.inst.q >= 2, 'торговец предлагает редкую вещь'); const g = Tr.gold; run(Tr, 'encChoose', [0], tt + 1); ok(Tr.gear.length === 1 && Tr.gold === g - Tr.enc.ev.off.gear.price, 'покупка вещи за золото')
  const [P, tp] = startEv(mk(), 'caves', 'trader'); P.gold = 0; ok(!run(P, 'encChoose', [0], tp + 1).ok && P.gear.length === 0 && !P.enc.ev.res, 'без золота купить нельзя') }

/* питомец-яйцо и рост наград по зоне */
{ const [S, t] = startEv(mk(), 'forest', 'stray'); S.inv.moon = 3; let egg = 0; for (let k = 0; k < 60; k++) { const c = JSON.parse(JSON.stringify(S)); run(c, 'encChoose', [0], t + k); if (c.pets.eggs.length) egg++ } ok(egg > 0, 'бродячий питомец может дать яйцо')
  const lo = mk(), hi = mk(); const [A] = startEv(lo, 'forest', 'well'), [B] = startEv(hi, 'ruins', 'well'); ok(B.enc.ev.off.price > A.enc.ev.off.price, 'числа растут с уровнем зоны') }

/* миграция */
{ const old = JSON.parse(JSON.stringify(mk())); delete old.enc; const S = E.migrate(old, T0); ok(S.enc && S.enc.buffs.length === 0 && S.enc.safe === 0 && !S.enc.ev, 'старое сохранение получает S.enc')
  const bad = E.migrate({ ...old, enc: { cnt: -5, safe: 'x', buffs: [{ k: 'hack', v: 1, n: 1 }, { k: 'sp', v: 1e9, n: 1e9 }, 5], st: ['burn', 'zzz', 'burn'], ev: { id: 'nope', z: 'forest' }, seen: { chest: 3, foo: 9 } } }, T0)
  ok(bad.enc.cnt === 0 && bad.enc.safe === 0 && bad.enc.buffs.length === 1 && bad.enc.buffs[0].v <= 500 && bad.enc.buffs[0].n <= 99 && bad.enc.st.length === 1 && !bad.enc.ev && bad.enc.seen.chest === 3 && !bad.enc.seen.foo, 'мусор в S.enc вычищается')
  const [W, t] = startEv(mk(), 'forest', 'trader'); const R = E.migrate(JSON.parse(JSON.stringify(W)), T0); ok(R.enc.ev && R.enc.ev.id === 'trader' && R.enc.ev.off.gear, 'событие переживает миграцию') }

/* настройки */
{ const before = ENC.chance; T.applyTuning({ 'enc.chance': 100 }); ok(ENC.chance === 1, 'tuning enc.chance меняет шанс'); T.applyTuning({}); ok(ENC.chance === before, 'сброс возвращает значение') }
console.log('encounters: все проверки пройдены')
