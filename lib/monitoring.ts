import type Rollbar from "rollbar";

// Only static application filenames and line numbers leave the app. No raw
// exception messages, request data, account details, or browser telemetry.
export function scrubPayload(data: Record<string, unknown>) {
  const body = data.body as
    { trace?: { frames?: Record<string, unknown>[] } } | undefined;
  const frames = (body?.trace?.frames || []).map((frame) => {
    const filename = String(frame.filename || "").split(/[?#]/)[0];
    const safeFile = filename.match(
      /(?:\/|^)(?:_next\/static|app|lib|node_modules)\/[\w./()[\]@-]+\.(?:js|ts|tsx)$/,
    )?.[0];
    return {
      filename: safeFile || "application",
      lineno: typeof frame.lineno === "number" ? frame.lineno : 0,
      colno: typeof frame.colno === "number" ? frame.colno : 0,
    };
  });
  const environment =
    data.environment === "staging" ? "staging" : "development";
  const platform = data.platform === "browser" ? "browser" : "node";
  const uuid = typeof data.uuid === "string" ? data.uuid : undefined;
  for (const key of Object.keys(data)) delete data[key];
  Object.assign(data, {
    environment,
    platform,
    level: "error",
    language: "javascript",
    uuid,
    body: {
      trace: {
        exception: {
          class: "AnteHabitApplicationError",
          message: "AnteHabit application error",
        },
        frames,
      },
    },
    notifier: { name: "rollbar", version: "4.2.1" },
  });
}

export function monitoringOptions(accessToken: string): Rollbar.Configuration {
  return {
    accessToken,
    captureUncaught: false,
    captureUnhandledRejections: false,
    autoInstrument: false,
    captureIp: false,
    captureEmail: false,
    captureUsername: false,
    captureDeviceInfo: false,
    addErrorContext: false,
    includeItemsInTelemetry: false,
    sendConfig: false,
    scrubRequestBody: true,
    timeout: 3000,
    payload: { environment: "staging" },
    transform: scrubPayload,
    // The SDK adds diagnostic/configuration fields after transform. Scrub
    // again at the final queue predicate before transmitting the payload.
    checkIgnore: (_uncaught, _args, data) => {
      scrubPayload(data);
      return false;
    },
  };
}

export function safeError(error: unknown) {
  const safe = new Error("AnteHabit application error");
  if (error instanceof Error && error.stack) {
    safe.stack = `Error: AnteHabit application error\n${error.stack
      .split("\n")
      .slice(1)
      .filter((line) => /^\s+at /.test(line))
      .join("\n")}`;
  }
  return safe;
}
