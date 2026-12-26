# Недостающие картинки (на 2026-12-22)

Сверка design/v0.*-prompts.md с файлами в src/assets и MISSING.md пакета lunaris-assets-current: нет 22 картинок. Пока файла нет, в игре показывается эмодзи-заглушка (`<GI ... fb>` / `pic()`).

Формат иконок: 1:1, 512x512, фон прозрачный или белый; кладём `design/other/<имя>.png` и запускаем `npm run other` (-> src/assets/ui/game/<имя>.webp). Общий стиль и негатив — в начале файла промтов.

## Иконки достижений и коллекций (18), промты: design/v0.14.0-ach-prompts.md

| Имя | Где используется | Промт (коротко) |
|---|---|---|
| `ach-elite` | Ach.vue: вкладка «Достижения», линия «Охотник на элиту» | a curved hunter dagger stuck in a scarred horned beast mask, red-violet glow |
| `ach-combo` | Ach.vue: вкладка «Достижения», линия «Мастер комбо» | two elemental orbs, orange fire and blue ice, colliding in a bright starburst explosion |
| `ach-stM` | Ach.vue: вкладка «Достижения», линия «Сеятель недугов» | a small bubbling flask releasing green poison smoke, an orange flame and a spark of lightning around it |
| `ach-twK` | Ach.vue: вкладка «Достижения», линия «Восхождение» | a stone spiral staircase rising into clouds with glowing steps and a small golden arrow pointing up |
| `ach-petLv` | Ach.vue: вкладка «Достижения», линия «Наставник» | a wise little owl wearing a tiny graduation cap on a stack of two books, gold and violet |
| `ach-breed` | Ach.vue: вкладка «Достижения», линия «Селекционер» | a double-helix strand in gold and green forming a heart, small egg at the bottom, sparkles |
| `ach-craftR` | Ach.vue: вкладка «Достижения», линия «Мастер редкостей» | a glowing blue sapphire gem set into a forged staff head on an anvil, orange sparks |
| `ach-craftE` | Ach.vue: вкладка «Достижения», линия «Эпический мастер» | a glowing violet amethyst hovering above a golden hammer, bursting stars, ornate |
| `ach-prof` | Ach.vue: вкладка «Достижения», линия «Мастер профессии» | a small master's apron with crossed tools: hammer, flask and quill, gold embroidery, violet gem |
| `ach-profN` | Ach.vue: вкладка «Достижения», линия «Мастер компонентов» | a rack of three small colored vials and an ingot, gold and violet glow, laboratory feel |
| `col-bos` | Ach.vue: вкладка «Коллекции», «Бестиарий: боссы» | a heavy dark book with a gold dragon-head clasp, violet glow around it, no text |
| `col-herb` | Ach.vue: вкладка «Коллекции», «Травы» | a framed herbarium pressed leaf and a small flower in a glass case, green and gold |
| `col-mat` | Ach.vue: вкладка «Коллекции», «Материалы» | a small velvet tray with a shiny ore chunk, a crystal and a fang, gold edge |
| `col-brew` | Ach.vue: вкладка «Коллекции», «Зелья и свитки» | a rack with a glowing potion bottle and a rolled scroll tied with a violet ribbon |
| `col-gear` | Ach.vue: вкладка «Коллекции», «Снаряжение по редкостям» | a staff and a ring crossing a tiny five-gem rainbow row of rarity stones in gray, green, blue, violet and gold |
| `ui-ach` | Профиль -> «Достижения» (Me.vue, заменить Icon quests), баннер, Альманах | a gold trophy-like star medal on a small pedestal with a violet gem, simple emblem |
| `ach-points` | Ach.vue: очки достижений | a glowing golden star point with a thin violet ring, sparkling |
| `ach-unknown` | Ach.vue: неизвестный монстр в бестиарии (вместо ❔) | a dark mysterious silhouette of a hooded creature with a glowing question-mark-like violet rune, dim, mysterious |

## Рейд-боссы (4), промты: design/v0.13.0-raid-prompts.md

Формат 4:3 (например 1536x1152), существо с фоном зоны, имя файла `design/monsters/boss-<id>.png` -> `npm run monsters` -> src/assets/monsters/boss-<id>.webp (`pic("boss-" + id)` в Raid.vue). В пакете только черновые наброски (drafts), они не подходят.

| Имя | Где используется | Промт (коротко) |
|---|---|---|
| `boss-rd_titan` | Raid.vue: карточка босса (Каменный титан Рагнар) | A mountain-sized stone titan made of cracked granite plates and glowing amber veins, heavy rock fists, a jagged crown of crystal spikes, small trees a... |
| `boss-rd_leviathan` | Raid.vue: карточка босса (Левиафан Бездны) | A gigantic abyssal leviathan rising from a dark swamp lake, serpent-like armored body with barnacles and glowing cyan lures, huge maw with rows of tee... |
| `boss-rd_wyrm` | Raid.vue: карточка босса (Пепельный змей Ашгар) | An enormous ash wyrm, long serpentine dragon with charred black scales and molten lava cracks glowing orange, smoke pouring from its jaws, wings of bu... |
| `boss-rd_shade` | Raid.vue: карточка босса (Теневой владыка Мор) | A towering shadow lord in a tattered black cloak made of living smoke, a faceless hood with two cold violet eyes, long skeletal clawed hands, a floati... |

## Косметика за Stars (пока CSS-рамки и эмодзи)

Сейчас рамки рисуются CSS (src/cosmetics.js), фоны — градиентами, титулы — текстом. Картинки заменят их позже: имя файла `cos-<id>` -> GI, 256x256 с прозрачным фоном (фоны профиля 768x256).

| Имя | Где используется | Промт (коротко) |
|---|---|---|
| `cos-fr_gold` | Avatar.vue: рамка поверх аватара | an ornate round golden ring frame with small engraved runes, transparent center, soft glow |
| `cos-fr_aurora` | Avatar.vue: рамка | a round frame of shimmering green and violet aurora ribbons with tiny stars, transparent center |
| `cos-fr_ember` | Avatar.vue: рамка | a round frame of glowing embers and dark iron with small flames, transparent center |
| `cos-fr_fest` | Avatar.vue: праздничная рамка | a round frame of holly, red ribbon and frosty crystals with tiny lights, transparent center |
| `cos-bg_night` | Me.vue: фон шапки профиля | a wide starry night sky over a magic academy tower, deep blue and violet, no text |
| `cos-bg_dawn` | Me.vue: фон шапки профиля | a wide warm dawn over a tall tower and hills, pink and orange sky, no text |
| `cos-bg_owl` | Me.vue: фон шапки профиля | a wide mossy forest clearing with a glowing snowy owl on a branch, green and gold light, no text |
| `ui-cos` | Me.vue: карточка «Косметика» | a small velvet pouch with a sparkling gold star and a frame corner, violet gem |
| `ui-back` | GemShop: набор возвращения | a travel backpack with a compass and a glowing violet ribbon, warm light |

## Брак в уже подключённых картинках (36)

В нарезке пакета фон убран не до конца: у этих webp по краям остаётся полупрозрачный тёмный прямоугольник (проверено на выборке визуально: prof-herb, gear-robe_temper, ach-rdD, enc-traveler, col-pet, enc-chest, blank_ring, enc-sphinx и др.). Игре это не мешает, но стоит пересобрать с чистой прозрачностью:

ach-rdD, arcane, blank_amu, blank_ring, buff-def, buff-gold, buff-sp, buff-xp, col-pet, curse, enc-altar, enc-camp, enc-chest, enc-elite, enc-sphinx, enc-spring, enc-trap, enc-traveler, enc-well, gear-amu_rune, gear-ring_arcane, gear-robe_temper, gear-staff_forge, nectar, pet-ash_drake, pet-sun_unicorn, prof-ench, prof-herb, prof-smith, rarity-legendary, rune, temper, tower-coin, ui-encounter, ui-prof, ui-reforge
