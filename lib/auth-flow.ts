import { createHmac, timingSafeEqual } from "node:crypto";
import { safeNext } from "./domain";

export const recoveryCookie = "antehabit-recovery";
export const recoveryLifetime = 15 * 60;

export function emailDestination(
  value: string | null | undefined,
  origin: string,
): string {
  if (!value) return "/dashboard";
  if (value.startsWith("/")) return safeNext(value);
  try {
    const url = new URL(value);
    if (url.origin !== origin) return "/dashboard";
    if (url.pathname === "/auth/confirm" || url.pathname === "/reset-password")
      return safeNext(url.searchParams.get("next"));
    return safeNext(url.pathname + url.search);
  } catch {
    return "/dashboard";
  }
}

function signature(payload: string, secret: string) {
  if (secret.length < 32)
    throw new Error("Recovery signing is not configured.");
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function createRecoveryGrant(
  user: string,
  session: string,
  next: string,
  secret: string,
  now = Date.now(),
) {
  const payload = Buffer.from(
    JSON.stringify({
      user,
      session,
      next: safeNext(next),
      expires: now + recoveryLifetime * 1000,
    }),
  ).toString("base64url");
  return payload + "." + signature(payload, secret);
}

export function readRecoveryGrant(
  value: string | undefined,
  secret: string,
  user: string,
  session: string,
  now = Date.now(),
): { next: string } | null {
  try {
    if (!value || value.length > 2000) return null;
    const parts = value.split(".");
    if (parts.length !== 2) return null;
    const [payload, supplied] = parts;
    const expected = signature(payload, secret);
    const a = Buffer.from(supplied),
      b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (
      data.user !== user ||
      data.session !== session ||
      typeof data.expires !== "number" ||
      data.expires <= now ||
      data.expires > now + recoveryLifetime * 1000
    )
      return null;
    return { next: safeNext(data.next) };
  } catch {
    return null;
  }
}
