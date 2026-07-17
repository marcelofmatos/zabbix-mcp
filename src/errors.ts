export class ZabbixApiError extends Error {
  constructor(
    public readonly code: number,
    message: string,
    public readonly data?: unknown,
  ) {
    super(message);
    this.name = "ZabbixApiError";
  }
}

export class ZabbixConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ZabbixConfigError";
  }
}
