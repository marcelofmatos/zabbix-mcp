import { z } from "zod";
import type { ZabbixTool } from "./index.js";

const limitSchema = z.number().int().min(1).max(1000).default(50);
const outputSchema = z
  .union([z.literal("extend"), z.literal("count"), z.array(z.string())])
  .default("extend");

const hostGetSchema = z.object({
  hostids: z.array(z.string()).optional(),
  groupids: z.array(z.string()).optional(),
  status: z.union([z.literal(0), z.literal(1)]).optional(),
  output: outputSchema,
  limit: limitSchema,
});

export const hostGetTool: ZabbixTool<typeof hostGetSchema> = {
  name: "zabbix_host_get",
  description:
    "Lista hosts do Zabbix com filtros opcionais (hostids, groupids, status). status: 0=monitored, 1=unmonitored.",
  schema: hostGetSchema,
  async handler(input, client) {
    const parsed = hostGetSchema.parse(input);
    const params: Record<string, unknown> = {
      output: parsed.output,
      limit: parsed.limit,
    };
    if (parsed.groupids) params.groupids = parsed.groupids;
    if (parsed.hostids) params.hostids = parsed.hostids;
    if (parsed.status !== undefined) params.status = parsed.status;
    return client.call("host.get", params);
  },
};

const hostSearchSchema = z
  .object({
    name: z.string().optional(),
    host: z.string().optional(),
    ip: z.string().optional(),
    searchWildcardsEnabled: z.boolean().default(false),
    output: outputSchema,
    limit: limitSchema,
  })
  .refine((v) => v.name || v.host || v.ip, {
    message: "Pelo menos um de name/host/ip deve ser fornecido.",
  });

export const hostSearchTool: ZabbixTool<typeof hostSearchSchema> = {
  name: "zabbix_host_search",
  description:
    "Busca livre por hosts. Filtros: name (visible name), host (technical name), ip. Use searchWildcardsEnabled=true para usar * como wildcard.",
  schema: hostSearchSchema,
  async handler(input, client) {
    const parsed = hostSearchSchema.parse(input);
    const search: Record<string, string> = {};
    if (parsed.name) search.name = parsed.name;
    if (parsed.host) search.host = parsed.host;
    if (parsed.ip) search.ip = parsed.ip;
    return client.call("host.get", {
      output: parsed.output,
      limit: parsed.limit,
      search,
      searchWildcardsEnabled: parsed.searchWildcardsEnabled,
    });
  },
};
