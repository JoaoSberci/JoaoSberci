#!/usr/bin/env bash
# Setup & diagnóstico do Minerador de Ofertas.
# Uso: bash setup.sh [--instalar]
#   --instalar  instala o Playwright + Chromium na pasta minerador/ se faltar
set -u
SKILL_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WS="${MINERADOR_WS:-$PWD/minerador}"
INSTALAR=0; [ "${1:-}" = "--instalar" ] && INSTALAR=1

ok()   { printf '  [OK]   %s\n' "$1"; }
falha(){ printf '  [FALTA] %s\n' "$1"; }
aviso(){ printf '  [AVISO] %s\n' "$1"; }

echo "== Minerador de Ofertas — diagnóstico =="
echo "Skill: $SKILL_DIR"
echo "Área de trabalho: $WS"
echo

echo "-- Ferramentas"
if command -v node >/dev/null 2>&1; then
  NV=$(node -v | sed 's/v//; s/\..*//')
  [ "$NV" -ge 18 ] && ok "Node $(node -v)" || falha "Node $(node -v) — precisa 18+"
else falha "Node.js (https://nodejs.org — versão 18 ou superior)"; fi
command -v ffmpeg >/dev/null 2>&1 && ok "ffmpeg (quadros dos vídeos)" || aviso "ffmpeg (opcional: para ver os vídeos vencedores quadro a quadro — https://ffmpeg.org)"
command -v whisper >/dev/null 2>&1 && ok "whisper (transcrição dos vídeos)" || aviso "whisper (opcional: pip install openai-whisper, para transcrever os vídeos)"
command -v python3 >/dev/null 2>&1 && ok "Python $(python3 --version 2>&1 | cut -d' ' -f2)" || aviso "Python 3 (só para a calculadora de funil)"

PW=0
if node -e "require('playwright')" >/dev/null 2>&1; then PW=1
elif [ -d "$WS/node_modules/playwright" ]; then PW=1; fi
if [ $PW -eq 1 ]; then ok "Playwright"
else
  falha "Playwright (necessário para minerar e analisar páginas)"
  if [ $INSTALAR -eq 1 ]; then
    mkdir -p "$WS" && (cd "$WS" && [ -f package.json ] || npm init -y >/dev/null) \
      && (cd "$WS" && npm i playwright >/dev/null && npx playwright install chromium) \
      && ok "Playwright instalado em $WS/node_modules" || falha "instalação do Playwright falhou"
  else
    echo "         → rode: bash \"$SKILL_DIR/scripts/setup.sh\" --instalar"
  fi
fi

echo
echo "-- Rede"
for h in www.facebook.com; do
  code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 "https://$h/ads/library/" 2>/dev/null); code=${code:-000}
  case "$code" in 2*|3*) ok "$h acessível ($code)";; *) falha "$h inacessível ($code) — mineração automática não vai funcionar daqui";; esac
done

echo
echo "-- Área de trabalho"
mkdir -p "$WS/mineracoes" "$WS/projetos" "$WS/paginas"
if [ ! -f "$WS/config.json" ]; then
  cp "$SKILL_DIR/templates/config.json" "$WS/config.json" && ok "config.json criado (edite pela opção 8)"
else ok "config.json existente"; fi
ok "pastas mineracoes/, projetos/, paginas/"
echo
echo "Dica: se o Playwright foi instalado em $WS, rode os scripts com NODE_PATH=\"$WS/node_modules\"."
