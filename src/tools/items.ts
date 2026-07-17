import { z } from "zod";
import type { ZabbixTool } from "./index.js";

const limitSchema = z.number().int().min(1).max(1000).default(50);
const outputSchema = z
  .union([z.literal("extend"), z.literal("count"), z.array(z.string())])
  .default("extend");

const itemGetSchema = z.object({
  hostids: z.array(z.string()).optional(),
  itemids: z.array(z.string()).optional(),
  groupids: z.array(z.string()).optional(),
  search_key: z.string().optional(),
  monitored: z.boolean().default(true),
  output: outputSchema,
  limit: limitSchema,
});

export const itemGetTool: ZabbixTool<typeof itemGetSchema> = {
  name: "zabbix_item_get",
  description:
    "Lista items (métricas) configurados. search_key faz busca livre no campo key_ (ex: 'cpu.util', 'vm.memory.size'). monitored=true filtra items ativos.",
  schema: itemGetSchema,
  async handler(input, client) {
    const parsed = itemGetSchema.parse(input);
    const params: Record<string, unknown> = {
      output: parsed.output,
      limit: parsed.limit,
      monitored: parsed.monitored,
    };
    if (parsed.hostids) params.hostids = parsed.hostids;
    if (parsed.itemids) params.itemids = parsed.itemids;
    if (parsed.groupids) params.groupids = parsed.groupids;
    if (parsed.search_key) params.search = { key_: parsed.search_key };
    return client.call("item.get", params);
  },
};

const historyTypeSchema = z.union([
  z.literal(0),
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
]);

const historyGetSchema = z.object({
  itemids: z.array(z.string()).min(1),
  history: historyTypeSchema.default(3),
  time_from: z.number().int().positive().optional(),
  time_till: z.number().int().positive().optional(),
  sortfield: z.literal("clock").default("clock"),
  sortorder: z.union([z.literal("ASC"), z.literal("DESC")]).default("DESC"),
  limit: limitSchema,
});

export const historyGetTool: ZabbixTool<typeof historyGetSchema> = {
  name: "zabbix_history_get",
  description:
    "Retorna histórico de valores de um item. Tipos: 0=float, 1=char, 2=log, 3=integer (default), 4=text. time_from/time_till em Unix timestamp. itemids é obrigatório.",
  schema: historyGetSchema,
  async handler(input, client) {
    const parsed = historyGetSchema.parse(input);
    const params: Record<string, unknown> = {
      output: "extend",
      itemids: parsed.itemids,
      history: parsed.history,
      sortfield: parsed.sortfield,
      sortorder: parsed.sortorder,
      limit: parsed.limit,
    };
    if (parsed.time_from !== undefined) params.time_from = parsed.time_from;
    if (parsed.time_till !== undefined) params.time_till = parsed.time_till;
    return client.call("history.get", params);
  },
};
