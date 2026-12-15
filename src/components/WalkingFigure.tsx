"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { CutoutVideo, cutoutSource } from "@/components/CutoutVideo";
import { DanceCursor } from "@/components/DanceCursor";
import { PixelReveal } from "@/components/PixelReveal";

/**
 * Hyydesi in Home's hero: idling on the spot until the page is scrolled, then
 * turning to his right and walking off the screen as the hero shifts.
 *
 * At rest it is the idle clip (CutoutVideo). The walk is a run of frames cut
 * out of a walking clip, scrubbed by the shift rather than played: each frame
 * picks a frame and moves him on by the ground his planted foot covers in
 * it, so his boots never slide, and scrolling back walks him back in. The
 * clip walks on the spot, so the moving on is ours: its planted foot slides
 * back 17 of its pixels a frame, which is GROUND_CQW on the stage.
 *
 * He doesn't go with the scroll itself but after it, at no more than his own
 * walking pace (PACE): a flick of the wheel sets him off and he walks it out
 * rather than dashing. Back, he goes twice as fast, so the page isn't held up
 * waiting for him. His progress is written to `--walk` on the hero, for
 * anything there that should make way for him to read.
 *
 * At rest he can be made to dance: over him the cursor asks for it — the
 * hero's own cursor where it stages ("click to dance", HeroSketch, read off
 * `data-sketch-dance`), "Click — to dance" (DanceCursor) narrower — and a press plays a dance clip, cut out the same
 * way, once through in his place, then hands back to the idle clip. Pressed
 * again it stops; scrolled, he stops dancing to walk.
 *
 * Below `lg` the hero doesn't shift, so it is only ever the idle clip (and
 * the dance, on a tap); with reduced motion asked for he stays where he is
 * and fades as the page shifts, and doesn't dance.
 */

/** The walking clip's frames 36 → 146, every other one. */
const FRAMES = 56;
const FIRST = 36;
/**
 * He stands in the middle of the hero now, so the clip's 110 frames don't
 * take him off the screen: past its end the walk carries on round its last
 * full stride — frames 39 → 49 of ours, frame 50 being 39 again — to clip
 * frame LAST, far enough to clear the right-hand edge.
 */
const LAST = 186;
const LOOP_FROM = 39;
const LOOP = 11;
const src = (k: number) => `/assets/home-walk/${String(k).padStart(2, "0")}.webp`;
/** Which of our frames shows at a clip frame, round the last stride once past the clip's end. */
function frameAt(frame: number) {
  const k = Math.round((frame - FIRST) / 2);
  return k < LOOP_FROM + LOOP ? Math.min(FRAMES - 1, k) : LOOP_FROM + ((k - LOOP_FROM) % LOOP);
}

/**
 * Where his first step lands and how fast the ground goes by, in clip frames
 * and stage `cqw` a clip frame: 17 clip pixels at the 508/1254 the clip is
 * drawn at (his box is 508 tall on the 1440 stage). He eases into it over the
 * first step.
 */
const STEP_FROM = 52;
const EASE_IN = 6;
const GROUND_CQW = (17 * 508) / 1254 / 14.4;

/** How far he has walked, in `cqw`, at a given clip frame. */
function walked(frame: number) {
  const t = frame - STEP_FROM;
  if (t <= 0) return 0;
  if (t < EASE_IN) return (GROUND_CQW * t * t) / (2 * EASE_IN);
  return GROUND_CQW * (t - EASE_IN / 2);
}

/**
 * The dance clip's box against the idle clip's: wider and taller, since he
 * throws his arms out and jumps. He stands 880 of its pixels tall to the idle
 * clip's 1242, so it is drawn at that ratio, set so his boots stand where the
 * idle clip's do and on the same centre — 780 × 950 of its pixels, cut from
 * 60,0, his feet at 935 and his middle at 464.
 */
const DANCE_BOX: CSSProperties = {
  left: "-69.91%",
  top: "-5.727%",
  width: "231.27%",
  height: "106.93%",
};

/** Over this much of the walk the idle clip hands over to it. */
const HANDOVER = 0.04;

/**
 * How fast he may go through the walk, in shares of it a second: the clip's
 * own pace, 24 frames a second. Walking back, twice that.
 */
const PACE = 24 / (LAST - FIRST);
const BACK_PACE = PACE * 2;
/** How quickly he closes on where the scroll is, once near it (per second). */
const CLOSE = 8;

export function WalkingFigure({ shift, revealAt = 0 }: { shift: number; revealAt?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const frames = useRef<HTMLImageElement[]>([]);
  const [ready, setReady] = useState(false);
  const [still, setStill] = useState(false);

  // The frames are fetched once the page has settled, so they don't hold up
  // its own pictures — or at the first scroll, if that comes sooner; the walk
  // takes over only once they are all in.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStill(true);
      return;
    }
    if (!window.matchMedia("(min-width: 64rem)").matches) return;
    let left = FRAMES;
    let cancelled = false;
    let started = false;
    const fetchFrames = () => {
      if (started) return;
      started = true;
      window.removeEventListener("scroll", fetchFrames);
      frames.current = Array.from({ length: FRAMES }, (_, k) => {
        const img = new Image();
        img.decoding = "async";
        img.onload = img.onerror = () => {
          left -= 1;
          if (!left && !cancelled) setReady(true);
        };
        img.src = src(k);
        return img;
      });
    };
    const timer = window.setTimeout(fetchFrames, 1500);
    window.addEventListener("scroll", fetchFrames, { passive: true });
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.removeEventListener("scroll", fetchFrames);
    };
  }, []);

  // How far through the walk he is, chasing the shift at his own pace. He
  // sets off only once his frames are in, from wherever the scroll is then.
  const [walk, setWalk] = useState(0);
  const target = useRef(0);
  const shown = useRef(0);
  const raf = useRef(0);
  useEffect(() => {
    target.current = ready ? shift : 0;
    if (raf.current) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const gap = target.current - shown.current;
      if (Math.abs(gap) < 0.0005) {
        shown.current = target.current;
        setWalk(shown.current);
        raf.current = 0;
        return;
      }
      const most = (gap > 0 ? PACE : BACK_PACE) * dt;
      shown.current += Math.sign(gap) * Math.min(most, Math.abs(gap) * CLOSE * dt + 0.0002);
      setWalk(shown.current);
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }, [shift, ready]);
  // Cleared as well as cancelled, so the chase starts again if the effect
  // above runs anew (a remount, or a hot reload while developing).
  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    },
    [],
  );

  // Only once he can walk does the column make way for him.
  useEffect(() => {
    const hero = canvas.current?.closest("section");
    hero?.style.setProperty("--walk", String(ready ? walk : 0));
  }, [walk, ready]);

  const frame = FIRST + walk * (LAST - FIRST);
  const k = frameAt(frame);

  useEffect(() => {
    const el = canvas.current;
    const img = frames.current[k];
    if (!ready || !el || !img?.naturalWidth) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    if (el.width !== img.naturalWidth) {
      el.width = img.naturalWidth;
      el.height = img.naturalHeight;
    }
    ctx.clearRect(0, 0, el.width, el.height);
    ctx.drawImage(img, 0, 0);
  }, [k, ready]);

  const walking = ready && walk > 0 ? Math.min(1, walk / HANDOVER) : 0;

  // The dance: only at rest, and not with reduced motion asked for.
  const dance = useRef<HTMLVideoElement>(null);
  const [dancing, setDancing] = useState(false);
  const [over, setOver] = useState(false);
  const [fine, setFine] = useState(false);
  // Where the hero stages, its own cursor (HeroSketch) speaks for him instead.
  const [wide, setWide] = useState(false);
  useEffect(() => {
    setFine(window.matchMedia("(hover: hover) and (pointer: fine)").matches);
    setWide(window.matchMedia("(min-width: 64rem)").matches);
  }, []);
  const atRest = !still && walk === 0 && shift === 0;
  // The clip's file is fetched the first time he's pointed at or pressed.
  const load = () => {
    const video = dance.current;
    if (video && !video.getAttribute("src")) {
      video.src = cutoutSource("/assets/home-dance.webm", "/assets/home-dance.mov");
      video.preload = "auto";
    }
  };
  const toggle = () => {
    const video = dance.current;
    if (!video || !atRest) return;
    if (dancing) {
      video.pause();
      setDancing(false);
      return;
    }
    load();
    video.currentTime = 0;
    video.play().then(
      () => setDancing(true),
      () => setDancing(false),
    );
  };
  useEffect(() => {
    if (atRest || !dancing) return;
    dance.current?.pause();
    setDancing(false);
  }, [atRest, dancing]);

  return (
    <>
      {/* The idle clip comes up square by square from his boots, `revealAt`
          ms after the page is clear. The walk stays outside it, which would
          otherwise cut him off at the edge of the box as he walks. */}
      <div className="absolute inset-0">
        <PixelReveal delay={revealAt} duration={1600} columns={24} from="bottom">
          <CutoutVideo
            webm="/assets/home-figure-idle.webm"
            hevc="/assets/home-figure-idle.mov"
            poster="/assets/home-figure-idle.webp"
            className="absolute inset-0 size-full object-contain"
            style={{ opacity: still ? 1 - shift : dancing ? 0 : 1 - walking }}
          />
        </PixelReveal>
      </div>
      <video
        ref={dance}
        muted
        playsInline
        aria-hidden
        onEnded={() => setDancing(false)}
        className="pointer-events-none absolute max-w-none object-contain"
        style={{ ...DANCE_BOX, opacity: dancing ? 1 : 0 }}
      />
      {/* The walk's frames are wider than the idle clip's, to hold his
          stride: 680 of the clip's pixels to the idle clip's 476, starting
          85 further left. */}
      <canvas
        ref={canvas}
        aria-hidden
        className="pointer-events-none absolute top-0 left-[-17.857%] h-full w-[142.857%] max-lg:hidden"
        style={{
          opacity: walking,
          transform: `translateX(${walked(frame)}cqw)`,
        }}
      />
      {/* What's pressed: the idle clip's box, while he's at rest. */}
      {still ? null : (
        <button
          type="button"
          aria-label={dancing ? "Stop Hyydesi dancing" : "Make Hyydesi dance"}
          aria-pressed={dancing}
          onPointerEnter={() => {
            setOver(true);
            load();
          }}
          onPointerLeave={() => setOver(false)}
          onClick={toggle}
          data-sketch-dance={dancing ? "stop" : "dance"}
          className={`absolute inset-0 ${fine ? "cursor-none" : ""} ${atRest ? "" : "pointer-events-none"}`}
        />
      )}
      <DanceCursor shown={fine && !wide && over && atRest} label={dancing ? "to stop" : "to dance"} />
    </>
  );
}
