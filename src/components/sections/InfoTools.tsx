"use client";

import { useEffect, useRef, useState } from "react";
import { AsciiDecode, AsciiSphere } from "@/components/AsciiArt";
import { PixelBuild } from "@/components/PixelBuild";
import type { Palette } from "@/components/PixelWipe";
import { ScrollRevealText, useSweptIn } from "@/components/ScrollRevealText";
import { playUiSound } from "@/components/UiSounds";
import { VoxelMark } from "@/components/voxel/VoxelMark";
import { type Tool, tools } from "@/data/site";

/**
 * /info's fourth section (Figma 319:12273): a line on the tools, surfacing
 * letter by letter as it climbs the page (the About's sweep), and under it
 * the tools in a grid of white
 * tiles — the number and name at the top, the mark in a voxel render in the
 * middle, and how well and how often along the foot.
 *
 * Each tile starts covered: "Tap to reveal" where its name will be, the lines
 * under it in churning noise, and a turning ball in blue ASCII for its mark.
 * Tapped, the words decode from the noise, left to right, while the ball
 * fades and the mark builds up in its place in fine squares, inside its own
 * outline, flashing blues (PixelBuild). Built, it is a live voxel model
 * (VoxelMark), which turns once round and then floats gently, and lifts
 * higher while the tile is hovered.
 *
 * Every visit starts with the tiles covered again.
 *
 * The tiles wait unseen until the line is all in, and are then dealt out like
 * cards: they come up stacked in the first place, a little askew, and then the
 * pile is spread out along the grid as a snake runs — along the first row,
 * back along the second, along the third — every card setting off together
 * and each dropping off at its own place while the rest run on. Then the
 * line shows the way: "Tap any one" is selected, a blue highlight running
 * across it behind a caret as a text selection does, and the first tile,
 * Figma, takes the tap itself — it leaps up off the grid, and as it lands it
 * clicks and opens. The selection then stays.
 *
 * The grid runs taller than the window, so the section scrolls in its own box,
 * and the wheel anywhere on the page drives it — as the work history does.
 */

const REVEAL_MS = 900;
/** The words the line selects, and how long the selection takes to run across them. */
const PHRASE = "Tap any one";
const SELECT_MS = 750;
/** From the selection finished to the first tile's tap. */
const TAP_AFTER_MS = 350;
/**
 * The deal: the pile coming up in the first place, a beat on it, and then the
 * spread along the snake, a place's worth of it every SPREAD_STEP_MS.
 */
const PILE_MS = 450;
const PILE_HOLD_MS = 350;
const SPREAD_STEP_MS = 120;
/** From the last card landing to the selection starting. */
const SELECT_AFTER_DEAL_MS = 150;
/** Fine squares: about 5px across the mark. */
const REVEAL_COLUMNS = 40;
const BLUES: Palette = [
  ["#321ae0", 0.4],
  ["#335cff", 0.25],
  ["#ffffff", 0.2],
  ["#c7ccff", 0.15],
];

/** Where the grid sits on the old /info stage: its own scrolling box beside the profile. */
const STAGE_BOX =
  "max-lg:order-5 lg:absolute lg:top-[5.139cqw] lg:bottom-0 lg:left-[24.236%] lg:w-[73.125%] lg:overflow-y-auto lg:overscroll-contain";

export function InfoTools({
  className = STAGE_BOX,
  wheel = true,
}: {
  /** The grid's place; in the page's own flow, nothing but its width. */
  className?: string;
  /** Whether the wheel anywhere on the page scrolls the grid's box. */
  wheel?: boolean;
} = {}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLParagraphElement>(null);
  const gridRef = useRef<HTMLUListElement>(null);
  // Whether the tiles have been dealt out yet; until then they are unseen.
  const [dealt, setDealt] = useState(false);
  // The selection's boxes, a line each, once the line is all in; then the tap.
  const [selection, setSelection] = useState<Box[] | null>(null);
  const [tapFirst, setTapFirst] = useState(false);

  // Once the line's last letter has come all the way up: deal the tiles out,
  // select the phrase across its lines, and tap the first tile.
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useSweptIn(lineRef, () => {
    const line = lineRef.current;
    if (!line) return;
    const dealtBy = gridRef.current ? deal(gridRef.current) : 0;
    setDealt(true);
    const boxes = phraseBoxes(line, line.querySelectorAll<HTMLElement>("[data-ch]"));
    if (!boxes.length) return;
    const selectAt = dealtBy + SELECT_AFTER_DEAL_MS;
    const tapAt = selectAt + SELECT_MS + TAP_AFTER_MS;
    timers.current.push(
      window.setTimeout(() => setSelection(boxes), selectAt),
      window.setTimeout(() => setTapFirst(true), tapAt),
    );
  });
  // The wheel anywhere on the page scrolls the grid while this section is open.
  useEffect(() => {
    const box = boxRef.current;
    if (!box || !wheel) return;
    const stage = window.matchMedia("(min-width: 64rem)");
    const onWheel = (event: WheelEvent) => {
      if (!stage.matches || box.contains(event.target as Node) || box.closest("[inert]")) return;
      box.scrollBy({ top: event.deltaY });
    };
    window.addEventListener("wheel", onWheel, { passive: true });
    return () => window.removeEventListener("wheel", onWheel);
  }, [wheel]);

  return (
    <div
      ref={boxRef}
      data-section-scroll=""
      className={`no-scrollbar ${className}`}
    >
      <div className="flex flex-col gap-10 lg:gap-[4.167cqw] lg:pt-[1.458cqw] lg:pb-[8.333cqw]">
        <p
          ref={lineRef}
          className="relative isolate font-sans text-[24px] leading-[1.15] font-medium tracking-[-0.02em] text-graphite lg:w-[89.216%] lg:indent-[7.083cqw] lg:text-[2.222cqw]"
        >
          <ScrollRevealText text={tools.intro} variant="sweep" />
          {/* Once made, the selection stays, pointing the way. */}
          {selection ? <Selection boxes={selection} gone={false} /> : null}
        </p>

        <ul
          ref={gridRef}
          className="grid grid-cols-2 gap-px sm:grid-cols-3 lg:grid-cols-4 lg:gap-[0.094cqw]"
          style={dealt ? undefined : { visibility: "hidden" }}
        >
          {tools.items.map((tool, i) => (
            <ToolTile
              key={tool.slug}
              tool={tool}
              number={String(i + 1).padStart(2, "0")}
              tapNow={i === 0 && tapFirst}
            />
          ))}
        </ul>
      </div>
    </div>
  );
}

type Box = { left: number; top: number; width: number; height: number };

/**
 * Deals the tiles out like cards. They come up together, stacked in the first
 * place and each a little askew; after a beat the pile is spread along the
 * grid as a snake runs — the first row left to right, the next right to left,
 * and so on — all of it setting off at once and at one pace, each card coming
 * to rest at its own place while the ones above it run on over it. Gives how
 * long until the last has landed, in ms.
 */
function deal(grid: HTMLElement) {
  const cards = Array.from(grid.children) as HTMLElement[];
  if (!cards.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return 0;
  // The rows as laid out, and the snake through them.
  const rows: HTMLElement[][] = [];
  for (const card of cards) {
    const top = Math.round(card.getBoundingClientRect().top);
    const row = rows.find((r) => Math.abs(Math.round(r[0].getBoundingClientRect().top) - top) < 4);
    if (row) row.push(card);
    else rows.push([card]);
  }
  const snake = rows.flatMap((row, i) => (i % 2 ? [...row].reverse() : row));
  const centre = (card: HTMLElement) => {
    const r = card.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };
  const stops = snake.map(centre);
  const setOff = PILE_MS + PILE_HOLD_MS;

  snake.forEach((card, k) => {
    // A card's tilt and nudge in the pile, the same each time.
    const turn = ((k * 47) % 9) - 4;
    const nudge = { x: ((k * 31) % 7) - 3, y: ((k * 17) % 5) - 2 };
    const own = stops[k];
    const at = (stop: { x: number; y: number }) => `translate(${stop.x - own.x}px, ${stop.y - own.y}px)`;
    const inPile = `translate(${stops[0].x - own.x + nudge.x}px, ${stops[0].y - own.y + nudge.y}px) rotate(${turn}deg)`;
    // The ones that run furthest pass over the rest.
    card.style.zIndex = String(k + 1);
    const total = setOff + k * SPREAD_STEP_MS;
    const frames: Keyframe[] = [
      { transform: `${inPile} scale(0.94)`, opacity: 0, offset: 0, easing: "ease-out" },
      { transform: inPile, opacity: 1, offset: PILE_MS / total },
      { transform: inPile, opacity: 1, offset: setOff / total, easing: "linear" },
    ];
    // Through every place before its own, at one pace, easing into its own.
    for (let j = 1; j <= k; j++) {
      frames.push({
        transform: j === k ? "none" : at(stops[j]),
        opacity: 1,
        offset: (setOff + j * SPREAD_STEP_MS) / total,
        easing: j === k - 1 ? "cubic-bezier(0.2, 0.6, 0.35, 1)" : "linear",
      });
    }
    if (k === 0) frames.push({ transform: "none", opacity: 1, offset: 1 });
    const spread = card.animate(frames, { duration: total, fill: "backwards" });
    spread.onfinish = () => {
      card.style.zIndex = "";
    };
  });
  return setOff + (snake.length - 1) * SPREAD_STEP_MS;
}

/**
 * Where the phrase sits in the line, a box to each line it runs over, from
 * its first letter to its last — in the line's own coordinates.
 */
function phraseBoxes(line: HTMLElement, glyphs: NodeListOf<HTMLElement>): Box[] {
  const at = tools.intro.indexOf(PHRASE);
  if (at < 0) return [];
  // The sweep sets a span to each letter and leaves the spaces bare.
  const first = tools.intro.slice(0, at).replace(/ /g, "").length;
  const last = first + PHRASE.replace(/ /g, "").length - 1;
  if (!glyphs[first] || !glyphs[last]) return [];
  const range = document.createRange();
  range.setStartBefore(glyphs[first]);
  range.setEndAfter(glyphs[last]);
  const origin = line.getBoundingClientRect();
  const lines = new Map<number, Box>();
  for (const rect of range.getClientRects()) {
    if (!rect.width) continue;
    const key = Math.round(rect.top);
    const now = lines.get(key);
    const left = rect.left - origin.left;
    const right = rect.right - origin.left;
    lines.set(
      key,
      now
        ? { ...now, left: Math.min(now.left, left), width: Math.max(now.left + now.width, right) - Math.min(now.left, left) }
        : { left, top: rect.top - origin.top, width: right - left, height: rect.height },
    );
  }
  return [...lines.values()];
}

/**
 * The selection over the phrase: a light blue run behind the letters, opening
 * left to right a line after another, with a selection caret — a bar with a
 * ball on top — riding its right end along the last line. `gone` fades it
 * all away again.
 */
function Selection({ boxes, gone }: { boxes: Box[]; gone: boolean }) {
  const each = SELECT_MS / boxes.length;
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 transition-opacity duration-500"
      style={{ opacity: gone ? 0 : 1 }}
    >
      {boxes.map((box, i) => (
        <span
          key={i}
          className="tool-select absolute"
          style={{
            left: box.left,
            top: box.top,
            width: box.width,
            height: box.height,
            animationDuration: `${each}ms`,
            animationDelay: `${i * each}ms`,
          }}
        >
          <span className="absolute inset-0 bg-[#335cff]/30" />
          {i === boxes.length - 1 ? (
            <span className="absolute top-0 right-[-2px] bottom-0 w-[3px] bg-[#335cff]">
              <span className="absolute top-[-6px] left-1/2 size-[9px] -translate-x-1/2 rounded-full bg-[#335cff]" />
            </span>
          ) : null}
        </span>
      ))}
    </span>
  );
}

const SMALL = "font-mono uppercase tracking-[0.02em]";

function ToolTile({
  tool,
  number,
  tapNow = false,
}: {
  tool: Tool;
  number: string;
  /** Tapped for the reader, once: a leap, and it opens as it lands. */
  tapNow?: boolean;
}) {
  const [tapped, setTapped] = useState(false);
  // The mark's build, 0 → 1.
  const [progress, setProgress] = useState(0);
  const [hovered, setHovered] = useState(false);
  const frame = useRef(0);
  const cardRef = useRef<HTMLLIElement>(null);
  const opened = tapped;
  const building = tapped && progress < 1;

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  // Tapped for the reader, as the line shows the way: it crouches, leaps up
  // off the grid with a tilt and comes down squashed, and as it lands it
  // clicks and opens.
  useEffect(() => {
    if (!tapNow) return;
    const card = cardRef.current;
    const tap = () => {
      playUiSound("select");
      open();
    };
    if (!card || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return tap();
    card.style.zIndex = "20";
    // Squashing from its foot, as a thing standing on the grid would.
    card.style.transformOrigin = "50% 100%";
    // A crouch, a high leap with a tilt, a squashed landing, a small rebound.
    const bounce = card.animate(
      [
        { transform: "none" },
        { transform: "translateY(4px) scale(1.05, 0.9)", offset: 0.14, easing: "cubic-bezier(0.2, 0.8, 0.3, 1)" },
        { transform: "translateY(-56px) rotate(-5deg) scale(1.08)", offset: 0.45, easing: "cubic-bezier(0.6, 0, 0.9, 0.4)" },
        { transform: "translateY(0) scale(1.08, 0.88)", offset: 0.68, easing: "cubic-bezier(0.2, 0.8, 0.3, 1)" },
        { transform: "translateY(-14px) rotate(1.5deg) scale(1.02)", offset: 0.84, easing: "cubic-bezier(0.5, 0, 0.7, 0.4)" },
        { transform: "none" },
      ],
      { duration: 1000 },
    );
    // It opens as it lands.
    const landed = window.setTimeout(tap, 680);
    bounce.onfinish = () => {
      card.style.zIndex = "";
      card.style.transformOrigin = "";
    };
    return () => {
      bounce.cancel();
      window.clearTimeout(landed);
    };
    // `open` only reads state and refs set up once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tapNow]);

  const open = () => {
    if (opened) return;
    setTapped(true);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setProgress(1);
      return;
    }
    let began = 0;
    const step = (now: number) => {
      began ||= now;
      const t = Math.min(1, (now - began) / REVEAL_MS);
      // Gathers pace and settles, as the page's other pixel runs do.
      setProgress(t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
      if (t < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  };

  return (
    <li
      ref={cardRef}
      className="relative aspect-square overflow-hidden bg-white"
      onPointerEnter={(event) => event.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <div className="absolute inset-0 flex flex-col justify-between p-2.5 text-left lg:p-[0.749cqw]">
        <p className={`${SMALL} flex flex-col gap-0.5 text-[11px] font-bold lg:gap-[0.187cqw] lg:text-[0.749cqw]`}>
          <span className="text-navy">{number}</span>
          <AsciiDecode
            text={tool.name}
            cover="Tap to reveal"
            play={tapped}
            className="text-navy"
            doneClassName="text-graphite"
          />
        </p>

        {/* The mark, 90 tall in the 228 tile: an ASCII ball until revealed,
            then built up in squares, then the live model. */}
        <div className="relative h-[38%] w-full lg:h-[6.25cqw]">
          {/* Hidden — poster and all — until it is built. */}
          <div className={`absolute inset-0 ${!opened || building ? "invisible" : ""}`}>
            <VoxelMark
              slug={tool.slug}
              alt={`${tool.name} mark`}
              active={opened}
              intro={tapped && !building}
              hovered={hovered && opened}
            />
          </div>
          {opened && !building ? null : (
            <div
              className={`absolute inset-0 transition-opacity duration-300 ${tapped ? "opacity-0" : ""}`}
            >
              <AsciiSphere />
            </div>
          )}
          {building ? (
            <PixelBuild
              src={`/assets/tools/${tool.slug}.webp`}
              progress={progress}
              columns={REVEAL_COLUMNS}
              palette={BLUES}
            />
          ) : null}
        </div>

        <p className={`${SMALL} flex flex-col gap-0.5 text-[10px] text-grey lg:gap-[0.187cqw] lg:text-[0.656cqw]`}>
          <AsciiDecode text={`${tool.level} level`} play={tapped} className="text-navy/70" doneClassName="" />
          <AsciiDecode text={`Using ${tool.use}`} play={tapped} className="text-navy/70" doneClassName="" />
        </p>
      </div>

      {opened ? null : (
        <button
          type="button"
          onClick={open}
          aria-label={`Reveal tool ${number}`}
          className="absolute inset-0"
        />
      )}
    </li>
  );
}
