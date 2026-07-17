import { readFileSync, existsSync } from "node:fs";
import { ZabbixConfigError } from "./errors.js";

export interface ZabbixConfig {
  url: string;
  token: string;
}

const DEFAULT_URL = "https://monitor.c15.ligerosmart.com";

export function loadConfig(): ZabbixConfig {
  const url = process.env.ZABBIX_URL ?? DEFAULT_URL;
  const tokenFile = process.env.ZABBIX_TOKEN_FILE;

  if (!tokenFile) {
    throw new ZabbixConfigError(
      "ZABBIX_TOKEN_FILE env var is required (path to file containing API token).",
    );
  }

  if (!existsSync(tokenFile)) {
    throw new ZabbixConfigError(`Token file not found: ${tokenFile}`);
  }

  const raw = readFileSync(tokenFile, "utf8");
  const token = raw.trim();

  if (token.length === 0) {
    throw new ZabbixConfigError(`Token is empty in ${tokenFile}`);
  }

  return { url: url.replace(/\/+$/, ""), token };
}
