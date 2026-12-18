#!/bin/sh
# Запуск бэкенда в фоне (токен подставляет conn); повторный запуск безопасен. Лог — ~/run/magic-server.log
curl -sf 127.0.0.1:4200/api/health >/dev/null && exit 0
cd "$(dirname "$0")/.." || exit 1
mkdir -p "$HOME/run"
setsid nohup /home/desk/claude-web/bin/conn exec MagicSchool Lunaris_Academy -- node server/server.js >> "$HOME/run/magic-server.log" 2>&1 &
