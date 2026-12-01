import { reportClientError } from "./lib/monitoring-client";

window.addEventListener("error", (event) => reportClientError(event.error));
window.addEventListener("unhandledrejection", (event) =>
  reportClientError(event.reason),
);
