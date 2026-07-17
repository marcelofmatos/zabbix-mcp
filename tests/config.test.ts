import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { writeFileSync, unlinkSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadConfig } from "../src/config.js";

describe("loadConfig", () => {
  let tmpDir: string;
  let tokenPath: string;
  const origEnv = { ...process.env };

  beforeEach(() => {
    tmpDir = mkdtempSync(join(tmpdir(), "zabbix-mcp-test-"));
    tokenPath = join(tmpDir, ".token");
  });

  afterEach(() => {
    process.env = { ...origEnv };
    try { unlinkSync(tokenPath); } catch { /* ignore */ }
  });

  it("reads token from file and uses env URL", () => {
    writeFileSync(tokenPath, "abc123token\n");
    process.env.ZABBIX_URL = "https://example.com";
    process.env.ZABBIX_TOKEN_FILE = tokenPath;

    const cfg = loadConfig();

    expect(cfg.url).toBe("https://example.com");
    expect(cfg.token).toBe("abc123token");
  });

  it("trims whitespace and newlines from token", () => {
    writeFileSync(tokenPath, "  tokenvalue  \n\n");
    process.env.ZABBIX_TOKEN_FILE = tokenPath;
    process.env.ZABBIX_URL = "https://example.com";

    const cfg = loadConfig();

    expect(cfg.token).toBe("tokenvalue");
  });

  it("throws if token file is missing", () => {
    process.env.ZABBIX_TOKEN_FILE = "/nonexistent/path/.token";
    process.env.ZABBIX_URL = "https://example.com";

    expect(() => loadConfig()).toThrow(/token file not found/i);
  });

  it("throws if token is empty", () => {
    writeFileSync(tokenPath, "   \n");
    process.env.ZABBIX_TOKEN_FILE = tokenPath;
    process.env.ZABBIX_URL = "https://example.com";

    expect(() => loadConfig()).toThrow(/token is empty/i);
  });

  it("uses default URL when ZABBIX_URL not set", () => {
    writeFileSync(tokenPath, "tk");
    process.env.ZABBIX_TOKEN_FILE = tokenPath;
    delete process.env.ZABBIX_URL;

    const cfg = loadConfig();

    expect(cfg.url).toBe("https://monitor.c15.ligerosmart.com");
  });
});
