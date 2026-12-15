"use client";

import Link from "next/link";
import { type CSSProperties, memo, useEffect, useState } from "react";
import { GhostType, ghostTypeMs } from "@/components/GhostType";
import { GlyphLottery } from "@/components/GlyphLottery";
import { HeroName, STAGGER_MS, TURN_MS } from "@/components/HeroName";
import { HeroSketch } from "@/components/HeroSketch";
import { TypeOn } from "@/components/TypeOn";
import { useIntroSettled } from "@/components/useIntroSettled";
import { WalkingFigure } from "@/components/WalkingFigure";
import { heroName } from "@/data/heroName";
import { home } from "@/data/site";

/**
 * Home (Figma 809:22248 → 808:22131 → 809:22418).
 *
 * It enters once the page is clear — straight on from the intro's ground, or
 * on arriving from another page:
 *
 *   1. the name rolls in, HYYDESI over PHAN in navy in the middle of the
 *      window, letter by letter like slot reels (HeroName);
 *   2. it turns white and the two words part, HYYDESI to the top left and
 *      PHAN to the bottom right;
 *   3. the figure of Hyydesi comes up square by square from his boots,
 *      tipping his head as he idles;
 *   4. the nav comes in, then the copy types itself on, the figures spinning
 *      in like slot reels (GlyphLottery).
 *
 * Scrolled, it first shifts (`shift`, 0 → 1): the figure turns and walks off
 * to the right (WalkingFigure), PHAN rises to stand level with HYYDESI, and
 * the copy round them fades. Then the page goes up the way a page does and
 * leaves the screen to the next act (`lift`). Both are driven by
 * HomeNarrative from the pinned track; the shift reaches the copy through a
 * custom property rather than as a prop, so the copy isn't rendered again on
 * every frame of it.
 *
 * Across the width everything is a share of the 1440 frame and type is in
 * `cqw`, like the rest of the home stage; down the height everything is
 * placed from the top, as Figma draws it — except PHAN and the lists at the
 * foot, which keep Figma's 29 off the bottom of a window taller than the
 * frame (`--tall`, how much taller it is), rather than floating up the page.
 *
 * On a window too short for the frame at its width the stage narrows to fit
 * the height and sits centred (`stage-fit`).
 *
 * Below `lg` it stacks in flow and nothing moves: the name in navy leading
 * the page, under the nav.
 */

/** The entrance's beats, in ms after the page is clear. */
const NAME_AT = 150;
/** Both words rolled in (eleven letters a beat apart), and a breath. */
const PLACE_AT = NAME_AT + TURN_MS + 10 * STAGGER_MS + 100;
const PLACE_MS = 900;
const FIGURE_AT = PLACE_AT + 400;
const NAV_AT = PLACE_AT + 1000;
/** The copy's own entrance counts from here (`--enter` and the like). */
const COPY_AT = NAV_AT + 150;
/**
 * Below `lg` the name doesn't part, so the figure and the copy follow it
 * straight in, as it finishes rolling.
 */
const NARROW_FIGURE_AT = NAME_AT + 1000;
const NARROW_COPY_AT = NAME_AT + 1300;

/**
 * Figma's small caps: Inter Medium 10 — on the font's own line height
 * (Figma's "auto", about 1.2), not the looser 1.5 `leading-normal` gives, so
 * the lists run 13 a line as drawn.
 */
const LIST = "font-sans text-[12px] leading-normal font-medium uppercase lg:text-[0.694cqw] lg:leading-[1.2]";
/**
 * The lists at the foot, set larger than Figma's 10 — 12 at 1440 — so they
 * read from across the room as the rest of the opening does.
 */
const FOOT_LIST = "font-sans text-[12px] leading-normal font-medium uppercase lg:text-[0.833cqw] lg:leading-[1.2]";

/**
 * How much taller the window is than the 1440×750 frame, at its width: what
 * PHAN and the lists at the foot drop by, so they keep to the bottom.
 */
const TALL = "max(0px, 100vh - 52.083cqw)";

/**
 * The words, where they rest (Figma 808:22131) and where they start, stacked
 * and centred (809:22248), as offsets from their rest: HYYDESI 763 wide at
 * 58,110 from 338,170; PHAN 493 wide at 901,521 (29 off the bottom) from
 * 473,382. In a taller window the pair still starts in its middle, half the
 * extra height down. Scrolled, PHAN rises the 411 — and whatever it dropped —
 * to HYYDESI's line (809:22418).
 */
const FIRST_FROM = "translate(19.448cqw, calc(4.167cqw + var(--tall) / 2))";
const LAST_FROM = "translate(-29.708cqw, calc(-9.653cqw - var(--tall) / 2))";
const LAST_RISE = "(28.542cqw + var(--tall))";

/** The copy fades as the hero shifts, gone a third of the way in. */
const FADE: CSSProperties = { opacity: "calc(1 - min(1, var(--shift, 0) * 3))" };

type Beat = "waiting" | "rolling" | "moving" | "placed";

export function HomeHero({ shift = 0, lift = 0 }: { shift?: number; lift?: number }) {
  const settled = useIntroSettled();
  const [beat, setBeat] = useState<Beat>("waiting");
  const [narrow, setNarrow] = useState(false);
  useEffect(() => setNarrow(!window.matchMedia("(min-width: 64rem)").matches), []);
  const copyAt = narrow ? NARROW_COPY_AT : COPY_AT;
  const climb = lift ? `translateY(${-lift * 100}vh)` : undefined;

  useEffect(() => {
    if (!settled) return;
    const timers = [
      window.setTimeout(() => setBeat("rolling"), NAME_AT),
      window.setTimeout(() => setBeat("moving"), PLACE_AT),
      window.setTimeout(() => setBeat("placed"), PLACE_AT + PLACE_MS + 50),
      // The nav, held back by the intro, comes in as a beat of its own.
      window.setTimeout(() => delete document.documentElement.dataset.heroNav, NAV_AT),
    ];
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [settled]);
  // Leaving Home before it got that far, don't leave the nav hidden.
  useEffect(() => () => void delete document.documentElement.dataset.heroNav, []);

  const rolled = beat !== "waiting";
  const parted = beat === "moving" || beat === "placed";
  // The parting eases across; after it, the words follow the scroll as is.
  const move: CSSProperties = {
    transition:
      beat === "moving"
        ? `transform ${PLACE_MS}ms cubic-bezier(0.65, 0, 0.35, 1), color ${PLACE_MS}ms ease`
        : "color 600ms ease",
  };

  return (
    <section
      id="home"
      data-typing={settled ? "" : undefined}
      className="relative flex w-full flex-col gap-12 px-4 pt-[150px] pb-16 max-md:pt-[64px] lg:block lg:h-screen lg:overflow-hidden lg:p-0 lg:stage-fit"
      style={{ ["--enter" as string]: `${copyAt}ms` }}
    >
      <div
        className="max-lg:contents lg:absolute lg:inset-0"
        style={{ transform: climb, ["--shift" as string]: shift, ["--tall" as string]: TALL }}
      >
        {/* The name, on a phone: HYYDESI over PHAN in navy, centred, heading
            the page. */}
        <div className="flex flex-col items-center gap-[1.5vw] text-navy max-lg:order-0 lg:hidden">
          <HeroName word={heroName.first} label="Hyydesi" play={rolled} className="w-full" />
          <HeroName
            word={heroName.last}
            label="Phan"
            play={rolled}
            first={heroName.first.letters.length}
            className="w-[64.53%]"
          />
        </div>

        {/* The name, from `lg`: each word placed where it rests, and moved
            from where it starts. */}
        <div
          className={`absolute top-[7.639cqw] left-[4.048%] hidden w-[53.008cqw] lg:block ${parted ? "text-white" : "text-navy"}`}
          style={{ ...move, transform: parted ? "none" : FIRST_FROM }}
        >
          <HeroName word={heroName.first} label="Hyydesi" play={rolled} className="w-full" />
        </div>
        <div
          className={`absolute top-[calc(36.181cqw+var(--tall))] left-[62.569%] hidden w-[34.208cqw] lg:block ${parted ? "text-white" : "text-navy"}`}
          style={{ ...move, transform: parted ? `translateY(calc(${LAST_RISE} * ${-shift}))` : LAST_FROM }}
        >
          <HeroName
            word={heroName.last}
            label="Phan"
            play={rolled}
            first={heroName.first.letters.length}
            className="w-full"
          />
        </div>

        <Copy enter={settled ? copyAt : null} />
        <Figure shift={shift} revealAt={narrow ? NARROW_FIGURE_AT : FIGURE_AT} />
        {/* A blue Figma cursor that draws in blue crayon (HeroSketch). */}
        <HeroSketch />
      </div>
    </section>
  );
}

/**
 * The figure of Hyydesi (Figma 808:22224: the still 341 × 508, centred at
 * 166 down), a clip of him idling — hands in pockets, tipping his head — cut
 * out of its ground so he stands on the page itself; as the hero shifts he
 * turns and walks off to the right (WalkingFigure). The clip is narrower than
 * Figma's still, so the box is 193 wide, as tall as the still and on the same
 * centre. On a phone he stands in the middle under the name, a third of the
 * screen wide, his hood just over the foot of PHAN. Pressed, he dances.
 *
 * Outside the memoised copy, since the walk follows the shift frame by frame.
 */
function Figure({ shift, revealAt }: { shift: number; revealAt: number }) {
  return (
    <div className="relative aspect-[380/1000] w-[min(30vw,160px)] max-lg:order-1 max-lg:mt-[calc(-48px-7.5vw)] max-lg:self-center lg:absolute lg:top-[11.528cqw] lg:left-[calc(50%-6.696cqw)] lg:w-[13.393cqw]">
      <span className="sr-only">
        Hyydesi Phan, illustrated head to toe, hands in his pockets and tipping his head: a beanie
        and glasses under a grey hood, a green bomber, wide black trousers and tan boots.
      </span>
      <WalkingFigure shift={shift} revealAt={revealAt} />
    </div>
  );
}

/**
 * The bio's opening sentence is typed; the rest is what Ghost Type offers and
 * accepts after it.
 */
const BIO_CUT = home.bio.indexOf(". ") + 1;
const BIO_AT = 200;
/** The bio is written in this long, its natural hand sped up to fit. */
const BIO_MS = 1500;
const BIO_PACE = BIO_MS / ghostTypeMs(home.bio.slice(0, BIO_CUT), home.bio.slice(BIO_CUT));
/**
 * The figures spin in one after another, from the copy's start; each caption
 * is typed once the figure above it has landed.
 */
const FIGURES_AT = 100;
const FIGURE_STEP = 150;
const CAPTION_AFTER = 650;

/**
 * The page's copy (Figma 808:22131). Memoised: the lift re-renders the hero
 * on every scroll frame, and this is a thousand characters of spans that
 * never change. `enter` changes once, when the page is clear.
 */
const Copy = memo(function Copy({ enter }: { enter: number | null }) {
  return (
    <>
      {/* The figures (Figma 808:22214: 317 wide at 901,110, 32 apart): each a
          figure in Inter Semibold 48/60 over a line of grey 16/22. */}
      <ul
        className="flex flex-wrap gap-x-8 gap-y-6 max-lg:order-3 lg:absolute lg:top-[7.639cqw] lg:left-[62.569%] lg:w-[22.014cqw] lg:flex-col lg:flex-nowrap lg:gap-[2.222cqw]"
        style={FADE}
      >
        {home.stats.map((stat, i) => (
          <li key={stat.figure} className="flex w-[150px] flex-col gap-1 lg:w-full lg:gap-[0.278cqw]">
            <p className="font-sans text-[40px] leading-[1.25] font-semibold text-strong lg:text-[3.333cqw] lg:leading-[4.167cqw]">
              {enter === null ? (
                <span className="invisible">{stat.figure}</span>
              ) : (
                <GlyphLottery
                  text={stat.figure}
                  lineHeight={1.25}
                  accent="#321ae0"
                  delay={enter + FIGURES_AT + i * FIGURE_STEP}
                  hidden
                />
              )}
            </p>
            <p className="font-sans text-[14px] leading-[1.467] font-normal text-[#6b6b6b] lg:text-[1.111cqw] lg:leading-[1.528cqw]">
              <TypeOn text={stat.caption} at={FIGURES_AT + CAPTION_AFTER + i * FIGURE_STEP} step={14} />
            </p>
          </li>
        ))}
      </ul>

      {/* The bio (Figma 808:22209: 545 wide at 58,353). Unica77 Regular
          20/29.4, 485 wide, the About tag in its first line; Figma leaves room
          for the tag with a run of spaces, which an indent does without
          depending on the width of a space. */}
      <div className="relative max-lg:order-2 lg:absolute lg:top-[24.514cqw] lg:left-[4.028%] lg:w-[37.847cqw]" style={FADE}>
        <p
          className="enter-fade absolute top-[3px] left-0 flex w-[66px] justify-center bg-[rgb(211_179_148/0.3)] py-px lg:top-[0.104cqw] lg:w-[5.729cqw] lg:py-[0.095cqw]"
          style={{ ["--mask-at" as string]: "100ms" }}
        >
          <span className="font-sans text-[13px] leading-normal font-bold tracking-[0.02em] text-[#a48160] uppercase lg:text-[1.146cqw]">
            <TypeOn text="About" at={150} />
          </span>
        </p>
        <p className="font-text text-[20px] leading-[1.47] font-normal text-strong indent-[78px] lg:w-[33.681cqw] lg:text-[1.389cqw] lg:leading-[2.039cqw] lg:indent-[6.389cqw]">
          {/* Written like an editor taking an AI completion (GhostType). */}
          <GhostType
            text={home.bio.slice(0, BIO_CUT)}
            completion={home.bio.slice(BIO_CUT)}
            startAt={enter === null ? null : enter + BIO_AT}
            pace={BIO_PACE}
          />
        </p>
      </div>

      {/* The lists at the foot (Figma 808:22166): services, tools and media,
          each column as wide as its longest line, the longest one's last line
          sitting on the foot of PHAN — set from the same place PHAN is (its
          foot, 50.069 down, less the room under that line's baseline), so a
          taller window takes them down with it. Left off a phone. */}
      <div
        className="flex gap-10 max-lg:order-5 max-md:hidden lg:absolute lg:bottom-[calc(100%-50.277cqw-var(--tall))] lg:left-[4.028%] lg:gap-[5.556cqw]"
        style={FADE}
      >
        <List label="Services" items={home.services} at={250} type={FOOT_LIST} />
        <List label="Main tools" items={home.tools} at={450} type={FOOT_LIST} />
        <div className="flex flex-col gap-2 lg:gap-[0.764cqw]">
          <p className={`${FOOT_LIST} tracking-[0.02em] text-faint`}>
            <TypeOn text="Media" at={650} />
          </p>
          <ul className={`${FOOT_LIST} flex flex-col gap-px text-strong`}>
            {home.media.map((item, i) => (
              <li key={item.label}>
                <a
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  className="transition-colors duration-300 hover:text-navy"
                >
                  <TypeOn text={item.label} at={750 + i * 60} step={24} />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Right (Figma 808:22193, at 1258,110 and 166 wide, set flush right):
          the featured projects and what Hyydesi is doing now, 60 apart. */}
      <div
        className="flex flex-col gap-10 max-lg:order-7 max-md:hidden lg:absolute lg:top-[7.639cqw] lg:left-[87.361%] lg:w-[11.528%] lg:items-end lg:gap-[4.167cqw] lg:text-right"
        style={FADE}
      >
        <List label="Featured projects" items={home.featured} at={300} />
        <List label="Currently" items={home.currently} at={700} />
      </div>
    </>
  );
});

/** A column's list: a faint label over its items, each a link when it has somewhere to go. */
function List({
  label,
  items,
  at,
  type = LIST,
}: {
  label: string;
  items: (string | { label: string; href?: string })[];
  at: number;
  /** The face and size, where it isn't Figma's small caps. */
  type?: string;
}) {
  return (
    <div className={`flex flex-col gap-2 ${type === LIST ? "lg:gap-[0.556cqw]" : "lg:gap-[0.764cqw]"}`}>
      <p className={`${type} tracking-[0.02em] text-faint`}>
        <TypeOn text={label} at={at} />
      </p>
      <ul className={`${type} flex flex-col gap-px whitespace-nowrap text-strong`}>
        {items.map((item, i) => {
          const { label: text, href } = typeof item === "string" ? { label: item, href: undefined } : item;
          const typed = <TypeOn text={text} at={at + 100 + i * 70} step={22} />;
          return (
            <li key={text}>
              {href ? (
                <Link href={href} className="transition-colors duration-300 hover:text-navy">
                  {typed}
                </Link>
              ) : (
                typed
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
