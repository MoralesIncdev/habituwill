import { test } from "node:test";
import assert from "node:assert/strict";
import { safeError, scrubPayload } from "../lib/monitoring";
import { probeHealth } from "../lib/health";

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
