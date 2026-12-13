"use client";

import { useEffect, useRef, useState } from "react";
import { DiscCarousel } from "@/components/DiscCarousel";
import { SwapText } from "@/components/SwapText";
import { offline } from "@/data/site";

/**
 * /info's When not in Figma (Figma 896:44542): a hobby a disc. The discs
 * stand in a row in space (DiscCarousel), the one being read square on in
 * the middle with its name under it and a line beside it; the hobbies are
 * listed along the foot, and the liquid slider in the corner runs the row.
 *
 * On a wide window the page drives it: `progress` (0 → 1 through the held
 * screen) walks the row, lingering on each disc so it is read square on
 * before the next rolls in, and a pick — on the list, the slider or a disc —
 * scrolls the page there (`onSeek`). On a phone it is its own: the slider
 * and the list move it.
 */

const N = offline.hobbies.length;
const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);
/**
 * The icon row (Figma 947:30146), in Figma's px: an icon at rest, the one
 * being read, the gap; and under the pointer, the size the nearest swells to
 * and how far either side the swell reaches — kept small enough that two
 * swollen neighbours never meet across their gap.
 */
const DOCK = { rest: 48, on: 64, gap: 16, peak: 66, reach: 120 };
/** How quickly the swell follows the pointer, per second. */
const DOCK_EASE = 16;
/** A disc number taken round the row; a distance along it, the short way round. */
const round = (v: number) => (((Math.round(v) % N) + N) % N);
const wrap = (d: number) => d - N * Math.round(d / N);

/**
 * Where the row stands for a stretch of scroll `x` (in discs): each disc held
 * square on through the first and last fifth of its stretch, the move to the
 * next eased through the middle three. The stretch runs one disc past the
 * last, to the first again (N is the first, round the row), so the page
 * scrolls on from journaling to photography.
 */
function linger(x: number) {
  const at = Math.min(N, Math.max(0, x));
  const i = Math.min(N - 1, Math.floor(at));
  const t = clamp01((at - i - 0.2) / 0.6);
  return i + t * t * (3 - 2 * t);
}

export function InfoOffline({
  wide,
  progress,
  onSeek,
}: {
  /** Laid out for a wide window — one row of discs is drawn, never both. */
  wide: boolean;
  progress?: number;
  /** Brings the page to a share of the way through the held screen. */
  onSeek?: (share: number, smooth: boolean) => void;
}) {
  const [own, setOwn] = useState(0);
  const [scrub, setScrub] = useState<number | null>(null);
  // Scrolled all the way round, back to photography: the page is put back
  // at the start of the held screen, which shows the same, so scrolling on
  // goes round again. (Nothing follows this section on the page.)
  useEffect(() => {
    if (onSeek && progress !== undefined && progress >= 0.999) onSeek(0, false);
  }, [progress, onSeek]);
  // Where the row stands, in discs. The row goes round — past the last comes
  // the first again — so a drag can carry it any distance either way; the
  // disc square on is that, taken round the row.
  const value =
    scrub ?? (progress !== undefined ? linger(progress * N) : own);
  const active = round(value);
  const hobby = offline.hobbies[active];

  /**
   * Brings disc `i` square on. On a wide window that is the page's scroll:
   * smoothly when it is along the way, at once when the short way round
   * crosses the row's ends (the discs still roll the short way round).
   */
  const seek = (i: number) => {
    if (onSeek) {
      const from = round(value);
      const step = wrap(i - from);
      onSeek(i / N, from + step === i);
    } else setOwn(Math.round(own) + wrap(i - round(own)));
  };
  // A drag on the discs turns the row any way and any distance; let go, it
  // settles on the nearest disc, and the page is put there at once (the
  // discs are already there).
  const dragTo = (v: number) => setScrub(v);
  const dropAt = (v: number) => {
    const stop = Math.round(v);
    setScrub(null);
    if (onSeek) onSeek(round(stop) / N, false);
    else setOwn(stop);
  };

  const discs = offline.hobbies.map((h) => h.disc);
  const next = offline.hobbies[(active + 1) % N];

  /** "Next" and the hobby after this one (Figma 947:30160), rolling over as it changes. */
  const nextUp = (className: string) => (
    <button
      type="button"
      onClick={() => seek((active + 1) % N)}
      className={`flex items-center font-text leading-normal whitespace-nowrap ${className}`}
    >
      <span className="text-faint">Next</span>
      {/* Capitalised here, not by CSS, which would take each rolling letter for a word. */}
      <span className="text-strong">
        <SwapText by="letter" text={next.name[0].toUpperCase() + next.name.slice(1)} />
      </span>
    </button>
  );

  if (wide)
    return (
      /* A wide window: the held screen, laid out on Figma's 1440 frame. */
      <div className="relative h-full">
        <DiscCarousel
          discs={discs}
          value={value}
          size={320 / 1440}
          overscan={0.6}
          onPick={seek}
          onDrag={dragTo}
          onDragEnd={dropAt}
          label={`Hobbies as discs: ${offline.hobbies.map((h) => h.name).join(", ")}`}
          className="absolute inset-0"
        />
        <div className="pointer-events-none absolute top-[4.722cqw] left-[24.861cqw] flex w-[18.611cqw] flex-col gap-[0.556cqw] text-strong">
          <h2 className="font-display text-[1.667cqw] leading-normal tracking-[-0.04em] uppercase">
            {offline.intro.heading}
          </h2>
          <p className="font-text text-[1.111cqw] leading-[1.389cqw]">
            {offline.intro.body}
          </p>
        </div>
        <p
          aria-live="polite"
          className="pointer-events-none absolute top-[calc(50%+12.986cqw)] left-1/2 -translate-x-1/2 overflow-hidden font-[family-name:var(--font-dinh-tuong)] text-[1.667cqw] leading-[1.3] font-bold whitespace-nowrap text-strong"
        >
          <SwapText by="letter" text={`/${hobby.name}`} className="justify-items-center" />
        </p>
        {/* Its last line on the name's baseline, so a longer one grows upwards
            beside the disc rather than down over the icons. */}
        <p className="pointer-events-none absolute bottom-[calc(50%-14.931cqw)] left-[calc(50%+23.681cqw)] w-[21.389cqw] overflow-hidden font-text text-[1.111cqw] leading-[1.389cqw] text-[#7e7e7e]">
          <SwapText by="line" align="end" text={hobby.line} />
        </p>
        {/* "Next", under the intro's left edge, and the icons to the right of the middle (Figma 947:30160, 947:30146). */}
        <div className="absolute bottom-[1.875cqw] left-[24.861cqw]">{nextUp("gap-[0.556cqw] text-[1.111cqw]")}</div>
        <div className="absolute bottom-[1.736cqw] left-[calc(50%+1.458cqw)]">
          <DockRow wide active={active} onPick={seek} />
        </div>
      </div>
    );

  return (
    /* A phone: the same, in a column. */
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 text-strong">
        <h2 className="font-display text-[24px] leading-normal tracking-[-0.04em] uppercase">
          {offline.intro.heading}
        </h2>
        <p className="font-text text-[16px] leading-[20px]">
          {offline.intro.body}
        </p>
      </div>
      <DiscCarousel
        discs={discs}
        value={value}
        size={0.62}
        onPick={seek}
        onDrag={dragTo}
        onDragEnd={dropAt}
        label={`Hobbies as discs: ${offline.hobbies.map((h) => h.name).join(", ")}`}
        className="relative -mx-3 aspect-square"
      />
      <div className="flex flex-col items-center gap-2 text-center">
        <p className="font-[family-name:var(--font-dinh-tuong)] text-[24px] leading-[1.3] font-bold text-strong">
          <SwapText by="letter" text={`/${hobby.name}`} className="justify-items-center" />
        </p>
        <p className="font-text text-[16px] leading-[24px] text-[#7e7e7e]">
          <SwapText by="line" text={hobby.line} />
        </p>
      </div>
      <DockRow wide={false} active={active} onPick={seek} />
      {nextUp("gap-2 text-[16px]")}
    </div>
  );
}

/**
 * The hobbies as icons along the foot (Figma 947:30146): the one being read
 * larger, in colour, a navy dot under it and its name on a white tag above;
 * the rest grey and half there. Picked, the row turns to it.
 *
 * On a wide window the row magnifies like the macOS Dock, softly: the icon
 * nearest the pointer swells most and its neighbours a little, falling off
 * smoothly with distance, each growing from its foot where it stands — the
 * row itself never moves, so nothing jostles. The swell eases after the
 * pointer a frame at a time, written straight onto the icons, so it glides
 * rather than steps. The one under the pointer comes up in colour, its name
 * on the tag.
 */
function DockRow({ wide, active, onPick }: { wide: boolean; active: number; onPick: (i: number) => void }) {
  const row = useRef<HTMLUListElement>(null);
  const pics = useRef<(HTMLElement | null)[]>([]);
  const tags = useRef<(HTMLElement | null)[]>([]);
  const pointer = useRef<number | null>(null);
  const [under, setUnder] = useState(-1);
  const kick = useRef<() => void>(() => {});

  useEffect(() => {
    if (!wide) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scales = offline.hobbies.map(() => 1);
    let frame = 0;
    let last = performance.now();
    let near = -1;
    const tick = (now: number) => {
      frame = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const ul = row.current;
      if (!ul) return;
      // Figma px to the screen's: the row is laid out in cqw of the window.
      const unit = document.documentElement.clientWidth / 1440;
      const x = pointer.current;
      let moving = false;
      let best = -1;
      let bestD = Infinity;
      pics.current.forEach((pic, i) => {
        if (!pic) return;
        const box = (pic.parentElement as HTMLElement).getBoundingClientRect();
        const rest = box.width / unit;
        let target = 1;
        if (x !== null) {
          const d = Math.abs(x - (box.left + box.width / 2)) / unit;
          if (d < bestD && d <= rest / 2 + DOCK.gap / 2) {
            bestD = d;
            best = i;
          }
          const pull = d >= DOCK.reach ? 0 : Math.cos((d / DOCK.reach) * (Math.PI / 2)) ** 2;
          target = Math.max(1, (DOCK.rest + (DOCK.peak - DOCK.rest) * pull) / rest);
          if (rest > DOCK.rest + 1) target = 1 + (target - 1) * 0.5; // the large one swells less
        }
        const s = still ? target : scales[i] + (target - scales[i]) * (1 - Math.exp(-dt * DOCK_EASE));
        scales[i] = Math.abs(s - target) < 0.0005 ? target : s;
        if (scales[i] !== target) moving = true;
        pic.style.scale = String(scales[i]);
        const tag = tags.current[i];
        if (tag) tag.style.translate = `-50% ${-(scales[i] - 1) * box.height}px`;
      });
      if (best !== near) {
        near = best;
        setUnder(best);
      }
      if (moving) frame = requestAnimationFrame(tick);
    };
    kick.current = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    return () => {
      cancelAnimationFrame(frame);
      kick.current = () => {};
    };
  }, [wide]);

  const px = (n: number) => (wide ? `calc(${n} * 100cqw / 1440)` : `${n * 0.75}px`);
  const named = under === -1 ? active : under;
  return (
    <ul
      ref={row}
      className={`relative flex items-center ${wide ? "" : "no-scrollbar -mx-3 overflow-x-auto px-6 pt-12 pb-4"}`}
      style={{ gap: px(DOCK.gap) }}
      onPointerMove={
        wide
          ? (e) => {
              if (e.pointerType !== "mouse") return;
              pointer.current = e.clientX;
              kick.current();
            }
          : undefined
      }
      onPointerLeave={
        wide
          ? () => {
              pointer.current = null;
              kick.current();
            }
          : undefined
      }
    >
      {offline.hobbies.map((h, i) => {
        const on = i === active;
        const lit = on || i === under;
        const size = on ? DOCK.on : DOCK.rest;
        return (
          <li key={h.name} className="shrink-0">
            <button
              type="button"
              onClick={() => onPick(i)}
              aria-label={h.name}
              aria-current={on ? "true" : undefined}
              className="relative block transition-[width,height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ width: px(size), height: px(size) }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                ref={(el) => {
                  pics.current[i] = el;
                }}
                src={`/assets/offline/icons/${h.name}.webp`}
                alt=""
                draggable={false}
                className={`size-full origin-bottom object-contain transition-[filter,opacity] duration-300 ${
                  lit ? "" : "opacity-50 grayscale"
                }`}
              />
              {/* The dot under the one being read, clear of the picture. */}
              <span
                aria-hidden
                className={`absolute left-1/2 -translate-x-1/2 rounded-full bg-navy transition-opacity duration-300 ${
                  wide ? "top-[calc(100%+0.417cqw)] size-[0.556cqw]" : "top-[calc(100%+4px)] size-1.5"
                } ${on ? "opacity-100" : "opacity-0"}`}
              />
              {/* Its name on a white tag above it, pointing down — the one
                  being read's, or the one under the pointer's. */}
              <span
                ref={(el) => {
                  tags.current[i] = el;
                }}
                aria-hidden
                className={`pointer-events-none absolute left-1/2 bg-white whitespace-nowrap text-strong transition-opacity duration-200 ${
                  wide
                    ? "bottom-[calc(100%+0.625cqw)] p-[0.278cqw] font-text text-[0.972cqw] leading-none"
                    : "bottom-[calc(100%+6px)] p-1 font-text text-[12px] leading-none"
                } ${i === named ? "opacity-100" : "opacity-0"}`}
                style={{ translate: "-50% 0" }}
              >
                {h.name}
                <span
                  aria-hidden
                  className={`absolute top-full left-1/2 -translate-x-1/2 border-x-transparent border-t-white ${
                    wide ? "border-x-[0.278cqw] border-t-[0.278cqw]" : "border-x-4 border-t-4"
                  }`}
                />
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
