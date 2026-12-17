"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Words and a ball set in blue ASCII, for something not shown yet: there is
 * something there to read, but not the thing itself.
 *
 * While they wait, both keep a few characters churning on screen and not
 * inside something inert (a section of /info that isn't open), so they look
 * live without costing much; under reduced motion they hold still.
 */

const RAMP = ".:-=+*#%@";
const NOISE = "abcdefghijklmnopqrstuvwxyz#$&!^*+@%<>/";
const TICK_MS = 140;
/** Of the characters, how many are swapped for noise on each tick. */
const CHURN = 0.08;

function useLive(ref: React.RefObject<Element | null>) {
  const [live, setLive] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new IntersectionObserver(([entry]) => setLive(entry.isIntersecting));
    seen.observe(el);
    return () => seen.disconnect();
  }, [ref]);
  return live;
}

/** A stable stand-in for each letter, so the server and the first paint agree. */
function scramble(text: string, salt: number) {
  return [...text]
    .map((ch, i) => (ch === " " ? " " : NOISE[(ch.charCodeAt(0) * 31 + i * 17 + salt * 7) % NOISE.length]))
    .join("");
}

/** How long a line takes to decode, first letter to last. */
const DECODE_MS = 700;

/**
 * A line of words that waits in noise — or as `cover`, if given — and, once
 * `play` is on, decodes into `text` from left to right, each letter churning
 * until its turn. Set in a monospace face, the noise takes the line's own width.
 *
 * Screen readers get the words once they are there, never the noise.
 */
export function AsciiDecode({
  text,
  cover,
  play,
  className,
  doneClassName = className,
}: {
  text: string;
  cover?: string;
  play: boolean;
  className?: string;
  /** The look once decoded, if not the same as while waiting. */
  doneClassName?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const live = useLive(ref);
  const [shown, setShown] = useState(() => cover ?? scramble(text, 0));
  const [done, setDone] = useState(false);

  // Waiting: noise churns (a cover holds still).
  useEffect(() => {
    if (play || cover !== undefined || !live) return;
    let salt = 1;
    const timer = window.setInterval(() => {
      if (ref.current?.closest("[inert]")) return;
      salt += 1;
      setShown(scramble(text, salt));
    }, TICK_MS * 2);
    return () => window.clearInterval(timer);
  }, [play, cover, live, text]);

  // Decoding.
  useEffect(() => {
    if (!play) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(text);
      setDone(true);
      return;
    }
    const began = performance.now();
    let timer = 0;
    const step = () => {
      const settled = Math.floor(((performance.now() - began) / DECODE_MS) * text.length);
      if (settled >= text.length) {
        setShown(text);
        setDone(true);
        return;
      }
      setShown(
        [...text]
          .map((ch, i) =>
            i < settled || ch === " " ? ch : NOISE[Math.floor(Math.random() * NOISE.length)],
          )
          .join(""),
      );
      timer = window.setTimeout(step, 45);
    };
    step();
    return () => window.clearTimeout(timer);
  }, [play, text]);

  return (
    <span ref={ref} className={done ? doneClassName : className}>
      {done ? (
        text
      ) : (
        <>
          <span className="sr-only">{play ? text : cover ?? ""}</span>
          <span aria-hidden>{shown}</span>
        </>
      )}
    </span>
  );
}

/**
 * The ball's picture only depends on where it is in its turn, and the bands
 * repeat every quarter turn, so the turn is cut into TURN_FRAMES pictures
 * that are drawn once and then shared by every ball of the same size. Each
 * tick is then one copy instead of a few hundred `fillText` calls a ball.
 * TURN_FRAMES is finer than the tick: a ball moves on about 1.16 frames a tick.
 * The pictures are let go once the last ball is gone.
 */
const TURN_FRAMES = 32;
const TURN_PERIOD = Math.PI / 2;
let frames: { key: string; list: (HTMLCanvasElement | undefined)[] } = { key: "", list: [] };
let balls = 0;

/**
 * A ball in ASCII, turning: lit from the upper left, banded like a globe so
 * the turn shows, each cell's character from how dark it is there. It stands
 * in for something not shown yet without giving away its shape. Fitted in its
 * positioned parent, `rows` characters tall.
 */
export function AsciiSphere({
  rows = 18,
  colour = "50, 26, 224",
}: {
  rows?: number;
  /** As `r, g, b`. */
  colour?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const live = useLive(canvasRef);

  useEffect(() => {
    const canvas = canvasRef.current;
    const box = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !box || !ctx) return;
    const mono = getComputedStyle(canvas).getPropertyValue("--font-dinh-tuong").trim() || "sans-serif";
    // Every ball starts at its own point in the turn, so a grid of them isn't in step.
    const offset = Math.random() * Math.PI * 2;
    const light = [-0.5, 0.62, 0.6];
    const norm = Math.hypot(...light);
    const [lx, ly, lz] = light.map((v) => v / norm);

    const draw = (ctx: CanvasRenderingContext2D, w: number, h: number, ratio: number, turn: number) => {
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const ch = h / rows;
      const cw = ch * 0.6;
      const cols = Math.floor(rows / 0.6);
      const ox = (w - cols * cw) / 2;
      ctx.font = `600 ${ch}px ${mono}`;
      ctx.textBaseline = "top";
      ctx.textAlign = "center";
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          // -1..1 across the ball, y up; cells are 0.6 as wide as tall, so x is stretched to match.
          const x = ((col + 0.5) / cols) * 2 - 1;
          const y = 1 - ((row + 0.5) / rows) * 2;
          const r2 = x * x + y * y;
          if (r2 > 0.94) continue;
          const z = Math.sqrt(1 - r2);
          const lit = Math.max(0, x * lx + y * ly + z * lz);
          const longitude = Math.atan2(x, z) + turn;
          const bands = 0.5 + 0.5 * Math.sin(longitude * 4) * Math.cos(Math.asin(y) * 3);
          const dense = Math.min(1, Math.max(0, 1 - (0.2 + 0.6 * lit + 0.25 * bands)));
          const index = Math.min(RAMP.length - 1, Math.floor((0.15 + dense * 0.85) * RAMP.length));
          ctx.fillStyle = `rgba(${colour}, ${0.4 + dense * 0.6})`;
          ctx.fillText(RAMP[index], ox + (col + 0.5) * cw, row * ch);
        }
      }
    };

    const paint = (time: number) => {
      const w = box.clientWidth;
      const h = box.clientHeight;
      if (!w || !h) return;
      const ratio = window.devicePixelRatio || 1;
      const width = Math.round(w * ratio);
      const height = Math.round(h * ratio);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      // The face may still be coming in: pictures drawn in a fallback are not kept past it.
      const key = `${width}x${height}|${w}x${h}|${rows}|${colour}|${mono}|${document.fonts.status}`;
      if (frames.key !== key) frames = { key, list: [] };
      const turn = (((offset + time / 1400) % TURN_PERIOD) + TURN_PERIOD) % TURN_PERIOD;
      const at = Math.round((turn / TURN_PERIOD) * TURN_FRAMES) % TURN_FRAMES;
      let frame = frames.list[at];
      if (!frame) {
        frame = document.createElement("canvas");
        frame.width = width;
        frame.height = height;
        const frameCtx = frame.getContext("2d");
        if (!frameCtx) return;
        draw(frameCtx, w, h, ratio, (at / TURN_FRAMES) * TURN_PERIOD);
        frames.list[at] = frame;
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(frame, 0, 0);
    };

    balls += 1;
    const release = () => {
      balls -= 1;
      if (balls === 0) frames = { key: "", list: [] };
    };
    paint(0);
    const resize = new ResizeObserver(() => paint(performance.now()));
    resize.observe(box);
    if (!live) {
      return () => {
        resize.disconnect();
        release();
      };
    }
    const timer = window.setInterval(() => {
      if (!canvas.closest("[inert]")) paint(performance.now());
    }, 80);
    return () => {
      resize.disconnect();
      window.clearInterval(timer);
      release();
    };
  }, [live, rows, colour]);

  return <canvas ref={canvasRef} aria-hidden className="absolute inset-0 size-full" />;
}
