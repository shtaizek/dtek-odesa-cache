#!/usr/bin/env bash
set -euo pipefail

cd /home/stas/dtek-odesa-cache
/usr/bin/node scrape.mjs

if ! git diff --quiet dtek-fact.json; then
  git add dtek-fact.json
  git commit -m "chore: update dtek-fact.json ($(date '+%Y-%m-%d %H:%M'))"
  git push
else
  echo "[INFO] Без змін у dtek-fact.json"
fi
