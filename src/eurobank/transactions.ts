import type { Env } from "../config.js";
import type {
  BookingStatus,
  EurobankRequestContext,
  TransactionsResponse,
} from "../types/berlin-group.js";
import { eurobankFetch } from "./client.js";

export interface GetTransactionsParams {
  bookingStatus?: BookingStatus;
  dateFrom?: string;
  dateTo?: string;
  withBalance?: boolean;
}

export async function getTransactions(
  accountId: string,
  params: GetTransactionsParams,
  ctx: EurobankRequestContext,
  env: Env,
): Promise<TransactionsResponse> {
  const query = new URLSearchParams();
  query.set("bookingStatus", params.bookingStatus ?? "booked");
  if (params.dateFrom) query.set("dateFrom", params.dateFrom);
  if (params.dateTo) query.set("dateTo", params.dateTo);
  if (params.withBalance) query.set("withBalance", "true");

  const result = await eurobankFetch(
    env,
    `/accounts/${encodeURIComponent(accountId)}/transactions?${query}`,
    { method: "GET", ctx },
  );

  return result as TransactionsResponse;
}
