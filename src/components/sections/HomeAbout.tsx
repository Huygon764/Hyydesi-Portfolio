"use client";

import {
  type CSSProperties,
  Fragment,
  memo,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { BLOCK_MS, BLOCK_STAGGER_MS } from "@/components/BlockReveal";
import { DotIcon } from "@/components/DotIcon";
import { LoopVideo } from "@/components/LoopVideo";
import { RollingLetters, useLetterRoll } from "@/components/RollingText";
import { useEased } from "@/components/useEased";
import { useInView } from "@/components/useInView";
import { useStripDrag } from "@/components/useStripDrag";
import { codeMark, figureMark } from "@/data/dotIcons";
import { productFlows, workProjects } from "@/data/projects";
import { aboutIntro } from "@/data/site";

/**
 * Home's About act (Figma 809:30334 → 793:22982 → 809:30370), on the 1440×750
 * stage in `%` and `cqw` like the rest of HomeNarrative, which drives it from
 * the page's scroll:
 *
 *   - `revealed`: the line comes in, in the middle of the window, a row at a
 *     time behind the navy block, as "Selected works" does, and from then on
 *     its letters roll over one at a time; once it is in, its two dot marks
 *     light up (DotIcon);
 *   - `headUp`: the line goes up to the top; `open` once it is nearly there;
 *   - then, on its own clock: a window opens under the line with the work
 *     running up through it, fast, and coming to rest on one piece; the window
 *     then deals the rest out either side into a row, each a little smaller,
 *     and the row drifts slowly from right to left, on and on. Hovering a
 *     piece holds the row and brings that piece up larger, with its name under
 *     it. The pieces are only to look at, not links: the row can be dragged
 *     either way (useStripDrag), thrown, or pushed with a trackpad's swipe.
 *
 * The pieces alternate between the Product Design flows and the case studies,
 * those whose card moves on hover first, with their moving picture.
 */

/**
 * Where the line rests, and how far below that it waits in the middle. It is
 * set a quarter larger than Figma's 40/44 — 50/54, its marks 80 — so its
 * block (162 + 17 + 34) is centred from 268.5 down.
 */
const HEAD_TOP = 4.931; // cqw, y 71
const HEAD_DROP = 13.715; // cqw, from y 268.5 up to 71
/**
 * The window (Figma 817:30794): 346.3 × 245, centred — 12 lower than Figma's
 * 297, to clear the larger line. Its middle is the row's middle too.
 */
const WINDOW = { w: 24.051, h: 17.014, top: 21.458 };
const ROW_MID = WINDOW.top + WINDOW.h / 2;
/**
 * The row (Figma 809:30460): every piece 164 tall, 8.65 apart — a flow
 * 231.8 wide, a case study 243.9 — and the hovered one 220 tall (809:30856),
 * its name 9 under it.
 */
const PIECE_H = 11.389;
const HOVER_H = 15.278;
const WIDTH = { flow: 16.099, case: 16.936 };
const GAP = 0.601;
/** How much bigger than a piece in the row the window is. */
const DEALT_FROM = WINDOW.h / PIECE_H;

/**
 * The window's turns before the deal: eight pieces in quick succession, each
 * opening out of the window's middle over the last, its picture settling from
 * larger, while the one it covers swells and blurs away behind it, so the
 * run reads as a flicker of work coming forward. Each sets off well before
 * the one under it has finished. The first opens the window itself, the last
 * is the piece the row is dealt out from, straight into the deal.
 */
const TURNS = [1, 4, 3, 6, 9, 2, 5, 0];
const TURN_MS = 560;
/** Each sets off once the one before is nearly open, so only two show at once. */
const TURN_EVERY = 260;
/** The picture's settle runs on a little past its mask. */
const SETTLE_MS = Math.round(TURN_MS * 1.3);
/** How long the covered picture takes to blur away. */
const BLUR_MS = 420;
/** The deal starts as the last picture comes to rest, without a pause. */
const TURNS_MS = (TURNS.length - 1) * TURN_EVERY + Math.round(SETTLE_MS * 0.75);
/** The deal: the window shrinks into the row's middle piece as the rest fan out. */
const DEAL_MS = 1300;
const DEAL_EASE = "cubic-bezier(0.7, 0, 0.2, 1)";
/**
 * The row's drift, in cqw a second (about 30px a second at 1440), and how
 * quickly it gathers speed or comes to a stop: a share of the way to its
 * target speed each frame at 60fps.
 */
const DRIFT = 2.1;
const DRIFT_EASE = 0.04;

/** The line's three rows have all come in by now. */
const LINE_IN_MS = BLOCK_MS + 2 * BLOCK_STAGGER_MS;

const smooth = (t: number) => t * t * (3 - 2 * t);
const easeOut = (t: number) => 1 - (1 - t) ** 3;

type Piece = {
  kind: "case" | "flow";
  name: string;
  poster: string;
  src?: string;
  small?: string;
};

const project = (slug: string): Piece => {
  const p = workProjects.find((w) => w.slug === slug);
  if (!p) throw new Error(`No project ${slug}`);
  const base = { kind: "case" as const, name: p.listName };
  // A hover clip framed like the tall picture comes with the tall picture.
  if (p.hoverVideoTall) return { ...base, poster: p.thumbTall, src: p.hoverVideoTall, small: p.hoverVideoSmall };
  if (p.hoverVideo) return { ...base, poster: p.thumb, src: p.hoverVideo, small: p.hoverVideoSmall };
  return { ...base, poster: p.thumbTall };
};
/**
 * A flow, named after its plate's label with its project in front where the
 * label leaves it out ("Badge" → "Surfcash badge"), and its device after
 * where two flows share a name. A flow told from its first frame opens on a
 * near-empty plate, so for those a frame from mid-flow (`<name>-still.webp`)
 * stands in as the picture.
 */
const flow = (file: string, still = false): Piece => {
  const f = productFlows.find((x) => x.video?.src.endsWith(`/${file}.mp4`));
  const v = f?.video;
  if (!v || !f.label) throw new Error(`No flow ${file}`);
  const [owner, device] = f.label.tags;
  let name = f.label.name;
  if (!name.toLowerCase().startsWith(owner.toLowerCase())) name = `${owner} ${name.toLowerCase()}`;
  if (productFlows.filter((x) => x.label?.name === f.label?.name).length > 1) name += ` ${device.toLowerCase()}`;
  return {
    kind: "flow",
    name,
    poster: still ? v.poster.replace(/\.webp$/, "-still.webp") : v.poster,
    src: v.src,
    small: v.small,
  };
};

/**
 * Flow, case study, flow… The first is the one the window comes to rest on
 * and the middle of the row: a flow, the window's own shape, so it hands over
 * without a jump. The moving case studies come either side of it.
 */
const PIECES: Piece[] = [
  flow("surfcash-badge"),
  project("echo-verse"),
  flow("payment-flow", true),
  project("qash"),
  flow("tophat-perp", true),
  project("klever"),
  flow("surfcash-site"),
  project("newpay-finance"),
  flow("tophat-perp-mobile", true),
  project("surfcash"),
];
const N = PIECES.length;
/** The row is three runs of the pieces, so the drift can wrap round unseen. */
const RUNS = 3;

/** The line, a row at a time, with a dot mark where Figma sets one. */
const ROWS: { words: string; mark?: "figure" | "code"; after?: string }[] = [
  { words: "Hyydesi Phan is a" },
  { words: "product designer", mark: "figure", after: "who" },
  { words: "gives", mark: "code", after: "tech a soul" },
];

export function AboutIntro({
  revealed,
  headUp,
  open,
  bodyIn,
  running,
  onSettled,
}: {
  revealed: boolean;
  headUp: number;
  open: boolean;
  bodyIn: number;
  running: boolean;
  /** Told whether the row is out and drifting, the window's show over. */
  onSettled?: (settled: boolean) => void;
}) {
  const lineRef = useRef<HTMLHeadingElement>(null);
  // In once the last row's bar has drawn back; out again at once if taken back.
  const [lineIn, setLineIn] = useState(false);
  useEffect(() => {
    if (!revealed) return setLineIn(false);
    const id = window.setTimeout(() => setLineIn(true), LINE_IN_MS);
    return () => window.clearTimeout(id);
  }, [revealed]);
  useLetterRoll(lineRef, lineIn && running);
  const up = useEased(headUp);
  const body = useEased(bodyIn);

  return (
    <div className="absolute inset-0">
      <div
        className="absolute left-1/2 flex w-[48.438cqw] flex-col items-center gap-[1.181cqw]"
        style={{ top: `${HEAD_TOP}cqw`, transform: `translate(-50%, ${(1 - smooth(up)) * HEAD_DROP}cqw)` }}
      >
        <h2
          ref={lineRef}
          aria-label={aboutIntro.heading}
          className="w-full text-center font-display text-[3.472cqw] leading-[3.75cqw] text-strong uppercase"
        >
          {ROWS.map((row, i) => (
            <BlockRow key={i} row={row} index={i} play={revealed} lit={lineIn} />
          ))}
        </h2>
      </div>

      <Gallery open={open} running={running} onSettled={onSettled} />

      {/* Figma 793:23017: 542 wide, 593 down, Unica77 16/24 in grey, its
          figures in black. */}
      <p
        className="absolute top-[41.181cqw] left-1/2 w-[37.639cqw] text-center font-text text-[1.111cqw] leading-[1.667cqw] text-balance text-[#7e7e7e]"
        style={{ opacity: body, transform: `translate(-50%, ${(1 - easeOut(body)) * 2}cqw)` }}
      >
        <Picked text={aboutIntro.body} marks={aboutIntro.marks} />
      </p>
    </div>
  );
}

/**
 * One row of the line behind the site's navy block (`block-bar` /
 * `block-text`, as BlockReveal draws them), a beat after the row above. The
 * bar covers the whole row, its dot mark too, which lights once the line is in.
 */
function BlockRow({
  row,
  index,
  play,
  lit,
}: {
  row: (typeof ROWS)[number];
  index: number;
  play: boolean;
  lit: boolean;
}) {
  const start = index * BLOCK_STAGGER_MS;
  return (
    <span aria-hidden className="relative mx-auto block w-fit whitespace-nowrap">
      <span
        style={play ? { animation: `block-text ${BLOCK_MS}ms linear ${start}ms both` } : { opacity: 0 }}
      >
        <RollingLetters text={row.words} />
        {row.mark ? (
          <>
            {" "}
            <span className="relative inline-block h-[3.75cqw] w-[4.5cqw] align-top">
              <DotIcon
                mark={row.mark === "figure" ? figureMark : codeMark}
                play={lit}
                className="absolute top-1/2 left-1/2 size-[5.556cqw] -translate-1/2"
              />
            </span>{" "}
            <RollingLetters text={row.after ?? ""} />
          </>
        ) : null}
      </span>
      <span
        className="absolute inset-x-0 top-1/2 h-[0.92em] -translate-y-1/2 bg-navy"
        style={
          play
            ? { animation: `block-bar ${BLOCK_MS}ms ${start}ms both` }
            : { clipPath: "inset(0 0 0 100%)" }
        }
      />
    </span>
  );
}

type Phase = "closed" | "turns" | "deal" | "row";

/**
 * The window and the row it becomes.
 *
 * `turns`: the window opens out of its middle on a first piece, and seven
 * more open over it the same way in quick succession, each blurring the one
 * it covers, the last being the row's middle piece. `deal`: the row is laid out for real, and each
 * piece is set back over the window, as big as it, the middle one on top;
 * then they all go to their places together, so the window shrinks into the
 * row's middle piece while the rest fan out from behind it. `row`: it
 * drifts, gathering speed from a standstill, and eases to a stop while a
 * piece is hovered; it can be dragged either way and thrown, and goes back
 * to its drift once let go. Taking the act back shuts it all again.
 */
const Gallery = memo(function Gallery({
  open,
  running,
  onSettled,
}: {
  open: boolean;
  running: boolean;
  onSettled?: (settled: boolean) => void;
}) {
  const [phase, setPhase] = useState<Phase>("closed");
  useEffect(() => onSettled?.(phase === "row"), [phase, onSettled]);
  const rowRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const handRef = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLDivElement | null)[]>([]);
  const offset = useRef(0);
  const base = useRef(0);
  const speed = useRef(0);
  const held = useRef(false);
  const dragging = useRef(false);

  // Keep the middle run across the window, put back a run's width whichever
  // way the strip has gone past it (the runs are the same, so nothing shows),
  // and paint.
  const settle = () => {
    const strip = stripRef.current;
    const first = items.current[0];
    const next = items.current[N];
    if (!strip || !first || !next) return;
    const run = next.offsetLeft - first.offsetLeft;
    if (run > 0) {
      while (offset.current <= base.current - run) offset.current += run;
      while (offset.current > base.current) offset.current -= run;
    }
    strip.style.transform = `translateX(${offset.current}px)`;
  };
  const hand = useStripDrag({ offset, speed, dragging }, settle, handRef, phase === "row");

  // The turns' pictures sit in the window, shut, from the moment the page is
  // up, and are decoded there, so the run starts the instant it is asked for
  // with nothing left to load or decode on the way (which would hitch it).
  const turnImgs = useRef<(HTMLImageElement | null)[]>([]);
  const turnsReady = useRef<Promise<unknown> | null>(null);
  useEffect(() => {
    turnsReady.current = Promise.all(
      turnImgs.current.map((img) => img?.decode().catch(() => undefined)),
    );
  }, []);

  useEffect(() => {
    if (!open) return setPhase("closed");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPhase((now) => (now === "closed" ? "row" : now));
      return;
    }
    let live = true;
    void (turnsReady.current ?? Promise.resolve()).then(() => {
      if (live) setPhase((now) => (now === "closed" ? "turns" : now));
    });
    return () => {
      live = false;
    };
  }, [open]);

  // The turns run on their own (each layer's own delay); then the deal.
  useEffect(() => {
    if (phase !== "turns") return;
    const id = window.setTimeout(() => setPhase("deal"), TURNS_MS);
    return () => window.clearTimeout(id);
  }, [phase]);

  // Centre the row's middle piece (the first of the middle run) in the window.
  const centre = () => {
    const row = rowRef.current;
    const mid = items.current[N];
    if (!row || !mid) return;
    base.current = row.clientWidth / 2 - (mid.offsetLeft + mid.offsetWidth / 2);
    offset.current = base.current;
    if (stripRef.current) stripRef.current.style.transform = `translateX(${offset.current}px)`;
  };

  useLayoutEffect(() => {
    if (phase !== "deal" && phase !== "row") return;
    if (phase === "row" && speed.current > 0) return;
    centre();
    if (phase !== "deal") return;
    const row = rowRef.current;
    if (!row) return;
    const box = row.getBoundingClientRect();
    const mx = box.left + box.width / 2;
    const moved: HTMLElement[] = [];
    items.current.forEach((el) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      const dx = mx - (r.left + r.width / 2);
      // Those that start and end off screen are simply left where they go.
      if (Math.abs(dx) > box.width * 1.25) return;
      el.style.transition = "none";
      el.style.transform = `translate(${dx}px, 0) scale(${DEALT_FROM})`;
      el.style.zIndex = String(1000 - Math.round(Math.abs(dx)));
      moved.push(el);
    });
    void row.offsetWidth;
    const frame = requestAnimationFrame(() => {
      for (const el of moved) {
        el.style.transition = `transform ${DEAL_MS}ms ${DEAL_EASE}`;
        el.style.transform = "";
      }
    });
    const done = window.setTimeout(() => {
      for (const el of moved) {
        el.style.transition = "";
        el.style.zIndex = "";
      }
      setPhase("row");
    }, DEAL_MS + 30);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(done);
    };
  }, [phase]);

  // Re-centre on a resize, the row's pieces being sized in `cqw`.
  useEffect(() => {
    if (phase !== "row") return;
    const onResize = () => centre();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [phase]);

  // The drift: the strip goes left, wrapped round by `settle`. Its speed
  // eases towards the drift, or towards nothing while a piece is held — and
  // from whatever a throw left it with. While the strip is in hand, the hand
  // moves it and the clock leaves it be.
  useEffect(() => {
    if (phase !== "row" || !running) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const row = rowRef.current;
      const dt = Math.min(64, now - last);
      last = now;
      if (row && !dragging.current) {
        const target = held.current || still ? 0 : (DRIFT / 100) * row.clientWidth;
        speed.current += (target - speed.current) * (1 - (1 - DRIFT_EASE) ** (dt / 16.7));
        offset.current -= (dt / 1000) * speed.current;
        settle();
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase, running]);

  useEffect(() => {
    if (phase === "closed") speed.current = 0;
  }, [phase]);

  const dealt = phase === "deal" || phase === "row";
  return (
    <>
      {phase === "closed" || phase === "turns" ? (
        <div
          aria-hidden
          className="absolute left-1/2"
          style={{
            top: `${WINDOW.top}cqw`,
            width: `${WINDOW.w}cqw`,
            height: `${WINDOW.h}cqw`,
            translate: "-50% 0",
            ["--turn-ms" as string]: `${TURN_MS}ms`,
            ["--settle-ms" as string]: `${SETTLE_MS}ms`,
            ["--blur-ms" as string]: `${BLUR_MS}ms`,
          }}
        >
          {TURNS.map((index, k) => {
            const run = phase === "turns";
            return (
              <div
                key={k}
                className={`absolute inset-0 overflow-hidden bg-[#f8f8f8] ${run ? "turn-in" : ""}`}
                style={run ? { animationDelay: `${k * TURN_EVERY}ms` } : { clipPath: "inset(50% 50%)" }}
              >
                {/* As the next opens over it, it swells and blurs away. */}
                <div
                  className={`size-full ${run && k < TURNS.length - 1 ? "turn-out" : ""}`}
                  style={run ? { animationDelay: `${(k + 1) * TURN_EVERY}ms` } : undefined}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    ref={(img) => {
                      turnImgs.current[k] = img;
                    }}
                    src={PIECES[index].poster}
                    alt=""
                    fetchPriority="high"
                    className={`size-full object-cover ${run ? "turn-in-media" : ""}`}
                    style={run ? { animationDelay: `${k * TURN_EVERY}ms` } : undefined}
                  />
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {dealt ? (
        <div
          ref={rowRef}
          className="absolute inset-x-0 h-0"
          style={{ top: `${ROW_MID}cqw` }}
          onPointerLeave={() => (held.current = false)}
        >
          <div ref={stripRef} className="absolute top-0 left-0 will-change-transform">
            <div
              ref={handRef}
              {...hand}
              className={`flex -translate-y-1/2 touch-pan-y items-center select-none [&:has(>div:hover)>div:not(:hover)]:opacity-60 ${phase === "row" ? "pointer-events-auto cursor-grab data-[dragging]:cursor-grabbing" : ""}`}
              style={{ gap: `${GAP}cqw`, height: `${HOVER_H}cqw` }}
            >
              {Array.from({ length: RUNS * N }, (_, i) => {
                const piece = PIECES[i % N];
                return (
                  <Card
                    key={i}
                    piece={piece}
                    hidden={i < N || i >= 2 * N}
                    ref={(el) => {
                      items.current[i] = el;
                    }}
                    onHold={(on) => (held.current = on)}
                  />
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
});

/**
 * A piece in the row: only to look at, not a link. Hovered, it grows from 164
 * to 220 tall (its neighbours making room and fading back a little) and its
 * name comes up under it.
 */
function Card({
  piece,
  hidden,
  ref,
  onHold,
}: {
  piece: Piece;
  /** One of the runs either side of the middle: kept from readers. */
  hidden: boolean;
  ref: (el: HTMLDivElement | null) => void;
  onHold: (on: boolean) => void;
}) {
  return (
    <div
      ref={ref}
      aria-hidden={hidden || undefined}
      onPointerEnter={() => onHold(true)}
      onPointerLeave={() => onHold(false)}
      className="group/piece relative block shrink-0 h-[var(--h)] w-[var(--w)] transition-[width,height,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:h-[var(--hh)] hover:w-[var(--hw)]"
      style={
        {
          "--w": `${WIDTH[piece.kind]}cqw`,
          "--hw": `${(WIDTH[piece.kind] * HOVER_H) / PIECE_H}cqw`,
          "--h": `${PIECE_H}cqw`,
          "--hh": `${HOVER_H}cqw`,
        } as CSSProperties
      }
    >
      <span className={`absolute inset-0 overflow-hidden ${piece.kind === "case" ? "bg-[#f8f7f2]" : "bg-[#f8f8f8]"}`}>
        {piece.src ? (
          <LoopVideo src={piece.src} small={piece.small} poster={piece.poster} className="size-full object-cover" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={piece.poster} alt="" decoding="async" draggable={false} className="size-full object-cover" />
        )}
      </span>
      {/* Figma 817:30855: Inter Medium 14 in the muted grey, 9 under. */}
      <span className="pointer-events-none absolute top-full left-0 mt-[0.625cqw] font-sans text-[0.972cqw] font-medium whitespace-nowrap text-muted opacity-0 transition-[opacity,translate] duration-500 group-hover/piece:opacity-100 translate-y-[0.4cqw] group-hover/piece:translate-y-0">
        {piece.name}
      </span>
    </div>
  );
}

/** The body with its figures set in black. */
function Picked({ text, marks }: { text: string; marks: string[] }) {
  const pattern = new RegExp(`(${marks.map((m) => m.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`);
  return (
    <>
      {text.split(pattern).map((part, i) =>
        marks.includes(part) ? (
          // A short figure ("7 countries", "$1M+") is kept whole, never split
          // across two lines; the long sentence mark still wraps.
          <span key={i} className={part.split(" ").length <= 3 ? "whitespace-nowrap text-black" : "text-black"}>
            {part}
          </span>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

/**
 * Below `lg`, the pieces: two runs of them drifting left on their own, round
 * and round, each a little over half the screen wide — only to look at, and
 * dragged either way with a finger (useStripDrag). The drift runs only while
 * the row is on screen, and not at all under reduced motion.
 */
function DriftRow() {
  const boxRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLDivElement | null)[]>([]);
  const offset = useRef(0);
  const speed = useRef(0);
  const dragging = useRef(false);
  const [visible, setVisible] = useState(false);

  const run = () => {
    const first = items.current[0];
    const next = items.current[N];
    return first && next ? next.offsetLeft - first.offsetLeft : 0;
  };
  // Keep the strip within one run of its start, either way, and paint.
  const settle = () => {
    const strip = stripRef.current;
    const width = run();
    if (!strip) return;
    if (width > 0) {
      while (offset.current <= -width) offset.current += width;
      while (offset.current > 0) offset.current -= width;
    }
    strip.style.transform = `translateX(${offset.current}px)`;
  };
  const hand = useStripDrag({ offset, speed, dragging }, settle, boxRef, true);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(!!entry?.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // A run a minute, as the CSS drift it replaces went.
  useEffect(() => {
    if (!visible) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      if (!dragging.current) {
        const target = still ? 0 : run() / 60;
        speed.current += (target - speed.current) * (1 - (1 - DRIFT_EASE) ** (dt / 16.7));
        offset.current -= (dt / 1000) * speed.current;
        settle();
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  return (
    <div
      ref={boxRef}
      aria-hidden
      {...hand}
      className="-mx-4 mt-8 cursor-grab touch-pan-y self-stretch overflow-hidden select-none data-[dragging]:cursor-grabbing"
    >
      <div ref={stripRef} className="flex w-max will-change-transform">
        {[0, 1].map((r) =>
          PIECES.map((piece, j) => (
            <div
              key={`${r}-${j}`}
              ref={(el) => {
                items.current[r * N + j] = el;
              }}
              className="mr-2 aspect-[346/245] w-[60vw] max-w-[360px] shrink-0 overflow-hidden bg-[#f8f8f8]"
            >
              {piece.src ? (
                <LoopVideo src={piece.src} small={piece.small} poster={piece.poster} className="size-full object-cover" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={piece.poster} alt="" loading="lazy" draggable={false} className="size-full object-cover" />
              )}
            </div>
          )),
        )}
      </div>
    </div>
  );
}

/**
 * Below `lg`: the line with its marks and rolling letters, the pieces
 * drifting past (DriftRow), and the body.
 */
export function AboutFlow() {
  const [ref, inView] = useInView<HTMLHeadingElement>("0px 0px -20% 0px");
  useLetterRoll(ref, inView);
  return (
    <div className="flex flex-col items-center text-center">
      <h2
        ref={ref}
        aria-label={aboutIntro.heading}
        className="font-display text-[6.2vw] leading-[1.1] text-strong uppercase md:text-[36px]"
      >
        {ROWS.map((row, i) => (
          <span key={i} aria-hidden className="block">
            <RollingLetters text={row.words} />
            {row.mark ? (
              <>
                {" "}
                <span className="relative inline-block h-[1.1em] w-[1.3em] align-top">
                  <DotIcon
                    mark={row.mark === "figure" ? figureMark : codeMark}
                    play={inView}
                    className="absolute top-1/2 left-1/2 size-[1.6em] -translate-1/2"
                  />
                </span>{" "}
                <RollingLetters text={row.after ?? ""} />
              </>
            ) : null}
          </span>
        ))}
      </h2>
      <DriftRow />
      <p className="mt-8 max-w-[542px] font-text text-[16px] leading-[24px] text-[#7e7e7e]">
        <Picked text={aboutIntro.body} marks={aboutIntro.marks} />
      </p>
    </div>
  );
}
