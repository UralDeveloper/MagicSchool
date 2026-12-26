// Провайдер рекламы: единственное место, которое показывает ролик. Интерфейс:
//   provider.show(kind, onTick) -> Promise<boolean>   (true — ролик досмотрен; onTick(осталось секунд) вызывается для подсказки в окне)
// Награду всё равно выдаёт сервер по билету (adStart -> adClaim), поэтому результат провайдера на выдачу не влияет —
// он лишь решает, когда клиент отправит adClaim.
import { tg } from './tg.js'
import { ADS } from './ads.js'

const wait = ms => new Promise(r => setTimeout(r, ms))

// ЗАГЛУШКА. Вместо ролика — таймер ADS.min секунд (в Telegram и вне его одинаково).
// Для продакшена: заменить эту одну функцию на Adsgram / Telegram Ads (нужен block-id площадки), например
//   const ctrl = window.Adsgram.init({ blockId: '<ID>' }); const r = await ctrl.show(); return r.done
// и обязательно проверять просмотр на сервере: по серверному колбэку (reward-URL с userId) отмечать билет «просмотрен»
// и в adClaim требовать эту отметку; сейчас сервер проверяет только минимальное время между adStart и adClaim.
async function stubShow(kind, onTick) {
  for (let s = ADS.min; s > 0; s--) { if (onTick) onTick(s); await wait(1000) }
  if (onTick) onTick(0)
  return true
}

export const provider = { name: tg ? 'stub-telegram' : 'stub', show: stubShow }
