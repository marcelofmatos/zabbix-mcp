import type { z } from "zod";
import type { ZabbixClient } from "../zabbix-client.js";

export interface ZabbixTool<TSchema extends z.ZodTypeAny = z.ZodTypeAny> {
  name: string;
  description: string;
  schema: TSchema;
  handler: (
    input: z.infer<TSchema>,
    client: ZabbixClient,
  ) => Promise<unknown>;
}

export const tools: ZabbixTool[] = [];

export function register<TSchema extends z.ZodTypeAny>(
  tool: ZabbixTool<TSchema>,
): void {
  tools.push(tool as unknown as ZabbixTool);
}

import { hostGetTool, hostSearchTool } from "./hosts.js";

register(hostGetTool);
register(hostSearchTool);

import { problemGetTool, triggerGetTool } from "./problems.js";

register(problemGetTool);
register(triggerGetTool);

import { itemGetTool, historyGetTool } from "./items.js";

register(itemGetTool);
register(historyGetTool);

import { eventGetTool, eventAcknowledgeTool } from "./events.js";

register(eventGetTool);
register(eventAcknowledgeTool);
