import "server-only";
import { cookies } from "next/headers";
import { serverClient } from "./server";
import { readRecoveryGrant, recoveryCookie } from "./auth-flow";

export async function recoveryContext() {
  const client = await serverClient();
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (error || !user) return null;
  const { data, error: claimsError } = await client.auth.getClaims();
  const session = data?.claims.session_id;
  if (claimsError || typeof session !== "string") return null;
  const grant = readRecoveryGrant(
    (await cookies()).get(recoveryCookie)?.value,
    process.env.AUTH_FLOW_SECRET || "",
    user.id,
    session,
  );
  return grant ? { client, next: grant.next } : null;
}
