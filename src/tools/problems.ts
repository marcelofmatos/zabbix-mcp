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

const problemGetSchema = z.object({
  hostids: z.array(z.string()).optional(),
  severities: z.array(severitySchema).optional(),
  time_from: z.number().int().positive().optional(),
  time_till: z.number().int().positive().optional(),
  acknowledged: z.boolean().optional(),
  recent: z.boolean().default(false),
  output: outputSchema,
  limit: limitSchema,
});

export const problemGetTool: ZabbixTool<typeof problemGetSchema> = {
  name: "zabbix_problem_get",
  description:
    "Lista problems (alertas) ativos do Zabbix. Severities: 0=not_classified, 1=info, 2=warning, 3=average, 4=high, 5=disaster. recent=true inclui problemas resolvidos recentemente.",
  schema: problemGetSchema,
  async handler(input, client) {
    const parsed = problemGetSchema.parse(input);
    const params: Record<string, unknown> = {
      output: parsed.output,
      limit: parsed.limit,
      recent: parsed.recent,
    };
    if (parsed.hostids) params.hostids = parsed.hostids;
    if (parsed.severities) params.severities = parsed.severities;
    if (parsed.time_from !== undefined) params.time_from = parsed.time_from;
    if (parsed.time_till !== undefined) params.time_till = parsed.time_till;
    if (parsed.acknowledged !== undefined)
      params.acknowledged = parsed.acknowledged;
    return client.call("problem.get", params);
  },
};

const triggerGetSchema = z.object({
  hostids: z.array(z.string()).optional(),
  groupids: z.array(z.string()).optional(),
  min_severity: severitySchema.optional(),
  only_true: z.boolean().default(false),
  monitored: z.boolean().default(true),
  output: outputSchema,
  limit: limitSchema,
});

export const triggerGetTool: ZabbixTool<typeof triggerGetSchema> = {
  name: "zabbix_trigger_get",
  description:
    "Lista triggers configurados. only_true=true retorna apenas triggers em estado PROBLEM. monitored=true filtra triggers de hosts monitorados.",
  schema: triggerGetSchema,
  async handler(input, client) {
    const parsed = triggerGetSchema.parse(input);
    const params: Record<string, unknown> = {
      output: parsed.output,
      limit: parsed.limit,
      monitored: parsed.monitored,
      only_true: parsed.only_true,
    };
    if (parsed.hostids) params.hostids = parsed.hostids;
    if (parsed.groupids) params.groupids = parsed.groupids;
    if (parsed.min_severity !== undefined)
      params.min_severity = parsed.min_severity;
    return client.call("trigger.get", params);
  },
};
