// Тест настроек баланса (tuning) и каталога админки. Запуск: node server/test/tuning.test.mjs
import { spawn } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import assert from 'node:assert/strict'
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
  const snap = () => JSON.stringify([D.ZONES, D.BOSSES, D.EQUIP, D.SPELLS, D.HERBS, D.MATS, D.RECIPES, D.GEAR_DROPS, D.GEM_SHOP, D.CLICKER_SHOP, D.ARENA_SHOP])
  const before = snap()
  const all = T.buildCatalog({}).entities.flatMap(e => e.fields)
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
  // полный сброс
  r = await adm('POST', '/tuning/reset', { all: true }); ok(r.ok && r.count === 0, 'сброс всего')
  r = await game(a, 'GET', '/api/state'); ok(r.tuning.v === '' && Object.keys(r.tuning.set).length === 0, 'state.tuning снова пуст')
  r = await adm('GET', '/catalog?cat=monsters'); ok(r.changed === 0 && r.entities.every(e => !e.changed), 'каталог без изменений после сброса')
  ok((await fetch(U + '/admin/tuning', { headers: { 'x-admin-token': 'bad' } })).status === 403, 'без токена 403')
  console.log('\nВсе проверки пройдены: ' + n)
} catch (e) { console.error('ПРОВАЛ после', n, 'проверок:', e.message); process.exitCode = 1 }
finally { srv && srv.kill('SIGTERM') }
