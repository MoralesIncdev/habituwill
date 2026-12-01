import Rollbar from "rollbar";
import { monitoringOptions, safeError } from "./monitoring";

let reporter: Rollbar | undefined;
export function reportClientError(error: unknown) {
  const token = process.env.NEXT_PUBLIC_ROLLBAR_CLIENT_TOKEN;
  if (!token) return;
  reporter ??= new Rollbar(monitoringOptions(token));
  reporter.error(safeError(error));
}
