import type { NextRequest } from "next/server";
import { store } from "@/lib/analytics/store";
import { BANDS, type Beacon, type Geo, type PageView, type Session } from "@/lib/analytics/types";
import { inAppOf } from "@/lib/analytics/bots";
import { ipHashOf } from "@/lib/analytics/ip";
import { isBot, parseUserAgent } from "@/lib/analytics/ua";
import { ipOf, overLimit, TRACK_RULE } from "@/lib/rateLimit";

/**
 * Takes the tracker's flushes (components/Tracker.tsx). Each one carries the
 * page being watched in full, so it simply replaces that page in the visit.
 * The visitor's IP is never stored — only the place the host derives from it,
 * and a keyed hash of it to tell visits from one address apart (ip.ts).
 */

export const dynamic = "force-dynamic";

const MAX_BODY = 128_000;

const str = (v: unknown, max = 200) => (typeof v === "string" ? v.slice(0, max) : "");
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);

const list = (v: unknown, max: number) => (Array.isArray(v) ? v : []).slice(0, max);
const tuples = (v: unknown, max: number) => list(v, max).filter(Array.isArray);
const optNum = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);

function cleanPage(raw: PageView): PageView | null {
  if (!raw || typeof raw.id !== "string" || typeof raw.path !== "string") return null;
  const firstInput = optNum(raw.firstInput);
  return {
    id: str(raw.id, 40),
    path: str(raw.path, 200),
    t0: num(raw.t0),
    active: Math.min(num(raw.active), 6 * 3_600_000),
    ...(firstInput === undefined ? {} : { firstInput }),
    maxDepth: Math.min(1, num(raw.maxDepth)),
    depth: Math.min(1, num(raw.depth)),
    heading: str(raw.heading, 60) || undefined,
    vw: num(raw.vw),
    vh: num(raw.vh),
    docH: num(raw.docH),
    att: Array.from({ length: BANDS }, (_, i) => num(raw.att?.[i])),
    moves: tuples(raw.moves, 400).map((m) => [num(m[0]), num(m[1]), num(m[2])]),
    clicks: tuples(raw.clicks, 150).map((c) => [num(c[0]), num(c[1]), num(c[2]), str(c[3], 60), num(c[4])]),
    scrolls: tuples(raw.scrolls, 300).map((s) => [num(s[0]), num(s[1])]),
    gaze: tuples(raw.gaze, 600).map((g) => [num(g[0]), num(g[1]), num(g[2]), num(g[3])]),
    aoi: tuples(raw.aoi, 60).map((a) => [str(a[0], 60), num(a[1]), num(a[2])]),
    scrollBacks: num(raw.scrollBacks),
    copies: list(raw.copies, 10).map((c) => str(c, 60)),
    errors: list(raw.errors, 5).map((e) => str(e, 100)),
    vitals: {
      lcp: optNum(raw.vitals?.lcp),
      cls: optNum(raw.vitals?.cls),
      inp: optNum(raw.vitals?.inp),
      ttfb: optNum(raw.vitals?.ttfb),
    },
  };
}

function geoFrom(req: NextRequest): Geo {
  const h = req.headers;
  const decode = (v: string | null) => {
    if (!v) return undefined;
    try {
      return decodeURIComponent(v);
    } catch {
      return v;
    }
  };
  const lat = Number(h.get("x-vercel-ip-latitude"));
  const lon = Number(h.get("x-vercel-ip-longitude"));
  return {
    country: h.get("x-vercel-ip-country") ?? h.get("cf-ipcountry") ?? undefined,
    region: decode(h.get("x-vercel-ip-country-region")),
    city: decode(h.get("x-vercel-ip-city")),
    lat: Number.isFinite(lat) && h.has("x-vercel-ip-latitude") ? lat : undefined,
    lon: Number.isFinite(lon) && h.has("x-vercel-ip-longitude") ? lon : undefined,
  };
}

function refHost(ref: string, host: string | null) {
  try {
    const url = new URL(ref);
    return url.host === host ? "" : url.host.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export async function POST(req: NextRequest) {
  const ua = req.headers.get("user-agent") ?? "";
  if (isBot(ua)) return new Response(null, { status: 204 });
  // One address sending far more than a person's tabs would is turned away.
  if (await overLimit(TRACK_RULE, ipOf(req.headers))) {
    return new Response("Too many requests", { status: 429, headers: { "Retry-After": "60" } });
  }

  const text = await req.text();
  if (text.length > MAX_BODY) return new Response("Too large", { status: 413 });
  let beacon: Beacon;
  try {
    beacon = JSON.parse(text);
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }
  if (typeof beacon?.sid !== "string" || typeof beacon.vid !== "string") {
    return new Response("Missing ids", { status: 400 });
  }

  const now = Date.now();
  const sid = str(beacon.sid, 40);
  const screen: [number, number] = [num(beacon.screen?.[0]), num(beacon.screen?.[1])];
  const session: Session = (await store.get(sid)) ?? {
    sid,
    vid: str(beacon.vid, 40),
    n: Math.max(1, Math.floor(num(beacon.n))),
    start: now,
    updated: now,
    ...parseUserAgent(ua, screen),
    screen,
    lang: str(beacon.lang, 20),
    tz: str(beacon.tz, 60),
    ref: refHost(str(beacon.ref, 500), req.headers.get("host")),
    utm: {
      source: str(beacon.utm?.source, 60) || undefined,
      medium: str(beacon.utm?.medium, 60) || undefined,
      campaign: str(beacon.utm?.campaign, 60) || undefined,
    },
    app: inAppOf(ua),
    ip: ipHashOf(req),
    geo: geoFrom(req),
    pages: [],
  };

  for (const raw of Array.isArray(beacon.pages) ? beacon.pages.slice(0, 5) : []) {
    const page = cleanPage(raw);
    if (!page) continue;
    const at = session.pages.findIndex((p) => p.id === page.id);
    if (at >= 0) session.pages[at] = page;
    else if (session.pages.length < 100) session.pages.push(page);
  }
  const hints = list(beacon.hints, 5).map((h) => str(h, 30)).filter(Boolean);
  if (hints.length) session.hints = hints;
  session.updated = now;

  try {
    await store.put(session);
  } catch (error) {
    console.error("[track]", error);
    return new Response("Store failed", { status: 500 });
  }
  return new Response(null, { status: 204 });
}
