import { test } from "node:test";
import assert from "node:assert/strict";
import { safeError, scrubPayload } from "../lib/monitoring";
import { probeHealth } from "../lib/health";
import { createServer } from "node:http";
import Rollbar from "rollbar";
import { monitoringOptions } from "../lib/monitoring";

test("the complete SDK pipeline transmits only the sanitized payload", async () => {
  let payload = "";
  const server = createServer((request, response) => {
    request.setEncoding("utf8");
    request.on("data", (chunk) => {
      payload += chunk;
    });
    request.on("end", () => {
      response.setHeader("Content-Type", "application/json");
      response.end('{"err":0,"result":{"uuid":"test"}}');
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const reporter = new Rollbar({
      ...monitoringOptions("test-token"),
      endpoint: `http://127.0.0.1:${address.port}/api/1/item/`,
    });
    await new Promise<void>((resolve, reject) =>
      reporter.error(new Error("PRIVATE"), { proof: "PRIVATE" }, (error) =>
        error ? reject(error) : resolve(),
      ),
    );
    assert.equal(payload.includes("PRIVATE"), false);
    assert.equal(payload.includes("diagnostic"), false);
    assert.equal(payload.includes("configured_options"), false);
    assert.equal(JSON.parse(payload).data.environment, "staging");
    assert.match(payload, /AnteHabit application error/);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test("monitoring excludes messages, tokens, personal data, and source context", () => {
  const data = {
    environment: "staging",
    request: { url: "https://example.com?token=PRIVATE" },
    person: { email: "PRIVATE" },
    custom: { proof: "PRIVATE" },
    body: {
      trace: {
        exception: { message: "PRIVATE" },
        frames: [
          {
            filename: "https://example.com/_next/static/app.js?token=PRIVATE",
            lineno: 4,
            code: "PRIVATE",
          },
        ],
      },
      telemetry: ["PRIVATE"],
    },
  };
  scrubPayload(data);
  assert.equal(JSON.stringify(data).includes("PRIVATE"), false);
  assert.equal(
    safeError(new Error("PRIVATE")).message,
    "AnteHabit application error",
  );
  assert.match(JSON.stringify(data), /app\.js/);
});

test("health probes read-only auth/database and reports upstream failures without details", async () => {
  const calls: RequestInit[] = [];
  const healthy = await probeHealth("https://example.com", "key", (async (
    _url,
    init,
  ) => {
    calls.push(init!);
    return new Response(init?.method === "POST" ? "null" : "{}");
  }) as typeof fetch);
  assert.deepEqual(healthy, { status: "ok", auth: true, database: true });
  assert.equal(calls[1].body, '{"p_code":"health"}');
  assert.equal(calls[1].cache, "no-store");
  const down = await probeHealth("https://example.com", "key", (async () => {
    throw new Error("PRIVATE");
  }) as typeof fetch);
  assert.deepEqual(down, { status: "degraded", auth: false, database: false });
  const unexpected = await probeHealth(
    "https://example.com",
    "key",
    (async () => new Response('{"private":"PRIVATE"}')) as typeof fetch,
  );
  assert.equal(unexpected.database, false);
});
