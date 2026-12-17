"use client";

import Image from "next/image";
import Link from "next/link";
import { type CSSProperties, memo, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { experiencesIntro, infoAbout, site } from "@/data/site";
import { CutoutVideo as CutoutVideoPiece } from "@/components/CutoutVideo";
import { NameMorph as NameMorphPiece } from "@/components/NameMorph";
import { WordMorph as WordMorphPiece } from "@/components/WordMorph";
import { ScrollCoin as ScrollCoinPiece } from "@/components/ScrollCoin";
import { RollingWord, SoundControl } from "@/components/Nav";
import { ScrollRevealText as ScrollRevealTextPiece } from "@/components/ScrollRevealText";
import { TypeOut } from "@/components/TypeOut";
import { InfoExperiences as InfoExperiencesPiece } from "@/components/sections/InfoExperiences";
import { InfoSkills as InfoSkillsPiece } from "@/components/sections/InfoSkills";
import { ScrambleOnHover } from "@/components/ScrambleText";
import { InfoOffline as InfoOfflinePiece } from "@/components/sections/InfoOffline";
import { InfoTools as InfoToolsPiece } from "@/components/sections/InfoTools";
import { isSilent, onMuted } from "@/components/soundStore";
import { useEased } from "@/components/useEased";
import { MarkImage } from "@/components/MarkImage";

/**
 * /info, one screen held while the page moves on from its opening (Figma
 * 809:22354) to its About (809:30246), then the About's line read off below.
 *
 * The opening: the page's own header across the top — the sections down the
 * left, the wordmark, the intro in grey with its "4+ years" in ink, the sound
 * and the menu — and along the foot "About Hyydesi", what the name means with
 * the name itself large, turning on a loop into the one he goes by
 * (NameMorph), and the album cover in the corner. Moving the pointer over it
 * drops stickers (809:22408) along its path, after the loading screen of
 * artemartemartem.com: each pops up under the pointer at a tilt of its own,
 * holds a moment, then falls away out of the screen.
 *
 * Scrolling on, the screen holds while the About comes in over it: the
 * wordmark runs to the middle, the sections move down the left, a sand "01"
 * slides down into the top corner, the panel on the right slides up from
 * below, and the figure turning in its ring fades up in the middle; the
 * intro, the name and the cover go. The capabilities' bars never rest, each
 * swelling and ebbing around its level. Then the screen lets go, and the
 * About's line comes up under it, read word by word as it climbs.
 *
 * Laid out on Figma's 1440×800 frame: across the width in `cqw`, things
 * placed from the top or the foot as Figma has them. Below `lg` it stacks in
 * flow, with no hold and no drop.
 */

/**
 * The sections, as the rail lists them, with the title each puts at the foot
 * of the rail; the last is still to come.
 */
const SECTIONS: { label: string; title: string; ready: boolean }[] = [
  { label: "About Hyy", title: "About Hyydesi", ready: true },
  { label: "Experience", title: "Experience", ready: true },
  { label: "Skills", title: "Skills", ready: true },
  { label: "Tools Use", title: "Tools Use", ready: true },
  { label: "When not in Figma", title: "Not in Figma", ready: true },
];
/**
 * The two words on the band between the held screen and the About's line.
 * Module-level so it keeps its identity: this component re-renders on scroll,
 * and a literal here would hand `WordMorph` a new array every frame.
 */
const MORPH_WORDS = ["Technology", "Creative"];

/** How far the work history's cards take to run through, in `vh` of scrolling. */
const EXPERIENCE_VH = 260;
/** How long the hobbies' screen is held: a little over half a screen a disc, ten of them and round again to the first. */
const OFFLINE_VH = 550;

const STICKER = "/assets/info-hero/sticker.webp";
/** How far the pointer travels between two stickers, in px. */
const SPACING = 90;
/** A dropped sticker's size range, in px, and how far it may lean either way. */
const SIZE: [number, number] = [120, 180];
const LEAN = 28;
/** Its life: popping up, holding, falling away. */
const POP_MS = 260;
const HOLD_MS = 380;
const FALL_MS = 950;
/** At most this many in the air at once. */
const MAX = 24;

/** How far the page scrolls while the screen is held, in `vh`. */
const HOLD_VH = 120;

const between = (a: number, b: number) => a + Math.random() * (b - a);
const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
/** Where along `[from, to]` of the change `k` is, 0 to 1. */
const span = (k: number, from: number, to: number) => clamp01((k - from) / (to - from));
/** Between two lengths (any CSS), `k` of the way. */
const mix = (a: string, b: string, k: number) => `calc(${a} * ${1 - k} + ${b} * ${k})`;

/**
 * The pieces, memoized. InfoHero re-renders on every scroll event (the held
 * screen's progress and the sections' runs are its state), and without this
 * every section below re-rendered with it, though their props only change
 * while their own stretch of the page is on screen.
 */
const CutoutVideo = memo(CutoutVideoPiece);
const NameMorph = memo(NameMorphPiece);
const WordMorph = memo(WordMorphPiece);
const ScrollCoin = memo(ScrollCoinPiece);
const ScrollRevealText = memo(ScrollRevealTextPiece);
const InfoExperiences = memo(InfoExperiencesPiece);
const InfoSkills = memo(InfoSkillsPiece);
const InfoOffline = memo(InfoOfflinePiece);
const InfoTools = memo(InfoToolsPiece);

/**
 * The intro with its first mark in ink, as Figma sets it, typing itself out
 * as the page comes in.
 */
function Intro() {
  const { intro: body, introMark: mark } = infoAbout;
  const at = body.indexOf(mark);
  const runs =
    at < 0
      ? [{ text: body }]
      : [
          { text: body.slice(0, at) },
          { text: mark, className: "text-black" },
          { text: body.slice(at + mark.length) },
        ];
  return <TypeOut runs={runs} />;
}

/** Asks the site's shell to open the menu (SiteChrome listens). */
export const OPEN_MENU = "site:open-menu";

export function InfoHero() {
  const silent = useSyncExternalStore(onMuted, isSilent, () => false);
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);

  // How far through the change the page is, 0 on the opening and 1 on the
  // About, followed a little behind the scroll so the wheel's steps glide.
  const [wide, setWide] = useState(false);
  const [raw, setRaw] = useState(0);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 64rem)");
    const update = () => {
      setWide(query.matches);
      const track = trackRef.current;
      if (!track || !query.matches) return setRaw(0);
      const top = track.getBoundingClientRect().top;
      setRaw(clamp01(-top / ((HOLD_VH / 100) * window.innerHeight)));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    query.addEventListener("change", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      query.removeEventListener("change", update);
    };
  }, []);
  // The section being read: the last whose top has come up past the middle
  // of the window.
  const sectionRefs = useRef<(HTMLElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const [expRun, setExpRun] = useState(0);
  const [offRun, setOffRun] = useState(0);
  useEffect(() => {
    const update = () => {
      const line = window.innerHeight / 2;
      let at = 0;
      sectionRefs.current.forEach((el, i) => {
        if (el && i > 0 && el.getBoundingClientRect().top <= line) at = i;
      });
      setActive(at);
      // The work history's cards, run through while its screen is held.
      const exp = sectionRefs.current[1];
      if (exp) {
        const box = exp.getBoundingClientRect();
        setExpRun(clamp01(-box.top / Math.max(1, box.height - window.innerHeight)));
      }
      // And the hobbies, walked through while theirs is.
      const off = sectionRefs.current[4];
      if (off) {
        const box = off.getBoundingClientRect();
        setOffRun(clamp01(-box.top / Math.max(1, box.height - window.innerHeight)));
      }
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  // A section picked on the rail: the page brought to it.
  const goTo = (i: number) => {
    const el = i === 0 ? trackRef.current : sectionRefs.current[i];
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const extra = i === 0 ? (HOLD_VH / 100) * window.innerHeight : 0;
    window.scrollTo({ top: top + extra, behavior: "smooth" });
  };

  // A pick among the hobbies: the page brought to that share of the way
  // through their held screen.
  const seekOffline = useCallback((share: number, smooth: boolean) => {
    const el = sectionRefs.current[4];
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const run = Math.max(0, el.offsetHeight - window.innerHeight);
    window.scrollTo({ top: top + share * run, behavior: smooth ? "smooth" : "instant" });
  }, []);

  const eased = useEased(raw);
  const k = wide ? easeInOut(eased) : 0;
  const kRef = useRef(k);
  kRef.current = k;

  // The drop: stickers made straight in the DOM and animated with the Web
  // Animations API, so a fast pointer never waits on React. Only on the
  // opening.
  useEffect(() => {
    const root = stageRef.current;
    const layer = dropRef.current;
    if (!root || !layer) return;
    if (!window.matchMedia("(min-width: 64rem) and (hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let last: { x: number; y: number } | null = null;
    const drop = (x: number, y: number) => {
      if (layer.childElementCount >= MAX) layer.firstElementChild?.remove();
      const size = between(...SIZE);
      const lean = between(-LEAN, LEAN);
      const spin = lean + between(-50, 50);
      const fall = window.innerHeight - y + size;
      const img = document.createElement("img");
      img.src = STICKER;
      img.alt = "";
      img.draggable = false;
      img.className = "pointer-events-none absolute select-none";
      Object.assign(img.style, {
        width: `${size}px`,
        height: `${size}px`,
        left: `${x - size / 2}px`,
        top: `${y - size / 2}px`,
      });
      layer.appendChild(img);
      const total = POP_MS + HOLD_MS + FALL_MS;
      const animation = img.animate(
        [
          { transform: `scale(0.3) rotate(${lean - 20}deg)`, opacity: 0, offset: 0 },
          { transform: `scale(1.08) rotate(${lean}deg)`, opacity: 1, offset: (POP_MS * 0.7) / total },
          { transform: `scale(1) rotate(${lean}deg)`, opacity: 1, offset: POP_MS / total },
          {
            transform: `scale(1) rotate(${lean}deg)`,
            opacity: 1,
            offset: (POP_MS + HOLD_MS) / total,
            easing: "cubic-bezier(0.5, 0, 0.9, 0.5)",
          },
          { transform: `translate(${between(-60, 60)}px, ${fall}px) scale(0.9) rotate(${spin}deg)`, opacity: 1, offset: 1 },
        ],
        { duration: total, easing: "linear", fill: "forwards" },
      );
      animation.onfinish = () => img.remove();
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      // Not over the controls, nor once the About is coming in.
      if (kRef.current > 0.05 || (e.target instanceof Element && e.target.closest("a, button"))) {
        last = null;
        return;
      }
      const box = root.getBoundingClientRect();
      const x = e.clientX - box.left;
      const y = e.clientY - box.top;
      if (last && Math.hypot(x - last.x, y - last.y) < SPACING) return;
      last = { x, y };
      drop(x, y);
    };
    const onLeave = () => {
      last = null;
    };
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);
    return () => {
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      layer.replaceChildren();
    };
  }, []);

  // The opening's own pieces go over the first half of the change, the
  // About's come over the second, one after another.
  const out = span(k, 0, 0.45);
  const numberIn = span(k, 0.35, 0.8);
  const panelIn = span(k, 0.4, 0.95);
  const figureIn = span(k, 0.3, 0.85);
  const leave = (dy: string): CSSProperties | undefined =>
    wide ? { opacity: 1 - out, translate: `0 calc(${dy} * ${out})`, pointerEvents: out > 0.5 ? "none" : undefined } : undefined;

  return (
    <>
      {wide ? (
        <Rail
          k={k}
          numberIn={numberIn}
          active={active}
          silent={silent}
          onPick={goTo}
        />
      ) : null}

      <div
        ref={trackRef}
        className="relative lg:h-[var(--track)]"
        style={{ ["--track" as string]: `${100 + HOLD_VH}vh` }}
      >
        <section
          ref={stageRef}
          aria-label="About Hyydesi"
          className="relative flex flex-col gap-8 overflow-hidden bg-canvas px-3 pt-4 pb-10 lg:sticky lg:top-0 lg:block lg:h-screen lg:p-0 lg:[container-type:inline-size]"
        >
          {/* The wordmark, in the flow on a phone; on the stage it is in the rail. */}
          <Wordmark className="order-1 lg:hidden" centred={0} />

          <p
            className="font-text text-[18px] leading-[1.4] text-[#626262] max-lg:order-3 lg:absolute lg:top-[1.111cqw] lg:left-[45.625cqw] lg:w-[33.542cqw] lg:text-[1.389cqw] lg:leading-[1.944cqw]"
            style={leave("-2cqw")}
          >
            <Intro />
          </p>

          {/* The figure turning in its ring (809:30247), in the middle. */}
          <div
            className="relative mx-auto aspect-[425.705/459] w-[260px] max-lg:order-6 lg:absolute lg:top-[8.889cqw] lg:left-1/2 lg:w-[29.563cqw] lg:-translate-x-1/2"
            style={wide ? { opacity: figureIn, scale: String(0.92 + 0.08 * figureIn) } : undefined}
          >
            <Image
              src="/assets/info-hero/ring.webp"
              alt=""
              width={398}
              height={398}
              className="info-ring absolute top-1/2 left-1/2 aspect-square w-[93.55%] max-w-none -translate-x-1/2 -translate-y-1/2"
              style={{ marginTop: "0.52%" }}
            />
            {!wide || figureIn > 0 ? (
              <CutoutVideo
                webm="/assets/info-figure-turn.webm"
                hevc="/assets/info-figure-turn.mov"
                poster="/assets/info-figure-turn.webp"
                className="absolute top-1/2 left-1/2 h-[95.81%] w-[69.31%] -translate-x-1/2 -translate-y-1/2 object-contain"
              />
            ) : null}
          </div>

          {/* The panel on the right (823:31093), sliding up from below. */}
          <div
            className="flex flex-col gap-[30px] max-lg:order-7 lg:absolute lg:top-[9.236cqw] lg:left-[73.472cqw] lg:w-[22.778cqw] lg:gap-[2.083cqw]"
            style={wide ? { translate: `0 ${(1 - panelIn) * 100}vh` } : undefined}
          >
            <div className="flex flex-col gap-3 lg:gap-[0.833cqw]">
              <p className="font-text text-[16px] leading-normal text-[#969696] lg:text-[1.111cqw]">Areas of expertise</p>
              <Chips names={EXPERTISE} />
            </div>
            <hr className="border-0 border-t border-[#dcdcdc]" />
            <div className="flex flex-col gap-3 lg:gap-[0.833cqw]">
              <p className="font-text text-[16px] leading-normal text-[#969696] lg:text-[1.111cqw]">Capabilities</p>
              <Capabilities />
            </div>
          </div>

          {/* The scroll coin in the bottom-right corner, coming in with the
              About's panel: smaller and quieter than the projects' — in sand,
              as the section's number is, and a single slow turn now and then. */}
          {wide ? (
            <div
              className="absolute right-[2.222cqw] bottom-[2.222cqw]"
              style={{ opacity: panelIn, pointerEvents: "none" }}
            >
              <ScrollCoin
                className="scroll-coin-calm size-[max(8.056cqw,104px)] text-sand"
                shown={panelIn > 0.35}
              />
            </div>
          ) : null}

          {/* The title, for screen readers: on the stage it is in the rail, and
              a phone goes straight from the wordmark to the name. */}
          <h1 className="sr-only">
            About Hyydesi
          </h1>

          <div className="flex flex-col max-lg:order-2 lg:absolute lg:bottom-[-0.099cqw] lg:left-[20.139cqw] lg:w-[59.732cqw]" style={leave("4cqw")}>
            {/* Drawn down close over the name's capitals: the name's line keeps
                room above them for the marks on Ế, which sit at its other end. */}
            <p className="-mb-2 font-sans text-[18px] leading-normal text-[#969696] lg:-mb-[1.111cqw] lg:text-[1.667cqw]">
              Meaning of the name
            </p>
            {/* The name, turning on a loop into the one he goes by. */}
            <NameMorph className="text-[12vw] tracking-[-0.03em] text-strong lg:text-[9.4cqw]" />
          </div>

          <div
            className="relative aspect-[397/475] w-[160px] max-lg:hidden lg:absolute lg:right-[1.076cqw] lg:bottom-[1.84cqw] lg:w-[13.785cqw]"
            style={leave("6cqw")}
          >
            <Image
              src="/assets/info-hero/cover.webp"
              alt="An album-style cover: Phan Huy Thế, 2002, a blurred red portrait under the name."
              fill
              sizes="(min-width: 1024px) 14vw, 160px"
              className="object-cover"
            />
          </div>

          {/* Where the dropped stickers fall, over everything else. */}
          <div ref={dropRef} aria-hidden className="pointer-events-none absolute inset-0 z-10 overflow-hidden" />
        </section>
      </div>

      {/* Between the held screen and the About's line: one display word
          drifting out of focus and back as a different word. The pull-up that
          used to start the About's line sits here instead, so the handoff from
          the sticky screen is unchanged and this band simply stands where the
          line used to begin. */}
      <div className="relative px-3 pt-16 pb-16 lg:mt-[calc(57.569vw-100vh)] lg:pr-0 lg:pb-[12vw] lg:pl-[35.417vw] lg:pt-[12vw]">
        {/* The size is set by the longer word, not by taste: starting at the
            story's own left edge leaves about 890px, and Technology fills it
            at 11.5cqw. Anything larger runs off the right of the page. */}
        <WordMorph
          words={MORPH_WORDS}
          className="text-left font-display leading-[0.9] font-extrabold tracking-[-0.05em] whitespace-nowrap text-strong text-[17vw] lg:text-[11.5vw]"
        />
      </div>

      {/* The About's line (809:30315), read word by word as it climbs. */}
      <section
        ref={(el) => {
          sectionRefs.current[0] = el;
        }}
        className="relative px-3 pb-36 font-text text-[24px] leading-[1.3] font-bold tracking-[-0.02em] text-strong lg:pr-0 lg:pb-[36vh] lg:pl-[35.417vw] lg:text-[2.222vw] lg:leading-[2.917vw]"
      >
        {infoAbout.story.map((paragraph, i) => (
          <p key={i} className={`[text-wrap:pretty] lg:w-[49.444vw] ${i ? "mt-[1.2em]" : ""}`}>
            <ScrollRevealText text={paragraph} variant="sweep" marks={infoAbout.storyMarks} />
          </p>
        ))}
      </section>

      {/* The work history: its screen held while the cards run past the
          standing picture (InfoExperiences, driven by the page). */}
      <section
        ref={(el) => {
          sectionRefs.current[1] = el;
        }}
        aria-label="Experience"
        className="relative px-3 pb-24 lg:h-[var(--exp)] lg:p-0"
        style={{ ["--exp" as string]: `${100 + EXPERIENCE_VH}vh` }}
      >
        <h2 className="mb-6 font-sans text-[24px] leading-[1.35] font-bold tracking-[-0.02em] text-graphite lg:hidden">
          {experiencesIntro.heading}
        </h2>
        <div className="lg:sticky lg:top-0 lg:h-screen lg:[container-type:inline-size]">
          <InfoExperiences
            progress={wide ? expRun : undefined}
            wheel={false}
            className={wide ? "lg:absolute lg:top-[5.139cqw] lg:bottom-0 lg:left-[24.236%] lg:w-[73.125%]" : ""}
          />
        </div>
      </section>

      {/* The skills. */}
      <section
        ref={(el) => {
          sectionRefs.current[2] = el;
        }}
        aria-label="Skills"
        className="relative px-3 pb-24 lg:px-0 lg:pt-[11vw] lg:pb-[9vw] lg:[container-type:inline-size]"
      >
        <InfoSkills className="lg:ml-[24.236%] lg:w-[73.125%]" />
      </section>
      {/* The tools, the grid in the page's own flow. */}
      <section
        ref={(el) => {
          sectionRefs.current[3] = el;
        }}
        aria-label="Tools Use"
        className="relative px-3 pb-36 lg:min-h-screen lg:px-0 lg:pt-[7.7vw] lg:pb-[18vw] lg:[container-type:inline-size]"
      >
        <InfoTools wheel={false} className="lg:ml-[24.236%] lg:w-[73.125%]" />
      </section>

      {/* When not in Figma: the hobbies as discs, their screen held while
          the page walks the row (InfoOffline, driven by the page). */}
      <section
        ref={(el) => {
          sectionRefs.current[4] = el;
        }}
        aria-label="When not in Figma"
        className="relative px-3 pb-36 lg:h-[var(--off)] lg:p-0"
        style={{ ["--off" as string]: `${100 + OFFLINE_VH}vh` }}
      >
        <div className="lg:sticky lg:top-0 lg:h-screen lg:[container-type:inline-size]">
          <InfoOffline wide={wide} progress={wide ? offRun : undefined} onSeek={wide ? seekOffline : undefined} />
        </div>
      </section>

    </>
  );
}

/**
 * The rail (809:30246): what stays on the screen down the whole of /info on a
 * wide window — the wordmark and the sound and menu along the top, the
 * section's number in sand in the top corner, the sections down the left,
 * and the section's title at the foot. On the opening it is the opening's
 * header and foot (809:22354); as the About comes in, the wordmark runs to
 * the middle with its words centred on each other, the sections move down
 * the left and the number slides down into its corner. Further on, the
 * number, the lit section and the title follow the section being read.
 */
function Rail({
  k,
  numberIn,
  active,
  silent,
  onPick,
}: {
  k: number;
  numberIn: number;
  active: number;
  silent: boolean;
  onPick: (i: number) => void;
}) {
  const number = String(active + 1).padStart(2, "0");
  return (
    <div className="pointer-events-none fixed inset-0 z-30 [container-type:inline-size]">
      {/* Once the page runs on under the rail, a band of the page's ground
          along the top keeps the wordmark and the controls clear of it —
          fading out over a long, eased run of stops so it has no edge. */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-[7.5cqw]"
        style={{
          opacity: k,
          background: `linear-gradient(to bottom, ${[
            [1, 0],
            [0.97, 18],
            [0.9, 32],
            [0.78, 45],
            [0.62, 57],
            [0.44, 68],
            [0.27, 78],
            [0.13, 87],
            [0.04, 94],
            [0, 100],
          ]
            .map(([a, at]) => `color-mix(in srgb, var(--color-canvas) ${a * 100}%, transparent) ${at}%`)
            .join(", ")})`,
        }}
      />
      <Wordmark
        className="pointer-events-auto absolute top-[1.111cqw]"
        style={{ left: mix("20.139cqw", "calc(50% - 3.267cqw)", k) }}
        centred={k}
      />

      <div className="pointer-events-auto absolute top-4 right-4 flex items-center gap-5">
        <SoundControl silent={silent} active />
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event(OPEN_MENU))}
          aria-label="Open menu"
          data-sound-quiet
          className="group/menu btn-wipe flex h-6 w-[60px] items-center justify-center bg-white font-sans text-[14px] leading-none font-semibold tracking-[0.28px] text-[#353535] uppercase [--wipe-ink:white] [--wipe:#1c1c1c]"
        >
          <RollingWord text="Menu" />
        </button>
      </div>

      {/* The number in sand (809:30328), standing on its side, reading up. */}
      <div
        aria-hidden
        className="absolute top-[1.463cqw] left-[1.806cqw] aspect-[154/152.529] w-[10.694cqw] overflow-hidden"
      >
        <div className="absolute inset-0" style={{ translate: `0 ${(numberIn - 1) * 110}%` }}>
          {active === 0 ? (
            <Image src="/assets/info-hero/01.svg" alt="" fill className="object-contain" />
          ) : (
            <span key={number} className="rail-number absolute inset-0 flex items-center justify-center">
              {/* Condensed along its length to the 01's proportions: as tall
                  as its box across, the two figures as long as it is high. */}
              <span
                className="font-display text-[14.8cqw] leading-[0.74] tracking-[-0.04em] whitespace-nowrap text-sand"
                style={{ transform: "rotate(-90deg) scaleX(0.64)" }}
              >
                {number}
              </span>
            </span>
          )}
        </div>
      </div>

      {/* The sections, header first, then down the left (809:30316): held
          above the title at the foot, wherever the window ends. */}
      <nav
        aria-label="Sections"
        className="pointer-events-auto absolute flex w-[15.556cqw] flex-col gap-[0.139cqw] font-text text-[1.111cqw] leading-[1.25] text-strong"
        style={{
          top: mix("1.111cqw", "calc(100% - 11.389cqw)", k),
          left: mix("1.111cqw", "1.806cqw", k),
          translate: `0 ${-100 * k}%`,
        }}
      >
        {SECTIONS.map((section, i) =>
          section.ready ? (
            <button
              key={section.label}
              type="button"
              onClick={() => onPick(i)}
              aria-current={i === active ? "true" : undefined}
              className="w-fit text-left transition-opacity duration-300 hover:opacity-100"
              style={{ opacity: i === active ? 1 : 0.4 - 0.18 * k }}
            >
              {section.label}
            </button>
          ) : (
            <span key={section.label} aria-disabled="true" className="w-fit" style={{ opacity: 0.4 - 0.18 * k }}>
              {section.label}
            </span>
          ),
        )}
      </nav>

      {/* The section's title at the foot. */}
      <p
        aria-hidden
        className="absolute bottom-[1.875cqw] w-[13.333cqw] font-display text-[3.333cqw] leading-[2.986cqw] tracking-[-0.04em] text-strong uppercase"
        style={{ left: mix("0.903cqw", "1.806cqw", k) }}
      >
        <span key={active} className="rail-title block">
          {SECTIONS[active].title}
        </span>
      </p>
    </div>
  );
}

/**
 * The wordmark, HYYDESI over PHAN laid flat — PHAN at the left on the
 * opening, drawn to the middle under HYYDESI by `centred` (0 → 1). Home.
 */
function Wordmark({ className = "", style, centred }: { className?: string; style?: CSSProperties; centred: number }) {
  return (
    <Link
      href="/"
      aria-label={`${site.name} — home`}
      className={`relative block h-[24.814px] w-[83.37px] lg:h-[1.723cqw] lg:w-[5.79cqw] ${className}`}
      style={style}
    >
      <FlatWord src="/assets/mark-hyydesi-vertical-dark.svg" width={83.37} height={11.017} left={0} top={0} />
      <FlatWord
        src="/assets/mark-phan-vertical-dark.svg"
        width={66.16}
        height={10.797}
        left={((83.37 - 66.16) / 2) * centred}
        top={14.017}
      />
    </Link>
  );
}

/** Module-level, so the memoized Chips get the same arrays on every render. */
const EXPERTISE = infoAbout.expertise.flat();
const CAPABILITIES = infoAbout.capabilities.map((c) => c.label);

/**
 * The capabilities (823:31024), set as the areas of expertise above them are:
 * the names in two columns, down the first and then the second, the second
 * starting where theirs does, in the same face and size.
 */
function Capabilities() {
  return <Chips names={CAPABILITIES} />;
}

/**
 * A list as grey tags, the skills section's own (InfoSkills' Tag): each on
 * the rule grey, its words churning when hovered.
 */
const Chips = memo(function Chips({ names }: { names: string[] }) {
  return (
    <ul className="flex flex-wrap items-start gap-1.5 lg:gap-[0.417cqw]">
      {names.map((name) => (
        <li key={name}>
          <ScrambleOnHover
            text={name}
            className="block bg-rule px-2 py-0.5 font-sans text-[14px] leading-[24px] whitespace-nowrap text-ink lg:px-[0.556cqw] lg:py-[0.139cqw] lg:text-[0.972cqw] lg:leading-[1.667cqw]"
          />
        </li>
      ))}
    </ul>
  );
});

/**
 * One word of the wordmark laid flat: drawn standing (reading bottom to top),
 * turned a quarter to read across. Placed in shares of the mark's own box.
 */
function FlatWord({
  src,
  width,
  height,
  left,
  top,
}: {
  src: string;
  width: number;
  height: number;
  left: number;
  top: number;
}) {
  const W = 83.37;
  const H = 24.814;
  const box: CSSProperties = {
    left: `${(left / W) * 100}%`,
    top: `${(top / H) * 100}%`,
    width: `${(width / W) * 100}%`,
    height: `${(height / H) * 100}%`,
  };
  return (
    <span className="absolute block" style={box}>
      <span
        className="absolute top-1/2 left-1/2 block rotate-90"
        style={{ width: `${(height / width) * 100}%`, aspectRatio: `${height} / ${width}`, translate: "-50% -50%" }}
      >
        <MarkImage src={src} sizes="16px" />
      </span>
    </span>
  );
}
