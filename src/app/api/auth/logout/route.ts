import { NextResponse } from "next/server";
import { clearSessionCookie, isSameOriginMutation } from "@/lib/auth/session";

export async function POST(request: Request) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const response = NextResponse.json({ ok: true });
  return clearSessionCookie(response);
}
