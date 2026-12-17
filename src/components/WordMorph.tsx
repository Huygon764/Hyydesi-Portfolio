"use client";

import { type CSSProperties, useEffect, useId, useRef, useState } from "react";

/** How long a word is held, whole, before it goes. */
const HOLD_MS = 1500;
/** Coming apart and gathering back: one pass, out to the peak and back.  */
const MORPH_MS = 1250;

/**
 * The filter's two ends, taken off the reference and written per `em` so the
 * look holds at any type size — the values on the reference are user units
 * against a 130px face, and a fixed pixel blur would read as a haze on a
 * phone and as a hard edge on a wide screen.
 *
 * The resting end is neutral — no blur, an identity alpha curve, no
 * displacement — so the word sits crisp and separated between morphs and only
 * runs together while it is actually changing. The reference idles the same
 * way. The peak is set heavier than the reference's, which asked for more
 * blur and more noise; `alpha` is raised with `blur` but deliberately by
 * less, since matching it would snap every softened edge back into a hard one
 * and hide the extra blur completely.
 *
 * `blur` softens the glyphs; `alpha` is the step that matters, a contrast
 * curve on the alpha channel that snaps those soft edges back into solid
 * shapes. That is what makes the letters run together like liquid instead of
 * merely going soft, and it is why both words have to sit inside one filter:
 * the two of them blur into a single mass and the mass resolves as the next
 * word. `noise` then drags the whole thing around.
 */
const REST = { blur: 0, alphaA: 1, alphaB: 0, noise: 0 };
const PEAK = { blur: 0.095, alphaA: 14, alphaB: -4.5, noise: 0.45 };

/**
 * Turbulence frequency, in cycles per `em`, from the reference's
 * 0.01381/0.01842 against its 130px face. It is divided by the rendered font
 * size each frame: `baseFrequency` is in filter user units, so leaving it
 * fixed would make the noise coarse on a phone and fine on a desktop.
 */
const NOISE_FREQ_X = 1.8;
const NOISE_FREQ_Y = 2.4;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 → 1 → 0, smooth at both ends and at the turn. */
const arc = (t: number) => Math.sin(Math.PI * t) ** 1.4;
const smoothstep = (a: number, b: number, t: number) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

/**
 * A display word that melts and reforms as a different one — Tech into
 * Creative, on a loop.
 *
 * Both words are stacked inside the one filtered box and crossfaded through
 * the middle of the morph, so at the turn there is a single liquid mass that
 * belonged to neither of them. Fading two separately filtered words over each
 * other would only dissolve one into the other; it is the shared filter that
 * makes them pour together.
 *
 * One `requestAnimationFrame` loop writes the filter primitives and the two
 * opacities directly, so a cycle costs one React render rather than sixty.
 * It runs only while the band is on screen, and holds the first word for
 * anyone who asked for less motion.
 */
export function WordMorph({
  words,
  className = "",
  style,
}: {
  words: string[];
  className?: string;
  style?: CSSProperties;
}) {
  const bandRef = useRef<HTMLDivElement>(null);
  const stackRef = useRef<HTMLDivElement>(null);
  const fromRef = useRef<HTMLParagraphElement>(null);
  const toRef = useRef<HTMLParagraphElement>(null);
  const blurRef = useRef<SVGFEGaussianBlurElement>(null);
  const matRef = useRef<SVGFEColorMatrixElement>(null);
  const turbRef = useRef<SVGFETurbulenceElement>(null);
  const dispRef = useRef<SVGFEDisplacementMapElement>(null);

  const [index, setIndex] = useState(0);
  const [still, setStill] = useState(false);

  const filterId = `word-morph-${useId().replace(/:/g, "")}`;

  /**
   * The loop is keyed to the words themselves, not to the array holding them.
   * Callers pass a literal, which is a new array on every render, and the
   * parent here re-renders on scroll — keyed to the array, the effect would be
   * torn down and rebuilt faster than a cycle can finish, cancelling its own
   * frame every time and leaving the word sitting still.
   */
  const key = words.join("\u0000");
  const wordsRef = useRef(words);
  wordsRef.current = words;

  useEffect(() => {
    const words = wordsRef.current;
    if (words.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStill(true);
      return;
    }

    let frame = 0;
    let t0 = performance.now();
    let swapped = false;
    let settled = true;
    const CYCLE = HOLD_MS + MORPH_MS;

    // The type size, read once and again only on a resize: reading it every
    // frame would make the browser settle the page's styles every frame.
    let em = 0;
    const onResize = () => {
      em = 0;
    };
    window.addEventListener("resize", onResize);

    // What was last written, so a frame that changes nothing writes nothing.
    // Through the hold every value stands still, and a filter attribute set
    // to the same value still has the filtered word repainted.
    const written = new Map<Element, string>();
    const set = (el: Element | null, name: string, value: string) => {
      if (!el || written.get(el) === value) return;
      written.set(el, value);
      if (name === "opacity") (el as HTMLElement).style.opacity = value;
      else el.setAttribute(name, value);
    };

    const apply = (p: number, fade: number) => {
      const stack = stackRef.current;
      if (!stack) return;
      if (!em) em = parseFloat(getComputedStyle(stack).fontSize) || 16;

      set(blurRef.current, "stdDeviation", (lerp(REST.blur, PEAK.blur, p) * em).toFixed(2));
      set(
        matRef.current,
        "values",
        `1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${lerp(REST.alphaA, PEAK.alphaA, p).toFixed(2)} ${lerp(REST.alphaB, PEAK.alphaB, p).toFixed(2)}`,
      );
      set(turbRef.current, "baseFrequency", `${(NOISE_FREQ_X / em).toFixed(5)} ${(NOISE_FREQ_Y / em).toFixed(5)}`);
      set(dispRef.current, "scale", (lerp(REST.noise, PEAK.noise, p) * em).toFixed(2));

      set(fromRef.current, "opacity", String(1 - fade));
      set(toRef.current, "opacity", String(fade));
    };

    let visible = false;

    const tick = (now: number) => {
      const band = bandRef.current;
      if (!band) {
        frame = requestAnimationFrame(tick);
        return;
      }

      // Visibility is read here rather than from an IntersectionObserver. The
      // observer never fired for this band at all — the page it sits on drives
      // its own scrolling, and the callback simply never arrived — so the loop
      // asks the question itself on the frame it needs the answer.
      const box = band.getBoundingClientRect();
      const nowVisible = box.top < window.innerHeight * 0.9 && box.bottom > 0;

      if (nowVisible && !visible) {
        // Arriving winds the clock past the hold, so reaching the band changes
        // the word there and then instead of showing one that sits still for a
        // beat first.
        t0 = now - HOLD_MS;
        swapped = false;
      }
      visible = nowVisible;

      if (!visible) {
        // Parked: a word that changed off screen is a word nobody saw change.
        if (settled) {
          apply(0, 0);
          settled = false;
        }
        frame = requestAnimationFrame(tick);
        return;
      }
      settled = true;

      const t = (now - t0) % CYCLE;
      if (t < HOLD_MS) {
        if (swapped) {
          // Settle onto the word that was arriving; it becomes the one held.
          swapped = false;
          setIndex((i) => (i + 1) % words.length);
        }
        apply(0, 0);
      } else {
        const q = (t - HOLD_MS) / MORPH_MS;
        apply(arc(q), smoothstep(0.34, 0.66, q));
        if (q > 0.98) swapped = true;
      }

      frame = requestAnimationFrame(tick);
    };

    apply(0, 0);
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
    };
  }, [key, filterId]);

  const from = words[index] ?? "";
  const to = words[(index + 1) % words.length] ?? "";

  return (
    <div ref={bandRef} className="word-morph-band">
      {/* The filter's box has to run well past the text: at the peak the blur
          and the noise both push pixels outside the glyphs, and anything past
          the region is simply cut off. */}
      <svg aria-hidden className="word-morph-defs" focusable="false">
        <defs>
          <filter
            id={filterId}
            x="-15%"
            y="-60%"
            width="130%"
            height="220%"
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur ref={blurRef} in="SourceGraphic" stdDeviation="0" result="blurred" />
            <feColorMatrix
              ref={matRef}
              in="blurred"
              type="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0"
              result="gooey"
            />
            <feTurbulence
              ref={turbRef}
              type="fractalNoise"
              baseFrequency="0.01"
              numOctaves={2}
              seed={4}
              result="noise"
            />
            <feDisplacementMap
              ref={dispRef}
              in="gooey"
              in2="noise"
              scale="0"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      <div
        ref={stackRef}
        aria-label={words.join(" into ")}
        role="img"
        className={`word-morph ${className}`}
        style={{ ...style, filter: still ? undefined : `url(#${filterId})` }}
      >
        <p ref={fromRef} className="word-morph__layer">
          {from}
        </p>
        {/* The arriving word sits exactly on top of the one going; both are in
            the same filter, which is what lets them pour together. */}
        <p ref={toRef} className="word-morph__layer word-morph__layer--over" style={{ opacity: 0 }}>
          {to}
        </p>
      </div>
    </div>
  );
}
