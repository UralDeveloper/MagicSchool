# Промты для изображений боссов

Боссы появляются раз в 4 часа. Картинка — босс **вместе с фоном своей зоны**, формат такой же, как у монстров
(см. `design/monster-prompts.md`): горизонтально 4:3 (например 1536×1152), существо по центру примерно 65% высоты кадра,
смотрит на зрителя, в нижней трети кадра спокойный тёмный фон (туда ложится имя и полоска здоровья). Босс выглядит
внушительнее обычных монстров: крупнее, с ореолом силы, золотыми и пурпурными акцентами.
**Имя файла:** `design/monsters/boss-<id>.png` → `npm run monsters` (сожмёт в `src/assets/monsters/boss-<id>.webp`).
Пока файла нет, в игре показывается эмодзи на фоне зоны.

## Общий стиль (добавлять в начало каждого промта)

```
Dark fantasy mobile RPG boss battle illustration, painterly digital art, rich purple and gold magical color accents,
dramatic rim lighting, soft volumetric fog, high detail, one huge imposing boss creature facing the viewer,
creature occupies about 65% of frame height, calm dark ground in the bottom third, 4:3 landscape composition,
epic scale, consistent style with the regular monster series
```

## Общий негатив

```
text, letters, logo, watermark, UI, frame, border, hud, health bar, multiple monsters, cropped body, blurry, low quality, cartoon chibi
```

---

**boss-troll — Лесной тролль-вожак** (🌲 лес)
```
A gigantic moss-covered forest troll chieftain with a crown of antlers and broken tree trunks tied to his arms as clubs, glowing orange eyes, scarred gray-green skin, standing in a dark enchanted forest at dusk, twisted ancient trees, green mist, fireflies
```

**boss-hydra — Болотная гидра** (🌫️ болото)
```
A colossal swamp hydra with five serpent heads with glowing green eyes and dripping venom, slimy dark-green scales, rising from murky water, in a misty swamp, dead trees, purple marsh lights, thick fog
```

**boss-lich — Король-лич** (🕳️ пещеры)
```
A towering undead lich king in tattered royal robes and a cracked iron crown, skeletal face with blue flames in the eye sockets, a floating mirror-like shield of pale light before him, a staff topped with a skull, in a dark crystal cave, bones and glowing blue crystals
```

**boss-colossus — Хрустальный колосс** (🕳️ пещеры)
```
A massive crystal colossus made of jagged translucent violet and cyan crystals, glowing core in its chest, huge fists, cracks of light across its body, in a dark crystal cave, glittering crystal formations around
```

**boss-phoenix — Феникс Ашгара** (🌋 вулкан)
```
A giant fire phoenix with wings spread wide made of flames and molten feathers, glowing golden eyes, trail of embers and ash, in a volcanic crater with rivers of lava, red-orange sky, falling sparks
```

**boss-dragon — Древний дракон** (🌋 вулкан)
```
An ancient gigantic red-black dragon with scarred scales, horns like a crown, glowing mouth full of fire, huge wings half-opened, perched on a volcanic rock, lava and smoke around, dramatic red lighting
```

**boss-archon — Архонт звёзд** (🏛️ руины)
```
A radiant celestial archon, a tall armored figure of dark blue crystal and starlight with six translucent wings, a halo of rotating star fragments, a glowing mirror-like barrier in front, in ancient star ruins at night, cosmic purple sky with stars
```

---

## Иконки (через `design/other/<имя>.png` → `npm run other`)

**ui-boss** — значок босса (квадрат)
```
Game UI icon, a golden crown over a horned demon skull, purple gem eyes, dark fantasy style, centered on a dark purple background, no text
```

**gear-staff_lich — Посох короля-лича**, **gear-amu_colossus — Сердце колосса**, **gear-ring_phoenix — Перо феникса**, **gear-robe_dragon — Мантия древнего дракона**, **gear-amu_archon — Око архонта**: иконки в стиле остального снаряжения (см. `design/equipment-prompts.md`), легендарная расцветка (эпическая для сердца колосса).
