"use client";

import { useEffect, useRef } from "react";
import { type DotName, InlineDot } from "@/components/InlineDot";
import { InlineIcon } from "@/components/InlineIcon";
import { InlineTool } from "@/components/InlineTool";

/**
 * Copy that surfaces word by word as it climbs the screen — the "I've
 * directed…" paragraph on artemartemartem.com, measured off the running site.
 *
 * There every word is its own span, and what drives it is nothing but where
 * that word sits in the viewport: it is invisible while it is down near the
 * bottom edge, and fills in as it rises, so the words on one line always
 * share a value and the paragraph reads as lines lighting up one after
 * another. Sampling it mid-scroll, successive lines stood at 0, 0.25, 0.73,
 * 0.93 and 1 — a ramp about half a screen long that eases out as it lands.
 * Nothing is timed: stop scrolling and a half-lit line stays half-lit.
 *
 *     rise = (viewportBottom − wordTop) / viewportHeight
 */

/** The stretch of that rise the fade is spent over. */
const FADE_FROM = 0.06;
const FADE_TO = 0.5;

/**
 * The `ink` variant (Figma 273:29055) reveals word by word rather than by the
 * line: the copy waits in `faint`, out of focus, and a front runs along each
 * line left to right as it climbs, so the page fills in the way it is read. A
 * word's place along its line is traded for a share of one line's rise, which
 * makes the last word of a line and the first of the next go one after the
 * other.
 *
 * The front is a hard line at INK_AT, not a ramp: each word it passes is
 * flagged `data-inked` and comes into focus on its own short transition (in
 * globals.css), so the words arrive one by one instead of a whole sentence
 * sharing a half-lit gradient.
 */
const INK_AT = 0.5;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/**
 * Every block on the page shares one scroll listener and one animation frame,
 * and each frame is then a rect read and an opacity write per word on screen.
 */
const blocks = new Set<HTMLElement>();
let pending = 0;

/**
 * How many frames to keep measuring for after the last scroll event. On the
 * pinned home stage the copy is moved by React from that same scroll, and React
 * commits after our own callback has already run — see ParallaxImage.
 */
const FOLLOW_FRAMES = 4;
let following = 0;

/**
 * Where each block last stood: wholly above the window, wholly below it, or
 * on it. A block wholly off the window has every word at an end of its ramp
 * (all in above, all out below), so once it has been placed there it is
 * skipped until it comes back: one rect read for it a frame, not one a word.
 */
const sides = new WeakMap<HTMLElement, "above" | "below" | "on">();

/** A frame's reads for one block; `write` then sets them, so no write lands between two reads. */
type Placement = { write(): void } | null;

function measure(block: HTMLElement, view: number): Placement {
  const box = block.getBoundingClientRect();
  const side = box.bottom < 0 ? "above" : box.top > view ? "below" : "on";
  const was = sides.get(block);
  sides.set(block, side);
  if (side !== "on" && side === was) return null;
  if (block.dataset.reveal === "ink") return ink(block, view);
  if (block.dataset.reveal === "sweep") return sweep(block, view);
  const words = Array.from(block.children as HTMLCollectionOf<HTMLElement>);
  const values = words.map((word) => {
    const rise = (view - word.getBoundingClientRect().top) / view;
    const t = clamp01((rise - FADE_FROM) / (FADE_TO - FADE_FROM));
    // Eased out, so a line arrives rather than stops.
    return (1 - (1 - t) ** 2).toFixed(3);
  });
  return {
    write() {
      words.forEach((word, i) => {
        if (word.style.opacity !== values[i]) word.style.opacity = values[i];
      });
    },
  };
}

function place(block: HTMLElement) {
  measure(block, window.innerHeight)?.write();
}

function ink(block: HTMLElement, view: number): Placement {
  // The paragraph's box, not the inline run's, so every line is measured from
  // the same left edge across the same width.
  const column = (block.parentElement ?? block).getBoundingClientRect();
  const line = parseFloat(getComputedStyle(block).lineHeight) / view;
  const words = Array.from(block.children as HTMLCollectionOf<HTMLElement>);
  const inked = words.map((word) => {
    const box = word.getBoundingClientRect();
    const along = (box.left - column.left) / column.width;
    return (view - box.top) / view - along * line >= INK_AT;
  });
  return {
    write() {
      // Toggled rather than set every frame, so a word mid-transition is left
      // to finish it.
      words.forEach((word, i) => word.toggleAttribute("data-inked", inked[i]));
    },
  };
}

/**
 * The `sweep` variant, after the "Great B2B founders…" heading on
 * bymonolog.com, measured off the running site: every letter waits at a fifth
 * of its strength and comes up to full as a soft front runs along its line,
 * the lines all going at once, each a little behind the one above, so the
 * front runs diagonally down the paragraph. Nothing is timed; it follows the
 * scroll both ways.
 *
 * A letter's place along its line holds it back by SWEEP_ALONG of a screen's
 * rise, so a line takes that long to cross; the front is SWEEP_SPAN deep.
 */
const SWEEP_FROM = 0.04;
const SWEEP_ALONG = 0.4;
const SWEEP_SPAN = 0.1;
const SWEEP_FLOOR = 0.2;

function sweep(block: HTMLElement, view: number): Placement {
  const column = (block.parentElement ?? block).getBoundingClientRect();
  const glyphs = block.querySelectorAll<HTMLElement>("[data-ch]");
  const values = Array.from(glyphs, (letter) => {
    const box = letter.getBoundingClientRect();
    const along = (box.left - column.left) / column.width;
    const rise = (view - box.top) / view - along * SWEEP_ALONG;
    const share = clamp01((rise - SWEEP_FROM) / SWEEP_SPAN);
    return (SWEEP_FLOOR + (1 - SWEEP_FLOOR) * share).toFixed(3);
  });
  return {
    write() {
      glyphs.forEach((letter, i) => {
        if (letter.style.opacity !== values[i]) letter.style.opacity = values[i];
      });
      // A piece counts as in once its first letter is most of the way up, which
      // is what lights a mark set before it (InlineDot).
      for (const piece of block.children as HTMLCollectionOf<HTMLElement>) {
        const first = piece.querySelector<HTMLElement>("[data-ch]");
        piece.toggleAttribute("data-inked", !!first && parseFloat(first.style.opacity) >= 0.6);
      }
    },
  };
}

function run() {
  pending = 0;
  const view = window.innerHeight;
  // Every block read before any is written, so one frame is one layout.
  const placements = Array.from(blocks, (block) => measure(block, view));
  for (const placement of placements) placement?.write();
  if (following > 0) {
    following -= 1;
    pending = requestAnimationFrame(run);
  }
}

function schedule() {
  following = FOLLOW_FRAMES;
  if (pending === 0) pending = requestAnimationFrame(run);
}

function track(block: HTMLElement) {
  if (blocks.size === 0) {
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
  }
  blocks.add(block);
  // The ink variant's waiting grey is keyed off this, so copy that is never
  // tracked — reduced motion, or before hydration — is simply the copy.
  block.toggleAttribute("data-armed", true);
  place(block);

  return () => {
    block.toggleAttribute("data-armed", false);
    blocks.delete(block);
    if (blocks.size === 0) {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (pending) cancelAnimationFrame(pending);
      pending = 0;
    }
  };
}

/**
 * Drops inside any text element in place of its string. The words stay inline
 * with real spaces between them, so wrapping, selection and screen readers see
 * the same sentence the string was.
 *
 * `variant="ink"` turns the fade into the About stage's word-by-word grey to
 * ink; see INK_AT. The element around it should set the settled colour.
 *
 * `marks` are phrases to highlight, after React Bits Pro's Blur Highlight:
 * each, at its first appearance, inks in as one piece, and a highlighter
 * then sweeps in behind it left to right (`.reveal-mark` in globals.css) —
 * pink, or red for `tone: "red"`. A mark with a `tool` isn't highlighted:
 * the tool's voxel mark comes up before it instead (InlineTool), and one with
 * an `icon` is led by that picture (InlineIcon), and one with a `dot` by
 * one of Home's dot-matrix marks, lit as it inks in (InlineDot). Punctuation
 * after a phrase stays outside its highlight.
 */
export function ScrollRevealText({
  text,
  variant = "fade",
  marks = [],
}: {
  text: string;
  variant?: "fade" | "ink" | "sweep";
  marks?: Mark[];
}) {
  const block = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = block.current;
    if (!el) return;
    // Someone who has asked for less movement simply gets the copy.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    return track(el);
  }, []);

  const words = text.split(" ");
  // The sweep goes letter by letter, so its letters are set one a span.
  const t = (copy: string | undefined) => (variant === "sweep" && copy ? letters(copy) : copy);
  return (
    <span ref={block} data-reveal={variant}>
      {group(words, marks).map(({ from, to, mark, after, spec }) => (
        <span key={from}>
          {mark && spec?.dot ? (
            // Kept on one line with its mark.
            <span className="whitespace-nowrap">
              <InlineDot name={spec.dot} />
              {t(mark)}
              {t(after)}
            </span>
          ) : mark && spec?.tool ? (
            <>
              <InlineTool slug={spec.tool} name={mark} />
              {t(mark)}
              {t(after)}
            </>
          ) : mark && spec?.icon ? (
            // Kept on one line with its picture, as the design sets them.
            <span className="whitespace-nowrap">
              <InlineIcon src={spec.icon} />
              {t(mark)}
              {t(after)}
            </span>
          ) : mark ? (
            <>
              <span className={`reveal-mark ${spec?.tone === "red" ? "reveal-mark-red" : ""}`}>{t(mark)}</span>
              {t(after)}
            </>
          ) : (
            t(words.slice(from, to).join(" "))
          )}
          {to < words.length ? " " : null}
        </span>
      ))}
    </span>
  );
}

/** A run of copy as one span a letter, the spaces left bare so lines still break at them. */
function letters(copy: string) {
  return [...copy].map((c, i) => (c === " " ? " " : <span key={i} data-ch>{c}</span>));
}

/** A phrase to pick out: highlighted, red, or led by a tool's mark or a picture. */
export type Mark = string | { text: string; tone?: "red"; tool?: string; icon?: string; dot?: DotName };
type Spec = Exclude<Mark, string>;
type Piece = { from: number; to: number; mark?: string; after?: string; spec?: Spec };

/**
 * The words as the pieces the reveal moves: one word each, except where a
 * mark's words run together, which go as one, with any punctuation trailing
 * its last word split off to sit outside the highlight.
 */
function group(words: string[], marks: Mark[]): Piece[] {
  const runs: { from: number; to: number; after: string; spec: Spec }[] = [];
  for (const entry of marks) {
    const spec = typeof entry === "string" ? { text: entry } : entry;
    const want = spec.text.split(" ");
    for (let i = 0; i + want.length <= words.length; i++) {
      if (runs.some((run) => i < run.to && i + want.length > run.from)) continue;
      const last = words[i + want.length - 1];
      const head = want.slice(0, -1).every((w, k) => words[i + k] === w);
      const tail = want[want.length - 1];
      if (head && last.startsWith(tail) && /^[^\p{L}\p{N}]*$/u.test(last.slice(tail.length))) {
        runs.push({ from: i, to: i + want.length, after: last.slice(tail.length), spec });
        break;
      }
    }
  }
  const pieces: Piece[] = [];
  for (let i = 0; i < words.length; ) {
    const run = runs.find((r) => r.from === i);
    if (run) {
      const text = words.slice(run.from, run.to).join(" ");
      pieces.push({
        from: run.from,
        to: run.to,
        mark: text.slice(0, text.length - run.after.length),
        after: run.after,
        spec: run.spec,
      });
      i = run.to;
    } else {
      pieces.push({ from: i, to: i + 1 });
      i += 1;
    }
  }
  return pieces;
}

/**
 * Calls `onIn` once, when a sweep's last letter has come all the way up while
 * its line is on screen. The sweep is moved on its own frames after each
 * scroll, so this keeps looking for a few frames past the last scroll event
 * rather than only at it — a scroll that stops just as the line fills still
 * counts. Copy that isn't swept (less movement asked for) counts as in once
 * it is on screen.
 */
export function useSweptIn(lineRef: React.RefObject<HTMLElement | null>, onIn: () => void) {
  const callback = useRef(onIn);
  callback.current = onIn;
  useEffect(() => {
    const line = lineRef.current;
    if (!line) return;
    let frame = 0;
    let left = 0;
    const done = () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
      callback.current();
    };
    const check = () => {
      frame = 0;
      const box = line.getBoundingClientRect();
      const onScreen = box.top < window.innerHeight && box.bottom > 0;
      const glyphs = line.querySelectorAll<HTMLElement>("[data-ch]");
      const last = glyphs[glyphs.length - 1];
      if (onScreen && last && parseFloat(last.style.opacity || "1") >= 0.99) return done();
      if (left-- > 0) frame = requestAnimationFrame(check);
    };
    const onScroll = () => {
      left = 12;
      if (!frame) frame = requestAnimationFrame(check);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [lineRef]);
}
