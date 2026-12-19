// Тест настроек баланса (tuning) и каталога админки. Запуск: node server/test/tuning.test.mjs
import { spawn } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import * as E from '../../src/engine/engine.js'
import { STEPS } from '../../src/guide.js'
import * as D from '../../src/data.js'
import * as T from '../../src/tuning.js'

const PORT = 4299, BOT = '123:fake', TOK = 'test-admin-token', DB = '/tmp/t.sqlite', U = 'http://127.0.0.1:' + PORT
for (const f of [DB, DB + '-wal', DB + '-shm']) fs.rmSync(f, { force: true })
const sleep = ms => new Promise(r => setTimeout(r, ms))
let srv
const start = async () => { srv = spawn('node', ['server/server.js'], { env: { ...process.env, MAGIC_PORT: PORT, DB_PATH: DB, TG_BOT_TOKEN: BOT, MAGIC_ADMIN_TOKEN: TOK }, stdio: 'ignore' }); for (let i = 0; i < 60; i++) { try { if ((await fetch(U + '/api/health')).ok) return } catch {} await sleep(100) } throw new Error('сервер не поднялся') }
const stop = async () => { srv.kill('SIGTERM'); await new Promise(r => srv.once('exit', r)) }
const init = (id, name) => {
  const p = new URLSearchParams({ user: JSON.stringify({ id, first_name: name }), auth_date: String(Math.floor(Date.now() / 1000)) })
  const str = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n')
  p.set('hash', crypto.createHmac('sha256', crypto.createHmac('sha256', 'WebAppData').update(BOT).digest()).update(str).digest('hex'))
  return p.toString()
}
const game = async (id, method, path, body) => { await sleep(90); const r = await fetch(U + path, { method, headers: { authorization: 'tma ' + init(id, 'P' + id), 'content-type': 'application/json' }, body: body && JSON.stringify(body) }); return { status: r.status, ...(await r.json()) } }
const adm = async (method, path, body) => { const r = await fetch(U + '/admin' + path, { method, headers: { 'x-admin-token': TOK, 'x-admin-actor': 'tester', 'content-type': 'application/json' }, body: body && JSON.stringify(body) }); return { status: r.status, ...(await r.json().catch(() => ({}))) } }
const set = (path, value) => adm('POST', '/tuning/set', { path, value })
let n = 0; const ok = (c, m) => { assert.ok(c, m); console.log('ok', ++n, m) }
try {
  /* ---- модуль без сервера: снимок значений, сброс, защита ---- */
  const snap = () => JSON.stringify([D.ZONES, D.BOSSES, D.EQUIP, D.SPELLS, D.HERBS, D.MATS, D.RECIPES, D.GEAR_DROPS, D.GEM_SHOP, D.CLICKER_SHOP, D.ARENA_SHOP, D.SCHOOL, D.SK, D.FAC, D.LESSONS, D.LESSON_CD, D.REGEN, D.DAY_LIM, STEPS.map(s => s.reward)])
  const all = T.buildCatalog({}).entities.flatMap(e => e.fields)
  const before = snap()
  ok(all.length > 400 && all.every(f => f.cur === f.def && !f.changed), 'каталог: параметров ' + all.length + ', без правок всё по умолчанию')
  const big = {}; for (const f of all) big[f.path] = f.t === 'int' ? Math.min(f.max, f.def + 1) : f.t === 'pct' ? Math.min(100, f.def + 1) : Math.min(f.max, f.def + 1)
  { const list = Object.entries(big).filter(([p]) => !/atk|gold\.|gems\.|\.min$|\.max$/.test(p)).map(([path, value]) => ({ path, value })); let m = {}
    for (let i = 0; i < list.length; i += 150) m = T.checkChanges(m, list.slice(i, i + 150)); T.applyTuning(m) }
  ok(snap() !== before, 'массовая правка меняет данные')
  T.resetTuning(); ok(snap() === before, 'resetTuning возвращает данные в точности')
  T.applyTuning({ 'monsters.wolf.hp': 99, 'items.moon.base': 7 }); ok(D.ZONES.forest.mons[0].hp === 99 && D.ITEMS.moon.base === 7 && D.HERBS.moon.base === 7, 'applyTuning: монстр и общий объект предметов')
  T.applyTuning({ 'items.moon.base': 7 }); ok(D.ZONES.forest.mons[0].hp === 24, 'параметр, убранный из карты, вернулся к умолчанию')
  T.applyTuning({ 'monsters.wolf.loot.hide.chance': 12.5 }); ok(D.ZONES.forest.mons[0].loot[0][1] === 0.125, 'шанс хранится долей в коде')
  T.applyTuning({ '__proto__.x': 1, 'monsters.wolf.__proto__': 1, 'constructor': 2 }); ok(({}).x === undefined && Object.keys(T.currentTuning()).length === 0, 'прототип не затронут')
  T.resetTuning(); ok(snap() === before, 'после сброса данные идентичны исходным')

  /* ---- школа: пустой tuning = прежнее поведение (снимок действий на фиксированном rng), правки меняют расчёты ---- */
  const golden = () => execFileSync('node', ['server/test/golden-school.mjs'], { maxBuffer: 1e8 }).toString()
  const sha = x => crypto.createHash('sha256').update(x).digest('hex')
  const g0 = golden(); ok(sha(g0) === 'f32017296cb861974e7c95aae108eed567d7a0ea997b995b802107770363fc81', 'школа: при пустом tuning результаты действий совпадают с эталоном до выноса настроек')
  { const sc = T.buildCatalog({}, 'school'), ids = sc.entities.map(e => e.kind + ':' + e.id)
    ok(['lesson:lec', 'lesson:prac', 'lesson:exam', 'rules:exam_rules', 'skill:spell', 'skill:potion', 'skill:herb', 'rules:hero', 'rules:maxima', 'rules:start', 'rules:regen', 'faculty:fire', 'faculty:water', 'faculty:earth', 'faculty:air', 'rules:daily', 'rules:orders', 'step:lesson'].every(x => ids.includes(x)), 'школа: каталог содержит занятия, навыки, прогрессию, регенерацию, факультеты, бонусы, задания')
    ok(sc.entities.flatMap(e => e.fields).every(f => f.cur === f.def && !f.changed), 'школа: без правок все значения по умолчанию')
    const dv = p => sc.entities.flatMap(e => e.fields).find(f => f.path === p).def
    ok(dv('school.lesson.prac.cd') === 4 && dv('school.lesson.exam.cd') === 48 && dv('school.regen.en') === 20 && dv('school.regen.hp') === 8 && dv('school.exam.base') === 50 && dv('school.exam.max') === 90 && dv('school.fac.air.regen') === 25 && dv('school.fac.fire.xp') === 10 && dv('school.skill.spell.need') === 40 && dv('school.hero.xpPer') === 100, 'школа: значения по умолчанию в единицах API (часы, секунды, проценты)') }
  for (const [p, v, m] of [['school.lesson.prac.en', -1, 'отрицательная энергия'], ['school.lesson.prac.en', 1.5, 'дробная энергия'], ['school.regen.en', 0, 'интервал 0'], ['school.fac.air.regen', 95, 'ускорение 95%'], ['school.exam.max', 101, 'шанс > 100%'], ['school.hero.xpPer', 0, 'опыт 0'], ['school.hero.__proto__', 1, 'прото'], ['school.nope', 1, 'неизвестный']])
    { let bad = false; try { T.checkChanges({}, [{ path: p, value: v }]) } catch (e) { bad = e instanceof T.TuningError } ok(bad, 'школа: отклонено — ' + m) }
  { let bad = false; try { T.checkChanges({}, [{ path: 'school.ord.expMin', value: 20 }]) } catch (e) { bad = e instanceof T.TuningError } ok(bad, 'школа: срок заказа «от» не больше «до»') }
  { const T1 = Date.UTC(2026, 11, 20, 12), run = (S, name, args = [], t = T1, rng = () => 0.5) => E.act(S, { lots: [] }, name, args, { now: t, rng, me: 1, players: () => null, touch() {}, mail() {} })
    const mk = (o = {}) => Object.assign(E.newState('Т', 'fire', T1), { gold: 1e5, energy: 100, ...o })
    T.applyTuning({ 'school.lesson.prac.en': 20, 'school.lesson.prac.gold': 99, 'school.lesson.prac.xp': 40, 'school.lesson.prac.cd': 1 })
    { const S = mk(); run(S, 'lesson', ['spell', 'prac']); ok(S.energy === 80 && S.gold === 1e5 - 99 + 30 && S.sk.spell.l === 2 && S.sk.spell.xp === 4, 'занятие: энергия 20, золото 99, опыт 40 (+10% огня = 44, уровень 2)')
      ok(S.lcd.spell_prac === T1 + 36e5, 'перезарядка практики 1 ч'); const n0 = S.stats.lessons; run(S, 'lesson', ['spell', 'prac'], T1 + 36e5 - 1); ok(S.stats.lessons === n0, 'до конца перезарядки нельзя'); run(S, 'lesson', ['spell', 'prac'], T1 + 36e5); ok(S.stats.lessons === n0 + 1, 'после перезарядки можно') }
    T.applyTuning({ 'school.exam.base': 100, 'school.exam.max': 100, 'school.exam.fail': 77, 'school.skill.spell.need': 10, 'school.hero.xpPer': 10, 'school.hero.lvlGems': 7 })
    { const S = mk({ fac: 'water' }); run(S, 'lesson', ['spell', 'exam'], T1, () => 0.999); ok(S.sk.spell.l >= 1 && S.lvl >= 1, 'экзамен со 100% шансом сдан')
      const S2 = mk(); S2.gems = 0; S2.xp = 9; run(S2, 'lesson', ['spell', 'lec']); ok(S2.lvl >= 2 && S2.gems === 7 * (S2.lvl - 1), 'уровень героя: порог 10 опыта за уровень, 7 алмазов за уровень'); ok(D.xpNeed(3) === 30, 'формула опыта до уровня: 3*10') }
    T.applyTuning({ 'school.max.enBase': 200, 'school.max.enPer': 10, 'school.max.hpBase': 70, 'school.max.mpPer': 6, 'school.regen.en': 10, 'school.fac.air.regen': 50, 'school.hero.titleStep': 1 })
    { const S = mk({ lvl: 3 }); ok(E.maxEn(S) === 220 && E.maxHp(S) === 90 && E.maxMp(S) === 20 + 6 * S.sk.spell.l, 'максимумы по уровню из настроек'); S.fac = 'air'; ok(E.regenMs(S) === 5000, 'регенерация: 10 с, воздух −50% = 5 с'); ok(E.title(S) === D.TITLES[2], 'титул каждый уровень') }
    T.applyTuning({ 'school.start.gold': 5, 'school.start.gems': 6, 'school.start.energy': 7, 'school.start.plots': 3, 'school.start.moon': 0, 'school.daily.gold': 1, 'school.daily.streak': 2, 'school.daily.gems': 9, 'school.guide.lesson.gold': 500 })
    { const S = {}; run(S, 'reset'); run(S, 'create', ['Нов', 'earth']); ok(S.gold >= 5 && S.gems === 6 && S.plots.length === 3 && !S.inv.moon && S.inv.dew === 2, 'новый герой: стартовые значения из настроек')
      const g = S.gold; run(S, 'daily'); ok(S.gold === g + 1 + 2 && S.gems === 6 + 9 + 2, 'ежедневный бонус (+2 алмаза за задание) из настроек'); const g2 = S.gold; S.energy = 100; run(S, 'lesson', ['spell', 'lec']); ok(S.gold >= g2 + 500, 'награда задания путеводителя из настроек') }
    T.applyTuning({ 'school.fac.earth.grow': 50 }); { const S = mk({ fac: 'earth', gold: 1e4 }); run(S, 'plant', [0, 'moon']); ok(Math.abs(S.plots[0].t - D.HERBS.moon.grow * 1000 * Math.pow(0.97, 1) * 0.5) < 1, 'земля: трава растёт на 50% быстрее') }
    T.resetTuning(); ok(sha(golden()) === sha(g0) && snap() === before, 'школа: после сброса всё снова как раньше')
    { const R = T.applyTuning({ 'school.lesson.prac.cd': 0.5 }); ok(D.LESSON_CD.prac === 18e5 && R['school.lesson.prac.cd'] === 0.5, 'часы переводятся в мс'); T.resetTuning(); ok(D.LESSON_CD.prac === 4 * 36e5, 'сброс часов точный') } }
  /* ---- сервер ---- */
  await start()
  let a = 2001, r
  await game(a, 'GET', '/api/state'); await game(a, 'POST', '/api/act', { name: 'create', args: ['Тест', 'fire'] })
  r = await game(a, 'GET', '/api/state'); ok(r.tuning && r.tuning.v === '' && Object.keys(r.tuning.set).length === 0, 'state.tuning пуст по умолчанию')
  r = await adm('GET', '/catalog'); ok(r.entities.length > 100 && r.changed === 0 && r.entities.every(e => !e.changed), 'GET /catalog: сущностей ' + r.entities.length)
  r = await adm('GET', '/catalog?cat=monsters'); ok(r.entities.every(e => e.cat === 'monsters') && r.entities.some(e => e.id === 'wolf' && e.drops.length === 2), 'фильтр по разделу')
  r = await adm('GET', '/catalog?cat=items'); const hide = r.entities.find(e => e.id === 'hide')
  ok(hide.sources.some(s => s.id === 'wolf' && s.chance.def === 70) && hide.sources.some(s => s.src === 'boss'), 'источники дропа предмета (монстры и боссы)')
  ok((await adm('GET', '/catalog?cat=bad')).status === 400, 'неизвестный раздел отклонён')
  // валидация
  for (const [p, v, m] of [['nope.x', 1, 'неизвестный путь'], ['__proto__', 1, '__proto__'], ['monsters.wolf.__proto__', 1, 'прото в пути'], ['constructor.prototype.x', 1, 'constructor'], ['monsters.wolf.hp', -5, 'отрицательное'], ['monsters.wolf.hp', 0, 'ноль HP'], ['monsters.wolf.hp', 1.5, 'дробное целое'], ['monsters.wolf.hp', '50', 'строка'], ['monsters.wolf.hp', NaN, 'NaN'], ['monsters.wolf.loot.hide.chance', 101, 'шанс > 100'], ['monsters.wolf.loot.hide.chance', -1, 'шанс < 0'], ['monsters.wolf.atk.0', 99, 'мин. урон больше макс.'], ['monsters.wolf.loot.hide.max', 0, 'кол-во 0']])
    ok((await set(p, v)).status === 400, 'отклонено: ' + m)
  ok(({}).x === undefined && (await adm('GET', '/tuning')).count === 0, 'после отказов настроек нет')
  // установка
  r = await set('monsters.wolf.hp', 1); ok(r.ok && r.v, 'monsters.wolf.hp = 1')
  r = await adm('GET', '/tuning'); ok(r.set['monsters.wolf.hp'] === 1 && r.count === 1, 'GET /tuning')
  r = await adm('GET', '/catalog?cat=monsters'); const wolf = r.entities.find(e => e.id === 'wolf'); const hp = wolf.fields.find(f => f.path === 'monsters.wolf.hp')
  ok(hp.cur === 1 && hp.def === 24 && hp.changed && wolf.changed, 'каталог: текущее 1, по умолчанию 24, помечено изменённым')
  r = await game(a, 'GET', '/api/state'); ok(r.tuning.set['monsters.wolf.hp'] === 1 && r.tuning.v, 'state.tuning содержит только переопределённое')
  r = await adm('POST', '/tuning/set', { changes: [{ path: 'monsters.goblin.hp', value: 1 }, { path: 'monsters.wolf.loot.hide.chance', value: 100 }, { path: 'monsters.goblin.loot.wood.chance', value: 100 }, { path: 'monsters.wolf.atk.0', value: 1 }, { path: 'monsters.wolf.atk.1', value: 2 }, { path: 'monsters.goblin.atk.0', value: 1 }, { path: 'monsters.goblin.atk.1', value: 2 }] })
  ok(r.ok && r.count === 8, 'пакетная правка (7 параметров)')
  ok((await adm('POST', '/tuning/set', { changes: [{ path: 'monsters.wolf.hp', value: 5 }, { path: 'monsters.wolf.loot.hide.chance', value: 500 }] })).status === 400 && (await adm('GET', '/tuning')).set['monsters.wolf.hp'] === 1, 'пакет атомарен: при ошибке ничего не применено')
  // эффект на бой и дроп
  await adm('POST', '/player/' + a + '/edit', { op: 'setLevel', value: 5 })
  let won = 0, hide100 = true
  for (let i = 0; i < 4; i++) {
    r = await game(a, 'POST', '/api/act', { name: 'quickHunt', args: ['forest'] })
    const st = (await game(a, 'GET', '/api/state')).state, f = st.fight
    if (f && f.over === 'win') { won++; if (!(f.loot.items.hide > 0 || f.loot.items.wood > 0)) hide100 = false; ok(f.mon.hp <= 1, 'монстр в бою с hp=1 (' + f.mon.n + ')') }
    await adm('POST', '/player/' + a + '/edit', { op: 'setLevel', value: 5 })
    await sleep(100)
  }
  ok(won >= 3 && hide100, 'шанс 100%: дроп при каждой победе (' + won + ' побед)')
  // сброс
  r = await adm('POST', '/tuning/reset', { path: 'monsters.wolf.hp' }); ok(r.ok && r.count === 7, 'сброс параметра')
  ok((await adm('POST', '/tuning/reset', { path: '__proto__' })).status === 400, 'сброс неизвестного отклонён')
  // сохранение между рестартами
  await stop(); await start()
  r = await adm('GET', '/tuning'); ok(r.count === 7 && r.set['monsters.wolf.loot.hide.chance'] === 100, 'настройки сохранились после рестарта')
  r = await game(a, 'GET', '/api/state'); ok(r.tuning.set['monsters.goblin.hp'] === 1, 'и применяются в state после рестарта')
  r = await game(a, 'POST', '/api/act', { name: 'daily', args: [] }); ok(typeof r.tv === 'string' && r.tv, 'ответ действия содержит версию настроек (tv)')
  // выдача
  const give = async (op, id, qty, mail) => adm('POST', '/player/' + a + '/edit', { op, id, qty, mail })
  await adm('POST', '/player/' + a + '/edit', { op: 'setLevel', value: 12 })
  for (const [op, id, what] of [['giveItem', 'moon', 'трава'], ['giveItem', 'wood', 'материал'], ['giveItem', 'heal', 'зелье'], ['giveItem', 's_spark', 'свиток'], ['giveGear', 'staff_oak', 'снаряжение'], ['giveGear', 'amu_archon', 'босс-снаряжение'], ['giveGear', 'ck_ring', 'кликерное'], ['giveGear', 'ring_champ', 'арена']]) {
    const was = (await game(a, 'GET', '/api/state')).state; r = await give(op, id, 3, false); ok(r.ok, 'выдача: ' + what + ' ' + id)
    const now = (await game(a, 'GET', '/api/state')).state
    ok(op === 'giveItem' ? (now.inv[id] || 0) === (was.inv[id] || 0) + 3 : now.gear.filter(g => g.id === id).length === was.gear.filter(g => g.id === id).length + 3, '  количество верно: ' + id)
  }
  r = await give('giveItem', 'moon', 2, true); const st2 = await game(a, 'GET', '/api/state'); ok(r.ok && st2.toasts.some(t => t.includes('Вам выдано') && t.includes('Лунный лист')), 'письмо при выдаче')
  r = await give('giveItem', 'moon', 1, false); const st3 = await game(a, 'GET', '/api/state'); ok(!st3.toasts.some(t => t.includes('Вам выдано')), 'без письма — без уведомления')
  ok((await give('giveItem', 'nope', 1)).status === 400 && (await give('giveGear', 'moon', 1)).status === 400 && (await give('giveItem', 'moon', 0)).status === 400 && (await give('giveGear', 'staff_oak', 999)).status === 400, 'неверные выдачи отклонены')
  // журнал
  r = await adm('GET', '/log?limit=100'); ok(r.log.some(l => l.action === 'tuning:set' && l.target === 'monsters.wolf.hp' && l.detail.includes('"was":24') && l.actor === 'tester') && r.log.some(l => l.action === 'tuning:reset'), 'журнал: правки баланса с прежним и новым значением')
  // школа через админ-API
  r = await adm('GET', '/catalog?cat=school'); ok(r.entities.every(e => e.cat === 'school') && r.entities.length > 30 && r.entities.every(e => !e.changed), 'GET /catalog?cat=school')
  r = await adm('POST', '/tuning/set', { changes: [{ path: 'school.lesson.lec.en', value: 9 }, { path: 'school.lesson.lec.gold', value: 4 }, { path: 'school.regen.en', value: 12.5 }] }); ok(r.ok, 'школа: правка занятий и регенерации')
  ok((await adm('POST', '/tuning/set', { changes: [{ path: 'school.lesson.lec.en', value: -3 }] })).status === 400 && (await adm('POST', '/tuning/set', { changes: [{ path: 'school.regen.en', value: 0.001 }] })).status === 400, 'школа: неверные значения отклонены')
  r = await game(a, 'GET', '/api/state'); ok(r.tuning.set['school.lesson.lec.en'] === 9 && r.tuning.set['school.regen.en'] === 12.5, 'школа: значения в state.tuning')
  { await game(a, 'POST', '/api/act', { name: 'lesson', args: ['herb', 'lec'] }); const e0 = (await game(a, 'GET', '/api/state')).state, g0 = e0.gold
    r = await game(a, 'POST', '/api/act', { name: 'lesson', args: ['herb', 'lec'] }); const e1 = (await game(a, 'GET', '/api/state')).state
    ok(e0.gold - e1.gold === 4 && e0.energy - e1.energy >= 8 && e0.energy - e1.energy <= 9, 'школа: сервер списал 9 энергии и 4 золота за лекцию') }
  r = await adm('GET', '/log?limit=100'); ok(r.log.some(l => l.action === 'tuning:set' && l.target === 'school.regen.en'), 'школа: правка в журнале')
  // полный сброс
  r = await adm('POST', '/tuning/reset', { all: true }); ok(r.ok && r.count === 0, 'сброс всего')
  r = await game(a, 'GET', '/api/state'); ok(r.tuning.v === '' && Object.keys(r.tuning.set).length === 0, 'state.tuning снова пуст')
  r = await adm('GET', '/catalog?cat=monsters'); ok(r.changed === 0 && r.entities.every(e => !e.changed), 'каталог без изменений после сброса')
  ok((await fetch(U + '/admin/tuning', { headers: { 'x-admin-token': 'bad' } })).status === 403, 'без токена 403')
  console.log('\nВсе проверки пройдены: ' + n)
} catch (e) { console.error('ПРОВАЛ после', n, 'проверок:', e.message); process.exitCode = 1 }
finally { srv && srv.kill('SIGTERM') }
