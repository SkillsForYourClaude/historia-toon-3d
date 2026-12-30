#!/usr/bin/env bash
# Mac y Linux:  bash instalar.sh
cd "$(dirname "$0")" || exit 1
command -v node >/dev/null || { echo "Falta Node.js 18 o superior: https://nodejs.org  (Mac: brew install node)"; exit 1; }
exec node historia-toon-3d/instalar.mjs
