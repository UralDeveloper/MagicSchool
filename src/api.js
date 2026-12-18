// Точка замены на сервер: позже вместо localStorage — запросы к бэкенду (с tg.initData для проверки подписи)
const KEY = 'magicschool_save_v1'
export default {
  load() { try { return JSON.parse(localStorage.getItem(KEY)) } catch (e) { return null } },
  save(s) { localStorage.setItem(KEY, JSON.stringify(s)) },
  reset() { localStorage.removeItem(KEY) }
}
