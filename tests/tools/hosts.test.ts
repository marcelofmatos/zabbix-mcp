import { describe, it, expect, vi, beforeEach } from "vitest";
import { hostGetTool, hostSearchTool } from "../../src/tools/hosts.js";
import { ZabbixClient } from "../../src/zabbix-client.js";

function mockClient(result: unknown) {
  const client = new ZabbixClient({ url: "https://x", token: "t" });
  vi.spyOn(client, "call").mockResolvedValue(result);
  return client;
}

describe("hostGetTool", () => {
  it("calls host.get with default output=extend and limit=50", async () => {
    const client = mockClient([{ hostid: "1" }]);

    await hostGetTool.handler({}, client);

    expect(client.call).toHaveBeenCalledWith("host.get", {
      output: "extend",
      limit: 50,
    });
  });

  it("forwards groupids, hostids and status", async () => {
    const client = mockClient([]);

    await hostGetTool.handler(
      { groupids: ["4"], hostids: ["100"], status: 0, limit: 100 },
      client,
    );

    expect(client.call).toHaveBeenCalledWith("host.get", {
      output: "extend",
      limit: 100,
      groupids: ["4"],
      hostids: ["100"],
      status: 0,
    });
  });

  it("rejects limit > 1000 via schema", () => {
    const parsed = hostGetTool.schema.safeParse({ limit: 5000 });
    expect(parsed.success).toBe(false);
  });
});

describe("hostSearchTool", () => {
  it("calls host.get with search filters and wildcards enabled", async () => {
    const client = mockClient([]);

    await hostSearchTool.handler(
      { name: "web", searchWildcardsEnabled: true },
      client,
    );

    expect(client.call).toHaveBeenCalledWith("host.get", {
      output: "extend",
      limit: 50,
      search: { name: "web" },
      searchWildcardsEnabled: true,
    });
  });

  it("requires at least one search field", () => {
    const parsed = hostSearchTool.schema.safeParse({});
    expect(parsed.success).toBe(false);
  });
});
