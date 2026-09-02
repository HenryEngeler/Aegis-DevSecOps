import { describe, expect, test, beforeAll } from "bun:test";
import app from "./index";

const PORT = 3999;

describe("DevSecOps Golden Path HTTP API", () => {
  beforeAll(() => {
    process.env.PORT = String(PORT);
  });

  test("GET /healthz returns 200 with JSON status ok", async () => {
    const res = await app.request("/healthz");

    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;

    expect(body.status).toBe("ok");
    expect(body.service).toBe("aegis-devsecops-template");
    expect(typeof body.timestamp).toBe("string");
  });

  test("GET /livez returns 200 with alive status", async () => {
    const res = await app.request("/livez");

    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;

    expect(body.status).toBe("alive");
    expect(typeof body.uptimeSeconds).toBe("number");
  });

  test("GET /readyz returns 200 with ready status and revision", async () => {
    const res = await app.request("/readyz");

    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;

    expect(body.status).toBe("ready");
    expect(typeof body.revision).toBe("string");
  });

  test("GET /metrics returns Prometheus text format", async () => {
    const res = await app.request("/metrics");

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/plain");

    const text = await res.text();
    expect(text).toContain("# HELP http_requests_total");
    expect(text).toContain("# TYPE http_requests_total counter");
    expect(text).toContain('http_requests_total{code="200",method="get"}');
    expect(text).toContain("process_start_time_seconds");
  });

  test("GET unknown route returns 404 with JSON error", async () => {
    const res = await app.request("/does-not-exist");

    expect(res.status).toBe(404);
    const body = (await res.json()) as Record<string, unknown>;

    expect(body.error).toBe("Not Found");
  });

  test("GET /healthz receives multiple requests without error", async () => {
    const first = await app.request("/healthz");
    const second = await app.request("/healthz");

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
  });
});
