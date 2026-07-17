#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { zodToJsonSchema } from "zod-to-json-schema";
import { loadConfig } from "./config.js";
import { ZabbixClient } from "./zabbix-client.js";
import { ZabbixApiError } from "./errors.js";
import { tools } from "./tools/index.js";

async function main() {
  const config = loadConfig();
  const client = new ZabbixClient({
    url: config.url,
    token: config.token,
  });

  const server = new Server(
    { name: "zabbix-mcp", version: "0.1.0" },
    { capabilities: { tools: {} } },
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: tools.map((t) => ({
      name: t.name,
      description: t.description,
      inputSchema: zodToJsonSchema(t.schema, {
        target: "jsonSchema7",
        $refStrategy: "none",
      }) as Record<string, unknown>,
    })),
  }));

  server.setRequestHandler(CallToolRequestSchema, async (req) => {
    const tool = tools.find((t) => t.name === req.params.name);
    if (!tool) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Tool desconhecida: ${req.params.name}`,
          },
        ],
      };
    }

    const parsed = tool.schema.safeParse(req.params.arguments ?? {});
    if (!parsed.success) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Input inválido: ${parsed.error.message}`,
          },
        ],
      };
    }

    try {
      const result = await tool.handler(parsed.data, client);
      return {
        content: [
          { type: "text", text: JSON.stringify(result, null, 2) },
        ],
      };
    } catch (err) {
      const text =
        err instanceof ZabbixApiError
          ? `Zabbix API error (${err.code}): ${err.message}${err.data ? `\nData: ${JSON.stringify(err.data)}` : ""}`
          : err instanceof Error
            ? err.message
            : String(err);
      return {
        isError: true,
        content: [{ type: "text", text }],
      };
    }
  });

  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error(
    `[zabbix-mcp] ready (url=${config.url}, ${tools.length} tools)`,
  );
}

main().catch((err) => {
  console.error("[zabbix-mcp] fatal:", err);
  process.exit(1);
});
