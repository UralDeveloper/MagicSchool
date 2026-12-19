// Тест админ-эндпойнтов и расписания релизов. Запуск: node server/test/admin.test.mjs
import { spawn } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const PORT = 4299, BOT = '123:fake', TOK = 'test-admin-token', DB = '/tmp/t.sqlite', U = 'http://127.0.0.1:' + PORT
for (const f of [DB, DB + '-wal', DB + '-shm']) fs.rmSync(f, { force: true })
const srv = spawn('node', ['server/server.js'], { env: { ...process.env, MAGIC_PORT: PORT, DB_PATH: DB, TG_BOT_TOKEN: BOT, MAGIC_ADMIN_TOKEN: TOK }, stdio: 'ignore' })
const sleep = ms => new Promise(r => setTimeout(r, ms))
const init = (id, name) => {
  const p = new URLSearchParams({ user: JSON.stringify({ id, first_name: name }), auth_date: String(Math.floor(Date.now() / 1000)) })
  const str = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n')
  p.set('hash', crypto.createHmac('sha256', crypto.createHmac('sha256', 'WebAppData').update(BOT).digest()).update(str).digest('hex'))
  return p.toString()
}
const game = async (id, method, path, body) => { const r = await fetch(U + path, { method, headers: { authorization: 'tma ' + init(id, 'P' + id), 'content-type': 'application/json' }, body: body && JSON.stringify(body) }); return { status: r.status, ...(await r.json()) } }
let n = 0; await sleep(0)
const adm = async (method, path, body, tok = TOK) => { const r = await fetch(U + '/admin' + path, { method, headers: { 'x-admin-token': tok, 'x-admin-actor': 'tester', 'content-type': 'application/json' }, body: body && JSON.stringify(body) }); return { status: r.status, ...(await r.json().catch(() => ({}))) } }
const ok = (c, m) => { assert.ok(c, m); console.log('ok', ++n, m) }
const wait = async () => { for (let i = 0; i < 50; i++) { try { if ((await fetch(U + '/api/health')).ok) return } catch {} await sleep(100) } throw new Error('сервер не поднялся') }
try {
  await wait()
  // доступ
  ok((await fetch(U + '/admin/stats')).status === 403, 'без токена 403')
  ok((await adm('GET', '/stats', null, 'wrong')).status === 403, 'неверный токен 403')
  ok((await fetch(U + '/admin/stats', { headers: { 'x-admin-token': TOK, 'x-forwarded-for': '1.2.3.4' } })).status === 404, 'через прокси (X-Forwarded-For) закрыто')
  ok((await fetch(U + '/magic/admin/stats', { headers: { 'x-admin-token': TOK } })).status === 401, '/magic/admin недоступен')
  // игроки
  const a = 1001, b = 1002
  await game(a, 'GET', '/api/state'); await game(b, 'GET', '/api/state')
  let r = await game(a, 'POST', '/api/act', { name: 'create', args: ['Альфа', 'fire'] }); ok(r.ok && r.features, 'создан герой, features в ответе')
  await sleep(100); await game(b, 'POST', '/api/act', { name: 'create', args: ['Бета', 'water'] })
  r = await adm('GET', '/stats'); ok(r.total === 2 && r.online === 2 && r.fresh === 2 && r.gold > 0 && typeof r.version === 'string', 'статистика: ' + JSON.stringify({ t: r.total, o: r.online, v: r.version }))
  r = await adm('GET', '/players?q=Аль'); ok(r.total === 1 && r.players[0].id === a, 'поиск по имени')
  r = await adm('GET', '/players?q=' + b); ok(r.players.length === 1 && r.players[0].id === b, 'поиск по id')
  r = await adm('GET', '/player/' + a); ok(r.save && r.save.name === 'Альфа', 'карточка игрока с сейвом')
  // правка
  r = await adm('POST', '/player/' + a + '/edit', { op: 'setGold', value: 5555 }); ok(r.ok, 'setGold')
  r = await game(a, 'GET', '/api/state'); ok(r.state.gold === 5555, 'кеш игрока обновлён (золото в /api/state)')
  r = await adm('GET', '/player/' + a); ok(r.info.gold === 5555, 'и в БД')
  await adm('POST', '/player/' + a + '/edit', { op: 'setGems', value: 77 }); await adm('POST', '/player/' + a + '/edit', { op: 'setLevel', value: 9 })
  r = await game(a, 'GET', '/api/state'); ok(r.state.gems === 77 && r.state.lvl === 9, 'алмазы и уровень')
  ok((await adm('POST', '/player/' + a + '/edit', { op: 'setGold', value: -5 })).status === 400, 'отрицательное золото отклонено')
  ok((await adm('POST', '/player/' + a + '/edit', { op: 'setGold', value: 'x' })).status === 400, 'нечисловое золото отклонено')
  ok((await adm('POST', '/player/' + a + '/edit', { op: 'giveItem', id: '__proto__', qty: 1 })).status === 400, 'неизвестный предмет отклонён')
  ok((await adm('POST', '/player/' + a + '/edit', { op: 'hack', value: 1 })).status === 400, 'неизвестная операция отклонена')
  ok((await adm('POST', '/player/' + a + '/edit', { op: 'giveItem', id: 'moon', qty: 5 })).ok, 'giveItem')
  r = await game(a, 'GET', '/api/state'); ok(r.state.inv.moon >= 7, 'предмет выдан')
  const gid = Object.keys((await adm('GET', '/catalog')).gear)[0]
  ok((await adm('POST', '/player/' + a + '/edit', { op: 'giveGear', id: gid })).ok, 'giveGear')
  r = await game(a, 'GET', '/api/state'); ok(r.state.gear.some(g => g.id === gid), 'снаряжение выдано')
  // рассылка
  ok((await adm('POST', '/mail', { to: a, text: 'Привет, <b>тест</b>' })).sent === 1, 'письмо одному')
  r = await game(a, 'GET', '/api/state'); ok(r.toasts.some(t => t.includes('Привет')) && !r.toasts.join('').includes('<'), 'письмо дошло, без тегов')
  r = await adm('POST', '/mail', { to: 'all', text: 'Всем' }); ok(r.sent === 2, 'письмо всем')
  r = await game(b, 'GET', '/api/state'); ok(r.toasts.some(t => t.includes('Всем')), 'получено вторым')
  // бан
  ok((await adm('POST', '/player/' + b + '/ban', { reason: 'тест' })).ok, 'бан')
  r = await game(b, 'GET', '/api/state'); ok(r.status === 403 && r.message.includes('тест'), '/api/state 403 с сообщением')
  r = await game(b, 'POST', '/api/act', { name: 'daily', args: [] }); ok(r.status === 403, '/api/act 403')
  ok((await game(a, 'GET', '/api/state')).status === 200, 'другой игрок не затронут')
  await adm('POST', '/player/' + b + '/unban'); ok((await game(b, 'GET', '/api/state')).status === 200, 'разбан')
  // флаги
  r = await game(a, 'GET', '/api/state')
  ok(Object.values(r.features).every(v => v === true) && Object.keys(r.features).length === 8, 'по умолчанию все 8 функций включены')
  r = await game(a, 'POST', '/api/act', { name: 'click', args: [1] }); ok(r.ok !== false || !String(r.toasts).includes('недоступно'), 'click по умолчанию работает')
  const soon = Date.now() + 2500
  ok((await adm('POST', '/features', { features: { clicker: { enabled: false, releaseAt: soon, announce: true }, arena: { enabled: false }, bosses: { enabled: false }, gemshop: { enabled: false }, gear: { enabled: false } } })).ok, 'флаги заданы')
  r = await game(a, 'GET', '/api/state'); ok(r.features.clicker === false && r.features.clicker_at === soon && r.features.arena === false && r.features.arena_at === undefined && r.features.guide === true, 'state.features: выключено, анонс с датой')
  await sleep(100); r = await game(a, 'POST', '/api/act', { name: 'click', args: [1] }); ok(r.ok === false && r.toasts[0].includes('недоступно') && r.features.clicker === false, 'click отклонён')
  await sleep(100)
  for (const [nm, args] of [['arenaFind', []], ['fightBoss', []], ['buyGem', ['x']], ['gemsToGold', [1]], ['craftGear', [gid]], ['equip', [0]]]) { await sleep(100); r = await game(a, 'POST', '/api/act', { name: nm, args }); ok(r.ok === false && r.toasts[0].includes('недоступно'), nm + ' отклонён') }
  await sleep(100); r = await game(a, 'POST', '/api/act', { name: 'daily', args: [] }); ok(r.ok === true, 'обычные действия работают')
  // предпросмотр
  await adm('POST', '/features', { preview: [a] })
  r = await game(a, 'GET', '/api/state'); ok(Object.values(r.features).every(v => v), 'предпросмотр: админ видит всё')
  r = await game(b, 'GET', '/api/state'); ok(r.features.arena === false, 'остальные не видят')
  await adm('POST', '/features', { preview: [] })
  // включение по дате
  await sleep(2600)
  r = await game(b, 'GET', '/api/state'); ok(r.features.clicker === true && r.features.clicker_at === undefined, 'по наступлении даты функция включилась')
  await sleep(100); r = await game(b, 'POST', '/api/act', { name: 'click', args: [1] }); ok(!String(r.toasts).includes('недоступно'), 'click разрешён после даты')
  ok((await adm('POST', '/features', { features: { nope: { enabled: true } } })).status === 400, 'неизвестный ключ отклонён')
  // мир, журнал
  r = await adm('GET', '/world'); ok(Array.isArray(r.lots) && r.boss.id && Array.isArray(r.arena), 'мир: лоты, арена, босс')
  r = await adm('POST', '/player/' + b + '/edit', { op: 'resetHero' }); ok(r.ok, 'сброс героя')
  r = await game(b, 'GET', '/api/state'); ok(!r.state.name, 'герой сброшен')
  r = await adm('GET', '/log'); ok(r.log.length >= 10 && r.log.every(x => x.actor === 'tester') && r.log.some(x => x.action === 'ban'), 'журнал действий: ' + r.log.length)
  console.log('\nВсе проверки пройдены: ' + n)
} catch (e) { console.error('ПРОВАЛ после', n, 'проверок:', e.message); process.exitCode = 1 }
finally { srv.kill('SIGTERM') }
