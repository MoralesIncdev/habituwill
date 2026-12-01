import { type NextRequest, NextResponse } from "next/server";
import { serverClient } from "@/lib/server";
import { safeNext } from "@/lib/domain";
import { isConfigured } from "@/lib/config";
export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  if (!isConfigured())
    return NextResponse.redirect(new URL("/preview", origin));
  const code = request.nextUrl.searchParams.get("code");
  const next = safeNext(request.nextUrl.searchParams.get("next"));
  if (code) {
    const client = await serverClient();
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (!error) {
      const { error: profileError } = await client.rpc("ah_ensure_profile");
      if (!profileError) return NextResponse.redirect(new URL(next, origin));
    }
  }
  return NextResponse.redirect(
    new URL(
      `/login?error=confirmation&next=${encodeURIComponent(next)}`,
      origin,
    ),
  );
}
