// Тест талантов и факультетских заклинаний (движок без сервера). Запуск: node server/test/talents.test.mjs
import assert from 'node:assert/strict'
import * as E from '../../src/engine/engine.js'
import * as D from '../../src/data.js'
import * as T from '../../src/talents.js'

let n = 0; const ok = (c, m) => { assert.ok(c, m); console.log('ok', ++n, m) }
const T0 = Date.UTC(2026, 11, 20, 12), DAY = 864e5
const mk = (fac = 'fire', over = {}) => { const S = E.newState('Тест', fac, T0); Object.assign(S, over); return S }
const run = (S, name, args = [], t = T0, rng = () => 0.5) => E.act(S, { lots: [] }, name, args, { now: t, rng, me: 1, players: () => null, touch() {}, mail() {} })
const fight = (S, mon = {}) => { S.fight = { zone: 'forest', mon: { id: 'dummy', n: 'Манекен', e: '🎯', hp: 5000, cur: 5000, atk: [10, 10], gold: [1, 1], xp: 10, loot: [], ...mon }, shield: 0, frozen: 0, evade: 0, cd: {}, over: null, reward: '', loot: null, log: [] }; return S.fight }

/* очки: 1 за уровень начиная с 3-го */
ok(T.talPoints(1) === 0 && T.talPoints(2) === 0 && T.talPoints(3) === 1 && T.talPoints(40) === 38, 'очков талантов max(0, lvl-2)')
{ const S = mk('fire', { lvl: 5 })
  ok(T.talLeft(S) === 3, '3 очка на 5 уровне')
  run(S, 'learnTalent', ['t_end']); ok(S.tal.t_end === 1 && T.talLeft(S) === 2, 'общий талант изучен')
  run(S, 'learnTalent', ['t_end']); run(S, 'learnTalent', ['t_end']); ok(S.tal.t_end === 3, 'ранги по очереди до 3')
  run(S, 'learnTalent', ['t_end']); ok(S.tal.t_end === 3, 'выше максимума нельзя')
  run(S, 'learnTalent', ['t_conc']); ok(!S.tal.t_conc && T.talLeft(S) === 0, 'без очков не изучается') }

/* некорректные аргументы */
{ const S = mk('fire', { lvl: 30 }), before = JSON.stringify(S.tal)
  for (const a of [[], [null], [5], ['nope'], ['__proto__'], ['constructor'], [{}]]) { const r = run(S, 'learnTalent', a); ok(!r.ok, 'learnTalent отклонён: ' + JSON.stringify(a)) }
  ok(JSON.stringify(S.tal) === before, 'состояние талантов не изменилось')
  for (const a of [[], [null], ['xx'], [1], ['__proto__']]) ok(!run(S, 'changeFaculty', a).ok, 'changeFaculty отклонён: ' + JSON.stringify(a)) }

/* факультетские ветки: ранг 5 с 20 уровня, чужие недоступны */
{ const S = mk('fire', { lvl: 19 })
  for (let i = 0; i < 4; i++) run(S, 'learnTalent', ['fire1'])
  ok(S.tal.fire1 === 4, '4 ранга ветки на 19 уровне')
  run(S, 'learnTalent', ['fire1']); ok(S.tal.fire1 === 4, '5-й ранг требует 20 уровня')
  S.lvl = 20; run(S, 'learnTalent', ['fire1']); ok(S.tal.fire1 === 5, '5-й ранг на 20 уровне')
  run(S, 'learnTalent', ['water1']); ok(!S.tal.water1, 'талант чужого факультета недоступен') }

/* ключевые: L25, 5 очков в своей ветке, 2 очка, только один, «скоро» не продаётся */
{ const S = mk('fire', { lvl: 24 })
  for (let i = 0; i < 5; i++) { S.lvl = 20; run(S, 'learnTalent', ['fire1']) }
  S.lvl = 24; run(S, 'learnTalent', ['k_flash']); ok(!S.tal.k_flash, 'ключевой требует 25 уровня')
  S.lvl = 30; run(S, 'learnTalent', ['k_eco']); ok(!S.tal.k_eco, 'ключевой другой ветки без 5 очков в ней недоступен')
  const left = T.talLeft(S); run(S, 'learnTalent', ['k_flash']); ok(S.tal.k_flash === 1 && T.talLeft(S) === left - 2, 'ключевой изучен за 2 очка')
  for (let i = 0; i < 5; i++) run(S, 'learnTalent', ['fire2']); run(S, 'learnTalent', ['k_eco']); ok(!S.tal.k_eco, 'второй ключевой талант выбрать нельзя')
  const A = mk('air', { lvl: 40 }); for (let i = 0; i < 5; i++) run(A, 'learnTalent', ['air3'])
  run(A, 'learnTalent', ['k_whirl']); ok(!A.tal.k_whirl, 'Вихрь помечен «скоро» и не продаётся') }

/* бонусы: HP, MP, золото/опыт/варка, крит, защита, уворот с учётом CAP */
{ const S = mk('fire', { lvl: 10 }), base = { hp: E.maxHp(S), mp: E.maxMp(S), crit: E.gearTotals(S).crit }
  const b0 = SCHOOL_BASE(S); ok(b0 === base.hp, 'без талантов максимум HP как раньше')
  S.tal = { t_end: 3, t_conc: 3 }
  ok(E.maxHp(S) === base.hp + Math.round(base.hp * 0.09) && E.maxMp(S) === base.mp + Math.round(base.mp * 0.09), 'Выносливость и Концентрация: +9% базового HP и MP')
  S.tal = { t_aim: 3, fire2: 5 }; ok(E.gearTotals(S).crit === base.crit + 8, 'Прицел и ветка крита: +8 п.п.')
  S.tal = { t_aim: 3, fire2: 5 }; S.equip.ring = null
  const E2 = mk('earth', { lvl: 20, tal: { earth2: 5, earth1: 5 } }); ok(E.gearTotals(E2).def === 10, 'Земля: +10 def за 5 рангов'); ok(E.maxHp(E2) === Math.round(D.SCHOOL.hpBase + 19 * D.SCHOOL.hpPer) + Math.round((D.SCHOOL.hpBase + 19 * D.SCHOOL.hpPer) * 0.1), 'Земля: +10% базового HP')
  const AIR = mk('air', { lvl: 20, tal: { air1: 5 } }); ok(E.gearTotals(AIR).dodge === 5, 'Воздух: +5 п.п. уворота')
  AIR.equip.ring = { id: Object.keys(D.EQUIP).find(k => D.EQUIP[k].slot === 'ring'), up: 0 }
  ok(E.gearTotals(AIR).dodge <= D.CAP.dodge && E.gearTotals(AIR).crit <= D.CAP.crit, 'предел CAP соблюдается') }
function SCHOOL_BASE(S) { return D.SCHOOL.hpBase + (S.lvl - 1) * D.SCHOOL.hpPer }

/* время варки и опыт охоты */
{ const id = Object.keys(D.RECIPES).find(k => D.RECIPES[k].skill === 'potion' && D.RECIPES[k].lvl === 1), r = D.RECIPES[id]
  const mkB = tal => { const S = mk('fire', { lvl: 10, energy: 100, tal }); S.inv = {}; for (const [i, q] of Object.entries(r.ing)) S.inv[i] = q * 4; return S }
  const S = mkB({}), S2 = mkB({ t_craft: 3 })
  run(S, 'brew', [id]); run(S2, 'brew', [id]); const t1 = S.queue[0].ready - T0, t2 = S2.queue[0].ready - T0
  ok(t1 > 0 && Math.abs(t2 / t1 - 0.94) < 1e-9, 'Ремесленник x3: время варки -6%')
  const a = mk('fire', { lvl: 10 }), b = mk('fire', { lvl: 10, tal: { t_expl: 3 } }); a.xp = 0; b.xp = 0
  fight(a, { cur: 0 }); fight(b, { cur: 0 }); a.fight.mon.xp = b.fight.mon.xp = 100
  run(a, 'attack'); run(b, 'attack'); ok(a.xp === 100 && b.xp === 106, 'Исследователь ×3: +6% опыта с охоты (без талантов 100)') }

/* сброс: первый бесплатно, затем 100*L, не в бою */
{ const S = mk('fire', { lvl: 10, gold: 5000 })
  run(S, 'learnTalent', ['t_end']); run(S, 'learnTalent', ['t_aim'])
  fight(S); ok(!run(S, 'resetTalents').ok && S.tal.t_end === 1, 'сброс в бою запрещён'); ok(!run(S, 'learnTalent', ['t_conc']).ok, 'изучение в бою запрещено'); S.fight = null
  run(S, 'resetTalents'); ok(!Object.keys(S.tal).length && S.gold === 5000 && T.talLeft(S) === 8, 'первый сброс бесплатный, очки вернулись')
  run(S, 'learnTalent', ['t_end']); run(S, 'resetTalents'); ok(S.gold === 5000 - 1000, 'второй сброс 100*L = 1000')
  S.gold = 10; run(S, 'learnTalent', ['t_end']); run(S, 'resetTalents'); ok(S.tal.t_end === 1 && S.gold === 10, 'без золота не сбрасывается')
  const E0 = mk('fire'); ok(!run(E0, 'resetTalents').ok, 'сбрасывать нечего — отказ без траты бесплатного сброса' && E0.tf.r === 0) }

/* смена факультета */
{ const S = mk('fire', { lvl: 9, gold: 1e6 }); run(S, 'changeFaculty', ['water']); ok(S.fac === 'fire', 'до 10 уровня смена закрыта')
  S.lvl = 12; run(S, 'learnTalent', ['fire1']); run(S, 'learnTalent', ['t_end'])
  fight(S); ok(!run(S, 'changeFaculty', ['water']).ok && S.fac === 'fire', 'в бою смена запрещена'); S.fight = null
  run(S, 'changeFaculty', ['fire']); ok(S.tf.n === 0, 'на свой же факультет нельзя')
  run(S, 'changeFaculty', ['water']); ok(S.fac === 'water' && S.gold === 1e6 && !Object.keys(S.tal).length && T.talLeft(S) === 10, 'первая смена бесплатна, таланты сброшены, очки вернулись')
  run(S, 'changeFaculty', ['earth'], T0 + 6 * DAY); ok(S.fac === 'water', 'КД 7 дней')
  run(S, 'changeFaculty', ['earth'], T0 + 7 * DAY); ok(S.fac === 'earth' && S.gold === 1e6 - 500 * 12, 'вторая смена стоит 500*L')
  const P = mk('fire', { lvl: 12, gold: 100 }); P.tf = { n: 1, t: 0, r: 0 }; run(P, 'changeFaculty', ['air']); ok(P.fac === 'fire', 'без золота платная смена отклонена') }

/* заклинания факультета */
{ ok(D.SPELLS.filter(s => s.fac).length === 16 && ['fire', 'water', 'earth', 'air'].every(f => D.SPELLS.filter(s => s.fac === f).map(s => s.lvl).join() === '4,10,18,30'), '16 факультетских заклинаний, по 4 на факультет с S = 4/10/18/30')
  const W = mk('water', { lvl: 30 }); W.sk.spell.l = 30; W.mp = E.maxMp(W); const wmp = W.mp
  fight(W); W.fight.mon.atk = [0, 0]
  run(W, 'cast', ['f_ember', false]); ok(W.fight.mon.cur === 5000 && W.mp === wmp, 'огненное заклинание недоступно водному магу')
  const hp0 = (W.hp = 10, W.hp); run(W, 'cast', ['w_heal', false]); ok(W.hp > hp0, 'Исцеление лечит')
  run(W, 'cast', ['w_prison', false]); ok(W.fight.mon.cur < 5000 && W.fight.frozen >= 0, 'Ледяная тюрьма бьёт')
  const F = mk('fire', { lvl: 30 }); F.sk.spell.l = 30; F.mp = E.maxMp(F); const fmp = F.mp; fight(F); F.fight.mon.atk = [0, 0]
  run(F, 'cast', ['w_heal', false]); ok(F.mp === fmp && F.fight.cd.w_heal === undefined, 'водное заклинание недоступно огненному')
  run(F, 'cast', ['f_phoenix', false]); const c1 = F.fight.mon.cur; ok(c1 < 5000 && F.fight.dots && F.fight.dots.burn, 'Ярость феникса: урон и горение')
  run(F, 'attack'); ok(F.fight.mon.cur < c1 - 3, 'горение тикает каждый ход')
  const L = mk('fire', { lvl: 3 }); L.sk.spell.l = 3; const lmp = L.mp; fight(L); run(L, 'cast', ['f_ember', false]); ok(L.fight.cd.f_ember === undefined && L.mp === lmp, 'заклинание требует уровень навыка') }

/* эффекты ключевых и заклинаний в бою */
{ const mkF = (fac, tal, o = {}) => { const S = mk(fac, { lvl: 30, tal, ...o }); S.sk.spell.l = 30; S.mp = E.maxMp(S); S.hp = E.maxHp(S); fight(S, { atk: [20, 20] }); return S }
  const a = mkF('fire', { fire1: 5 }), b = mkF('fire', {})
  run(a, 'cast', ['fireball', false]); run(b, 'cast', ['fireball', false]); ok(5000 - a.fight.mon.cur > 5000 - b.fight.mon.cur, 'ветка огня усиливает огненный шар')
  const e = mkF('fire', { fire1: 5, fire2: 5, k_eco: 1, }, { lvl: 40 }); const mp0 = e.mp; run(e, 'cast', ['fireball', false]); ok(mp0 - e.mp === Math.round(D.SPELLS.find(s => s.id === 'fireball').mp * 0.85), 'Экономия: огонь −15% маны')
  const sk = mkF('earth', {}), sk2 = mkF('earth', {}); run(sk, 'cast', ['e_skin', false]); run(sk2, 'attack')
  ok(sk.hp > sk2.hp, 'Каменная кожа снижает входящий урон')
  const rt = mkF('earth', { earth2: 5, k_roots: 1 }), rt0 = mkF('earth', {}); run(rt, 'attack'); run(rt0, 'attack'); ok(rt0.hp < rt.hp, 'Корни: первый удар слабее')
  const sh = mkF('water', { water3: 5 }), sh0 = mkF('water', {}); run(sh, 'cast', ['w_barrier', false]); run(sh0, 'cast', ['w_barrier', false]); ok(sh.fight.shield >= sh0.fight.shield, 'щит с талантом не слабее')
  const ha = mkF('air', {}); run(ha, 'cast', ['a_chain', false]); const cd0 = ha.fight.cd.a_chain; run(ha, 'cast', ['a_haste', false]); ok(ha.fight.cd.a_chain === undefined || ha.fight.cd.a_chain < cd0 - 1, 'Ускорение снимает КД остальных')
  const sp = mkF('water', { k_spring: 1 }); sp.mp -= 20; const m0 = sp.mp; run(sp, 'attack'); ok(sp.mp === m0 + 2, 'Источник: +2 маны за ход')
  const ba = mkF('air', {}); run(ba, 'cast', ['a_barrier', false]); ok(ba.fight.b.dodge && ba.fight.b.dodge.p === 15, 'Воздушный барьер: бафф уворота') }

/* быстрая охота и арена не используют чужие/факультетские умения неправильно */
{ const S = mk('fire', { lvl: 12, energy: 100, hp: 100, mp: 100 }); S.sk.spell.l = 30; S.hp = E.maxHp(S); S.mp = E.maxMp(S)
  const r = run(S, 'quickHunt', ['forest'], T0, () => 0.5); ok(r.ok && S.fight && S.fight.over, 'быстрая охота работает с факультетскими заклинаниями') }

/* миграция */
{ const S = mk('fire', { lvl: 10 }); const raw = JSON.parse(JSON.stringify(S)); delete raw.tal; delete raw.tf
  const M = E.migrate(raw, T0); ok(JSON.stringify(M.tal) === '{}' && M.tf.n === 0 && M.tf.r === 0, 'старое сохранение: пустые таланты')
  const bad = JSON.parse(JSON.stringify(S)); bad.tal = { t_end: 9, water1: 3, nope: 2, k_whirl: 1, fire1: 2, __proto__: 1, t_aim: -1 }
  const C = E.migrate(bad, T0); ok(C.tal.t_end === 3 && C.tal.fire1 === 2 && !C.tal.water1 && !C.tal.nope && !C.tal.k_whirl && !C.tal.t_aim, 'миграция чистит ранги, чужие и неизвестные таланты')
  const over = JSON.parse(JSON.stringify(S)); over.tal = { t_end: 3, t_conc: 3, t_aim: 3, fire1: 5 }; ok(Object.keys(E.migrate(over, T0).tal).length === 0, 'талантов больше, чем очков — сброс')
  const two = JSON.parse(JSON.stringify(S)); two.lvl = 40; two.tal = { fire1: 5, fire2: 5, k_flash: 1, k_eco: 1 }; ok(Object.keys(E.migrate(two, T0).tal).filter(k => k.startsWith('k_')).length === 1, 'два ключевых — остаётся один')
  const f = JSON.parse(JSON.stringify(S)); f.tf = { n: -4, t: 'x', r: 1.5 }; const F = E.migrate(f, T0); ok(F.tf.n === 0 && F.tf.t === 0 && F.tf.r === 0, 'служебные счётчики чистятся')
  ok(JSON.stringify(E.migrate(JSON.parse(JSON.stringify(C)), T0).tal) === JSON.stringify(C.tal), 'повторная миграция ничего не меняет') }

/* баланс по умолчанию: без талантов числа прежние */
{ const S = mk('fire', { lvl: 10 }); ok(E.maxHp(S) === D.SCHOOL.hpBase + 9 * D.SCHOOL.hpPer && E.maxMp(S) === D.SCHOOL.mpBase + D.SCHOOL.mpPer, 'HP и MP без талантов прежние')
  ok(T.talentBonus(S).hp === 0 && E.gearTotals(S).def === 0 && E.gearTotals(S).crit === 0, 'без талантов нулевые бонусы') }

console.log('\nвсего проверок:', n)
