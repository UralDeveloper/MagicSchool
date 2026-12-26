// Telegram: состояние хранит и считает сервер (источник истины). Без Telegram — локальная игра в браузере (тот же движок).
const KEY = 'magicschool_save_v2', OLD = 'magicschool_save_v1'
const BASE = import.meta.env.VITE_API_URL || 'https://9-247-58-109.sslip.io:8443/magic/api'
const initData = (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData) || ''
const call = (method, path, body) =>
  fetch(BASE + path, { method, signal: AbortSignal.timeout(8000), headers: { Authorization: 'tma ' + initData, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) })
    .then(r => r.json().then(j => ({ status: r.status, ...j })))

export default {
  remote: !!initData,
  // локальный режим
  loadLocal() { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.S) return d; const o = JSON.parse(localStorage.getItem(OLD)); return o ? { S: o, W: null } : null } catch (e) { return null } },
  saveLocal(S, W) { localStorage.setItem(KEY, JSON.stringify({ S, W })) },
  // сервер
  async state() { const r = await call('GET', '/state'); if (r.status !== 200) throw Object.assign(new Error(r.message || 'state'), { status: r.status }); return r },
  async act(name, args) { const r = await call('POST', '/act', { name, args }); if (r.status !== 200) throw Object.assign(new Error(r.message || 'act'), { status: r.status }); return r },
  async invoice(pack) { const r = await call('POST', '/invoice', { pack }); if (r.status !== 200 || r.error) throw new Error(r.error || 'invoice'); return r.link },
  async top() { const r = await call('GET', '/top'); if (r.status !== 200) throw new Error('top ' + r.status); return r }
}
