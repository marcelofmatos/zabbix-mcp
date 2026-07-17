import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { ZabbixClient } from "../src/zabbix-client.js";
import { ZabbixApiError } from "../src/errors.js";

describe("ZabbixClient", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function okResponse(result: unknown) {
    return {
      ok: true,
      status: 200,
      json: async () => ({ jsonrpc: "2.0", result, id: 1 }),
      text: async () => "",
    };
  }

  function errorResponse(code: number, message: string, data?: unknown) {
    return {
      ok: true,
      status: 200,
      json: async () => ({
        jsonrpc: "2.0",
        error: { code, message, data },
        id: 1,
      }),
      text: async () => "",
    };
  }

  it("sends POST to <url>/api_jsonrpc.php with Bearer auth", async () => {
    fetchMock.mockResolvedValueOnce(okResponse([{ hostid: "1" }]));
    const client = new ZabbixClient({
      url: "https://zbx.example.com",
      token: "tkn",
    });

    await client.call("host.get", { output: "extend" });

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://zbx.example.com/api_jsonrpc.php");
    expect(init.method).toBe("POST");
    expect(init.headers["Content-Type"]).toBe("application/json-rpc");
    expect(init.headers["Authorization"]).toBe("Bearer tkn");
  });

  it("sends correct JSON-RPC 2.0 envelope", async () => {
    fetchMock.mockResolvedValueOnce(okResponse([]));
    const client = new ZabbixClient({
      url: "https://zbx.example.com",
      token: "tkn",
    });

    await client.call("host.get", { output: "extend" });

    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.jsonrpc).toBe("2.0");
    expect(body.method).toBe("host.get");
    expect(body.params).toEqual({ output: "extend" });
    expect(typeof body.id).toBe("number");
  });

  it("increments request id between calls", async () => {
    fetchMock.mockResolvedValue(okResponse([]));
    const client = new ZabbixClient({
      url: "https://zbx.example.com",
      token: "tkn",
    });

    await client.call("host.get", {});
    await client.call("host.get", {});

    const id1 = JSON.parse(fetchMock.mock.calls[0][1].body).id;
    const id2 = JSON.parse(fetchMock.mock.calls[1][1].body).id;
    expect(id2).toBe(id1 + 1);
  });

  it("returns result on success", async () => {
    const expected = [{ hostid: "10084", host: "Zabbix server" }];
    fetchMock.mockResolvedValueOnce(okResponse(expected));
    const client = new ZabbixClient({
      url: "https://zbx.example.com",
      token: "tkn",
    });

    const result = await client.call<typeof expected>("host.get", {});

    expect(result).toEqual(expected);
  });

  it("throws ZabbixApiError when response has error", async () => {
    fetchMock.mockResolvedValueOnce(
      errorResponse(-32602, "Invalid params.", "extra detail"),
    );
    const client = new ZabbixClient({
      url: "https://zbx.example.com",
      token: "tkn",
    });

    await expect(client.call("host.get", {})).rejects.toMatchObject({
      name: "ZabbixApiError",
      code: -32602,
      message: expect.stringContaining("Invalid params"),
      data: "extra detail",
    });
  });

  it("throws on HTTP non-2xx", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => ({}),
      text: async () => "Internal Server Error",
    });
    const client = new ZabbixClient({
      url: "https://zbx.example.com",
      token: "tkn",
    });

    await expect(client.call("host.get", {})).rejects.toThrow(
      /HTTP 500/i,
    );
  });

  it("throws on network failure", async () => {
    fetchMock.mockRejectedValueOnce(new Error("ECONNREFUSED"));
    const client = new ZabbixClient({
      url: "https://zbx.example.com",
      token: "tkn",
    });

    await expect(client.call("host.get", {})).rejects.toThrow(
      /ECONNREFUSED/,
    );
  });
});
