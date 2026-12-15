"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/** Figma's multiplayer blue, and the site's sand for the cursor over the figure. */
const BLUE = "#0d99ff";
const SAND = "#d3b394";
/** What the cursor's tag says on arrival, then, a beat later, typed over it. */
const NAME = "HyydesiPhan";
const INVITE = "press and draw something";
const HOLD_MS = 500;
const DELETE_STEP = 30;
const TYPE_STEP = 40;
/** Retyping as the cursor moves between the page and the figure, quicker. */
const SWAP_DELETE_STEP = 12;
const SWAP_TYPE_STEP = 22;
/** A line stays whole this long after the press lets go, then fades out over the next. */
const KEEP_MS = 5000;
const FADE_MS = 400;
/** Sky blue wax. */
const CRAYON = "#38acff";
/** How far the crayon's ragged edge strays either side of the line. */
const ROUGH = 3;
/**
 * The crayon, as strands laid over one another: the body, then two thinner
 * ones off it (by the segment's own grain) that give it a ragged edge —
 * [which grain pair, or -1 for none; width; how strong].
 */
const STRANDS: [number, number, number][] = [
  [-1, 8, 1],
  [0, 4.5, 0.85],
  [1, 3.5, 0.7],
];
/** Pointer movement under this many pixels doesn't add to the line. */
const MIN_STEP = 2;
/** The figure's own button (WalkingFigure), which says whether he is dancing. */
const DANCE = "[data-sketch-dance]";
/** What a press here doesn't draw over: what it would press instead. */
const PRESSABLE = "a, button, [role='button'], [data-sound], input, textarea, select";

type Mode = "draw" | "dance" | "stop";
const SAYS: Record<Mode, string> = {
  draw: INVITE,
  dance: "click to dance",
  stop: "click to stop",
};

type Segment = {
  x0: number;
  y0: number;
  cx: number;
  cy: number;
  x1: number;
  y1: number;
  /** The crayon's grain: where its two edge strands stray off the line. */
  grain: [number, number, number, number];
};
/** One press's line, and when the press let go of it. */
type Stroke = { segments: Segment[]; done: number | null };

/**
 * The hero's other visitor, after Figma's multiplayer cursors: on a desktop
 * the arrow over the hero becomes a blue Figma cursor tagged "HyydesiPhan",
 * which a beat later deletes itself and types "press and draw something".
 * Pressed and dragged, it draws a thick line of sky blue wax crayon on the
 * page, which stays whole for five seconds after the press lets go and then
 * fades away.
 *
 * Over the figure it turns sand and retypes its tag "click to dance" (or
 * "click to stop" while he dances). Over anything else that can be pressed
 * the page's own hand comes back and the blue cursor steps aside, and a press
 * there presses it rather than drawing. Off the hero — and once the hero has
 * gone up the screen — the page's own arrow is back. Left off touch screens
 * and narrow windows, where the hero doesn't stage.
 *
 * Memoised: the hero renders again on every frame of its scroll.
 */
export const HeroSketch = memo(function HeroSketch() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const [body, setBody] = useState<HTMLElement | null>(null);
  const [on, setOn] = useState(false);
  const [shown, setShown] = useState(false);
  const [mode, setMode] = useState<Mode>("draw");
  const [label, setLabel] = useState(NAME);

  useEffect(() => {
    const fits = window.matchMedia("(min-width: 64rem) and (hover: hover) and (pointer: fine)");
    const update = () => setOn(fits.matches);
    update();
    fits.addEventListener("change", update);
    setBody(document.body);
    return () => fits.removeEventListener("change", update);
  }, []);

  // The tag retypes itself: back to what it shares with the new words, then
  // the rest typed on.
  const said = useRef(NAME);
  const typing = useRef<number[]>([]);
  const say = useCallback((to: string, quick: boolean) => {
    typing.current.forEach((id) => window.clearTimeout(id));
    typing.current = [];
    const from = said.current;
    const set = (text: string) => {
      said.current = text;
      setLabel(text);
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      set(to);
      return;
    }
    let keep = 0;
    while (keep < from.length && keep < to.length && from[keep] === to[keep]) keep++;
    let at = 0;
    for (let n = from.length - 1; n >= keep; n--) {
      at += quick ? SWAP_DELETE_STEP : DELETE_STEP;
      typing.current.push(window.setTimeout(() => set(from.slice(0, n)), at));
    }
    if (from.length > keep) at += quick ? 60 : 120;
    for (let n = keep + 1; n <= to.length; n++) {
      at += quick ? SWAP_TYPE_STEP : TYPE_STEP;
      typing.current.push(window.setTimeout(() => set(to.slice(0, n)), at));
    }
  }, []);
  useEffect(() => () => typing.current.forEach((id) => window.clearTimeout(id)), []);

  // The name holds a beat from the first time the cursor shows; after that
  // the tag says what a press will do where it is.
  const [named, setNamed] = useState(false);
  useEffect(() => {
    if (!shown || named) return;
    const id = window.setTimeout(() => setNamed(true), HOLD_MS);
    return () => window.clearTimeout(id);
  }, [shown, named]);
  useEffect(() => {
    if (named) say(SAYS[mode], said.current !== NAME);
    // Over the figure before the name has had its beat, it says so at once.
    else if (mode !== "draw") setNamed(true);
  }, [named, mode, say]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const section = canvas?.closest("section");
    const ctx = canvas?.getContext("2d");
    if (!on || !canvas || !section || !ctx) return;

    let dpr = 1;
    const size = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      wake();
    };
    const sized = new ResizeObserver(size);

    const strokes: Stroke[] = [];
    let pen: Stroke | null = null;
    let frame = 0;
    // The paper's tooth, which the wax skips over: a tile of specks knocked
    // out of whatever is drawn, fixed to the page like grain in paper is.
    const tooth = (() => {
      const tile = document.createElement("canvas");
      tile.width = tile.height = 96;
      const t = tile.getContext("2d");
      if (!t) return null;
      const img = t.createImageData(96, 96);
      for (let i = 0; i < img.data.length; i += 4) {
        const r = Math.random();
        // Mostly clear, a scatter of holes, a few right through.
        img.data[i + 3] = r < 0.2 ? 255 * (0.5 + Math.random() * 0.5) : r < 0.32 ? 60 : 0;
      }
      t.putImageData(img, 0, 0);
      return ctx.createPattern(tile, "repeat");
    })();
    /**
     * A stroke, as one path per strand: stroked at once, so where its little
     * curves overlap they don't build up into beads.
     */
    const paint = (stroke: Stroke, alpha: number) => {
      for (const [k, width, strength] of STRANDS) {
        ctx.lineWidth = width;
        ctx.globalAlpha = alpha * strength;
        ctx.beginPath();
        for (const s of stroke.segments) {
          const dx = k < 0 ? 0 : s.grain[k * 2];
          const dy = k < 0 ? 0 : s.grain[k * 2 + 1];
          ctx.moveTo(s.x0 + dx, s.y0 + dy);
          ctx.quadraticCurveTo(s.cx + dx, s.cy + dy, s.x1 + dx, s.y1 + dy);
        }
        ctx.stroke();
      }
    };
    const draw = () => {
      frame = 0;
      const now = performance.now();
      for (let i = strokes.length - 1; i >= 0; i--) {
        const done = strokes[i].done;
        if (done !== null && now - done > KEEP_MS + FADE_MS) strokes.splice(i, 1);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = CRAYON;
      for (const stroke of strokes) {
        const left = stroke.done === null ? 1 : 1 - Math.max(0, now - stroke.done - KEEP_MS) / FADE_MS;
        paint(stroke, left * left * (3 - 2 * left));
      }
      if (tooth && strokes.length) {
        ctx.globalCompositeOperation = "destination-out";
        ctx.globalAlpha = 1;
        ctx.fillStyle = tooth;
        ctx.fillRect(0, 0, canvas.clientWidth, canvas.clientHeight);
      }
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      if (strokes.length) frame = requestAnimationFrame(draw);
    };
    function wake() {
      if (!frame) frame = requestAnimationFrame(draw);
    }
    sized.observe(canvas);

    // Where the line is: the point before last and the last, so each stretch
    // runs midpoint to midpoint, curved through the point between.
    let tip = { px: 0, py: 0, mx: 0, my: 0 };
    const local = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const jitter = () => (Math.random() - 0.5) * 2 * ROUGH;
    const grain = (): Segment["grain"] => [jitter(), jitter(), jitter(), jitter()];

    // What the pointer is over, and so what the cursor looks like and says.
    let seen = false;
    let now: Mode = "draw";
    let last: { target: EventTarget | null; x: number; y: number } | null = null;
    const aim = () => {
      const el = cursorRef.current;
      if (!last) return;
      const t = last.target instanceof Element ? last.target : null;
      // On the hero only while the pointer is on what is left of it: it goes
      // up the screen as the page scrolls, and the About coming up after it
      // lets the pointer through to it.
      const r = canvas.getBoundingClientRect();
      const inside = !!t && section.contains(t) && last.y >= r.top && last.y < r.bottom;
      // The arrow is hidden only there (globals.css); everywhere else it is the page's own.
      if (inside) section.dataset.sketchCursor = "";
      else delete section.dataset.sketchCursor;
      const dance = inside ? t.closest(DANCE) : null;
      const over = inside && (!!dance || !t.closest(PRESSABLE));
      const next: Mode = pen || !dance ? "draw" : dance.getAttribute("data-sketch-dance") === "stop" ? "stop" : "dance";
      if (el) {
        el.style.translate = `${last.x}px ${last.y}px`;
        el.style.opacity = over || pen ? "1" : "0";
      }
      if ((over || pen) && !seen) {
        seen = true;
        setShown(true);
      }
      if (next !== now) {
        now = next;
        setMode(next);
      }
    };

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || e.pointerType !== "mouse") return;
      if (!(e.target instanceof Element) || e.target.closest(PRESSABLE)) return;
      // No text gets selected by the drag.
      e.preventDefault();
      const { x, y } = local(e);
      tip = { px: x, py: y, mx: x, my: y };
      // A press without a drag still leaves a dot.
      pen = { segments: [{ x0: x, y0: y, cx: x, cy: y, x1: x + 0.01, y1: y, grain: grain() }], done: null };
      strokes.push(pen);
      wake();
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      last = { target: e.target, x: e.clientX, y: e.clientY };
      aim();
      if (!pen) return;
      const { x, y } = local(e);
      if (Math.hypot(x - tip.px, y - tip.py) < MIN_STEP) return;
      const mx = (tip.px + x) / 2;
      const my = (tip.py + y) / 2;
      pen.segments.push({ x0: tip.mx, y0: tip.my, cx: tip.px, cy: tip.py, x1: mx, y1: my, grain: grain() });
      tip = { px: x, py: y, mx, my };
      wake();
    };
    const onUp = () => {
      if (pen) pen.done = performance.now();
      pen = null;
      aim();
    };
    // A press on the figure starts or stops the dance: once it has, the tag follows.
    const onClick = () => requestAnimationFrame(() => requestAnimationFrame(aim));
    // The page moves under a still pointer as it scrolls: what it is over
    // changes without a move.
    // The page moves under a still pointer: look again at what it is over
    // whenever the scroll moves, and as the hero itself goes up the screen —
    // which it does a little behind the scroll, eased.
    const recheck = () => {
      if (!last) return;
      last = { ...last, target: document.elementFromPoint(last.x, last.y) };
      aim();
    };
    let watch = 0;
    const onScroll = () => {
      if (!watch) watch = requestAnimationFrame(() => {
        watch = 0;
        recheck();
      });
    };
    const going = new IntersectionObserver(recheck, {
      threshold: Array.from({ length: 51 }, (_, i) => i / 50),
    });
    going.observe(canvas);
    const onLeave = () => {
      if (cursorRef.current) cursorRef.current.style.opacity = "0";
      delete section.dataset.sketchCursor;
    };

    section.addEventListener("pointerdown", onDown);
    section.addEventListener("click", onClick);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("blur", onUp);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      delete section.dataset.sketchCursor;
      sized.disconnect();
      cancelAnimationFrame(frame);
      section.removeEventListener("pointerdown", onDown);
      section.removeEventListener("click", onClick);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("blur", onUp);
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(watch);
      going.disconnect();
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [on]);

  const sand = mode !== "draw";
  return (
    <>
      <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 z-10 hidden size-full lg:block" />
      {on && body
        ? createPortal(
            <div
              ref={cursorRef}
              aria-hidden
              className="pointer-events-none fixed top-0 left-0 z-[70] transition-opacity duration-150"
              style={{ opacity: 0 }}
            >
              {/* The arrow's tip on the pointer's hot spot. */}
              <svg width="27" height="27" viewBox="0 0 20 20" className="absolute -top-[3px] -left-[3px] drop-shadow-[0_1px_2px_rgb(0_0_0/0.25)]">
                <path
                  d="M2.5 2.5 L17.5 8.6 L10.6 10.6 L8.6 17.5 Z"
                  fill={sand ? SAND : BLUE}
                  stroke="#fff"
                  strokeWidth="1.3"
                  strokeLinejoin="round"
                  className="transition-[fill] duration-200"
                />
              </svg>
              <span
                className={`absolute top-[24px] left-[19px] block min-h-[32px] min-w-[22px] rounded-[16px] rounded-tl-[5px] px-[13px] py-[6px] font-sans text-[16px] leading-[20px] font-medium whitespace-nowrap transition-[background-color,color,box-shadow] duration-200 ${
                  sand
                    ? "text-strong shadow-[0_2px_10px_rgb(164_129_96/0.35)]"
                    : "text-white shadow-[0_2px_10px_rgb(13_153_255/0.35)]"
                }`}
                style={{ backgroundColor: sand ? SAND : BLUE }}
              >
                {label}
              </span>
            </div>,
            body,
          )
        : null}
    </>
  );
});
