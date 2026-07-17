import { z } from "zod";
import type { ZabbixTool } from "./index.js";

const severitySchema = z.union([
  z.literal(0),
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
]);

const limitSchema = z.number().int().min(1).max(1000).default(50);
const outputSchema = z
  .union([z.literal("extend"), z.literal("count"), z.array(z.string())])
  .default("extend");

const eventGetSchema = z.object({
  eventids: z.array(z.string()).optional(),
  hostids: z.array(z.string()).optional(),
  groupids: z.array(z.string()).optional(),
  severities: z.array(severitySchema).optional(),
  value: z.union([z.literal(0), z.literal(1)]).optional(),
  time_from: z.number().int().positive().optional(),
  time_till: z.number().int().positive().optional(),
  acknowledged: z.boolean().optional(),
  sortfield: z
    .union([z.literal("eventid"), z.literal("clock")])
    .default("clock"),
  sortorder: z.union([z.literal("ASC"), z.literal("DESC")]).default("DESC"),
  output: outputSchema,
  limit: limitSchema,
});

export const eventGetTool: ZabbixTool<typeof eventGetSchema> = {
  name: "zabbix_event_get",
  description:
    "Lista events do Zabbix. value: 0=OK, 1=PROBLEM. Filtros temporais via time_from/time_till (Unix timestamp). acknowledged=true filtra apenas eventos já reconhecidos.",
  schema: eventGetSchema,
  async handler(input, client) {
    const parsed = eventGetSchema.parse(input);
    const params: Record<string, unknown> = {
      output: parsed.output,
      limit: parsed.limit,
      sortfield: parsed.sortfield,
      sortorder: parsed.sortorder,
    };
    if (parsed.eventids) params.eventids = parsed.eventids;
    if (parsed.hostids) params.hostids = parsed.hostids;
    if (parsed.groupids) params.groupids = parsed.groupids;
    if (parsed.severities) params.severities = parsed.severities;
    if (parsed.value !== undefined) params.value = parsed.value;
    if (parsed.time_from !== undefined) params.time_from = parsed.time_from;
    if (parsed.time_till !== undefined) params.time_till = parsed.time_till;
    if (parsed.acknowledged !== undefined)
      params.acknowledged = parsed.acknowledged;
    return client.call("event.get", params);
  },
};

const ackActionSchema = z.number().int().min(0).max(127);

const eventAcknowledgeSchema = z.object({
  eventids: z.array(z.string()).min(1),
  action: ackActionSchema.default(6),
  message: z.string().optional(),
});

export const eventAcknowledgeTool: ZabbixTool<
  typeof eventAcknowledgeSchema
> = {
  name: "zabbix_event_acknowledge",
  description:
    "Reconhece eventos no Zabbix. action é um bitmap: 1=close, 2=ack, 4=add_message, 8=change_severity, 16=unack, 32=suppress, 64=unsuppress. Default 6 = ack + add_message. Se action incluir 4, message é obrigatório.",
  schema: eventAcknowledgeSchema,
  async handler(input, client) {
    const parsed = eventAcknowledgeSchema.parse(input);
    const params: Record<string, unknown> = {
      eventids: parsed.eventids,
      action: parsed.action,
    };
    if (parsed.message) params.message = parsed.message;
    return client.call("event.acknowledge", params);
  },
};
