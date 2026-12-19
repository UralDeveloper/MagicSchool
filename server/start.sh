#!/bin/sh
# Запуск бэкенда в фоне (токен подставляет conn); повторный запуск безопасен. Лог — ~/run/magic-server.log
curl -sf 127.0.0.1:4200/api/health >/dev/null && exit 0
cd "$(dirname "$0")/.." || exit 1
mkdir -p "$HOME/run"
# токен админ-API (/admin/*) — из секретов админки; без него эндпойнты выключены
ENVF="$HOME/secrets/GameAdmin/admin.env"
if [ -f "$ENVF" ]; then MAGIC_ADMIN_TOKEN=$(sed -n 's/^MAGIC_ADMIN_TOKEN=//p' "$ENVF"); export MAGIC_ADMIN_TOKEN; fi
setsid nohup /home/desk/claude-web/bin/conn exec MagicSchool Lunaris_Academy -- node server/server.js >> "$HOME/run/magic-server.log" 2>&1 &
