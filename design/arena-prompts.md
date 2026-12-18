# Промты для изображений арены (PvP)

Каждое изображение — маг-соперник **вместе с фоном дуэльной арены**. В игре картинка лежит в кадре боя и целиком
увеличивается (замах), уменьшается (получение удара), трясётся (смерть), синеет при заморозке.

**Формат:** горизонтально 4:3 (например 1536×1152). Маг по центру, примерно 65% высоты кадра, в боевой стойке,
смотрит на зрителя; в нижней трети кадра — спокойный тёмный пол (туда ложится имя и полоска здоровья).
**Имена файлов:** `design/arena/<имя>.png` → затем `npm run arena` (сожмёт в `src/assets/arena/<имя>.webp`).
- `arena-fire`, `arena-water`, `arena-earth`, `arena-air` — портреты **реальных игроков** по факультету (используются, когда у соперника нет своего).
- `arena-bot-0` … `arena-bot-11` — 12 ботов по порядку силы (чем выше номер, тем богаче облик).

## Общий стиль (добавлять в начало каждого промта)

```
Dark fantasy mobile RPG duel illustration, painterly digital art, rich purple and gold magical color accents,
dramatic rim lighting, soft volumetric fog, high detail, a single mage centered, full body, combat stance, facing the viewer,
character occupies about 65% of frame height, ancient stone dueling arena with runic circle in the background,
calm dark stone floor in the bottom third, 4:3 landscape composition, consistent style across the series
```

## Общий негатив

```
text, letters, logo, watermark, UI, frame, border, hud, health bar, multiple characters, cropped body, blurry, low quality, cartoon chibi
```

---

## Факультеты (игроки)

**arena-fire — Маг Огня**
```
A young academy mage in crimson and gold robes, flames swirling around raised hands, ember sparks, warm orange glow on the arena stones
```
**arena-water — Маг Воды**
```
A young academy mage in deep blue and silver robes, orbs of floating water circling around, frost mist, cool cyan glow on the arena stones
```
**arena-earth — Маг Земли**
```
A young academy mage in green and bronze robes, glowing vines and floating stone shards around, moss on the arena stones, soft green glow
```
**arena-air — Маг Воздуха**
```
A young academy mage in white and sky-blue robes, wind ribbons and small lightning arcs swirling, robes billowing, pale electric glow
```

## Боты (по возрастанию силы)

**arena-bot-0 — Стажёр Лиан** (огонь, ученик)
```
A nervous apprentice mage in a plain worn crimson robe with a small wooden staff, tiny flame on the palm, simple gear, bronze league
```
**arena-bot-1 — Охотник Рэй** (вода)
```
A rugged monster hunter mage in a leather coat with blue sash, a staff wrapped in fur, a trophy fang on the belt, droplets of water floating around
```
**arena-bot-2 — Адепт Мирон** (земля)
```
A calm adept in green robes with bronze shoulder plates, an oak staff with a glowing leaf, small floating rocks, silver league
```
**arena-bot-3 — Дуэлянт Тарк** (воздух)
```
A lean duelist mage with a short cape and rapier-like wand, wind trails and sparks, confident smirk, light armor under robes
```
**arena-bot-4 — Чародейка Вея** (огонь)
```
An elegant sorceress in a red and gold dress-robe, a flame-shaped crown, a swirling ring of fire around her, golden league
```
**arena-bot-5 — Страж Орлан** (вода)
```
A heavy warden mage in blue steel armor with a rune shield and a long staff, ice crystals on the pauldrons, stern face
```
**arena-bot-6 — Магистр Ксандр** (земля)
```
An elderly master mage in dark green robes with golden embroidery, a long white beard, a staff topped with a crystal, stone pillars floating around, platinum league
```
**arena-bot-7 — Ведьма Ниара** (воздух)
```
A mysterious witch in a violet hooded cloak, a raven on her shoulder, storm clouds and lightning above, glowing eyes
```
**arena-bot-8 — Лорд Мор** (огонь)
```
A dark lord battle-mage in black armor with glowing magma cracks, a horned helmet, a huge fiery staff, flames rising behind him, diamond league
```
**arena-bot-9 — Архонт Силен** (вода)
```
A regal archon in white and deep blue ceremonial robes with a glowing halo, a trident-like staff, a vortex of water and ice around, majestic pose
```
**arena-bot-10 — Хранитель Ост** (земля)
```
A towering stone guardian mage in living-rock armor with glowing green runes, an ancient tree-like staff, roots breaking the arena floor, powerful and calm
```
**arena-bot-11 — Тень Лунариса** (воздух, финальный босс лиги Архимага)
```
A legendary shadow archmage in dark flowing robes with starlight and a moon crescent crown, a figure partly made of smoke and stardust, glowing violet-gold eyes, a floating moon behind, archmage league, awe-inspiring
```
