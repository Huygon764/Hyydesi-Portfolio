"use client";

import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";

/**
 * Text that changes over rather than cuts: the old goes up out of its mask
 * and the new comes up into it from below (`.swap-in` / `.swap-out` in
 * globals.css).
 *
 * `by="letter"` rolls it a letter at a time, 25ms apart, as the nav's Sound
 * rolls under the pointer. `by="line"` turns it over a line at a time, as
 * Services' reels do: the words are laid out first, and each takes the beat
 * of the line it falls on, so a paragraph turns over top to bottom however it
 * wraps.
 *
 * The first text shows as it is; only a change plays.
 */

const LETTER_MS = 500;
const LETTER_STEP = 25;
const LINE_MS = 700;
const LINE_STEP = 70;

export function SwapText({
  text,
  by,
  align = "start",
  className = "",
}: {
  text: string;
  by: "letter" | "line";
  /**
   * Which edge the old and new share while both are up: the top, or — for
   * text set by its foot — the bottom, so the new one doesn't sit high in
   * the old one's taller box and drop when it goes.
   */
  align?: "start" | "end";
  className?: string;
}) {
  // What is showing, what it replaced (still going out), and a count, so a
  // change back and forth replays.
  const [state, setState] = useState({ now: text, was: null as string | null, n: 0 });
  useEffect(() => {
    setState((s) => (s.now === text ? s : { now: text, was: s.now, n: s.n + 1 }));
  }, [text]);
  // The old one, once it is out of sight, goes.
  useEffect(() => {
    if (state.was === null) return;
    const pieces = by === "letter" ? state.was.length : 8;
    const ms = (by === "letter" ? LETTER_MS + pieces * LETTER_STEP : LINE_MS + pieces * LINE_STEP) + 100;
    const id = window.setTimeout(() => setState((s) => (s.n === state.n ? { ...s, was: null } : s)), ms);
    return () => window.clearTimeout(id);
  }, [state, by]);

  const moving = state.n > 0;
  return (
    <span className={`relative grid ${align === "end" ? "items-end" : "items-start"} ${className}`}>
      <Layer key={`now-${state.n}`} text={state.now} by={by} play={moving ? "in" : null} />
      {state.was !== null ? <Layer key={`was-${state.n}`} text={state.was} by={by} play="out" hidden /> : null}
    </span>
  );
}

function Layer({
  text,
  by,
  play,
  hidden = false,
}: {
  text: string;
  by: "letter" | "line";
  play: "in" | "out" | null;
  hidden?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const cls = play === "in" ? "swap-in" : play === "out" ? "swap-out" : "";

  // A line at a time: each word's beat is its line's, read off the layout
  // before the first paint.
  useLayoutEffect(() => {
    if (by !== "line" || !play || !ref.current) return;
    const words = [...ref.current.querySelectorAll<HTMLElement>("[data-word]")];
    let line = -1;
    let top = -Infinity;
    for (const word of words) {
      if (word.offsetTop > top + 2) {
        line += 1;
        top = word.offsetTop;
      }
      const inner = word.firstElementChild as HTMLElement | null;
      if (inner) inner.style.animationDelay = `${line * LINE_STEP}ms`;
    }
  }, [by, play]);

  let pieces: ReactNode;
  if (by === "letter")
    pieces = [...text].map((ch, i) => (
      <span key={i} className="inline-block overflow-hidden align-bottom">
        <span
          className={cls}
          style={play ? { animationDelay: `${i * LETTER_STEP}ms`, ["--swap-ms" as string]: `${LETTER_MS}ms` } : undefined}
        >
          {ch === " " ? " " : ch}
        </span>
      </span>
    ));
  else
    pieces = text.split(" ").map((word, i, all) => (
      <span key={i}>
        <span data-word className="inline-block overflow-hidden align-bottom">
          <span className={cls} style={play ? { ["--swap-ms" as string]: `${LINE_MS}ms` } : undefined}>
            {word}
          </span>
        </span>
        {i < all.length - 1 ? " " : null}
      </span>
    ));

  return (
    <span ref={ref} aria-hidden={hidden || undefined} className="col-start-1 row-start-1 block">
      {pieces}
    </span>
  );
}
