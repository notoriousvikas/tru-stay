import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { UserRole } from "@/lib/constants";
import { SESSION_COOKIE_NAME, SESSION_TTL_SECONDS, signSessionToken, verifySessionToken, type SessionPayload } from "./jwt";

export function isSameOriginMutation(request: Request): boolean {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return true;

  const origin = request.headers.get("origin");
  if (!origin) {
    // Non-browser curl/tests or same-origin requests without Origin header are checked via Referer when present
    const referer = request.headers.get("referer");
    if (!referer) return true;
    try {
      const refUrl = new URL(referer);
      const reqUrl = new URL(request.url);
      return refUrl.host === reqUrl.host;
    } catch {
      return false;
    }
  }

  try {
    const originUrl = new URL(origin);
    const reqUrl = new URL(request.url);
    const configuredUrl = process.env.NEXT_PUBLIC_APP_URL;
    if (originUrl.host === reqUrl.host) return true;
    if (configuredUrl) {
      const allowed = new URL(configuredUrl);
      if (originUrl.host === allowed.host) return true;
    }
    // Allow localhost/127.0.0.1 equivalence in dev
    const isLocal = (h: string) => h.startsWith("localhost:") || h.startsWith("127.0.0.1:") || h === "localhost" || h === "127.0.0.1";
    if (process.env.NODE_ENV !== "production" && isLocal(originUrl.host) && isLocal(reqUrl.host)) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function getSessionFromCookies(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function getSessionFromRequest(request: Request): Promise<SessionPayload | null> {
  const cookieHeader = request.headers.get("cookie") || "";
  const match = cookieHeader
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${SESSION_COOKIE_NAME}=`));
  if (!match) return null;
  const token = decodeURIComponent(match.slice(SESSION_COOKIE_NAME.length + 1));
  return verifySessionToken(token);
}

export async function attachSessionCookie(
  response: NextResponse,
  payload: Omit<SessionPayload, "iat" | "exp">
): Promise<NextResponse> {
  const token = await signSessionToken(payload);
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return response;
}

export function clearSessionCookie(response: NextResponse): NextResponse {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}

export type AuthCheckResult =
  | { ok: true; session: SessionPayload }
  | { ok: false; response: NextResponse };

export async function requireApiAuth(request: Request): Promise<AuthCheckResult> {
  if (!isSameOriginMutation(request)) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Cross-origin mutation rejected (CSRF protection)." }, { status: 403 }),
    };
  }
  const session = await getSessionFromRequest(request);
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Authentication required. Please sign in." }, { status: 401 }),
    };
  }
  return { ok: true, session };
}

export async function requireApiRole(request: Request, allowedRoles: UserRole[]): Promise<AuthCheckResult> {
  const auth = await requireApiAuth(request);
  if (!auth.ok) return auth;
  if (!allowedRoles.includes(auth.session.role)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: `Access denied. Required role: ${allowedRoles.join(" or ")}.` },
        { status: 403 }
      ),
    };
  }
  return auth;
}

export function canEditListing(session: SessionPayload, ownerId: string): boolean {
  if (session.role === "admin") return true;
  if (session.role === "owner" && session.sub === ownerId) return true;
  return false;
}

export function canApproveListing(session: SessionPayload): boolean {
  return session.role === "admin";
}
