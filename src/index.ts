import { serve } from "bun";
import { Hono } from "hono";

interface MetricCounters {
  ok: number;
  notFound: number;
  serverError: number;
}

const metricCounters: MetricCounters = {
  ok: 0,
  notFound: 0,
  serverError: 0,
};

const startupTime = new Date();
const commitSha = process.env.CI_COMMIT_SHA ?? "local";

const app = new Hono();

app.get("/healthz", (c) => {
  return c.json(
    {
      status: "ok",
      service: "aegis-devsecops-template",
      timestamp: new Date().toISOString(),
    },
    200,
  );
});

app.get("/livez", (c) => {
  return c.json(
    {
      status: "alive",
      uptimeSeconds: Math.floor((Date.now() - startupTime.getTime()) / 1000),
    },
    200,
  );
});

app.get("/readyz", (c) => {
  return c.json(
    {
      status: "ready",
      revision: commitSha,
    },
    200,
  );
});

app.use(async (_c, next) => {
  await next();
  metricCounters.ok += 1;
});

app.notFound((c) => {
  metricCounters.notFound += 1;
  return c.json({ error: "Not Found" }, 404);
});

app.onError((err, c) => {
  console.error(err);
  metricCounters.serverError += 1;
  return c.json({ error: "Internal Server Error" }, 500);
});

app.get("/metrics", (c) => {
  c.header("Content-Type", "text/plain; version=0.0.4");
  return c.text(
    [
      "# HELP http_requests_total Total number of HTTP requests.",
      "# TYPE http_requests_total counter",
      `http_requests_total{code="200",method="get"} ${metricCounters.ok}`,
      `http_requests_total{code="404",method="get"} ${metricCounters.notFound}`,
      `http_requests_total{code="500",method="get"} ${metricCounters.serverError}`,
      "# HELP process_start_time_seconds Start time of the process since unix epoch in seconds.",
      "# TYPE process_start_time_seconds gauge",
      `process_start_time_seconds ${Math.floor(startupTime.getTime() / 1000)}`,
      "",
    ].join("\n"),
  );
});

const server = serve({
  fetch: app.fetch,
  port: Number(process.env.PORT ?? 3000),
});

console.log(JSON.stringify({ event: "server_started", port: server.port }));

export default app;
