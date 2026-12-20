// Посты игрокам через бота (обновления, анонсы): текст + кнопки + картинка. Черновик пишется заранее,
// картинку к нему грузят в админке, потом тест себе и рассылка. Отправка идёт в фоне с паузой между сообщениями.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const MEDIA = path.join(path.dirname(fileURLToPath(import.meta.url)), 'media')
const API = m => `https://api.telegram.org/bot${process.env.TG_BOT_TOKEN}/${m}`
const sleep = ms => new Promise(r => setTimeout(r, ms))
export const IMG_MAX = 3 * 1024 * 1024
export const POST_BODY_MAX = 5e6

export class Bad extends Error {}
const MIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }
const sniff = b => b.length > 12 && b[0] === 0xff && b[1] === 0xd8 ? 'jpg' : b.length > 12 && b.toString('latin1', 1, 4) === 'PNG' ? 'png' : b.length > 12 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' ? 'webp' : null
const plainLen = s => s.replace(/<[^>]*>/g, '').replace(/&(lt|gt|amp|quot);/g, '_').length
const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max)

export function createPosts({ db, webapp, getBans, playerIds, log }) {
  db.exec(`CREATE TABLE IF NOT EXISTS posts(id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, text TEXT, buttons TEXT, prompt TEXT, image TEXT, file_id TEXT, status TEXT, created INTEGER, updated INTEGER, sent_at INTEGER, stats TEXT);
CREATE TABLE IF NOT EXISTS post_sent(post_id INTEGER, tg_id INTEGER, ok INTEGER, err TEXT, PRIMARY KEY(post_id, tg_id));`)
  db.prepare("UPDATE posts SET status='interrupted' WHERE status='sending'").run()   // сервер перезапустили посреди рассылки
  const get = db.prepare('SELECT * FROM posts WHERE id=?')
  fs.mkdirSync(MEDIA, { recursive: true })
  const fileOf = r => r.image ? path.join(MEDIA, r.image) : null
  const stat = r => { try { return JSON.parse(r.stats || '{}') } catch { return {} } }
  const view = (r, full) => {
    const o = { id: r.id, title: r.title, text: r.text, buttons: JSON.parse(r.buttons || '[]'), prompt: r.prompt || '', hasImage: !!r.image, status: r.status, created: r.created, updated: r.updated, sentAt: r.sent_at, stats: stat(r) }
    if (full && r.image) { try { o.image = `data:${MIME[r.image.split('.').pop()]};base64,` + fs.readFileSync(fileOf(r)).toString('base64') } catch { o.hasImage = false } }
    return o
  }

  function checkButtons(a) {
    if (a === undefined) return []
    if (!Array.isArray(a) || a.length > 8) throw new Bad('Кнопок не больше 8')
    let run = 0
    return a.map((x, i) => {
      const t = clean(x && x.t, 40); if (!t) throw new Bad('У кнопки ' + (i + 1) + ' нет подписи')
      const k = x.k === 'url' ? 'url' : 'app', same = i > 0 && x.same === true && run < 3
      run = same ? run + 1 : 1
      let u = ''
      if (k === 'url') { u = clean(x.u, 500); if (!/^(https:\/\/|tg:\/\/|https:\/\/t\.me\/)/i.test(u)) throw new Bad('Ссылка кнопки «' + t + '» должна начинаться с https://') }
      return k === 'url' ? { t, k, u, same } : { t, k, same }
    })
  }
  const markup = r => {
    const rows = []
    for (const b of JSON.parse(r.buttons || '[]')) {
      const btn = b.k === 'url' ? { text: b.t, url: b.u } : { text: b.t, web_app: { url: webapp } }
      if (b.same && rows.length) rows[rows.length - 1].push(btn); else rows.push([btn])
    }
    return rows.length ? { inline_keyboard: rows } : undefined
  }

  async function tg(method, body, form) {
    for (let i = 0; i < 3; i++) {
      const r = await fetch(API(method), form ? { method: 'POST', body: form } : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(x => x.json()).catch(() => ({ ok: false, description: 'сеть' }))
      if (r.ok || !(r.error_code === 429 && r.parameters)) return r
      await sleep((r.parameters.retry_after + 1) * 1000)
    }
    return { ok: false, description: 'слишком много запросов' }
  }
  async function deliver(r, chat) {
    const rm = markup(r)
    if (r.image && fs.existsSync(fileOf(r))) {
      let res
      if (r.file_id) res = await tg('sendPhoto', { chat_id: chat, photo: r.file_id, caption: r.text, parse_mode: 'HTML', reply_markup: rm })
      if (!res || (!res.ok && res.error_code === 400 && /file|wrong/i.test(res.description || ''))) {
        const f = new FormData(); f.set('chat_id', String(chat)); f.set('caption', r.text); f.set('parse_mode', 'HTML')
        if (rm) f.set('reply_markup', JSON.stringify(rm))
        f.set('photo', new Blob([fs.readFileSync(fileOf(r))], { type: MIME[r.image.split('.').pop()] }), r.image)
        res = await tg('sendPhoto', null, f)
        const ph = res.ok && res.result.photo; if (ph) { r.file_id = ph[ph.length - 1].file_id; db.prepare('UPDATE posts SET file_id=? WHERE id=?').run(r.file_id, r.id) }
      }
      return res
    }
    return tg('sendMessage', { chat_id: chat, text: r.text, parse_mode: 'HTML', link_preview_options: { is_disabled: true }, reply_markup: rm })
  }

  const busy = new Set()
  async function sendAll(id, actor) {
    const r = get.get(id), ids = playerIds().filter(x => !getBans().has(x))
    const ins = db.prepare('INSERT OR REPLACE INTO post_sent(post_id,tg_id,ok,err) VALUES(?,?,?,?)')
    const done = new Set(db.prepare('SELECT tg_id FROM post_sent WHERE post_id=? AND ok=1').all(id).map(x => x.tg_id))
    const st = { total: ids.length, ok: done.size, fail: 0, blocked: 0 }
    const save = fin => db.prepare('UPDATE posts SET stats=?, status=?, sent_at=? WHERE id=?').run(JSON.stringify(st), fin ? 'sent' : 'sending', r.sent_at || Date.now(), id)
    try {
      let n = 0
      for (const t of ids) {
        if (done.has(t)) continue
        const res = await deliver(r, t)
        if (res.ok) { st.ok++; ins.run(id, t, 1, '') }
        else { const gone = res.error_code === 403 || /chat not found|deactivated/i.test(res.description || ''); if (gone) st.blocked++; else st.fail++; ins.run(id, t, 0, String(res.description || '').slice(0, 120)) }
        if (++n % 20 === 0) save(false)
        await sleep(45)
      }
      save(true)
    } catch (e) { console.error('post send', e); db.prepare("UPDATE posts SET status='interrupted', stats=? WHERE id=?").run(JSON.stringify(st), id) }
    finally { busy.delete(id); log(actor, 'post:done', id, st) }
  }

  const row = id => { const r = get.get(id); if (!r) throw new Bad('Нет такого поста'); return r }

  // возвращает undefined, если путь не про посты
  async function handle(rest, method, b, actor) {
    if (rest === '/posts' && method === 'GET') return { posts: db.prepare('SELECT * FROM posts ORDER BY id DESC LIMIT 100').all().map(r => view(r)), players: playerIds().filter(x => !getBans().has(x)).length, webapp }
    if (rest === '/posts/save' && method === 'POST') {
      const now = Date.now(), title = clean(b.title, 80) || 'Без названия', text = clean(b.text, 4000), prompt = clean(b.prompt, 3000), buttons = JSON.stringify(checkButtons(b.buttons))
      if (!text) throw new Bad('Пустой текст')
      let id = b.id == null ? null : +b.id
      if (id) {
        const r = row(id); if (r.status === 'sending') throw new Bad('Пост сейчас отправляется')
        if (r.status === 'sent') throw new Bad('Пост уже отправлен — сделайте копию')
        if (r.image && plainLen(text) > 1024) throw new Bad('С картинкой текст не длиннее 1024 символов (сейчас ' + plainLen(text) + ')')
        db.prepare('UPDATE posts SET title=?,text=?,prompt=?,buttons=?,updated=?,file_id=file_id WHERE id=?').run(title, text, prompt, buttons, now, id)
      } else id = Number(db.prepare("INSERT INTO posts(title,text,prompt,buttons,status,created,updated) VALUES(?,?,?,?,'draft',?,?)").run(title, text, prompt, buttons, now, now).lastInsertRowid)
      log(actor, 'post:save', id, { title })
      return { ok: true, id }
    }
    const m = /^\/posts\/(\d+)(?:\/(image|test|send|delete|copy))?$/.exec(rest)
    if (!m) return undefined
    const id = +m[1], act = m[2]
    if (!act && method === 'GET') return { post: view(row(id), true) }
    if (method !== 'POST') return undefined
    const r = row(id)
    if (act === 'copy') {
      const now = Date.now(), n = Number(db.prepare("INSERT INTO posts(title,text,prompt,buttons,image,status,created,updated) VALUES(?,?,?,?,NULL,'draft',?,?)").run((r.title + ' (копия)').slice(0, 80), r.text, r.prompt, r.buttons, now, now).lastInsertRowid)
      if (r.image && fs.existsSync(fileOf(r))) { const ext = r.image.split('.').pop(), name = `post-${n}-${now}.${ext}`; fs.copyFileSync(fileOf(r), path.join(MEDIA, name)); db.prepare('UPDATE posts SET image=? WHERE id=?').run(name, n) }
      return { ok: true, id: n }
    }
    if (r.status === 'sending') throw new Bad('Пост сейчас отправляется')
    if (act === 'delete') {
      if (r.status === 'sent') throw new Bad('Отправленный пост удалять нельзя')
      if (r.image) try { fs.unlinkSync(fileOf(r)) } catch { /* файла нет */ }
      db.prepare('DELETE FROM posts WHERE id=?').run(id); db.prepare('DELETE FROM post_sent WHERE post_id=?').run(id); log(actor, 'post:delete', id)
      return { ok: true }
    }
    if (act === 'image') {
      if (r.status === 'sent') throw new Bad('Пост уже отправлен — сделайте копию')
      if (r.image) try { fs.unlinkSync(fileOf(r)) } catch { /* файла нет */ }
      if (b.remove === true) { db.prepare('UPDATE posts SET image=NULL, file_id=NULL, updated=? WHERE id=?').run(Date.now(), id); log(actor, 'post:image', id, { removed: 1 }); return { ok: true } }
      const raw = String(b.data || '').replace(/^data:[^;]+;base64,/, ''), buf = Buffer.from(raw, 'base64'), ext = sniff(buf)
      if (!ext) throw new Bad('Нужна картинка JPG, PNG или WebP')
      if (buf.length > IMG_MAX) throw new Bad('Картинка больше 3 МБ')
      if (plainLen(r.text) > 1024) throw new Bad('С картинкой текст не длиннее 1024 символов (сейчас ' + plainLen(r.text) + ')')
      const name = `post-${id}-${Date.now()}.${ext}`; fs.writeFileSync(path.join(MEDIA, name), buf)
      db.prepare('UPDATE posts SET image=?, file_id=NULL, updated=? WHERE id=?').run(name, Date.now(), id); log(actor, 'post:image', id, { bytes: buf.length })
      return { ok: true }
    }
    if (act === 'test') {
      const to = +b.to; if (!Number.isInteger(to) || to < 1) throw new Bad('Укажите Telegram ID получателя')
      const res = await deliver(get.get(id), to)
      if (!res.ok) throw new Bad('Telegram: ' + (res.description || 'ошибка'))
      log(actor, 'post:test', id, { to }); return { ok: true }
    }
    if (act === 'send') {
      if (r.status === 'sent') throw new Bad('Уже отправлен')
      if (!r.text) throw new Bad('Пустой текст')
      busy.add(id); db.prepare("UPDATE posts SET status='sending' WHERE id=?").run(id)
      log(actor, 'post:send', id, { title: r.title })
      sendAll(id, actor)
      return { ok: true }
    }
    return undefined
  }
  return { handle }
}
