// Косметика за Telegram Stars и наборы возвращения/праздника. Только внешний вид: на силу героя не влияет.
// Покупка идёт через PACKS (src/shop.js, поле cos), выдача — server/pay.js (cosGrant из движка).
import { COS_TITLES } from './data.js'

// k: frame — рамка аватара (css — border/shadow для CSS-рамки), title — титул, bg — фон шапки профиля (css — background)
export const COS = {
  fr_gold: { k: 'frame', n: 'Золотая рамка', e: '🟡', d: 'Тёплое золотое кольцо вокруг аватара', css: { border: '3px solid #f1c453', shadow: '0 0 10px #f1c45399' } },
  fr_aurora: { k: 'frame', n: 'Рамка северного сияния', e: '🌌', d: 'Переливы зелёного и фиолетового', css: { border: '3px solid #6ee7c8', shadow: '0 0 12px #6ee7c8aa, 0 0 18px #a77bff88' } },
  fr_ember: { k: 'frame', n: 'Рамка тлеющих углей', e: '🔥', d: 'Огненный ободок', css: { border: '3px solid #ff7a3d', shadow: '0 0 12px #ff7a3dbb' } },
  fr_fest: { k: 'frame', n: 'Праздничная рамка', e: '🎄', d: 'Только в праздничном наборе', css: { border: '3px solid #ff5d73', shadow: '0 0 10px #ff5d73aa, 0 0 16px #7fdcff88' } },
  tt_patron: { k: 'title', n: 'Покровитель Лунариса', e: '🏛️', d: 'Титул рядом с ником' },
  tt_owl: { k: 'title', n: 'Хранитель совы', e: '🦉', d: 'Титул рядом с ником' },
  tt_back: { k: 'title', n: 'Вернувшийся в Лунарис', e: '🧭', d: 'Только в наборе возвращения' },
  bg_night: { k: 'bg', n: 'Фон «Звёздная ночь»', e: '🌃', d: 'Тёмно-синий фон шапки профиля', css: 'linear-gradient(135deg,#10163a,#2a1a5e 60%,#0b2a4a)' },
  bg_dawn: { k: 'bg', n: 'Фон «Рассвет над башней»', e: '🌅', d: 'Тёплый закатный фон шапки профиля', css: 'linear-gradient(135deg,#40204a,#a8446a 55%,#f0a45a)' },
  bg_owl: { k: 'bg', n: 'Фон «Совиная опушка»', e: '🦉', d: 'Лесной фон с мягким свечением', css: 'linear-gradient(135deg,#0e2a22,#1f4a3a 60%,#3b5a2a)' }
}
export const cosOf = id => typeof id === 'string' && Object.prototype.hasOwnProperty.call(COS, id) ? COS[id] : null
// id титула в COS_TITLES (префикс cs_, исключён из коллекции особых титулов)
export const cosTitleKey = id => 'cs_' + id.slice(3)
for (const [id, c] of Object.entries(COS)) if (c.k === 'title') COS_TITLES[cosTitleKey(id)] = { n: c.n }
export const COS_KINDS = { frame: 'Рамки', title: 'Титулы', bg: 'Фоны профиля' }

// Набор возвращения: подарок после долгого отсутствия и скидочный набор (PACKS.back) на offerHours часов
export const BACK = { days: 14, gift: { gold: 3000, gems: 20 }, offerHours: 72 }
