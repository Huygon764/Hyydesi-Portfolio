import { NextResponse, type NextRequest } from "next/server";
import { ipOf, isBlocked, overLimit, PASSWORD_RULE } from "@/lib/rateLimit";

/**
 * /dashboard sits behind a browser password prompt: any user name, and the
 * password in DASHBOARD_PASSWORD. Without one set it is open on this machine
 * and shut everywhere else. An address that gets it wrong ten times is shut
 * out for the rest of the quarter hour (lib/rateLimit.ts), so it can't be guessed.
 */
export async function middleware(req: NextRequest) {
  const password = process.env.DASHBOARD_PASSWORD;
  if (!password) {
    return process.env.NODE_ENV === "development"
      ? NextResponse.next()
      : new NextResponse("Set DASHBOARD_PASSWORD to open the dashboard.", { status: 503 });
  }

  const ip = ipOf(req.headers);
  if (await isBlocked(PASSWORD_RULE, ip)) return tooMany();

  const header = req.headers.get("authorization") ?? "";
  if (header.startsWith("Basic ")) {
    let given = "";
    try {
      given = atob(header.slice(6)).split(":").slice(1).join(":");
    } catch {}
    if (same(given, password)) return NextResponse.next();
    // Only a password actually tried counts; the first, empty visit doesn't.
    if (await overLimit(PASSWORD_RULE, ip)) return tooMany();
  }
  return new NextResponse("Password required.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Dashboard", charset="UTF-8"' },
  });
}

function tooMany() {
  return new NextResponse("Too many wrong passwords. Try again in 15 minutes.", {
    status: 429,
    headers: { "Retry-After": String(PASSWORD_RULE.windowSec) },
  });
}

/** Compares without stopping at the first different letter, so timing gives nothing away. */
function same(a: string, b: string) {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

export const config = { matcher: ["/dashboard/:path*"] };
