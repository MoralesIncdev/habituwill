import Rollbar from "rollbar";
import { monitoringOptions, safeError } from "./monitoring";

let reporter: Rollbar | undefined;
export async function reportServerError(error: unknown) {
  const token = process.env.ROLLBAR_SERVER_TOKEN;
  if (!token) return;
  reporter ??= new Rollbar(monitoringOptions(token));
  await new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, 3500);
    reporter!.error(safeError(error), () => {
      clearTimeout(timer);
      resolve();
    });
  });
}
