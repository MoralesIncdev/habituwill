export async function probeHealth(
  url: string,
  key: string,
  request: typeof fetch = fetch,
) {
  const probe = async (path: string, database = false) => {
    try {
      const response = await request(`${url}${path}`, {
        method: database ? "POST" : "GET",
        headers: { apikey: key, "Content-Type": "application/json" },
        // An invalid-length invite cannot return any challenge information.
        ...(database ? { body: JSON.stringify({ p_code: "health" }) } : {}),
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      });
      return response.ok && (!database || (await response.json()) === null);
    } catch {
      return false;
    }
  };
  const [auth, database] = await Promise.all([
    probe("/auth/v1/health"),
    probe("/rest/v1/rpc/ah_invite_preview", true),
  ]);
  return { status: auth && database ? "ok" : "degraded", auth, database };
}
