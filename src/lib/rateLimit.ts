/**
 * Counts how often one address does something inside a fixed window, so the
 * open tracker and the dashboard's password can't be hammered. The counts sit
 * in the same Upstash Redis as the visits, under `rl:<name>:<hash>:<window>`,
 * and expire with their window; on this machine, without Redis, in memory.
 *
 * Only fetch and Web Crypto are used, so the middleware (edge) can call it too.
 * If Redis can't be reached the request is let through rather than turned away.
 */

const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
const SECRET = process.env.IP_HASH_SECRET ?? REDIS_TOKEN ?? "local";

/** The caller's address, as the host reports it. */
export function ipOf(headers: Headers) {
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip")?.trim() || ""
  );
}

/** A keyed hash of the address, so no raw IP is ever written to Redis. */
async function hashOf(ip: string) {
  const data = new TextEncoder().encode(`${SECRET}:${ip}`);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
  return Array.from(digest.slice(0, 8), (b) => b.toString(16).padStart(2, "0")).join("");
}

const memory = new Map<string, { n: number; until: number }>();

async function bump(key: string, windowSec: number, add: number): Promise<number> {
  if (!REDIS_URL || !REDIS_TOKEN) {
    const now = Date.now();
    const hit = memory.get(key);
    const entry = hit && hit.until > now ? hit : { n: 0, until: now + windowSec * 1000 };
    entry.n += add;
    memory.set(key, entry);
    return entry.n;
  }
  const res = await fetch(`${REDIS_URL}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${REDIS_TOKEN}` },
    body: JSON.stringify([
      ["INCRBY", key, add],
      ["EXPIRE", key, windowSec],
    ]),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Redis ${res.status}`);
  const [first] = (await res.json()) as { result?: unknown }[];
  return Number(first?.result ?? 0);
}

type Rule = { name: string; limit: number; windowSec: number };

async function keyFor(rule: Rule, ip: string) {
  const window = Math.floor(Date.now() / (rule.windowSec * 1000));
  return `rl:${rule.name}:${await hashOf(ip)}:${window}`;
}

/** Counts one more and says whether the address is now over the limit. */
export async function overLimit(rule: Rule, ip: string): Promise<boolean> {
  if (!ip) return false;
  try {
    return (await bump(await keyFor(rule, ip), rule.windowSec, 1)) > rule.limit;
  } catch {
    return false;
  }
}

/** Whether the address is already over the limit, without counting this one. */
export async function isBlocked(rule: Rule, ip: string): Promise<boolean> {
  if (!ip) return false;
  try {
    return (await bump(await keyFor(rule, ip), rule.windowSec, 0)) >= rule.limit;
  } catch {
    return false;
  }
}

/**
 * The tracker flushes every 15s and on leaving a page, so one person sends a
 * handful a minute; 60 leaves room for several tabs or a shared office line.
 */
export const TRACK_RULE: Rule = { name: "track", limit: 60, windowSec: 60 };

/** Ten wrong dashboard passwords, then the address waits out the quarter hour. */
export const PASSWORD_RULE: Rule = { name: "dash", limit: 10, windowSec: 15 * 60 };
