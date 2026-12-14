"use client";

import Image from "next/image";
import { type CSSProperties, useEffect, useState } from "react";
import { DotIcon } from "@/components/DotIcon";
import { LoopVideo } from "@/components/LoopVideo";
import { anton } from "@/components/anton";
import { useEased } from "@/components/useEased";
import { BlockReveal } from "@/components/BlockReveal";
import { HeartModel } from "@/components/heart/HeartModel";
import { codeMark, flowerMark } from "@/data/dotIcons";
import { type Service, services, servicesIntro, cropStyle } from "@/data/site";

/**
 * Home's services, the panel that comes up after About: a screen of
 * introduction ("Tech, with a little soul"), then the disciplines laid out as
 * the "Pass the baton" run on justgowiththeflow.com is.
 *
 * The introduction (Figma 883:44351) has its line going by right to left
 * with a flower between the repeats, having come up into its place from the
 * bottom right, and the note low in the middle. A little way on, the
 * disciplines open over it as coffee-tech.com's pages open over each other
 * (CHANGE_*), slowly, and on the dark; their things come in as it opens
 * (ENTER_*).
 *
 * The disciplines take the window in two:
 *
 *   - on the left, on the dark, the discipline's name large at the top on
 *     two tight lines, and at the foot what it covers over a small picture
 *     of it; its number larger still and light in the bottom-right corner,
 *     standing on the line the small picture does. Every line sits in a mask a line deep, all
 *     the disciplines' versions of it stacked in it, and as the page passes
 *     halfway from one discipline to the next the stacks slide up a line —
 *     the name's lines and the list's a beat apart, the number with them;
 *   - on the right, a 16:9 box, its foot level with the foot of the list,
 *     the discipline's clip filling it, and the next one comes up over it
 *     in a slide mask as the page scrolls on — the mask opening from the
 *     foot with the scroll, the picture sliding up a shorter way inside it;
 *     the small picture on the left does the same.
 *
 * `progress` (0 → 1) is how far through the disciplines the page is; the run
 * follows it straight, a little behind the scroll so the wheel's steps glide.
 * While `rolling` (the panel in place) the clips play. `revealed` brings the
 * introduction in.
 */

/** How near a whole discipline (in screens) the run counts as on it: ~1.5% of a screen. */
const SNAP = 0.015;
/** One screen, the height of the 1440×750 stage, in `cqw`. */
const SCREEN = 52.083;
/**
 * A screen as laid out: the stage's height, or the window's where the window
 * is taller.
 */
const STEP = `max(100vh, ${SCREEN}cqw)`;
/** The foot of the left column, off the bottom of the window, in `cqw`. */
const FOOT = "3.333cqw";
/** The small picture, 16:9, and the gap between it and the list over it. */
const THUMB_W = "16.667cqw";
const THUMB_H = "9.375cqw";
const LIST_GAP = "1.667cqw";
/** How far a picture slides inside its opening mask, as a share of the box. */
const PARALLAX = 0.35;
/** The masks' lines slide over this long, a beat apart. */
const SLIDE_MS = 700;
const SLIDE_STAGGER_MS = 60;
const SLIDE_EASE = "cubic-bezier(0.76, 0, 0.24, 1)";

/**
 * The change from the introduction to the disciplines, after the way
 * coffee-tech.com goes from page to page: the introduction goes up 300 (at
 * 1440) under a 40% shade while the disciplines come up 300 from below
 * through a window low in the middle that opens out to the screen, together,
 * over 0.7s. It plays once the page is this far from the introduction to the
 * first discipline (-1 → 0), and back again above it.
 */
const CHANGE_AT = -0.6;
const CHANGE_MS = 1300;
const CHANGE_EASE = "cubic-bezier(0.6, 0.3, 0.01, 0.99)";
const SHIFT = "20.833cqw";
const SHADE = 0.4;
const WINDOW = "inset(90% 30% 15% 29%)";
/** How far the open window reaches past a stage narrower than the window (0 otherwise). */
const BLEED = "calc(50% - 50vw)";
/** The line comes up from the bottom right into its place over this long. */
const ARRIVE_MS = 1600;
const ARRIVE_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const ARRIVE_X = "16cqw";
const ARRIVE_Y = "12cqw";
/**
 * The disciplines' things come in once the window has started opening: the
 * lines up out of their masks, a beat apart, the picture and the small one
 * opening up from their foot with what is in them settling from a little
 * large and tilted, as coffee-tech.com's pictures do.
 */
const ENTER_LEAD_MS = 550;
const ENTER_STAGGER_MS = 90;
const OPEN_MS = 1200;
const OPEN_EASE = "cubic-bezier(0.76, 0, 0.24, 1)";
const SETTLE_MS = 1600;
const SETTLE_EASE = "cubic-bezier(0.46, 0, 0, 0.99)";
/**
 * The mark between the repeats of the line, in turn: the flower in sand,
 * then the About line's code mark in navy, and round again, each lit up
 * afresh from its pale grid (DotIcon) and held this long.
 */
const MARKS = [
  { mark: flowerMark, tone: "sand" },
  { mark: codeMark, tone: "navy" },
] as const;
const MARK_HOLD_MS = 3200;
/** The disciplines are on the dark: their ground, and their picture boxes' before a clip is in. */
const DARK = "#0d0d0d";
const DARK_BOX = "#1c1c1c";

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);

/** A discipline's name on two lines: the first half of its words, then the rest. */
function twoLines(title: string): [string, string] {
  const words = title.split(" ");
  const cut = Math.ceil(words.length / 2);
  return [words.slice(0, cut).join(" "), words.slice(cut).join(" ")];
}

export function HomeServices({
  progress,
  revealed,
  rolling,
}: {
  progress: number;
  revealed: boolean;
  rolling: boolean;
}) {
  const last = services.length - 1;
  // Where along the disciplines the page is, in screens: -1 the introduction,
  // then 0 to the last discipline. It follows the scroll straight through, as
  // the reference's run does — no rests, no easing between them — only a
  // little behind it, so the wheel's steps glide.
  const run = useEased(progress) * (last + 1) - 1;
  // Each step stops on a whole discipline, but the scroll it stops at is
  // rounded to the pixel (and the track's top is fractional), so `run` lands
  // a hair short or over — 1.997, say, which leaves the picture 0.3% shut,
  // a sliver of the one under it showing along the top. Within a hair of a
  // discipline, it is that discipline.
  const whole = Math.round(run);
  const at = Math.abs(run - whole) < SNAP ? whole : run;
  // Past this the disciplines have opened over the introduction; short of
  // it, they are shut away again. The change plays out in its own time.
  const over = at > CHANGE_AT;
  // While the disciplines come in, their things wait on the window: a lead,
  // and a longer beat between lines. Once in, the lines turn as before.
  // Going back to the introduction, they wait for the window to close
  // before they go back down out of sight.
  const [entering, setEntering] = useState(false);
  useEffect(() => {
    if (!over) return;
    setEntering(true);
    const id = window.setTimeout(() => setEntering(false), CHANGE_MS + 1200);
    return () => window.clearTimeout(id);
  }, [over]);
  const lead = over ? (entering ? ENTER_LEAD_MS : 0) : CHANGE_MS;
  const stagger = entering ? ENTER_STAGGER_MS : SLIDE_STAGGER_MS;
  // The nav goes white over the dark while the disciplines hold the screen.
  const dark = over && rolling;
  useEffect(() => {
    const root = document.documentElement;
    if (dark) root.dataset.navDark = "";
    else delete root.dataset.navDark;
    return () => {
      delete root.dataset.navDark;
    };
  }, [dark]);
  const reel = { shown: over, lead, stagger };
  // The marks take turns while the introduction is up; back to the flower
  // when it goes.
  const [markAt, setMarkAt] = useState(0);
  const cycling = revealed && at < 0;
  useEffect(() => {
    if (!cycling) {
      setMarkAt(0);
      return;
    }
    const id = window.setInterval(
      () => setMarkAt((n) => (n + 1) % MARKS.length),
      MARK_HOLD_MS,
    );
    return () => window.clearInterval(id);
  }, [cycling]);
  // The discipline the masks show: the nearer one, so they turn over halfway.
  const current = Math.min(last, Math.max(0, Math.round(at)));

  return (
    <>
      {/* The introduction: the line going by right to left, the note
          under it. When the page sets off for the disciplines it moves up
          and darkens while they open over it. */}
      {at < 1 ? (
        <div
          // Clipped top and bottom only: on a stage narrower than the window
          // (stage-fit) the line still runs from edge to edge.
          className="absolute inset-x-0 top-0 overflow-x-visible overflow-y-clip"
          style={{
            height: STEP,
            transform: over ? `translateY(-${SHIFT})` : undefined,
            transition: `transform ${CHANGE_MS}ms ${CHANGE_EASE}`,
          }}
        >
          <h2 className="absolute inset-x-0 top-[4.236cqw]">
            <span className="sr-only">{servicesIntro.heading}</span>
            {/* Comes up from the bottom right into its place, then goes by. */}
            <span
              aria-hidden
              className="block"
              style={{
                transform: revealed
                  ? undefined
                  : `translate(${ARRIVE_X}, ${ARRIVE_Y})`,
                opacity: revealed ? 1 : 0,
                transition: revealed
                  ? `transform ${ARRIVE_MS}ms ${ARRIVE_EASE}, opacity ${ARRIVE_MS / 2}ms ease-out`
                  : "none",
              }}
            >
              <span
                className="services-marquee flex w-max font-display text-[6.667cqw] leading-[5.556cqw] text-strong uppercase"
                data-run={revealed && at < 0 ? "" : undefined}
                style={{
                  marginLeft: "-14.375cqw",
                  animationDelay: `${ARRIVE_MS - 400}ms`,
                }}
              >
                {[0, 1, 2, 3].map((k) => (
                  <span
                    key={k}
                    className="flex shrink-0 items-center gap-[2.778cqw] pr-[2.778cqw]"
                  >
                    <span className="whitespace-nowrap">
                      {servicesIntro.heading}
                    </span>
                    {/* The marks in the dots of the About ones, their dots
                        filling Figma's 64 square (the grid is 70% of the
                        mark's box). */}
                    <span className="relative size-[4.444cqw] shrink-0">
                      <DotIcon
                        key={markAt}
                        mark={MARKS[markAt].mark}
                        tone={MARKS[markAt].tone}
                        play={revealed}
                        className="absolute top-1/2 left-1/2 size-[6.349cqw] -translate-1/2"
                      />
                    </span>
                  </span>
                ))}
              </span>
            </span>
          </h2>
          {/* The heart, live, between the line and the note: it beats, sways
              and leans towards the pointer while the introduction is up. */}
          <HeartModel
            play={revealed}
            running={!over}
            className="absolute top-[8.6cqw] left-1/2 aspect-[1125/1400] h-[33cqw] -translate-x-1/2"
          />
          <p className="absolute top-[42cqw] left-1/2 w-[27.8cqw] -translate-x-1/2 text-center font-text text-[1.667cqw] leading-[2.083cqw] text-muted">
            <BlockReveal
              text={servicesIntro.body}
              play={revealed}
              delay={ARRIVE_MS / 2}
              // The note is centred: so is each line as it plays.
              lineClassName="mx-auto"
            />
          </p>
        </div>
      ) : null}
      {/* The shade over the introduction as the disciplines open over it. */}
      {at < 1 ? (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-black"
          style={{
            opacity: over ? SHADE : 0,
            transition: `opacity ${CHANGE_MS}ms ${CHANGE_EASE}`,
          }}
        />
      ) : null}

      {/* The disciplines, opening over the introduction the way
          coffee-tech.com's pages open over each other: up from below
          through a small window low in the middle that opens to the whole
          screen. */}
      <div
        className="absolute inset-0"
        style={{
          background: DARK,
          // Out to the window's edges when the stage is narrower than the
          // window (stage-fit, on a short one): the ground bleeds past it by
          // the difference, which is nothing on a stage as wide as the
          // window, so there the window opens exactly as it always has.
          boxShadow: `0 0 0 100vw ${DARK}`,
          clipPath: over ? `inset(0% ${BLEED} 0% ${BLEED})` : WINDOW,
          transform: over ? undefined : `translateY(${SHIFT})`,
          visibility: over ? undefined : "hidden",
          transition: `clip-path ${CHANGE_MS}ms ${CHANGE_EASE}, transform ${CHANGE_MS}ms ${CHANGE_EASE}, visibility 0s linear ${over ? 0 : CHANGE_MS}ms`,
        }}
      >
        {/* The left: the name at the top, and at the foot the list over the
            small picture. */}
        <div className="absolute inset-y-0 left-0 w-[40cqw]">
          <div className="absolute top-[7.569cqw] left-[1.111cqw] flex flex-col">
            {[0, 1].map((k) => (
              <Reel
                key={k}
                lines={services.map((service) => twoLines(service.title)[k])}
                current={current}
                order={1 + k}
                line={0.9}
                {...reel}
                className="font-display text-[5.139cqw] text-white uppercase"
              />
            ))}
          </div>

          <div
            className="absolute left-[1.111cqw] flex flex-col"
            style={{ bottom: FOOT, gap: LIST_GAP }}
          >
            <ul className="flex flex-col">
              {[0, 1, 2, 3].map((k) => (
                <li key={k}>
                  <Reel
                    lines={services.map((service) => service.items[k] ?? "")}
                    current={current}
                    order={3 + k}
                    {...reel}
                    className="font-text text-[1.319cqw] text-white/70"
                  />
                </li>
              ))}
            </ul>
            {/* The small picture: the same run as the box, in posters. */}
            <div
              className="relative aspect-video overflow-hidden"
              style={{
                width: THUMB_W,
                background: DARK_BOX,
                ...opening(over, lead + 7 * stagger),
              }}
            >
              <div
                className="absolute inset-0"
                style={settling(over, lead + 7 * stagger)}
              >
                {services.map((service, i) =>
                  service.poster ? (
                    <div
                      key={service.title}
                      className="absolute inset-0 overflow-hidden"
                      style={rise(i, at).mask}
                    >
                      <div
                        className="absolute inset-0"
                        style={rise(i, at).picture}
                      >
                        {/* 16.667cqw wide and zoomed a little further by its
                            crop, so asked for at a fifth of the window: a
                            240px one stretched over a wide screen blurs. */}
                        <Image
                          src={service.poster}
                          alt=""
                          fill
                          sizes="max(20vw, 240px)"
                          quality={90}
                          className="object-cover"
                          style={cropStyle(service.crop)}
                        />
                      </div>
                    </div>
                  ) : null,
                )}
              </div>
            </div>
          </div>
        </div>

        {/* The number, large and light in the bottom-right corner, its digits
            standing on the same line as the foot of the small picture (their
            box runs a tenth of an em below them). */}
        <div
          className="absolute right-[1.111cqw] text-[10.417cqw]"
          style={{ bottom: `calc(${FOOT} - 0.1em)` }}
        >
          <Reel
            lines={services.map((_, i) => String(i + 1).padStart(2, "0"))}
            current={current}
            order={0}
            line={0.9}
            {...reel}
            className="text-right font-display text-white/20"
          />
        </div>

        {/* The picture: the clips' own 16:9, 853 wide at 1440 and 16 off the
            right edge, its foot level with the foot of the list on the left
            (which sits the small picture and a gap above the window's foot) —
            the discipline's clip filling it, the next one sliding up over it
            from the bottom with the scroll. */}
        <div
          className="absolute right-[1.111cqw] aspect-video w-[59.236cqw] overflow-hidden"
          style={{
            bottom: `calc(${FOOT} + ${THUMB_H} + ${LIST_GAP})`,
            background: DARK_BOX,
            ...opening(over, lead + stagger),
          }}
        >
          <div
            className="absolute inset-0"
            style={settling(over, lead + stagger)}
          >
            {services.map((service, i) => {
              const near = Math.abs(i - at) < 1.2;
              return (
                <div
                  key={service.title}
                  className="absolute inset-0 overflow-hidden"
                  style={rise(i, at).mask}
                >
                  <div className="absolute inset-0" style={rise(i, at).picture}>
                    {service.video && near ? (
                      <LoopVideo
                        src={service.video}
                        small={service.videoSmall}
                        poster={service.poster}
                        active={rolling && Math.abs(i - at) < 1}
                        className="pointer-events-none size-full object-cover"
                        style={cropStyle(service.crop)}
                      />
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}

/**
 * A picture box coming in: shut to its foot until `shown`, then opening up
 * from it after `delay` ms; going, it shuts at once (the window has already
 * closed over it by then).
 */
function opening(shown: boolean, delay: number): CSSProperties {
  return {
    clipPath: shown ? "inset(0% 0% 0% 0%)" : "inset(100% 0% 0% 0%)",
    transition: shown
      ? `clip-path ${OPEN_MS}ms ${OPEN_EASE} ${delay}ms`
      : `clip-path 0s linear ${delay}ms`,
  };
}

/** What is in a picture box, settling from a little large and tilted as it opens. */
function settling(shown: boolean, delay: number): CSSProperties {
  return {
    transform: shown ? undefined : "scale(1.3) rotate(3deg)",
    transition: shown
      ? `transform ${SETTLE_MS}ms ${SETTLE_EASE} ${delay}ms`
      : `transform 0s linear ${delay}ms`,
  };
}

/**
 * Discipline `i`'s picture as the page passes `at`: a slide mask. Until the
 * page sets off for it, it is shut; then its mask opens from the foot of the
 * box up as the page goes — its edge rising with the scroll — while the
 * picture inside slides up a shorter way behind it, so it comes up through
 * the opening rather than with it. Once in, it stays, over the one before.
 * `mask` goes on the box's own layer, `picture` on what is inside it.
 */
function rise(
  i: number,
  at: number,
): { mask: CSSProperties; picture: CSSProperties } {
  const shut = i === 0 ? 0 : clamp01(i - at);
  return {
    mask: {
      zIndex: i,
      clipPath: shut ? `inset(${shut * 100}% 0 0 0)` : undefined,
      visibility: shut >= 1 ? "hidden" : undefined,
    },
    picture: shut ? { transform: `translateY(${shut * PARALLAX * 100}%)` } : {},
  };
}

/**
 * One line of the left column, in a mask a line deep: every discipline's
 * version of it stacked down the mask, the stack slid up to the `current`
 * one. Lines further down the column (`order`) go a beat later.
 */
function Reel({
  lines,
  current,
  order,
  className,
  line = 1.05,
  shown = true,
  lead = 0,
  stagger = SLIDE_STAGGER_MS,
}: {
  lines: string[];
  current: number;
  order: number;
  className: string;
  /** The mask's depth, in `em`: tight for the capitals, roomier for the list. */
  line?: number;
  /** Until shown the stack waits a line down, out of sight under the mask. */
  shown?: boolean;
  /** How long before this line's beat it sets off, and the beat between lines. */
  lead?: number;
  stagger?: number;
}) {
  return (
    <span
      className={`block overflow-hidden ${className}`}
      style={{ height: `${line}em`, lineHeight: line }}
    >
      <span
        className="block"
        style={{
          transform: `translateY(${(shown ? -current : 1) * line}em)`,
          transition: shown
            ? `transform ${SLIDE_MS}ms ${SLIDE_EASE} ${lead + order * stagger}ms`
            : `transform 0s linear ${lead}ms`,
        }}
      >
        {lines.map((text, i) => (
          <span
            key={i}
            className="block whitespace-nowrap"
            style={{ height: `${line}em` }}
            aria-hidden={i !== current}
          >
            {text || "\u00a0"}
          </span>
        ))}
      </span>
    </span>
  );
}

/**
 * A discipline's caption (Figma 363:79015), 12 in: its number on the left in
 * Unica77 20 (Figma: JetBrains Mono), its name from 202 in Anton caps — 44 rather than Figma's
 * 32, on a line as tall as itself with the number centred on it — and what it
 * covers flush right down the other side in Mono 14, 4 apart — in `cqw` of
 * the card, 950 wide in Figma. `compact` sets it for a phone: the name on the
 * left with the number in the right-hand corner, and the list under the name.
 */
export function ServiceCaption({
  service,
  index,
  compact = false,
}: {
  service: Service;
  index: number;
  compact?: boolean;
}) {
  const number = String(index + 1).padStart(2, "0");
  if (compact) {
    return (
      <div className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-3 leading-[normal]">
        <p
          className={`${anton.className} text-[26px] leading-none text-strong uppercase`}
        >
          {service.title}
        </p>
        <p className="font-mono text-[16px] font-medium text-muted">{number}</p>
        <ul className="flex flex-col gap-1 font-mono text-[13px] font-medium text-muted">
          {service.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-[20cqw_1fr_auto] items-start px-[1.263cqw] pt-[1.684cqw] leading-[normal]">
      <p className="font-mono text-[2.105cqw] leading-[4.632cqw] font-medium whitespace-nowrap text-muted">
        {number}
      </p>
      <p
        className={`${anton.className} pr-[1.684cqw] text-[4.632cqw] leading-none text-strong uppercase`}
      >
        {service.title}
      </p>
      <ul className="flex flex-col items-end gap-[0.421cqw] font-mono text-[1.474cqw] font-medium whitespace-nowrap text-muted">
        {service.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
