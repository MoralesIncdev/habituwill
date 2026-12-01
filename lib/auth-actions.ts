"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { serverClient } from "./server";
import { isConfigured } from "./config";
import { safeNext } from "./domain";
import {
  createRecoveryGrant,
  recoveryCookie,
  recoveryLifetime,
} from "./auth-flow";
import { recoveryContext } from "./recovery";

export async function confirmEmail(form: FormData) {
  if (!isConfigured()) redirect("/preview");
  const next = safeNext(String(form.get("next") || ""));
  const type = String(form.get("type") || "");
  const token = String(form.get("token_hash") || "");
  const code = String(form.get("code") || "");
  const recovery = type === "recovery";
  const failure =
    "/auth/problem?flow=" +
    (recovery ? "recovery" : "confirmation") +
    "&next=" +
    encodeURIComponent(next);
  if (
    (type !== "email" && !recovery) ||
    (!token && !code) ||
    (recovery && !token) ||
    token.length > 512 ||
    code.length > 1024
  )
    redirect(failure);
  // Check configuration before consuming a one-time recovery token.
  const secret = process.env.AUTH_FLOW_SECRET || "";
  if (recovery && secret.length < 32) redirect(failure);
  const client = await serverClient();
  const result = token
    ? await client.auth.verifyOtp({
        token_hash: token,
        type: recovery ? "recovery" : "email",
      })
    : await client.auth.exchangeCodeForSession(code);
  if (result.error || !result.data.user || !result.data.session)
    redirect(failure);
  const { error: profileError } = await client.rpc("ah_ensure_profile");
  if (profileError) redirect(failure);
  if (recovery) {
    const { data, error } = await client.auth.getClaims();
    const session = data?.claims.session_id;
    if (error || typeof session !== "string") redirect(failure);
    (await cookies()).set(
      recoveryCookie,
      createRecoveryGrant(result.data.user.id, session, next, secret),
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: recoveryLifetime,
      },
    );
    redirect("/reset-password");
  }
  redirect(next);
}

export async function updatePassword(
  _previous: { error: string },
  form: FormData,
): Promise<{ error: string }> {
  if (!isConfigured()) redirect("/preview");
  const context = await recoveryContext();
  if (!context)
    return {
      error: "This reset session has expired. Request a new reset email.",
    };
  const password = String(form.get("password") || "");
  if (password.length < 12 || password.length > 128)
    return { error: "Use a password between 12 and 128 characters." };
  if (password !== String(form.get("confirm_password") || ""))
    return { error: "The passwords do not match." };
  const { error } = await context.client.auth.updateUser({ password });
  if (error)
    return {
      error:
        error.code === "same_password"
          ? "Choose a password different from your current one."
          : "We could not update your password. Try again or request a new reset email.",
    };
  // Require a fresh sign-in and revoke existing sessions after recovery.
  await context.client.auth.signOut({ scope: "global" });
  (await cookies()).delete(recoveryCookie);
  redirect(
    "/login?notice=password-reset&next=" + encodeURIComponent(context.next),
  );
}
