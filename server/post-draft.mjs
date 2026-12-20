// Создаёт черновик поста игрокам: node server/post-draft.mjs файл.json
// Файл: {"title":"…","text":"HTML","buttons":[{"t":"Играть","k":"app"},{"t":"Канал","k":"url","u":"https://…","same":true}],"prompt":"промт для картинки"}
// Картинку к черновику грузят в админке (Игроки → Посты в боте).
import fs from 'node:fs'
const env = fs.readFileSync(process.env.HOME + '/secrets/GameAdmin/admin.env', 'utf8'), tok = /^MAGIC_ADMIN_TOKEN=(.*)$/m.exec(env)[1]
const body = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))
const r = await fetch('http://127.0.0.1:' + (process.env.MAGIC_PORT || 4200) + '/admin/posts/save', { method: 'POST', headers: { 'x-admin-token': tok, 'x-admin-actor': 'draft', 'content-type': 'application/json' }, body: JSON.stringify(body) })
console.log(r.status, JSON.stringify(await r.json()))
