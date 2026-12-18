// Локально — localStorage; в Telegram дополнительно облачное сохранение на сервере (проверка по initData)
const KEY = 'magicschool_save_v1'
const BASE = import.meta.env.VITE_API_URL || 'https://9-247-58-109.sslip.io:8443/magic/api'
const initData = (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData) || ''
let version = 0
const call = (method, path, body, keepalive) =>
  fetch(BASE + path, { method, keepalive, signal: AbortSignal.timeout(6000), headers: { Authorization: 'tma ' + initData, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) })
    .then(r => r.json().then(j => ({ status: r.status, ...j })))

export default {
  remote: !!initData,
  load() { try { return JSON.parse(localStorage.getItem(KEY)) } catch (e) { return null } },
  save(s) { localStorage.setItem(KEY, JSON.stringify(s)) },
  reset() { localStorage.removeItem(KEY) },
  async top() { const r = await call('GET', '/top'); if (r.status !== 200) throw new Error('top ' + r.status); return r },
  async pull() { const r = await call('GET', '/save'); if (r.status !== 200) throw new Error('pull ' + r.status); version = r.version || 0; return r.save },
  // вернёт { conflict: сохранение с сервера }, если на сервере версия новее
  async push(s, keepalive = false) {
    const r = await call('PUT', '/save', { save: s, version }, keepalive)
    if (r.status === 409) { version = r.version; return { conflict: r.save } }
    if (r.status !== 200) throw new Error('push ' + r.status)
    version = r.version; return {}
  }
}
