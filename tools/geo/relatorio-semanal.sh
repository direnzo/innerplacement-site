#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/../.."
PYTHON="${INNER_GEO_PYTHON:-$HOME/.local/share/innerplacement-mcp/oauth-login/bin/python}"

if [[ ! -x "$PYTHON" ]]; then
  echo "Python autenticado não encontrado em $PYTHON. Confirme os MCPs do Google ou informe INNER_GEO_PYTHON." >&2
  exit 1
fi

exec "$PYTHON" tools/geo/weekly_report.py "$@"
