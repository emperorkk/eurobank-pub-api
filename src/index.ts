import { Hono } from "hono";
import type { Env } from "./config.js";
import { consentsRouter } from "./routes/consents.js";
import { transactionsRouter } from "./routes/transactions.js";

const app = new Hono<{ Bindings: Env }>();

app.get("/health", (c) => c.json({ status: "ok" }));

app.route("/", consentsRouter);
app.route("/", transactionsRouter);

app.onError((err, c) => {
  console.error("Unhandled error:", err);
  return c.json({ error: "Internal server error" }, 500);
});

export default app;
