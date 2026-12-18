# Бэкенд Lunaris Academy

Node 22, без зависимостей. Хранение — SQLite (`node:sqlite`, файл `data.sqlite`).

- `GET /api/save`, `PUT /api/save` — облачное сохранение (заголовок `Authorization: tma <initData>`, версия защищает от перезаписи старым состоянием);
- `GET /api/top` — рейтинг по уровню;
- бот на long polling: `/start` показывает кнопку «Играть», выставляется кнопка меню.

Запуск: `TG_BOT_TOKEN=… node server/server.js` (порт 4200 (переменная MAGIC_PORT), слушает только 127.0.0.1; наружу — через Caddy, `/magic/api/*`).
