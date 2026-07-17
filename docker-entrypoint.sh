#!/bin/sh
# ─────────────────────────────────────────────────────────────────────────────
# Materializa o token do Zabbix e sobe o servidor MCP (stdio) exposto como
# streamable-HTTP via supergateway.
#
# Token — duas formas, nesta ordem:
#   1. Secret montado: se ZABBIX_TOKEN_FILE já existir (ex.: docker secret), usa-o.
#   2. Env ZABBIX_TOKEN: se não houver arquivo, grava o token nele (chmod 600).
# Assim a mesma imagem funciona com secret de swarm OU com env na stack.
# ─────────────────────────────────────────────────────────────────────────────
set -e

: "${ZABBIX_TOKEN_FILE:=/run/zabbix/token}"
: "${MCP_PORT:=8000}"
: "${MCP_PATH:=/mcp}"

if [ ! -f "$ZABBIX_TOKEN_FILE" ]; then
  if [ -n "$ZABBIX_TOKEN" ]; then
    mkdir -p "$(dirname "$ZABBIX_TOKEN_FILE")"
    printf '%s' "$ZABBIX_TOKEN" > "$ZABBIX_TOKEN_FILE"
    chmod 600 "$ZABBIX_TOKEN_FILE"
  else
    echo "zabbix-mcp: nenhum token — defina ZABBIX_TOKEN ou monte ZABBIX_TOKEN_FILE" >&2
    exit 1
  fi
fi

# ZABBIX_TOKEN não precisa continuar no ambiente do processo do servidor.
unset ZABBIX_TOKEN

exec supergateway \
  --stdio 'node /srv/zabbix-mcp/dist/index.js' \
  --outputTransport streamableHttp \
  --stateful \
  --streamableHttpPath "$MCP_PATH" \
  --sessionTimeout 1800000 \
  --port "$MCP_PORT" \
  --logLevel info \
  --healthEndpoint /health
