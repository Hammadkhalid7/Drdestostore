import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_MAX_AGE_SECONDS,
  createSessionToken,
  verifyCredentials,
} from "@/lib/adminAuth";
import { clearAttempts, isLockedOut, recordFailedAttempt } from "@/lib/loginRateLimit";

function getClientKey(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  return forwardedFor?.split(",")[0]?.trim() || "unknown";
}

// Temporary diagnostic for the production login failures — logs only
// existence, length and whitespace shape of the configured and submitted
// credentials, never any actual value. Remove once the cause is found.
function logFailedLoginDiagnostics(submittedUsername: string, submittedPassword: string): void {
  const envUsername = process.env.ADMIN_USERNAME;
  const envPassword = process.env.ADMIN_PASSWORD;

  const describe = (value: string | undefined) => ({
    exists: !!value,
    length: value?.length ?? 0,
    hasLeadingWhitespace: value ? value !== value.trimStart() : false,
    hasTrailingWhitespace: value ? value !== value.trimEnd() : false,
  });

  console.error("[admin-login-diagnostic]", {
    ADMIN_USERNAME: describe(envUsername),
    ADMIN_PASSWORD: describe(envPassword),
    submittedUsernameLengthMatches: submittedUsername.length === (envUsername?.length ?? -1),
    submittedPasswordLengthMatches: submittedPassword.length === (envPassword?.length ?? -1),
    submittedUsernameMatchesConfigured: submittedUsername === (envUsername ?? ""),
    submittedPasswordMatchesConfigured: submittedPassword === (envPassword ?? ""),
  });
}

export async function POST(request: Request) {
  const clientKey = getClientKey(request);

  const lockout = isLockedOut(clientKey);
  if (lockout.locked) {
    const minutes = Math.ceil(lockout.retryAfterMs / 60000);
    return NextResponse.json(
      { error: `Too many failed attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.` },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const username = typeof body?.username === "string" ? body.username : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (password.length < 12) {
    return NextResponse.json(
      { error: "Password must be at least 12 characters." },
      { status: 400 }
    );
  }

  if (!verifyCredentials(username, password)) {
    logFailedLoginDiagnostics(username, password);
    recordFailedAttempt(clientKey);
    return NextResponse.json(
      { error: "Invalid username or password." },
      { status: 401 }
    );
  }

  clearAttempts(clientKey);

  const cookieStore = await cookies();
  cookieStore.set(ADMIN_SESSION_COOKIE, createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: ADMIN_SESSION_MAX_AGE_SECONDS,
  });

  return NextResponse.json({ ok: true });
}
