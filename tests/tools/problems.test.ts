import { describe, it, expect, vi } from "vitest";
import {
  problemGetTool,
  triggerGetTool,
} from "../../src/tools/problems.js";
import { ZabbixClient } from "../../src/zabbix-client.js";

function mockClient(result: unknown) {
  const client = new ZabbixClient({ url: "https://x", token: "t" });
  vi.spyOn(client, "call").mockResolvedValue(result);
  return client;
}

describe("problemGetTool", () => {
  it("calls problem.get with defaults", async () => {
    const client = mockClient([]);
    await problemGetTool.handler({}, client);

    expect(client.call).toHaveBeenCalledWith("problem.get", {
      output: "extend",
      limit: 50,
      recent: false,
    });
  });

  it("forwards severities, hostids, time_from, acknowledged", async () => {
    const client = mockClient([]);
    await problemGetTool.handler(
      {
        severities: [4, 5],
        hostids: ["100"],
        time_from: 1700000000,
        acknowledged: false,
        recent: true,
      },
      client,
    );

    expect(client.call).toHaveBeenCalledWith("problem.get", {
      output: "extend",
      limit: 50,
      severities: [4, 5],
      hostids: ["100"],
      time_from: 1700000000,
      acknowledged: false,
      recent: true,
    });
  });

  it("rejects invalid severity values", () => {
    const parsed = problemGetTool.schema.safeParse({ severities: [99] });
    expect(parsed.success).toBe(false);
  });
});

describe("triggerGetTool", () => {
  it("defaults monitored=true and only_true=false", async () => {
    const client = mockClient([]);
    await triggerGetTool.handler({}, client);

    expect(client.call).toHaveBeenCalledWith("trigger.get", {
      output: "extend",
      limit: 50,
      monitored: true,
      only_true: false,
    });
  });

  it("forwards min_severity and hostids", async () => {
    const client = mockClient([]);
    await triggerGetTool.handler(
      { min_severity: 3, hostids: ["100"], only_true: true },
      client,
    );

    expect(client.call).toHaveBeenCalledWith("trigger.get", {
      output: "extend",
      limit: 50,
      monitored: true,
      only_true: true,
      min_severity: 3,
      hostids: ["100"],
    });
  });
});
