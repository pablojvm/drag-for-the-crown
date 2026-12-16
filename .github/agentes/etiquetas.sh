#!/usr/bin/env bash
# Crea (o actualiza) las etiquetas que usan los agentes. Necesita GH_TOKEN.
set -uo pipefail
crear() { gh label create "$1" --color "$2" --description "$3" --force >/dev/null && echo "  etiqueta: $1"; }
crear "agentes"         "5319e7" "Creado o gestionado por el grupo agéntico"
crear "gravedad:alta"   "b60205" "Rompe la partida o pierde progreso"
crear "gravedad:media"  "d93f0b" "Molesta mucho pero se puede seguir"
crear "gravedad:baja"   "fbca04" "Estético o menor"
crear "area:front"      "1d76db" "Interfaz, pantallas, responsive"
crear "area:logica-mp"  "0e8a16" "Lógica de juego y multijugador"
crear "en-curso"        "c5def5" "Un agente está trabajando en ello"
crear "pr-lista"        "0e8a16" "Hay PR validada por QA esperando a Pablo"
crear "necesita-pablo"  "e99695" "Los agentes no han podido resolverlo solos"
crear "lore"            "f9d0c4" "Fidelidad a Drag Race"
crear "propuesta"       "bfdadc" "Sugerencia, no se aplica sin visto bueno"
