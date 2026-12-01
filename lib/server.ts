import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isConfigured, publicConfig } from "./config";
import { safeNext } from "./domain";

export async function serverClient() {
  const jar = await cookies();
  const { url, key } = publicConfig();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(values) {
        try {
          values.forEach(({ name, value, options }) =>
            jar.set(name, value, options),
          );
        } catch {
          /* Proxy persists refreshed cookies for server component reads. */
        }
      },
    },
  });
}
export async function requireUser(next = "/dashboard") {
  if (!isConfigured()) redirect("/preview");
  const client = await serverClient();
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (error || !user)
    redirect(`/login?next=${encodeURIComponent(safeNext(next))}`);
  return { client, user };
}
