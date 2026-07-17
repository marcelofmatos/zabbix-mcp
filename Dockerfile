# syntax=docker/dockerfile:1
# ─────────────────────────────────────────────────────────────────────────────
# zabbix-mcp — servidor MCP (stdio) para a API do Zabbix, exposto como
# streamable-HTTP (endpoint /mcp) via supergateway.
#
# Imagem GENÉRICA: o alvo (ZABBIX_URL) e o token vêm por env/secret em runtime.
# Nenhum segredo é embutido — a mesma imagem serve poprr / abstrakt / socialme.
# ─────────────────────────────────────────────────────────────────────────────

# ── build: compila o TypeScript para dist/ ──────────────────────────────────
FROM node:22-alpine AS build
WORKDIR /src
COPY package.json package-lock.json tsconfig.json ./
RUN npm ci
COPY src ./src
RUN npm run build

# ── runtime: deps de produção + supergateway + dist compilado ───────────────
FROM node:22-alpine
WORKDIR /srv/zabbix-mcp

# Só as dependências de produção do servidor + o supergateway (fixado), para não
# depender de `npx` (rede) em runtime no nó do swarm.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev \
 && npm install -g supergateway@3.4.3 \
 && npm cache clean --force

COPY --from=build /src/dist ./dist
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

# Versão vinda do CI (release-and-build passa APP_VERSION = tag SemVer).
ARG APP_VERSION=0.0.0
LABEL org.opencontainers.image.version="$APP_VERSION"

ENV ZABBIX_MCP_VERSION=$APP_VERSION \
    ZABBIX_TOKEN_FILE=/run/zabbix/token \
    MCP_PORT=8000 \
    MCP_PATH=/mcp

EXPOSE 8000
ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
