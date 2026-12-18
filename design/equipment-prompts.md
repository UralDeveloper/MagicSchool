# Промты для иконок снаряжения

**Формат:** как в `design/icon-prompts.md`: квадрат 1:1, 512×512, один предмет по центру (~80% кадра), без подписей и рамок, фон прозрачный или чисто белый.
**Имя файла:** `design/icons-new/gear-<id>.png` (имя из заголовка промта, например `gear-staff_oak.png`). В игре иконка подключается по имени `gear-<id>`; пока файла нет, показывается эмодзи.
Пустые слоты (необязательно): `gear-slot-weapon`, `gear-slot-robe`, `gear-slot-amulet`, `gear-slot-ring` — тёмный контур-силуэт предмета в фиолетовой рамке-ячейке.

## Общий стиль (вставлять в начало каждого промта)

```
Game item icon for a dark fantasy mobile RPG, glossy hand-painted style, soft thick outline, rich purple and gold magical accents,
strong rim light and subtle glow, single object centered and filling about 80% of a square 1:1 canvas,
plain background, no text, no frame, no border, no cast shadow, consistent with a set of ornate purple-and-gold UI icons
```

## Негатив

```
text, letters, watermark, frame, border, multiple objects, cropped, blurry, photo-realistic, flat vector clipart, character wearing the item, hands
```

Редкость задаётся в конце промта: обычный — без свечения, редкий — синее, эпический — фиолетовое, легендарный — золотое сияние.

## 🪄 Посохи

- **gear-staff_oak** — Посох ученика (обычный, ур. 1): `a simple apprentice wizard staff of pale oak wood with a small leather-wrapped grip and a tiny glowing violet bead at the top, no special aura, matte simple materials, grey rim`
- **gear-staff_fang** — Клыкастый посох (редкий, ур. 3): `a gnarled wooden staff crowned with two curved wolf fangs bound by leather cord, faint blue glow between the fangs, subtle blue magical glow`
- **gear-staff_ore** — Рудный жезл (редкий, ур. 5): `a short sturdy wand-staff of dark forged iron with raw ore chunks fused into its head and a glowing amethyst socket, subtle blue magical glow`
- **gear-staff_scale** — Драконий посох (эпический, ур. 8): `a dragon-scale staff, red-black draconic scales wrapped around a metal shaft, a burning ember orb held in a claw-shaped head, strong purple magical aura with sparks`
- **gear-staff_star** — Звёздный посох (легендарный, ур. 12): `a legendary celestial staff of white-gold with a floating starburst crystal at its tip, orbiting star dust and a purple cosmic glow, brilliant golden aura, radiant light rays and floating sparkles`

## 🧥 Мантии

- **gear-robe_hide** — Мантия ученика (обычный, ур. 1): `a plain apprentice mage robe of brown leather and rough cloth with a hood and a small purple clasp, no special aura, matte simple materials, grey rim`
- **gear-robe_wolf** — Волчья мантия (редкий, ур. 3): `a hooded mage robe trimmed with gray wolf fur and leather straps, fang-shaped clasps, dark teal fabric, subtle blue magical glow`
- **gear-robe_bone** — Костяная мантия (редкий, ур. 5): `a dark mage robe reinforced with bone plates on the shoulders and chest, stitched with sinew, faint cold blue glow, subtle blue magical glow`
- **gear-robe_scale** — Мантия из чешуи (эпический, ур. 8): `an ornate mage robe covered in overlapping red-green dragon scales with golden trim and a high collar, strong purple magical aura with sparks`
- **gear-robe_star** — Одеяние звёзд (легендарный, ур. 12): `a legendary flowing midnight-blue robe with a starry galaxy pattern, glowing gold embroidery and floating star dust, brilliant golden aura, radiant light rays and floating sparkles`

## 📿 Амулеты

- **gear-amu_fang** — Клык-оберег (обычный, ур. 2): `a simple talisman: a single large wolf fang on a leather cord with a small gold bead, no special aura, matte simple materials, grey rim`
- **gear-amu_slime** — Амулет трясины (редкий, ур. 4): `a round amulet holding glowing toxic-green slime inside a bone-and-bronze frame, hanging from a cord, subtle blue magical glow`
- **gear-amu_crystal** — Кристальный амулет (редкий, ур. 6): `a pendant with a large faceted violet crystal in a golden claw setting on a fine gold chain, subtle blue magical glow`
- **gear-amu_ember** — Огненное сердце (эпический, ур. 9): `a pendant with a smoldering volcanic heart stone, glowing red cracks, in a blackened iron setting with tiny flames, strong purple magical aura with sparks`
- **gear-amu_star** — Звёздная слеза (легендарный, ур. 12): `a legendary teardrop-shaped star crystal pendant, shimmering silver-gold, with a tiny galaxy inside and cosmic sparkles, brilliant golden aura, radiant light rays and floating sparkles`

## 💍 Кольца

- **gear-ring_fang** — Кольцо охотника (обычный, ур. 2): `a rough hunter ring of leather-wrapped bronze with a small fang set on top, no special aura, matte simple materials, grey rim`
- **gear-ring_ore** — Рудное кольцо (редкий, ур. 5): `a heavy gray metal ring with a rough ore nugget as a stone, engraved with simple runes, subtle blue magical glow`
- **gear-ring_scale** — Кольцо чешуи (эпический, ур. 8): `a ring formed from small dragon scales with a green-gold sheen and a thin golden band, strong purple magical aura with sparks`
- **gear-ring_ember** — Кольцо пламени (эпический, ур. 10): `a black metal ring with a glowing orange ember gem and small flames licking up from the setting, strong purple magical aura with sparks`
- **gear-ring_star** — Кольцо звёздных дорог (легендарный, ур. 12): `a legendary silver ring with a glowing star-dust gem and a thin ring of stars orbiting it, cosmic purple glow, brilliant golden aura, radiant light rays and floating sparkles`

## ⚔️ Снаряжение арены (покупается за жетоны, PvP)

Общий стиль тот же; сверху гладиаторский мотив: тёмная сталь, алый и золотой акценты, арена-эмблема (скрещённые жезлы) на каждом предмете.

- **gear-staff_duel** — Посох дуэлянта (эпический, ур. 8, 120 жетонов): `a dueling mage staff of dark steel with a crimson crystal and a small golden crossed-wands emblem near the head, sharp elegant shape, strong purple magical aura with sparks`
- **gear-staff_champ** — Посох чемпиона (легендарный, ур. 12, 380 жетонов): `a legendary champion's staff topped with a golden laurel wreath around a blazing white-gold orb, arena crest on the shaft, brilliant golden aura, radiant light rays and floating sparkles`
- **gear-robe_duel** — Мантия бойца арены (эпический, ур. 8, 120 жетонов): `a combat mage robe with dark steel shoulder guards, crimson lining and a gold arena emblem on the chest, battle-worn but ornate, strong purple magical aura with sparks`
- **gear-robe_champ** — Мантия чемпиона (легендарный, ур. 12, 380 жетонов): `a legendary champion's royal robe, deep crimson and gold with a flowing cape, laurel embroidery and a glowing crown emblem, brilliant golden aura, radiant light rays and floating sparkles`
- **gear-amu_duel** — Амулет гладиатора (эпический, ур. 9, 100 жетонов): `a round gladiator medallion of dark steel with a gold lion head and a red gem in the center, on a thick chain, strong purple magical aura with sparks`
- **gear-ring_champ** — Кольцо победителя (легендарный, ур. 12, 350 жетонов): `a legendary golden victor's ring shaped like a laurel wreath with a radiant white-gold gem, tiny sparks around, brilliant golden aura, radiant light rays and floating sparkles`
