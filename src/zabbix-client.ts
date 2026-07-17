import { ZabbixApiError } from "./errors.js";

export interface ZabbixClientOptions {
  url: string;
  token: string;
  timeoutMs?: number;
}

interface JsonRpcSuccess<T> {
  jsonrpc: "2.0";
  result: T;
  id: number;
}

interface JsonRpcError {
  jsonrpc: "2.0";
  error: { code: number; message: string; data?: unknown };
  id: number;
}

type JsonRpcResponse<T> = JsonRpcSuccess<T> | JsonRpcError;

export class ZabbixClient {
  private nextId = 1;
  private readonly endpoint: string;
  private readonly token: string;
  private readonly timeoutMs: number;

  constructor(opts: ZabbixClientOptions) {
    this.endpoint = `${opts.url}/api_jsonrpc.php`;
    this.token = opts.token;
    this.timeoutMs = opts.timeoutMs ?? 30_000;
  }

  async call<T>(method: string, params: object): Promise<T> {
    const id = this.nextId++;
    const body = JSON.stringify({ jsonrpc: "2.0", method, params, id });

    const response = await fetch(this.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json-rpc",
        Authorization: `Bearer ${this.token}`,
      },
      body,
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(
        `HTTP ${response.status} from Zabbix API: ${text.slice(0, 500)}`,
      );
    }

    const json = (await response.json()) as JsonRpcResponse<T>;

    if ("error" in json) {
      throw new ZabbixApiError(
        json.error.code,
        json.error.message,
        json.error.data,
      );
    }

    return json.result;
  }
}
