import { workProjects } from "@/data/projects";
import { classifyBots, type BotReason } from "./bots";
import { BANDS, DEAD, GAZE_POINTER, RAGE, type PageView, type Session } from "./types";

/**
 * Turns a range of visits into what /dashboard draws. Days and hours are
 * counted in the owner's time zone, so "Tuesday 9pm" means 9pm in HCMC.
 *
 * The definitions a research team would ask about, in one place:
 * - Engaged visit: 10s or more of active time, or two pages or more.
 * - Bounce: one page and under 10s.
 * - U-turn: a page left for another within 5s of active time.
 * - Rage click: three clicks or more on one spot within 0.8s (one burst).
 * - Dead click: a click on text or a picture that isn't a control.
 * - Case study read: 75% of the page or 60s on it.
 * - Contact: Book a call, email (link or copied address) or a social profile.
 * - Bots (bots.ts) are left out of everything, unless the visitor filter asks
 *   for them alone.
 *
 * Labels and findings are in Vietnamese, the language the dashboard reads in.
 */

export type Count = { label: string; count: number; hint?: string };

export type Kpis = {
  visits: number;
  visitors: number;
  pageviews: number;
  avgActive: number;
  medianActive: number;
  returnRate: number;
  bounceRate: number;
  engagedRate: number;
  pagesPerVisit: number;
  avgDepth: number;
  completionRate: number;
  medianFirstInput: number;
  contactRate: number;
  frustratedRate: number;
};

export type PageStat = {
  path: string;
  views: number;
  avgActive: number;
  avgDepth: number;
  completion: number;
  medianFirstInput: number;
  scrollBacks: number;
  exits: number;
  exitRate: number;
  uturns: number;
  rage: number;
  dead: number;
};

export type Attention = {
  path: string;
  views: number;
  /** Share of views whose window reached each band. */
  reach: number[];
  /** Average seconds each band spent on screen, per view. */
  dwell: number[];
};

export type HeatLayer = {
  views: number;
  /** The window the preview is drawn at: the median of the views. */
  width: number;
  height: number;
  /** [x share, page y] */
  moves: [number, number][];
  gaze: [number, number][];
  /** Share of gaze samples that came from the pointer rather than the model. */
  pointerShare: number;
  /** [x share, page y, label, flags] */
  clicks: [number, number, string, number][];
};

export type Heat = { path: string; desktop: HeatLayer; mobile: HeatLayer };

export type AoiStat = {
  label: string;
  /** Share of the page's views whose gaze landed on it. */
  seenBy: number;
  /** Average seconds of gaze, among views that looked at it. */
  dwell: number;
  /** Median seconds from opening the page to first looking at it. */
  ttff: number;
  clicks: number;
};

export type Insight = {
  level: "critical" | "warning" | "good" | "info";
  title: string;
  detail: string;
};

export type FunnelStep = { label: string; count: number; hint: string };

export type Goal = { key: string; label: string; visits: number; rate: number };

export type VitalStat = { path: string; n: number; lcp?: number; cls?: number; inp?: number; ttfb?: number };

export type Friction = {
  rageBursts: number;
  deadClicks: number;
  uturns: number;
  errorVisits: number;
  elements: { label: string; path: string; rage: number; dead: number }[];
  errors: Count[];
};

export type VisitRow = {
  sid: string;
  vid: string;
  /** Keyed hash of the IP, for naming; absent on visits stored before it. */
  ip?: string;
  start: number;
  n: number;
  location: string;
  flag: string;
  device: string;
  browser: string;
  os: string;
  ref: string;
  active: number;
  pages: { id: string; path: string; active: number; maxDepth: number }[];
  exit: string;
  goals: string[];
  flags: string[];
};

export type Filters = { device: string; visitor: string };

export type DashboardData = {
  days: number;
  from: number;
  to: number;
  timeZone: string;
  storeKind: string;
  filters: Filters;
  kpis: Kpis;
  prev: Kpis;
  insights: Insight[];
  funnel: FunnelStep[];
  goals: Goal[];
  daily: { date: string; fresh: number; returning: number }[];
  /** [weekday Mon..Sun][hour 0..23] visits */
  week: number[][];
  countries: Count[];
  cities: Count[];
  devices: Count[];
  browsers: Count[];
  os: Count[];
  screens: Count[];
  languages: Count[];
  durations: Count[];
  referrers: Count[];
  campaigns: Count[];
  pages: PageStat[];
  entries: { path: string; visits: number; bounceRate: number; avgActive: number; contactRate: number }[];
  flows: { from: string; to: string; count: number }[];
  exitDepth: Count[];
  exitHeadings: Count[];
  attention: Attention[];
  heat: Heat[];
  aois: { path: string; items: AoiStat[] }[];
  friction: Friction;
  vitals: VitalStat[];
  recent: VisitRow[];
  /** Visits in the range judged to be bots, and why. */
  bots: { count: number; reasons: Count[] };
};

const BOUNCE_MS = 10_000;
const UTURN_MS = 5_000;
const READ_DEPTH = 0.75;
const READ_MS = 60_000;
const COMPLETE_DEPTH = 0.9;
const MAX_POINTS = 8000;
/** Fewer than this and a rate is noise; insights stay quiet. */
const MIN_N = 5;

const SOCIAL_HOSTS = ["behance.net", "x.com", "twitter.com", "linkedin.com", "t.me", "instagram.com", "dribbble.com"];
const CASE_STUDIES = new Set(workProjects.map((p) => `/work/${p.slug}`));

export const GOALS: { key: string; label: string }[] = [
  { key: "case-study", label: "Mở case study" },
  { key: "case-study-read", label: "Đọc case study" },
  { key: "booking", label: "Bấm Book a call" },
  { key: "email", label: "Email (bấm hoặc copy)" },
  { key: "social", label: "Mở mạng xã hội" },
  { key: "resume", label: "Mở resume" },
];

export const BOT_REASONS: Record<BotReason, string> = {
  headless: "Trình duyệt tự động",
  datacenter: "Từ data center",
  "link-preview": "Kiểm tra link của Facebook",
  burst: "Hàng loạt từ máy chủ Linux",
  swarm: "Hàng loạt cùng thiết bị, lướt qua",
  "no-interaction": "Không có thao tác nào",
};
const CONTACT = ["booking", "email", "social"];

export const DEVICE_NAMES: Record<string, string> = {
  desktop: "Máy tính",
  mobile: "Điện thoại",
  tablet: "Máy tính bảng",
};

const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
const activeOf = (s: Session) => sum(s.pages.map((p) => p.active));
const ordered = (s: Session) => [...s.pages].sort((a, b) => a.t0 - b.t0);

export const isCaseStudy = (path: string) => CASE_STUDIES.has(path);

function quantile(list: number[], q: number) {
  if (!list.length) return 0;
  const sorted = [...list].sort((a, b) => a - b);
  const at = (sorted.length - 1) * q;
  const lo = Math.floor(at);
  const hi = Math.ceil(at);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (at - lo);
}
const median = (list: number[]) => quantile(list, 0.5);

/** One rage burst per run of rage-flagged clicks close in time. */
export function rageBursts(p: PageView) {
  let bursts = 0;
  let last = -Infinity;
  for (const c of p.clicks) {
    if (!((c[4] ?? 0) & RAGE)) continue;
    if (c[2] - last > 1000) bursts += 1;
    last = c[2];
  }
  return bursts;
}
const deadClicks = (p: PageView) => p.clicks.filter((c) => (c[4] ?? 0) & DEAD).length;

/** U-turns: pages (other than the last) left for another within 5s. */
function uturnPages(s: Session) {
  const pages = ordered(s);
  return pages.slice(0, -1).filter((p) => p.active < UTURN_MS);
}

export function goalsOf(s: Session) {
  const goals = new Set<string>();
  for (const p of s.pages) {
    if (isCaseStudy(p.path)) {
      goals.add("case-study");
      if (p.maxDepth >= READ_DEPTH || p.active >= READ_MS) goals.add("case-study-read");
    }
    for (const [, , , label] of p.clicks) {
      if (label === "link: calendly.com") goals.add("booking");
      if (label === "link: email") goals.add("email");
      if (label.includes("/resume")) goals.add("resume");
      if (SOCIAL_HOSTS.some((h) => label === `link: ${h}` || label.endsWith(`.${h}`))) goals.add("social");
    }
    if ((p.copies ?? []).some((c) => c.includes("@"))) goals.add("email");
  }
  return goals;
}

const isEngaged = (s: Session) => activeOf(s) >= BOUNCE_MS || s.pages.length >= 2;
const isBounce = (s: Session) => s.pages.length <= 1 && activeOf(s) < BOUNCE_MS;
const hasContact = (s: Session) => CONTACT.some((g) => goalsOf(s).has(g));
const isFrustrated = (s: Session) =>
  s.pages.some((p) => rageBursts(p) > 0 || deadClicks(p) > 0 || (p.errors ?? []).length > 0) ||
  uturnPages(s).length > 0;

/** The visits a filter asks for. Bots only when it asks for them alone. */
export function segment(sessions: Session[], filters: Filters) {
  const bots = classifyBots(sessions);
  return sessions.filter(
    (s) =>
      (filters.visitor === "bots" ? bots.has(s.sid) : !bots.has(s.sid)) &&
      (filters.device === "all" || s.device === filters.device) &&
      (filters.visitor === "new" ? s.n <= 1 : filters.visitor === "returning" ? s.n > 1 : true),
  );
}

function tally(values: string[], limit = 8): Count[] {
  const map = new Map<string, number>();
  for (const v of values) map.set(v, (map.get(v) ?? 0) + 1);
  const sorted = [...map].sort((a, b) => b[1] - a[1]).map(([label, count]) => ({ label, count }));
  if (sorted.length <= limit) return sorted;
  const rest = sum(sorted.slice(limit - 1).map((c) => c.count));
  return [...sorted.slice(0, limit - 1), { label: "Khác", count: rest }];
}

const countryNames = new Intl.DisplayNames(["vi"], { type: "region" });
const languageNames = new Intl.DisplayNames(["vi"], { type: "language" });

function countryName(code?: string) {
  if (!code || code === "XX") return "";
  try {
    return countryNames.of(code) ?? code;
  } catch {
    return code;
  }
}

function languageName(tag: string) {
  try {
    return languageNames.of(tag.split("-")[0]) ?? tag;
  } catch {
    return tag || "Không rõ";
  }
}

function flagOf(code?: string) {
  if (!code || !/^[A-Z]{2}$/.test(code)) return "";
  return String.fromCodePoint(...[...code].map((c) => 0x1f1a5 + c.charCodeAt(0)));
}

/** Old zone names some browsers still report, under today's city names. */
const TZ_ALIASES: Record<string, string> = {
  "Asia/Saigon": "Asia/Ho_Chi_Minh",
  "Asia/Calcutta": "Asia/Kolkata",
  "Asia/Katmandu": "Asia/Kathmandu",
  "Asia/Rangoon": "Asia/Yangon",
  "Europe/Kiev": "Europe/Kyiv",
};

/** The city of an IANA zone, for visits the host gave no place for. */
function tzCity(tz: string) {
  const city = (TZ_ALIASES[tz] ?? tz).split("/").pop();
  return city ? city.replace(/_/g, " ") : "";
}

function locationOf(s: Session) {
  const country = countryName(s.geo.country);
  if (s.geo.city) return country ? `${s.geo.city}, ${country}` : s.geo.city;
  if (country) return country;
  return tzCity(s.tz) ? `~${tzCity(s.tz)}` : "Không rõ";
}

function kpisOf(sessions: Session[]): Kpis {
  const visitors = new Set(sessions.map((s) => s.vid));
  const returningVisitors = new Set(sessions.filter((s) => s.n > 1).map((s) => s.vid));
  const actives = sessions.map(activeOf);
  const views = sessions.flatMap((s) => s.pages);
  const firstInputs = views.map((p) => p.firstInput).filter((v): v is number => v !== undefined);
  const share = (n: number) => (sessions.length ? n / sessions.length : 0);
  return {
    visits: sessions.length,
    visitors: visitors.size,
    pageviews: views.length,
    avgActive: actives.length ? sum(actives) / actives.length : 0,
    medianActive: median(actives),
    returnRate: visitors.size ? returningVisitors.size / visitors.size : 0,
    bounceRate: share(sessions.filter(isBounce).length),
    engagedRate: share(sessions.filter(isEngaged).length),
    pagesPerVisit: share(views.length),
    avgDepth: views.length ? sum(views.map((p) => p.maxDepth)) / views.length : 0,
    completionRate: views.length ? views.filter((p) => p.maxDepth >= COMPLETE_DEPTH).length / views.length : 0,
    medianFirstInput: median(firstInputs),
    contactRate: share(sessions.filter(hasContact).length),
    frustratedRate: share(sessions.filter(isFrustrated).length),
  };
}

const DURATION_BUCKETS: [string, number][] = [
  ["< 10s", 10_000],
  ["10–30s", 30_000],
  ["30s–1m", 60_000],
  ["1–3m", 180_000],
  ["3–10m", 600_000],
  ["10m +", Infinity],
];

const DEPTH_BUCKETS: [string, number][] = [
  ["0–25%", 0.25],
  ["25–50%", 0.5],
  ["50–75%", 0.75],
  ["75–100%", Infinity],
];

function bucket(value: number, buckets: [string, number][]) {
  return buckets.find(([, max]) => value < max)?.[0] ?? buckets[buckets.length - 1][0];
}

function screenClass(width: number) {
  if (width < 480) return "< 480";
  if (width < 768) return "480–767";
  if (width < 1024) return "768–1023";
  if (width < 1440) return "1024–1439";
  if (width < 1920) return "1440–1919";
  return "1920 +";
}

function thin<T>(list: T[], max: number) {
  if (list.length <= max) return list;
  const step = list.length / max;
  return Array.from({ length: max }, (_, i) => list[Math.floor(i * step)]);
}

function heatLayer(views: PageView[], fallback: [number, number]): HeatLayer {
  const gaze = views.flatMap((p) => p.gaze ?? []);
  return {
    views: views.length,
    width: Math.round(median(views.map((p) => p.vw))) || fallback[0],
    height: Math.round(median(views.map((p) => p.vh))) || fallback[1],
    moves: thin(views.flatMap((p) => p.moves.map(([x, y]) => [x, y] as [number, number])), MAX_POINTS),
    gaze: thin(gaze.map(([x, y]) => [x, y] as [number, number]), MAX_POINTS),
    pointerShare: gaze.length ? gaze.filter((g) => g[3] === GAZE_POINTER).length / gaze.length : 0,
    clicks: views.flatMap((p) =>
      p.clicks.map(([x, y, , label, flags]) => [x, y, label, flags ?? 0] as [number, number, string, number]),
    ),
  };
}

const pctText = (v: number) => `${Math.round(v * 100)}%`;
const secText = (ms: number) => (ms < 60_000 ? `${Math.round(ms / 1000)}s` : `${(ms / 60_000).toFixed(1)}m`);

function insightsOf(
  sessions: Session[],
  data: Pick<DashboardData, "funnel" | "pages" | "attention" | "friction" | "vitals" | "aois">,
): Insight[] {
  const out: Insight[] = [];
  if (sessions.length < MIN_N) {
    return [
      {
        level: "info",
        title: `Đang thu thập dữ liệu: ${sessions.length}/${MIN_N} lượt truy cập`,
        detail: "Phát hiện sẽ xuất hiện khi đủ lượt truy cập để các tỉ lệ có ý nghĩa.",
      },
    ];
  }

  // The funnel step that loses the most people.
  let worst: { from: FunnelStep; to: FunnelStep; loss: number } | null = null;
  for (let i = 1; i < data.funnel.length; i++) {
    const from = data.funnel[i - 1];
    const to = data.funnel[i];
    if (from.count < MIN_N) continue;
    const loss = 1 - to.count / from.count;
    if (!worst || loss > worst.loss) worst = { from, to, loss };
  }
  if (worst && worst.loss > 0.5) {
    out.push({
      level: worst.loss > 0.8 ? "critical" : "warning",
      title: `Rơi rụng nhiều nhất: “${worst.from.label}” → “${worst.to.label}”`,
      detail: `${pctText(worst.loss)} số lượt ở bước “${worst.from.label}” không đi tiếp tới “${worst.to.label}” (${worst.from.count} → ${worst.to.count}).`,
    });
  }

  const leaky = data.pages.filter((p) => p.views >= MIN_N && p.exitRate >= 0.5).sort((a, b) => b.exitRate - a.exitRate)[0];
  if (leaky) {
    out.push({
      level: leaky.exitRate >= 0.7 ? "warning" : "info",
      title: `${leaky.path} là trang cuối của ${pctText(leaky.exitRate)} lượt xem nó`,
      detail: `Trung bình ${secText(leaky.avgActive)} trên trang và cuộn ${pctText(leaky.avgDepth)} trước khi rời đi. Hãy cho người xem một bước tiếp theo rõ ràng.`,
    });
  }

  // Where reading stops: the steepest fall in scroll reach on a busy page.
  for (const a of data.attention.filter((a) => a.views >= MIN_N).slice(0, 3)) {
    let at = -1;
    let drop = 0;
    for (let i = 1; i < a.reach.length; i++) {
      const d = a.reach[i - 1] - a.reach[i];
      if (d > drop) {
        drop = d;
        at = i;
      }
    }
    if (drop >= 0.2) {
      out.push({
        level: "warning",
        title: `Điểm rơi khi cuộn trên ${a.path}, ở ${Math.round((at / BANDS) * 100)}% chiều dài trang`,
        detail: `${pctText(drop)} lượt xem dừng lại ở đó. Nội dung ở độ sâu này đang làm mất người đọc — kiểm tra xem nó có trông như đã hết trang không.`,
      });
    }
  }

  const hot = data.friction.elements[0];
  if (hot && hot.rage + hot.dead >= 2) {
    const parts = [hot.rage ? `${hot.rage} rage click` : "", hot.dead ? `${hot.dead} dead click` : ""].filter(Boolean);
    out.push({
      level: hot.rage ? "critical" : "warning",
      title: `“${hot.label}” trên ${hot.path} bị ${parts.join(" và ")}`,
      detail: hot.rage
        ? "Người xem bấm đi bấm lại: phần tử phản hồi chậm hoặc không làm điều họ mong đợi."
        : "Người xem tưởng nó bấm được. Hãy gắn link cho nó, hoặc làm nó bớt giống một nút bấm.",
    });
  }

  if (data.friction.uturns >= 3) {
    out.push({
      level: "warning",
      title: `${data.friction.uturns} lần quay đầu: rời trang trong 5 giây để sang trang khác`,
      detail: "Link dẫn tới trang đã hứa hẹn điều mà trang không cho thấy ngay khi mở ra.",
    });
  }

  if (data.friction.errorVisits > 0) {
    out.push({
      level: "critical",
      title: `Lỗi script trong ${data.friction.errorVisits} lượt truy cập`,
      detail: `Gặp nhiều nhất: ${data.friction.errors[0]?.label ?? "—"}`,
    });
  }

  for (const v of data.vitals.filter((v) => v.n >= 3)) {
    const poor = [
      v.lcp !== undefined && v.lcp > 4000 ? `LCP ${(v.lcp / 1000).toFixed(1)}s` : "",
      v.inp !== undefined && v.inp > 500 ? `INP ${Math.round(v.inp)}ms` : "",
      v.cls !== undefined && v.cls > 0.25 ? `CLS ${v.cls.toFixed(2)}` : "",
    ].filter(Boolean);
    if (poor.length) {
      out.push({
        level: "warning",
        title: `${v.path} chậm với một phần tư người xem`,
        detail: `Mức p75: ${poor.join(", ")} — bị Google xếp loại kém theo Core Web Vitals.`,
      });
    }
  }

  // Desktop vs phone: the same site can work for one and not the other.
  const by = (device: string) => sessions.filter((s) => s.device === device);
  const desk = by("desktop");
  const phone = by("mobile");
  if (desk.length >= MIN_N && phone.length >= MIN_N) {
    const dk = kpisOf(desk);
    const ph = kpisOf(phone);
    if (Math.abs(dk.bounceRate - ph.bounceRate) >= 0.2) {
      const worse = dk.bounceRate > ph.bounceRate ? "máy tính" : "điện thoại";
      out.push({
        level: "warning",
        title: `Người xem trên ${worse} thoát nhiều hơn hẳn`,
        detail: `Tỉ lệ thoát ${pctText(dk.bounceRate)} trên máy tính so với ${pctText(ph.bounceRate)} trên điện thoại.`,
      });
    }
  }

  const home = data.aois.find((a) => a.path === "/");
  const star = home?.items.filter((i) => i.seenBy >= 0.3).sort((a, b) => b.dwell - a.dwell)[0];
  if (star) {
    out.push({
      level: "good",
      title: `Được nhìn nhiều nhất ở trang chủ: ${star.label}`,
      detail: `Được nhìn trong ${pctText(star.seenBy)} lượt xem, khoảng ${star.dwell.toFixed(1)}s mỗi lượt, lần đầu được nhìn sau ${star.ttff.toFixed(1)}s.`,
    });
  }

  if (!out.length) {
    out.push({ level: "good", title: "Không có vấn đề nổi bật", detail: "Không bước, trang hay phần tử nào lệch hẳn so với phần còn lại." });
  }
  const rank = { critical: 0, warning: 1, info: 2, good: 3 };
  return out.sort((a, b) => rank[a.level] - rank[b.level]);
}

export function aggregate(
  all: Session[],
  allPrevious: Session[],
  opts: { days: number; from: number; to: number; timeZone: string; storeKind: string; filters: Filters },
): DashboardData {
  const sessions = segment(all, opts.filters);
  const previous = segment(allPrevious, opts.filters);
  const botReasons = classifyBots(all);
  const { timeZone } = opts;
  const sorted = [...sessions].sort((a, b) => b.start - a.start);

  const dayFmt = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const partsFmt = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    hour: "numeric",
    hourCycle: "h23",
  });
  const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  // Every day of the range, oldest first, so quiet days still get a slot.
  const daily = new Map<string, { date: string; fresh: number; returning: number }>();
  for (let t = opts.from; t <= opts.to; t += 86_400_000) {
    const date = dayFmt.format(t);
    daily.set(date, { date, fresh: 0, returning: 0 });
  }
  const week = WEEKDAYS.map(() => new Array(24).fill(0));
  for (const s of sessions) {
    const day = daily.get(dayFmt.format(s.start));
    if (day) day[s.n > 1 ? "returning" : "fresh"] += 1;
    const parts = partsFmt.formatToParts(s.start);
    const wd = WEEKDAYS.indexOf(parts.find((p) => p.type === "weekday")?.value ?? "");
    const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 0) % 24;
    if (wd >= 0) week[wd][hour] += 1;
  }

  const views = sessions.flatMap((s) => s.pages);
  const exitPages = sessions.map((s) => ordered(s).pop()).filter((p): p is PageView => Boolean(p));
  const exitsByPath = new Map<string, number>();
  for (const p of exitPages) exitsByPath.set(p.path, (exitsByPath.get(p.path) ?? 0) + 1);
  const uturnsByPath = new Map<string, number>();
  for (const s of sessions) for (const p of uturnPages(s)) uturnsByPath.set(p.path, (uturnsByPath.get(p.path) ?? 0) + 1);

  const byPath = new Map<string, PageView[]>();
  for (const p of views) byPath.set(p.path, [...(byPath.get(p.path) ?? []), p]);

  const pages: PageStat[] = [...byPath]
    .map(([path, list]) => {
      const exits = exitsByPath.get(path) ?? 0;
      return {
        path,
        views: list.length,
        avgActive: sum(list.map((p) => p.active)) / list.length,
        avgDepth: sum(list.map((p) => p.maxDepth)) / list.length,
        completion: list.filter((p) => p.maxDepth >= COMPLETE_DEPTH).length / list.length,
        medianFirstInput: median(list.map((p) => p.firstInput).filter((v): v is number => v !== undefined)),
        scrollBacks: sum(list.map((p) => p.scrollBacks ?? 0)) / list.length,
        exits,
        exitRate: exits / list.length,
        uturns: uturnsByPath.get(path) ?? 0,
        rage: sum(list.map(rageBursts)),
        dead: sum(list.map(deadClicks)),
      };
    })
    .sort((a, b) => b.views - a.views);

  const attention: Attention[] = pages.map(({ path }) => {
    const list = byPath.get(path)!;
    return {
      path,
      views: list.length,
      reach: Array.from(
        { length: BANDS },
        (_, i) => list.filter((p) => p.maxDepth > i / BANDS).length / list.length,
      ),
      dwell: Array.from(
        { length: BANDS },
        (_, i) => sum(list.map((p) => p.att[i] ?? 0)) / list.length / 1000,
      ),
    };
  });

  // Pointer and gaze heat by window class: a narrow layout puts things
  // somewhere else entirely, so phones get their own preview.
  const heat: Heat[] = pages.map(({ path }) => {
    const list = byPath.get(path)!;
    return {
      path,
      desktop: heatLayer(list.filter((p) => p.vw >= 1024), [1440, 900]),
      mobile: heatLayer(list.filter((p) => p.vw > 0 && p.vw < 768), [390, 844]),
    };
  });

  const aois = pages.map(({ path }) => {
    const list = byPath.get(path)!;
    const map = new Map<string, { views: number; ms: number; ttff: number[] }>();
    for (const p of list) {
      for (const [label, ms, first] of p.aoi ?? []) {
        const row = map.get(label) ?? { views: 0, ms: 0, ttff: [] };
        row.views += 1;
        row.ms += ms;
        row.ttff.push(first);
        map.set(label, row);
      }
    }
    const clicks = new Map<string, number>();
    for (const p of list) for (const c of p.clicks) clicks.set(c[3], (clicks.get(c[3]) ?? 0) + 1);
    const items: AoiStat[] = [...map]
      .map(([label, row]) => ({
        label,
        seenBy: row.views / list.length,
        dwell: row.ms / row.views / 1000,
        ttff: median(row.ttff) / 1000,
        clicks: clicks.get(label) ?? 0,
      }))
      .sort((a, b) => b.seenBy * b.dwell - a.seenBy * a.dwell)
      .slice(0, 20);
    return { path, items };
  });

  // Goals and the funnel toward getting in touch.
  const goalSets = new Map(sessions.map((s) => [s.sid, goalsOf(s)]));
  const goals: Goal[] = GOALS.map(({ key, label }) => {
    const visits = sessions.filter((s) => goalSets.get(s.sid)!.has(key)).length;
    return { key, label, visits, rate: sessions.length ? visits / sessions.length : 0 };
  });
  const steps: [string, string, (s: Session) => boolean][] = [
    ["Vào trang", "Mọi lượt truy cập", () => true],
    ["Có tương tác", "10s trở lên hoặc trang thứ hai", isEngaged],
    ["Xem Work", "Mở /work hoặc một project", (s) => s.pages.some((p) => p.path.startsWith("/work"))],
    ["Mở case study", "Bất kỳ /work/<project>", (s) => goalSets.get(s.sid)!.has("case-study")],
    ["Đọc case study", "75% trang hoặc 60s", (s) => goalSets.get(s.sid)!.has("case-study-read")],
    ["Liên hệ", "Book a call, email hoặc mạng xã hội", hasContact],
  ];
  let pool = sessions;
  const funnel: FunnelStep[] = steps.map(([label, hint, test]) => {
    pool = pool.filter(test);
    return { label, hint, count: pool.length };
  });

  // Entry pages and the moves between pages.
  const entryMap = new Map<string, Session[]>();
  for (const s of sessions) {
    const first = ordered(s)[0];
    if (first) entryMap.set(first.path, [...(entryMap.get(first.path) ?? []), s]);
  }
  const entries = [...entryMap]
    .map(([path, list]) => ({
      path,
      visits: list.length,
      bounceRate: list.filter(isBounce).length / list.length,
      avgActive: sum(list.map(activeOf)) / list.length,
      contactRate: list.filter(hasContact).length / list.length,
    }))
    .sort((a, b) => b.visits - a.visits);

  const flowMap = new Map<string, number>();
  for (const s of sessions) {
    const pages = ordered(s);
    const chain = ["(entry)", ...pages.map((p) => p.path), "(exit)"];
    for (let i = 1; i < chain.length; i++) {
      if (chain[i] === chain[i - 1]) continue;
      const key = `${chain[i - 1]}\u0000${chain[i]}`;
      flowMap.set(key, (flowMap.get(key) ?? 0) + 1);
    }
  }
  const flows = [...flowMap]
    .map(([key, count]) => {
      const [from, to] = key.split("\u0000");
      return { from, to, count };
    })
    .filter((f) => f.from !== "(entry)")
    .sort((a, b) => b.count - a.count)
    .slice(0, 15);

  // Friction.
  const elementMap = new Map<string, { label: string; path: string; rage: number; dead: number }>();
  for (const p of views) {
    let last = -Infinity;
    for (const c of p.clicks) {
      const flags = c[4] ?? 0;
      if (!flags) continue;
      const key = `${p.path}\u0000${c[3]}`;
      const row = elementMap.get(key) ?? { label: c[3] || "(page)", path: p.path, rage: 0, dead: 0 };
      if (flags & RAGE) {
        if (c[2] - last > 1000) row.rage += 1;
        last = c[2];
      }
      if (flags & DEAD) row.dead += 1;
      elementMap.set(key, row);
    }
  }
  const friction: Friction = {
    rageBursts: sum(views.map(rageBursts)),
    deadClicks: sum(views.map(deadClicks)),
    uturns: sum([...uturnsByPath.values()]),
    errorVisits: sessions.filter((s) => s.pages.some((p) => (p.errors ?? []).length)).length,
    elements: [...elementMap.values()].sort((a, b) => b.rage * 3 + b.dead - (a.rage * 3 + a.dead)).slice(0, 12),
    errors: tally(views.flatMap((p) => p.errors ?? []), 6),
  };

  const vitals: VitalStat[] = pages.map(({ path }) => {
    const list = byPath.get(path)!.map((p) => p.vitals ?? {});
    const p75 = (key: "lcp" | "cls" | "inp" | "ttfb") => {
      const values = list.map((v) => v[key]).filter((v): v is number => v !== undefined);
      return values.length ? quantile(values, 0.75) : undefined;
    };
    return { path, n: list.length, lcp: p75("lcp"), cls: p75("cls"), inp: p75("inp"), ttfb: p75("ttfb") };
  });

  const recent: VisitRow[] = sorted.slice(0, 100).map((s) => {
    const list = ordered(s);
    const last = list[list.length - 1];
    const flags = [
      list.some((p) => rageBursts(p) > 0) ? "rage click" : "",
      list.some((p) => deadClicks(p) > 0) ? "dead click" : "",
      uturnPages(s).length ? "quay đầu" : "",
      list.some((p) => (p.errors ?? []).length) ? "lỗi" : "",
      botReasons.get(s.sid) ? BOT_REASONS[botReasons.get(s.sid)!] : "",
    ].filter(Boolean);
    return {
      sid: s.sid,
      vid: s.vid,
      ip: s.ip,
      start: s.start,
      n: s.n,
      location: locationOf(s),
      flag: flagOf(s.geo.country),
      device: s.device,
      browser: s.browser,
      os: s.os,
      ref: s.utm?.source ? `${s.ref || "direct"} · ${s.utm.source}` : s.ref,
      active: activeOf(s),
      pages: list.map((p) => ({ id: p.id, path: p.path, active: p.active, maxDepth: p.maxDepth })),
      exit: last ? `${last.path} · ${Math.round(last.depth * 100)}%` : "—",
      goals: [...goalSets.get(s.sid)!],
      flags,
    };
  });

  const partial = { funnel, pages, attention, friction, vitals, aois };
  return {
    ...opts,
    kpis: kpisOf(sessions),
    prev: kpisOf(previous),
    insights: insightsOf(sessions, partial),
    goals,
    daily: [...daily.values()],
    week,
    countries: tally(sessions.map((s) => countryName(s.geo.country) || "Không rõ")).map((c) => ({
      ...c,
      hint: flagOf(sessions.find((s) => countryName(s.geo.country) === c.label)?.geo.country),
    })),
    cities: tally(sessions.map(locationOf)),
    devices: tally(sessions.map((s) => DEVICE_NAMES[s.device] ?? s.device)),
    browsers: tally(sessions.map((s) => s.browser)),
    os: tally(sessions.map((s) => s.os)),
    screens: tally(sessions.map((s) => screenClass(s.pages[0]?.vw || s.screen[0]))),
    languages: tally(sessions.map((s) => languageName(s.lang))),
    durations: DURATION_BUCKETS.map(([label]) => ({
      label,
      count: sessions.filter((s) => bucket(activeOf(s), DURATION_BUCKETS) === label).length,
    })),
    referrers: tally(sessions.map((s) => s.ref || "Trực tiếp")),
    campaigns: tally(
      sessions.filter((s) => s.utm?.source).map((s) => [s.utm!.source, s.utm!.medium, s.utm!.campaign].filter(Boolean).join(" / ")),
    ),
    entries,
    flows,
    exitDepth: DEPTH_BUCKETS.map(([label]) => ({
      label,
      count: exitPages.filter((p) => bucket(p.depth, DEPTH_BUCKETS) === label).length,
    })),
    exitHeadings: tally(exitPages.map((p) => p.heading ?? "(không có tiêu đề)"), 6),
    heat,
    recent,
    bots: {
      count: botReasons.size,
      reasons: tally([...botReasons.values()].map((r) => BOT_REASONS[r])),
    },
    ...partial,
  };
}
