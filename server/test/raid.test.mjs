// Тест рейдов на боссов: движок (в памяти) и админ-API (сервер). Запуск: node server/test/raid.test.mjs
import { spawn } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as E from '../../src/engine/engine.js'
import { RAID, RAID_TH, RAID_PERS, RAID_BOSSES, RAID_IDS, raidNext, raidHp, raidMonster, raidTier } from '../../src/raid.js'
import { ACTION_FEATURE, FEATURES } from '../../src/features.js'
import { EQUIP, COS_TITLES } from '../../src/data.js'

let n = 0; const ok = (c, m) => { assert.ok(c, m); console.log('ok', ++n, m) }
const DAY = 864e5, HOUR = 36e5
const P = {}, W = { lots: [] }
const mk = id => { const S = E.newState('Игрок' + id, 'fire', 0); S.lvl = 20; S.energy = 900; S.gems = 100; S.hp = E.maxHp(S); S.mp = E.maxMp(S); P[id] = S; return S }
const ctx = (t, me, over = {}) => ({ now: t, rng: () => 0.5, me, players: id => P[id] || null, touch() {}, raidN: () => 50, ...over })
const run = (id, name, args = [], t = T, over) => E.act(P[id], W, name, args, ctx(t, id, over))
const tick = (t, over) => E.worldTick(W, ctx(t, null, over))
// бой до конца: атаки, пока не закончится
const fightOut = (id, t = T) => { let k = 0; while (P[id].fight && !P[id].fight.over && k++ < 100) { P[id].hp = Math.max(P[id].hp, 1); run(id, 'attack', [], t) } return P[id].fight }

/* расписание и данные */
const T0 = Date.UTC(2026, 11, 22, 12)   // вторник
const nx = raidNext(T0, {}), d0 = new Date(nx.start)
ok(d0.getUTCDay() === 6 && d0.getUTCHours() === 0 && nx.end - nx.start === 48 * HOUR && nx.start > T0, 'расписание: суббота 00:00 UTC на 48 часов')
ok(raidNext(nx.start + HOUR, {}).start === nx.start && raidNext(nx.end + 1, {}).start === nx.start + 7 * DAY, 'идущее окно, затем следующее через неделю')
ok(raidNext(T0, { day: 1, hour: 15, hours: 10 }).start === Date.UTC(2026, 11, 22, 15), 'настраиваемое расписание')
ok(RAID_IDS.length >= 3 && RAID_IDS.every(id => RAID_BOSSES[id].mech.length >= 2 && Object.values(RAID_BOSSES[id].el).some(v => v > 0) && Object.values(RAID_BOSSES[id].el).some(v => v < 0) && EQUIP[RAID_BOSSES[id].gear] && EQUIP[RAID_BOSSES[id].gear].raid), 'рейд-боссы: механики, слабость и сопротивление, эксклюзивное снаряжение')
ok(raidHp(5) === RAID.minHp && raidHp(1000) === 1000 * RAID.perPlayer && raidHp(1000, 2) === 2000 * RAID.perPlayer && raidHp(0, 0.001) >= 1000, 'пул здоровья: минимум, рост по числу игроков, множитель')
ok(raidMonster('rd_titan', 40).hp > raidMonster('rd_titan', 10).hp && raidMonster('rd_titan', 10).hp === RAID.mobHp, 'сила босса растёт с уровнем')
ok(['raidFight', 'raidBuy', 'raidClaim'].every(a => ACTION_FEATURE[a] === 'raid') && FEATURES.raid, 'действия привязаны к функции raid')
ok(raidTier(1, 100) === 'top1' && raidTier(3, 100) === 'top3' && raidTier(10, 100) === 'top10' && raidTier(50, 100) === 'half' && raidTier(51, 100) === 'part' && raidTier(2, 2) === 'top3', 'ярусы по месту')

/* старт по расписанию */
const T = nx.start + 2 * HOUR
for (let i = 1; i <= 14; i++) mk(i)
tick(nx.start - 1000); ok(!W.raid, 'до начала рейда нет')
run(1, 'raidFight', [], nx.start - 1000); ok(!P[1].fight, 'до начала в бой нельзя')
tick(T); const R = W.raid
ok(R && R.boss === RAID_IDS[R.boss ? RAID_IDS.indexOf(R.boss) : 0] && R.start === nx.start && R.end === nx.end && R.hp === 50 * RAID.perPlayer && R.dmg === 0, 'рейд создан по расписанию, пул от числа активных игроков')
const id0 = R.id; tick(T + 5000); ok(W.raid === R && W.raid.id === id0, 'повторный тик не создаёт второй рейд')

/* бой и вклад */
{ const A = P[1]; A.lvl = 9; run(1, 'raidFight'); ok(!A.fight, 'ниже 10 уровня рейд закрыт'); A.lvl = 20
  A.hp = Math.round(E.maxHp(A) * 0.3); run(1, 'raidFight'); ok(!A.fight, 'нужно хотя бы половина здоровья'); A.hp = E.maxHp(A)
  ok(!run(1, 'raidFight', [999999]).ok && !A.fight, 'лишние аргументы (урон от клиента) отклонены')
  const e0 = A.energy; run(1, 'raidFight')
  ok(A.fight && A.fight.raid && A.fight.boss && A.energy === e0 - RAID.energy && R.pl[1].u === 1, 'бой начат: энергия и счётчик попыток')
  ok(!run(1, 'raidFight').ok && !run(1, 'fightBoss').ok, 'второй бой поверх нельзя')
  ok(!run(1, 'flee').ok && !A.fight.over, 'из рейда не сбежать')
  ok(!run(1, 'quickHunt', ['forest']).ok, 'быстрая охота во время рейда недоступна')
  const f = fightOut(1)
  ok(f.over === 'raid' && f.raid.rd <= RAID.rounds && f.raid.d > 0 && f.loot.rd === f.raid.d, 'бой закончился, урон посчитан движком: ' + f.raid.d)
  ok(R.dmg === f.raid.d && R.pl[1].d === f.raid.d && R.v === 1, 'урон записан в общий пул и личный вклад')
  const d1 = R.dmg; run(1, 'attack'); run(1, 'closeFight'); ok(R.dmg === d1 && !A.fight, 'после конца боя урон не добавляется повторно')
  ok(A.hp > 0, 'герой не остаётся с 0 здоровья') }

/* лимит попыток и платные */
{ const A = P[2]; for (let i = 0; i < RAID.perDay; i++) { run(2, 'raidFight'); ok(!!A.fight, 'попытка ' + (i + 1)); fightOut(2); run(2, 'closeFight'); A.hp = E.maxHp(A) }
  run(2, 'raidFight'); ok(!A.fight, 'лимит попыток в сутки')
  const g0 = A.gems; run(2, 'raidBuy'); ok(A.gems === g0 - RAID.extraGems && R.pl[2].x === 1, 'платная попытка за алмазы')
  run(2, 'raidFight'); ok(!!A.fight, 'после покупки в бой можно'); fightOut(2); run(2, 'closeFight'); A.hp = E.maxHp(A)
  for (let i = 1; i < RAID.extraMax; i++) run(2, 'raidBuy'); const g1 = A.gems; run(2, 'raidBuy'); ok(A.gems === g1 && R.pl[2].x === RAID.extraMax, 'платных попыток не больше лимита')
  A.gems = 0; run(3, 'raidBuy'); P[3].gems = 0; const x3 = R.pl[3] ? R.pl[3].x : 0; run(3, 'raidBuy'); ok((R.pl[3] ? R.pl[3].x : 0) === x3, 'без алмазов попытку не купить')
  run(2, 'raidFight', [], T + DAY); ok(!!A.fight && R.pl[2].u === 1 && R.pl[2].x === 0, 'на следующие сутки попытки обновились'); fightOut(2, T + DAY); run(2, 'closeFight', [], T + DAY); A.hp = E.maxHp(A) }

/* конкурентные удары: чередуем ходы нескольких игроков */
{ const ids = [4, 5, 6, 7], before = R.dmg, own = Object.fromEntries(ids.map(i => [i, R.pl[i] ? R.pl[i].d : 0]))
  for (const i of ids) run(i, 'raidFight')
  let live = true, k = 0
  while (live && k++ < 200) { live = false; for (const i of ids) if (P[i].fight && !P[i].fight.over) { run(i, 'attack'); live = true } }
  const sum = ids.reduce((a, i) => a + P[i].fight.raid.d, 0)
  ok(ids.every(i => P[i].fight.over === 'raid' && R.pl[i].d === own[i] + P[i].fight.raid.d) && R.dmg === before + sum, 'одновременные бои: общий пул = сумма вкладов, без потерь и двойного счёта')
  for (const i of ids) run(i, 'closeFight') }

/* бой, начатый до конца рейда, после конца не засчитывается */
{ const A = P[8]; run(8, 'raidFight'); const d = R.dmg, e = R.end
  A.fight.mon.atk = [0, 0]; let k = 0; while (!A.fight.over && k++ < 100) run(8, 'attack', [], e + 5000)
  ok(A.fight.over === 'raid' && R.dmg === d && A.fight.reward.includes('не засчитан'), 'урон после окончания рейда не засчитывается'); run(8, 'closeFight', [], e + 5000) }

/* пороги: забор игроком, без дублей */
{ const rr = () => W.raid; const A = P[9], B = P[10]
  rr().pl[9] = { d: 500, nm: 'Игрок9', dy: 0, u: 0, x: 0, f: 1, cl: [] }; rr().pl[10] = { d: 700, nm: 'Игрок10', dy: 0, u: 0, x: 0, f: 1, cl: [] }
  const hp = rr().hp; rr().dmg = Math.floor(hp * 0.26); rr().v++
  let v = E.viewRaid(W, 9, ctx(T, 9)); ok(v.raid.th[0].hit && !v.raid.th[1].hit && v.raid.due.join() === 'p25', 'порог 25% достигнут, к получению p25')
  const g0 = A.gold, gm0 = A.gems; run(9, 'raidClaim'); ok(A.gold >= g0 + RAID_TH[0].gold && A.gems >= gm0 + RAID_TH[0].gems && A.inv.crystal >= 3 && rr().pl[9].cl.join() === 'p25', 'награда порога выдана')
  const g1 = A.gold, i1 = A.inv.crystal; const r2 = run(9, 'raidClaim'); ok(!r2.ok && A.gold === g1 && A.inv.crystal === i1, 'повторный забор не даёт ничего')
  run(11, 'raidClaim'); ok(!(R.pl[11] && R.pl[11].cl.length), 'не участвовавший ничего не получает')
  rr().dmg = Math.floor(hp * 0.8); v = E.viewRaid(W, 9, ctx(T, 9)); ok(v.raid.due.join() === 'p50,p75', 'теперь доступны 50 и 75%')
  run(9, 'raidClaim'); ok(rr().pl[9].cl.join() === 'p25,p50,p75' && A.inv.star >= 2, 'забраны оба порога сразу')
  rr().dmg = hp + 1000; run(9, 'raidClaim'); ok(rr().pl[9].cl.includes('p100') && A.pets.eggs.length === 1 && A.titles.includes('tr_slayer'), 'убийство босса: бонус всем (яйцо и титул)')
  ok(E.viewRaid(W, 9, ctx(T, 9)).raid.th.every(t => t.hit && t.cl), 'все пороги отмечены полученными') }

/* окончание: ранжирование, письма, личные награды, без дублей */
{ const rr = W.raid
  // участники с разными вкладами: 12 игроков
  for (let i = 1; i <= 14; i++) { rr.pl[i] = rr.pl[i] || { d: 0, nm: 'Игрок' + i, dy: 0, u: 0, x: 0, f: 0, cl: [] }; rr.pl[i].d = i === 13 || i === 14 ? 0 : 1000 * (20 - i); if (!rr.pl[i].cl) rr.pl[i].cl = [] }
  rr.v++
  const v = E.viewRaid(W, 1, ctx(T, 1)); ok(v.raid.top.length === 12 && v.raid.top[0].d === 19000 && v.raid.top[0].n === 'Игрок1' && v.raid.me.rank === 1 && v.raid.top[11].d === 8000, 'топ вкладов: порядок и ваше место')
  ok(E.viewRaid(W, 13, ctx(T, 13)).raid.me.rank === 0, 'без урона места нет')
  const before = {}; for (const i of [1, 2, 3, 4, 11, 12, 13]) before[i] = { gems: P[i].gems, gear: P[i].gear.length, eggs: P[i].pets.eggs.length, inbox: P[i].inbox.length }
  tick(rr.end + 1000)
  ok(rr.fin && W.raid.dd, 'рейд завершён, выдача окончена'); ok(!E.viewRaid(W, 1, ctx(rr.end + 2000, 1)).raid.live, 'после конца рейд не идёт')
  const gearId = RAID_BOSSES[rr.boss].gear, has = i => P[i].gear.filter(g => g.id === gearId).length
  ok(has(1) === 1 && P[1].titles.includes('tr_champion') && P[1].gems >= before[1].gems + RAID_PERS.top1.gems && P[1].pets.eggs.length >= before[1].eggs + 1, 'топ-1: эксклюзив, титул, алмазы, яйцо')
  ok(has(2) === 1 && has(3) === 1 && P[2].titles.includes('tr_hero') && !P[4].titles.includes('tr_hero'), 'топ-3: эксклюзив и титул «герой»')
  ok(has(4) === 1 && has(10) === 1 && has(11) === 0 && has(12) === 0, 'топ-10 получает эксклюзив, ниже — нет (места 11–12)')
  ok(P[1].inbox.length > before[1].inbox && /Рейд/.test(P[1].inbox[P[1].inbox.length - 1]) && P[12].inbox.length > before[12].inbox, 'письма участникам')
  ok(P[13].gems === before[13].gems && P[13].inbox.length === before[13].inbox && has(13) === 0, 'без урона наград нет')
  const snap = JSON.stringify(P); tick(rr.end + 5000); tick(rr.end + 9000); ok(JSON.stringify(P) === snap, 'повторные тики ничего не выдают')
  const eg = P[1].pets.eggs.length, gr = P[1].gear.length; const rc = run(1, 'raidClaim', [], rr.end + 9000); ok(!rc.ok && P[1].pets.eggs.length === eg && P[1].gear.length === gr, 'забор после выдачи ничего не даёт')
  ok(E.viewRaid(W, 1, ctx(rr.end + 9000, 1)).raid.pers.tier === 'top1' && E.viewRaid(W, 1, ctx(rr.end + 9000, 1)).raid.pers.cl, 'итог игрока в виде рейда') }

/* игрок, уже забравший пороги: при выдаче получает только личную награду */
{ const S = P[9], rr = W.raid; ok(rr.pl[9].cl.join() === 'p25,p50,p75,p100,me', 'у забравшего пороги в конце добавлена только личная награда') }

/* новое окно после выдачи: стартует следующий рейд, прежний заменён */
{ const t2 = nx.start + 7 * DAY + HOUR, old = W.raid.id; tick(t2); ok(W.raid.id !== old && W.raid.start === nx.start + 7 * DAY && W.raid.boss !== RAID_IDS[RAID_IDS.indexOf(W.raid.boss) + 1000] && W.raid.boss !== old, 'через неделю стартует новый рейд')
  ok(RAID_IDS.indexOf(W.raid.boss) !== -1, 'босс из ротации') }

/* управление: старт, завершение, сброс, нельзя два одновременно */
{ const W2 = { lots: [] }, c = (t, o = {}) => ({ now: t, rng: () => 0.5, me: null, players: id => P[id] || null, touch() {}, raidN: () => 1, ...o })
  let r = E.raidStart(W2, c(T0), { boss: 'rd_wyrm', hours: 6, mul: 0.5, active: 10 }); ok(r.raid.live && r.raid.boss === 'rd_wyrm' && r.raid.hp === Math.round(RAID.minHp * 0.5) && r.raid.end === T0 + 6 * HOUR, 'ручной старт: босс, длительность, множитель')
  assert.throws(() => E.raidStart(W2, c(T0), {}), /уже идёт/); ok(true, 'второй рейд при идущем нельзя')
  assert.throws(() => E.raidStart({ lots: [] }, c(T0), { boss: 'nope' }), /Неизвестный/); ok(true, 'неизвестный босс отклонён')
  E.worldTick(W2, c(T0 + 1000, { raidc: { auto: false } })); ok(W2.raid.boss === 'rd_wyrm', 'авто выключено — расписание не мешает')
  W2.raid.pl[1] = { d: 100, nm: 'Игрок1', dy: 0, u: 0, x: 0, f: 1, cl: [] }; W2.raid.dmg = 100; W2.raid.v++
  r = E.raidStop(W2, c(T0 + 2000)); ok(r.raid.fin && !r.raid.live && r.raid.participants === 1, 'досрочное завершение')
  E.worldTick(W2, c(T0 + 3000, { raidc: { auto: false } })); ok(W2.raid.dd === 1, 'награды выданы после завершения')
  assert.throws(() => E.raidStop(W2, c(T0 + 4000)), /не идёт/); ok(true, 'завершить завершённый нельзя')
  // ручной рейд внутри окна расписания не даёт автостарту второй раз запуститься
  const W3 = { lots: [] }; E.raidStart(W3, c(nx.start + HOUR), {}); E.raidStop(W3, c(nx.start + 2 * HOUR)); E.worldTick(W3, c(nx.start + 3 * HOUR)); E.worldTick(W3, c(nx.start + 4 * HOUR))
  ok(W3.raid.sid.toString().startsWith('m') && W3.raid.fin, 'после ручного завершения авторасписание то же окно не перезапускает')
  r = E.raidReset(W2, c(T0 + 5000)); ok(!W2.raid && !r.raid, 'сброс удаляет рейд') }

/* админ-API на настоящем сервере */
const PORT = 4297, BOT = '123:fake', TOK = 'test-admin-token', DB = '/tmp/raid-t.sqlite', U = 'http://127.0.0.1:' + PORT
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
const adm = async (method, path, body, tok = TOK) => { const r = await fetch(U + '/admin' + path, { method, headers: { 'x-admin-token': tok, 'x-admin-actor': 'tester', 'content-type': 'application/json' }, body: body && JSON.stringify(body) }); return { status: r.status, ...(await r.json()) } }
try {
  for (let i = 0; i < 50; i++) { try { if ((await fetch(U + '/api/health')).ok) break } catch {} await sleep(100) }
  ok((await fetch(U + '/admin/raid')).status === 403 && (await adm('GET', '/raid', null, 'x')).status === 403, 'админ-API рейда без токена закрыт')
  const a = 2001, b = 2002
  await game(a, 'GET', '/api/state'); await game(b, 'GET', '/api/state')
  await game(a, 'POST', '/api/act', { name: 'create', args: ['Альфа', 'fire'] }); await sleep(100); await game(b, 'POST', '/api/act', { name: 'create', args: ['Бета', 'water'] })
  for (const id of [a, b]) { await adm('POST', '/player/' + id + '/edit', { op: 'setLevel', value: 20 }); await adm('POST', '/player/' + id + '/edit', { op: 'setGems', value: 50 }) }
  let r = await adm('GET', '/raid'); ok(r.status === 200 && r.cfg.auto === true && r.raid === null && r.next && r.bosses.length === RAID_IDS.length, 'GET /admin/raid: статус, расписание, боссы')
  let s = await game(a, 'GET', '/api/state'); ok(s.raid && s.raid.raid === null && s.raid.next, 'игроку приходит raid (следующее окно)')
  ok((await adm('POST', '/raid', { op: 'start', boss: 'zzz' })).status === 400 && (await adm('POST', '/raid', { op: 'start', hpMul: 0 })).status === 400 && (await adm('POST', '/raid', { op: 'bad' })).status === 400, 'неверные параметры отклонены')
  r = await adm('POST', '/raid', { op: 'start', boss: 'rd_leviathan', hours: 3, hpMul: 0.1 }); ok(r.ok && r.raid.live && r.raid.boss === 'rd_leviathan' && r.raid.hp === 6000, 'старт рейда админом')
  ok((await adm('POST', '/raid', { op: 'start' })).status === 400, 'второй рейд не запускается')
  s = await game(a, 'GET', '/api/state'); ok(s.raid.raid && s.raid.raid.live && s.raid.raid.boss === 'rd_leviathan' && s.raid.raid.att === RAID.perDay, 'игрок видит идущий рейд')
  await adm('POST', '/player/' + a + '/edit', { op: 'giveItem', id: 'hp_big', qty: 5 })
  for (let i = 0; i < 4; i++) { await sleep(90); await game(a, 'POST', '/api/act', { name: 'use', args: ['hp_big'] }) }
  await sleep(90); r = await game(a, 'POST', '/api/act', { name: 'raidFight', args: [] }); ok(r.ok && r.state.fight && r.state.fight.raid && r.raid && r.raid.raid, 'raidFight через сервер')
  let k = 0; while (r.state.fight && !r.state.fight.over && k++ < 60) { await sleep(90); r = await game(a, 'POST', '/api/act', { name: 'attack', args: [] }) }
  ok(r.state.fight.over === 'raid' && r.state.fight.raid.d > 0 && r.raid.raid.dmg === r.state.fight.raid.d && r.raid.raid.me.d === r.state.fight.raid.d, 'урон попал в общий пул на сервере')
  r = await game(a, 'POST', '/api/act', { name: 'raidFight', args: [] }); ok(!r.ok || r.state.fight.over, 'пока окно боя не закрыто, новый бой нельзя')
  const dmg = (await adm('GET', '/raid')).raid.dmg; ok(dmg > 0, 'админ видит вклад: ' + dmg)
  r = await adm('POST', '/raid', { op: 'set', auto: false, hpMul: 2, hours: 24, day: 3, hour: 6, boss: 'rd_shade' }); ok(r.ok && r.cfg.auto === false && r.cfg.hpMul === 2 && r.cfg.boss === 'rd_shade', 'настройки расписания сохранены')
  ok((await adm('POST', '/raid', { op: 'set', day: 9 })).status === 400 && (await adm('POST', '/raid', { op: 'set', boss: 'x' })).status === 400, 'неверные настройки отклонены')
  r = await adm('POST', '/raid', { op: 'end' }); ok(r.ok && r.raid.fin, 'завершение рейда')
  await sleep(2500)
  r = await adm('GET', '/raid'); ok(r.raid.delivered === 1, 'выдача завершена')
  s = await game(a, 'GET', '/api/state'); ok(s.toasts.some(t => t.includes('Рейд')) , 'письмо о награде дошло')
  const g1 = s.state.pets.eggs.length + s.state.gear.length; await sleep(90); r = await game(a, 'POST', '/api/act', { name: 'raidClaim', args: [] }); ok(!r.ok && r.state.pets.eggs.length + r.state.gear.length === g1, 'повторно награду не забрать')
  ok((await adm('POST', '/raid', { op: 'reset' })).status === 400, 'сброс требует подтверждения')
  r = await adm('POST', '/raid', { op: 'reset', confirm: true }); ok(r.ok && r.raid === null, 'сброс рейда')
  const lg = (await adm('GET', '/log?limit=50')).log.map(x => x.action); ok(['raid:start', 'raid:set', 'raid:end', 'raid:reset'].every(x => lg.includes(x)), 'действия попали в журнал admin_log')
  const off = await adm('POST', '/features', { features: { raid: { enabled: false } } }); ok(off.ok, 'функция выключена в «Релизах»')
  r = await game(b, 'POST', '/api/act', { name: 'raidFight', args: [] }); ok(!r.ok && r.toasts.join('').includes('недоступно'), 'при выключенной функции действие закрыто')
  console.log('Все проверки рейдов пройдены:', n)
} finally { srv.kill() }
