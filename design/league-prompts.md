# Промты значков лиг арены и иконок интерфейса арены

**Формат:** как в `design/icon-prompts.md`: квадрат 1:1, 512×512, один значок по центру (~80% кадра), без подписей и рамок, фон прозрачный или чисто белый.
**Имя файла:** `design/icons-new/<имя>.png` (имя из заголовка). В игре иконки подключаются по имени (`league-<id>`, `ui-arena`, `ui-ticket`, `ui-token`); пока файла нет, показывается эмодзи.

## Общий стиль (вставлять в начало каждого промта)

```
Game rank badge icon for a dark fantasy mobile RPG, glossy hand-painted style, soft thick outline, rich purple and gold magical accents,
strong rim light and subtle glow, single emblem centered and filling about 80% of a square 1:1 canvas,
plain background, no text, no letters, no numbers, consistent with a set of ornate purple-and-gold UI icons
```

Каждая следующая лига богаче предыдущей: больше деталей, крыльев и свечения, но форма значка (щит с полумесяцем и скрещёнными жезлами) общая.

## Лиги

- **league-bronze** — Бронза (0+ кубков): `a shield-shaped rank badge made of dull bronze with a small crescent moon and two crossed wands, simple design, no glow, matte warm brown metal`
- **league-silver** — Серебро (300+): `a shield-shaped rank badge made of polished silver with a crescent moon and two crossed wands, small engraved rim, soft white-blue glow`
- **league-gold** — Золото (700+): `a shield-shaped rank badge made of shiny gold with a crescent moon and two crossed wands, small wings on the sides, warm golden glow`
- **league-platinum** — Платина (1200+): `a shield-shaped rank badge of platinum with cool blue-white sheen, crescent moon and crossed wands, ornate wings and a small cyan gem on top, shimmering glow`
- **league-diamond** — Алмаз (1900+): `a shield-shaped rank badge crusted with large faceted blue diamonds, crescent moon and crossed wands, big feathered wings, crystal sparkles, bright cyan aura`
- **league-archmage** — Архимаг (2800+): `a legendary rank badge: an ornate gold-and-violet crown above a shield with a glowing crescent moon and crossed wands, huge radiant wings, floating stars, brilliant golden and purple aura, radiant light rays`

## Иконки интерфейса арены

- **ui-arena** — Арена: `two crossed magic wands over a round arena shield with a small purple flame, simple emblem`
- **ui-ticket** — Билет арены: `a small ornate purple-and-gold ticket with a star seal and punched edges`
- **ui-token** — Жетон арены: `a round gold arena token coin with an embossed crossed-wands emblem and a purple gem in the center`
