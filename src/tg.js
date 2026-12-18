// Обёртка над Telegram WebApp; вне Telegram всё молча отключается
const w = window.Telegram && window.Telegram.WebApp
export const tg = w && w.initData !== undefined ? w : null
if (tg) { try { tg.ready(); tg.expand(); tg.setHeaderColor('#1b1438'); tg.setBackgroundColor('#120d24') } catch (e) {} }
export const tgUser = tg && tg.initDataUnsafe && tg.initDataUnsafe.user
export const hap = (t = 'light') => { try { tg && tg.HapticFeedback.impactOccurred(t) } catch (e) {} }
