// Тест постов игрокам (/admin/posts). Запуск: node server/test/posts.test.mjs
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const PORT = 4298, TOK = 'test-admin-token', DB = '/tmp/tp.sqlite', U = 'http://127.0.0.1:' + PORT
for (const f of [DB, DB + '-wal', DB + '-shm']) fs.rmSync(f, { force: true })
const srv = spawn('node', ['server/server.js'], { env: { ...process.env, MAGIC_PORT: PORT, DB_PATH: DB, TG_BOT_TOKEN: '123:fake', MAGIC_ADMIN_TOKEN: TOK }, stdio: 'ignore' })
const sleep = ms => new Promise(r => setTimeout(r, ms))
const adm = async (method, path, body) => { const r = await fetch(U + '/admin' + path, { method, headers: { 'x-admin-token': TOK, 'content-type': 'application/json' }, body: body && JSON.stringify(body) }); return { s: r.status, j: await r.json().catch(() => ({})) } }
let n = 0; const ok = (c, m) => { assert.ok(c, m); console.log('ok', ++n, m) }
try {
  for (let i = 0; i < 50; i++) { try { if ((await fetch(U + '/api/health')).ok) break } catch {} await sleep(100) }
  let r = await adm('POST', '/posts/save', { title: 'Обнова', text: '<b>Новое</b> событие', prompt: 'ice crown', buttons: [{ t: 'Играть', k: 'app' }, { t: 'Канал', k: 'url', u: 'https://t.me/x', same: true }] })
  ok(r.s === 200 && r.j.id > 0, 'черновик создан'); const id = r.j.id
  ok((await adm('POST', '/posts/save', { text: 'x', buttons: [{ t: 'a', k: 'url', u: 'javascript:1' }] })).s === 400, 'плохая ссылка отклонена')
  ok((await adm('POST', '/posts/save', { text: '' })).s === 400, 'пустой текст отклонён')
  r = await adm('GET', '/posts/' + id); ok(r.j.post.buttons.length === 2 && r.j.post.prompt === 'ice crown' && !r.j.post.hasImage, 'чтение черновика')
  ok((await adm('POST', `/posts/${id}/image`, { data: 'data:image/png;base64,' + Buffer.from('not an image at all').toString('base64') })).s === 400, 'не картинка отклонена')
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(40)])
  ok((await adm('POST', `/posts/${id}/image`, { data: 'data:image/png;base64,' + png.toString('base64') })).s === 200, 'картинка загружена')
  r = await adm('GET', '/posts/' + id); ok(r.j.post.hasImage && r.j.post.image.startsWith('data:image/png;base64,'), 'картинка читается')
  ok((await adm('POST', `/posts/${id}/test`, { to: 5 })).s === 400, 'тест без связи с Telegram — ошибка, не 500')
  r = await adm('POST', `/posts/${id}/copy`, {}); ok(r.s === 200 && r.j.id !== id, 'копия')
  ok((await adm('POST', `/posts/${r.j.id}/delete`, {})).s === 200, 'удаление')
  r = await adm('GET', '/posts'); ok(r.j.posts.length === 1, 'список')
  console.log('Все проверки пройдены')
} finally { srv.kill() }
