#!/usr/bin/env bash
# Prepara la máquina de GitHub Actions para los agentes:
# dependencias, navegador, etiquetas y juego + servidor arrancados.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

mkdir -p .agentes-tmp/evidencias .agentes-tmp/logs .agentes-tmp/scripts

echo "::group::Dependencias"
npm ci
npm ci --prefix server
echo "::endgroup::"

echo "::group::Navegador para Playwright"
npx playwright install --with-deps chromium
echo "::endgroup::"

echo "::group::Etiquetas de GitHub"
bash .github/agentes/etiquetas.sh || echo "No se pudieron crear las etiquetas (no es grave)"
echo "::endgroup::"

git config user.name "grupo-agentico[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"

bash .github/agentes/servir.sh
