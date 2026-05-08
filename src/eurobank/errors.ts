export class EurobankApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly body: unknown,
    public readonly requestId: string,
  ) {
    super(`Eurobank API error ${status} (request ${requestId})`);
    this.name = "EurobankApiError";
  }
}
