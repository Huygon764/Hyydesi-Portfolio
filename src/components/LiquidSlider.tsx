"use client";

import { useEffect, useRef } from "react";

/**
 * A stepped slider in the site's own hand (after Figma 930:22203): a hairline
 * across, ticked at each stop, inked navy up to the thumb, the stops passed
 * ticked navy too, and the thumb a small white block like the nav's MENU
 * with a navy grip down its middle. Pressed, the thumb turns iOS 26's liquid
 * glass: it swells past the line into a clear lens that magnifies what is
 * under it — the ticks, the ink's end — stretches along the drag with its
 * speed, and on release springs back to a block as it settles on the nearest
 * stop.
 *
 * The lens magnifies by drawing the track again inside it, larger, rather
 * than by a backdrop filter, so it looks the same in every browser.
 *
 * `value` is where it stands, in stops, and may be between two; a drag calls
 * `onScrub` with where the finger is, as it goes, and `onRelease` with the
 * stop it lets go nearest. Arrow keys step it.
 */

/** Where the first and last stops sit along the track, as shares of its width (Figma: the thumb at 60 of 310). */
const FROM = 12 / 310;
const TO = 298 / 310;
/** The thumb at rest and swollen, in shares of the track's height (Figma 24 × 38 on 41). */
const REST = { w: 14 / 41, h: 30 / 41 };
const LENS = { w: 50 / 41, h: 54 / 41 };
/** How much larger the lens shows what is under it. */
const ZOOM = 1.35;

/** A critically damped follow, and a springier one for the lens. */
function spring(stiffness: number, damping: number) {
  return { x: 0, v: 0, step(target: number, dt: number) {
    const a = stiffness * (target - this.x) - damping * this.v;
    this.v += a * dt;
    this.x += this.v * dt;
    return this.x;
  } };
}

export function LiquidSlider({
  count,
  value,
  onScrub,
  onRelease,
  label,
  valueText,
  className = "",
}: {
  count: number;
  value: number;
  onScrub: (value: number) => void;
  onRelease: (stop: number) => void;
  label: string;
  valueText: string;
  className?: string;
}) {
  const track = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLDivElement>(null);
  const solid = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const fills = useRef<HTMLDivElement[]>([]);
  const valueRef = useRef(value);
  valueRef.current = value;
  const drag = useRef<{ value: number } | null>(null);
  const kick = useRef<() => void>(() => {});
  const cb = useRef({ onScrub, onRelease });
  cb.current = { onScrub, onRelease };

  useEffect(() => {
    kick.current();
  }, [value]);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pos = spring(420, 42);
    const swell = spring(260, 18);
    const glass = spring(300, 30);
    const speed = spring(200, 26);
    pos.x = valueRef.current;
    let frame = 0;
    let last = performance.now();
    let prev = pos.x;

    const draw = (now: number) => {
      frame = 0;
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      const held = drag.current !== null;
      const target = held ? drag.current!.value : valueRef.current;
      // Held, it rides the finger; let go, it springs onto its place.
      const at = held || still ? (pos.x = target) : pos.step(target, dt);
      if (held || still) pos.v = 0;
      const p = still ? (held ? 1 : 0) : swell.step(held ? 1 : 0, dt);
      const g = Math.min(1, Math.max(0, still ? p : glass.step(held ? 1 : 0, dt)));
      const raw = dt ? (at - prev) / dt : 0;
      prev = at;
      const v = still ? 0 : speed.step(raw, dt);

      const W = el.clientWidth;
      const H = el.clientHeight;
      const span = count > 1 ? at / (count - 1) : 0;
      const cx = (FROM + (TO - FROM) * span) * W;
      const s = Math.max(0, p);
      const w = (REST.w + (LENS.w - REST.w) * s) * H;
      const h = (REST.h + (LENS.h - REST.h) * s) * H;
      // Stretched along its way by its speed, and squeezed across.
      const st = Math.min(0.3, Math.abs(v) * 0.09) * Math.min(1, s);
      const t = thumb.current;
      if (t) {
        t.style.width = `${w}px`;
        t.style.height = `${h}px`;
        t.style.transform = `translate(${cx - w / 2}px, ${(H - h) / 2}px) scale(${1 + st}, ${1 - st * 0.5})`;
        // Square-cornered at rest, like the nav's blocks; a capsule as glass.
        t.style.borderRadius = `${2 + (Math.min(w, h) / 2 - 2) * s}px`;
        t.style.boxShadow = `0 ${1 + 7 * s}px ${3 + 17 * s}px rgb(0 0 0 / ${0.08 + 0.08 * s})`;
      }
      if (solid.current) solid.current.style.opacity = String(1 - g);
      // The track again inside the lens, larger about the lens's middle.
      if (lens.current) {
        lens.current.style.opacity = String(g);
        lens.current.style.width = `${W}px`;
        lens.current.style.height = `${H}px`;
        lens.current.style.transformOrigin = `${cx}px ${H / 2}px`;
        lens.current.style.transform = `translate(${-(cx - w / 2)}px, ${-(H - h) / 2}px) scale(${ZOOM})`;
      }
      // The ink runs from the first stop to the thumb's middle; what it has
      // passed is drawn inside it at the track's own width, so it lines up.
      for (const f of fills.current) {
        f.style.width = `${Math.max(0, cx - FROM * W)}px`;
        const inner = f.firstElementChild as HTMLElement | null;
        if (inner) {
          inner.style.width = `${W}px`;
          inner.style.left = `${-FROM * W}px`;
        }
      }

      const settled =
        !held && Math.abs(pos.x - valueRef.current) < 1e-3 && Math.abs(pos.v) < 1e-3 && Math.abs(swell.x) < 1e-3 && g < 1e-3;
      if (!settled || held) frame = requestAnimationFrame(draw);
      else {
        swell.x = swell.v = glass.x = glass.v = speed.x = speed.v = 0;
      }
    };
    kick.current = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(draw);
    };
    kick.current();
    const resized = new ResizeObserver(() => kick.current());
    resized.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      resized.disconnect();
      kick.current = () => {};
    };
  }, [count]);

  /** The stop under a point on the track, between stops if it is between. */
  const valueAt = (clientX: number) => {
    const b = track.current!.getBoundingClientRect();
    const span = ((clientX - b.left) / b.width - FROM) / (TO - FROM);
    return Math.min(count - 1, Math.max(0, span * (count - 1)));
  };

  const onDown = (e: React.PointerEvent) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    drag.current = { value: valueAt(e.clientX) };
    cb.current.onScrub(drag.current.value);
    kick.current();
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    drag.current.value = valueAt(e.clientX);
    cb.current.onScrub(drag.current.value);
  };
  const onUp = () => {
    if (!drag.current) return;
    const stop = Math.round(drag.current.value);
    drag.current = null;
    cb.current.onRelease(stop);
    kick.current();
  };
  const onKey = (e: React.KeyboardEvent) => {
    const now = Math.round(valueRef.current);
    const next =
      e.key === "ArrowRight" || e.key === "ArrowUp"
        ? now + 1
        : e.key === "ArrowLeft" || e.key === "ArrowDown"
          ? now - 1
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? count - 1
              : null;
    if (next === null) return;
    e.preventDefault();
    cb.current.onRelease(Math.min(count - 1, Math.max(0, next)));
  };

  /**
   * The track's face: a grey hairline ticked at each stop, and over it the
   * ink — the same line and ticks in navy, cut off at the thumb.
   */
  const lines = (ink: boolean) => (
    <>
      <span
        className={`absolute top-1/2 -translate-y-1/2 ${ink ? "h-[2px] bg-navy" : "h-px bg-[#c1c1c1]"}`}
        style={{ left: `${FROM * 100}%`, right: `${(1 - TO) * 100}%` }}
      />
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className={`absolute top-1/2 h-[34%] w-px -translate-x-1/2 -translate-y-1/2 ${ink ? "bg-navy" : "bg-[#c1c1c1]"}`}
          style={{ left: `${(FROM + ((TO - FROM) * i) / Math.max(1, count - 1)) * 100}%` }}
        />
      ))}
    </>
  );
  const face = (fill: (el: HTMLDivElement | null) => void) => (
    <>
      {lines(false)}
      <div ref={fill} className="absolute inset-y-0 overflow-hidden" style={{ left: `${FROM * 100}%` }}>
        <div className="absolute inset-y-0" data-inner>
          {lines(true)}
        </div>
      </div>
    </>
  );

  return (
    <div
      ref={track}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={count - 1}
      aria-valuenow={Math.round(value)}
      aria-valuetext={valueText}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onKeyDown={onKey}
      className={`relative cursor-grab touch-none select-none outline-none focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-navy active:cursor-grabbing ${className}`}
    >
      {face((el) => {
        if (el) fills.current[0] = el;
      })}
      <div ref={thumb} className="pointer-events-none absolute top-0 left-0 overflow-hidden will-change-transform">
        {/* The lens: the track drawn again, magnified, under a clear glass skin. */}
        <div ref={lens} className="absolute top-0 left-0 bg-canvas opacity-0">
          {face((el) => {
            if (el) fills.current[1] = el;
          })}
        </div>
        <div className="absolute inset-0 rounded-[inherit] bg-white/10 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.85),inset_0_2px_6px_rgb(255_255_255/0.9),inset_0_-4px_10px_rgb(0_0_0/0.1),inset_3px_0_6px_rgb(120_160_255/0.18),inset_-3px_0_6px_rgb(255_140_200/0.16)]" />
        {/* At rest: the white capsule (Figma 930:22218). */}
        <div
          ref={solid}
          className="absolute inset-0 flex items-center justify-center rounded-[inherit] border border-[#e2e2e2] bg-white"
        >
          <span className="h-[46%] w-[2px] bg-navy" />
        </div>
      </div>
    </div>
  );
}
