import { isConfigured, publicConfig } from "@/lib/config";
import { probeHealth } from "@/lib/health";

export const dynamic = "force-dynamic";
export async function GET() {
  const config = isConfigured() ? publicConfig() : null;
  const health = config
    ? await probeHealth(config.url, config.key)
    : { status: "degraded", auth: false, database: false };
  return Response.json(health, {
    status: health.status === "ok" ? 200 : 503,
    headers: {
      "Cache-Control": "no-store, max-age=0",
      "X-Robots-Tag": "noindex",
    },
  });
}
