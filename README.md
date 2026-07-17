# zabbix-mcp

MCP server para acessar a API do Zabbix `https://monitor.c15.ligerosmart.com`.

## Tools expostas

| Tool | Descrição |
|------|-----------|
| `zabbix_host_get` | Lista hosts com filtros (hostids, groupids, status) |
| `zabbix_host_search` | Busca livre por hosts (name/host/ip + wildcards) |
| `zabbix_problem_get` | Problems ativos com filtros de severidade/tempo |
| `zabbix_trigger_get` | Triggers configurados (min_severity, only_true) |
| `zabbix_item_get` | Items/métricas (filtro por key_) |
| `zabbix_history_get` | Histórico numérico (itemids, time window) |
| `zabbix_event_get` | Events (OK/PROBLEM, severities, time window) |
| `zabbix_event_acknowledge` | Reconhecer eventos |

## Configuração

| Variável | Descrição | Default |
|----------|-----------|---------|
| `ZABBIX_URL` | Base URL (sem `/api_jsonrpc.php`) | `https://monitor.c15.ligerosmart.com` |
| `ZABBIX_TOKEN_FILE` | Caminho do arquivo do token | `/run/zabbix/token` |
| `ZABBIX_TOKEN` | Token da API direto por env (a imagem grava no `ZABBIX_TOKEN_FILE`) | — |
| `MCP_PORT` | Porta do endpoint HTTP (só na imagem Docker) | `8000` |
| `MCP_PATH` | Caminho do endpoint streamable-HTTP (só na imagem) | `/mcp` |

Forneça o token por **`ZABBIX_TOKEN_FILE`** (arquivo/secret montado) **ou** por
**`ZABBIX_TOKEN`** (env) — a imagem materializa o env num arquivo no start.

## Build & Run (local, stdio)

```bash
npm install
npm run build
npm test
ZABBIX_TOKEN_FILE=$(pwd)/.token node dist/index.js
```

## Docker (streamable-HTTP via supergateway)

A imagem embute o servidor + `supergateway`, expondo o MCP em `:8000/mcp`.

```bash
docker build -t ghcr.io/marcelofmatos/zabbix-mcp:local .
docker run --rm -p 8000:8000 \
  -e ZABBIX_URL=https://seu-zabbix.exemplo \
  -e ZABBIX_TOKEN=xxxxxxxx \
  ghcr.io/marcelofmatos/zabbix-mcp:local
# health: curl localhost:8000/health   |   MCP: http://localhost:8000/mcp
```

Imagens publicadas no GHCR pelo workflow **`Release and build`** (dispatch manual;
versiona SemVer via tags e dá push em `ghcr.io/marcelofmatos/zabbix-mcp`).

## Registrado em `~/.claude.json`

Como `zabbix-abstrakt` em `mcpServers`. Reiniciar o Claude Code para carregar.
