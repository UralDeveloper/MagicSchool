# Промты для кликера «Кристалл Луны» и магазина алмазов

**Формат:** как в `design/icon-prompts.md` и `design/equipment-prompts.md`: квадрат 1:1, 512×512, один предмет по центру (~80% кадра), без подписей и рамок, фон прозрачный или чисто белый.
**Имя файла:** `design/other/<имя>.png` (имя из заголовка промта), затем `npm run other` подключит как `src/assets/ui/game/<имя>.webp`. Пока файла нет, показывается эмодзи.

## Общий стиль (вставлять в начало каждого промта)

```
Game item icon for a dark fantasy mobile RPG, glossy hand-painted style, soft thick outline, rich purple and gold magical accents,
strong rim light and subtle glow, single object centered and filling about 80% of a square 1:1 canvas,
plain background, no text, no frame, no border, no cast shadow, consistent with a set of ornate purple-and-gold UI icons
```

## Негатив

```
text, letters, watermark, frame, border, multiple objects, cropped, blurry, photo-realistic, flat vector clipart
```

## Кристалл (главный экран кликера)

- **clicker-crystal** — основной кристалл: `a large faceted moon crystal, pale violet and silver, floating, calm inner glow, subtle sparkles`
- **clicker-crystal-hit** — состояние нажатия: `the same large faceted moon crystal slightly squashed, bright white-gold flash inside, tiny shards flying outward`
- **clicker-crystal-low** — разряженный: `the same moon crystal dim and greyish, cracks of faint light, almost no glow`
- **clicker-crystal-full** — полная энергия: `the same moon crystal radiating intense violet and gold light, orbiting small sparks, rim light`
- **clicker-shard** — осколок (валюта, мелкая иконка): `a single small sharp crystal shard, violet with golden edge highlight, simple readable silhouette`

## Магазин алмазов (имя gem-<id>)

- **gem-g_energy** — Полная энергия: `Энергия до максимума; game item icon, purple-and-gold, themed object matching the name`
- **gem-g_luck** — Удача: `Двойная добыча со следующей победы; game item icon, purple-and-gold, themed object matching the name`
- **gem-g_heal** — Набор лечения: `Зелье лечения ×5; game item icon, purple-and-gold, themed object matching the name`
- **gem-g_mana** — Набор маны: `Зелье маны ×5; game item icon, purple-and-gold, themed object matching the name`
- **gem-g_hpbig** — Большие зелья: `Большое лечение ×3; game item icon, purple-and-gold, themed object matching the name`
- **gem-g_scroll** — Свитки огня: `Свиток Огненного шара ×2; game item icon, purple-and-gold, themed object matching the name`
- **gem-g_invis** — Невидимость: `Зелье невидимости ×2; game item icon, purple-and-gold, themed object matching the name`
- **gem-g_matA** — Пачка дерева и шкур: `Древесина ×10, шкура ×6; game item icon, purple-and-gold, themed object matching the name`
- **gem-g_matB** — Пачка руды и костей: `Руда ×5, кость ×3; game item icon, purple-and-gold, themed object matching the name`
- **gem-g_matC** — Драконий набор: `Чешуя ×2, уголь ×2; game item icon, purple-and-gold, themed object matching the name`
- **gem-g_matD** — Звёздный набор: `Звёздная пыль ×2, кристалл ×2; game item icon, purple-and-gold, themed object matching the name`
- **gem-g_bag** — Расширение сумки: `+; game item icon, purple-and-gold, themed object matching the name`
- **gem-g_plot** — Дополнительная грядка: `Ещё одна грядка в саду; game item icon, purple-and-gold, themed object matching the name`
- **gem-g_title1** — Титул «Лунный странник»: `Косметика: новый титул; game item icon, purple-and-gold, themed object matching the name`
- **gem-g_title2** — Титул «Звёздный магнат»: `Косметика: новый титул; game item icon, purple-and-gold, themed object matching the name`

## Магазин кликера, расходники и косметика (имя clicker-<id>)

- **clicker-c_hp** — Большое лечение ×5: `an item icon for «Большое лечение ×5», violet crystal accents`
- **clicker-c_mp** — Большая мана ×5: `an item icon for «Большая мана ×5», violet crystal accents`
- **clicker-c_invis** — Невидимость ×2: `an item icon for «Невидимость ×2», violet crystal accents`
- **clicker-c_meteor** — Свиток Метеора ×2: `an item icon for «Свиток Метеора ×2», violet crystal accents`
- **clicker-c_dust** — Звёздная пыль ×3: `an item icon for «Звёздная пыль ×3», violet crystal accents`
- **clicker-c_scale** — Драконья чешуя ×3: `an item icon for «Драконья чешуя ×3», violet crystal accents`
- **clicker-c_gem3** — Алмазы ×3: `an item icon for «Алмазы ×3», violet crystal accents`
- **clicker-c_gem8** — Алмазы ×8: `an item icon for «Алмазы ×8», violet crystal accents`
- **clicker-c_luck** — Удача: `an item icon for «Удача», violet crystal accents`
- **clicker-c_tk** — Билеты арены ×3: `an item icon for «Билеты арены ×3», violet crystal accents`
- **clicker-c_title1** — Титул «Собиратель осколков»: `an item icon for «Титул «Собиратель осколков»», violet crystal accents`
- **clicker-c_title2** — Титул «Повелитель граней»: `an item icon for «Титул «Повелитель граней»», violet crystal accents`

## Эксклюзивное снаряжение кликера (имя gear-<id>, стиль как в equipment-prompts.md; редкость: эпик — фиолетовое свечение, редкий — синее)

- **gear-ck_staff** — Посох лунной грани (weapon): `a staff topped with a faceted moon crystal, silver shaft, violet glow`
- **gear-ck_staff2** — Жезл призмы (weapon): `a slender rod with a prism of split light at the tip`
- **gear-ck_robe** — Мантия осколков (robe): `a deep violet robe with embroidered crystal shards and silver trim`
- **gear-ck_amu** — Сердце кристалла (amulet): `an amulet with a heart-shaped faceted crystal on a silver chain`
- **gear-ck_ring** — Кольцо отражений (ring): `a ring with a mirror-polished crystal facets and violet sparkle`
