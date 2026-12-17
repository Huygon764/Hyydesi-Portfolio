"use client";

import Image from "next/image";
import Link from "next/link";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { BLOCK_MS, BLOCK_STAGGER_MS, BlockReveal, riseAfterHeading } from "@/components/BlockReveal";
import { OPENING_COLUMNS, OPENING_PALETTE, PixelWipe } from "@/components/PixelWipe";
import { RollingText } from "@/components/RollingText";
import { AboutFlow, AboutIntro as AboutIntroAct } from "@/components/sections/HomeAbout";
import { HomeHero as HomeHeroAct } from "@/components/sections/HomeHero";
import { HomeServices as HomeServicesAct, ServiceCaption } from "@/components/sections/HomeServices";
import { HomeWorks as HomeWorksAct } from "@/components/sections/HomeWorks";
import { InfoExperiences as InfoExperiencesAct } from "@/components/sections/InfoExperiences";
import { LoopVideo } from "@/components/LoopVideo";
import { useHomeScrollMemory } from "@/components/useHomeScrollMemory";
import { workStories } from "@/data/projects";
import { cropStyle, experiencesIntro, services, servicesIntro } from "@/data/site";

/**
 * Home, as one pinned sequence (Figma 283:29567 → 273:28925 → 309:30319).
 *
 * The stage holds still while the scrollbar runs down a tall empty track, and
 * everything on screen is driven from how far down that track we are:
 *
 *   1. the home page shifts (Figma 543:36519): its left column goes up and
 *      the name slides left, drawing a film in after it at its right end;
 *      then the whole page goes up the way a page does, at the reader's own
 *      pace
 *   2. the About act (HomeAbout): the line comes up into the middle as the
 *      page goes, its dot marks lighting up; it goes up to the top, a window
 *      opens under it with the work sliding by inside, and the window deals
 *      itself out into a row that drifts slowly to the left
 *   3. the services come up over the end of it like the next page, a screen
 *      of introduction ("Tech, with a little soul") and then a screen to each
 *      discipline: their names and lists scroll up the left while
 *      each one's clip slides up into the frame on the right
 *   4. scrolling on past the last discipline pushes the whole of the services out
 *      to the left, the "Selected works" heading coming in from the right
 *      beside them, and once it is home its letters keep rolling over one at
 *      a time
 *   5. the heading goes up and the works come to rest under it, and the
 *      column runs through the projects
 *   6. a band of pixels climbs the window over the last project and hands it
 *      over to the Experiences, whose cards run past the standing logo, as on
 *      /info
 *
 * Every layer is positioned as a percentage of the same 1440×750 stage the
 * hero and the loading screen use, and type is sized in `cqw`, so the whole
 * composition scales with the viewport instead of snapping at breakpoints.
 *
 * Below `lg` there is no stage to pin against — the hero stacks in flow there
 * — so the track collapses to the hero's own height, the pinned layers drop
 * out, and the same content stacks underneath instead.
 */

/**
 * Before anything climbs, the home page shifts over this much scroll: the left
 * column up, the name left with the film behind it.
 */
const SHIFT_VH = 60;
/**
 * Then the home page's climb, in `vh` of scrolling: a screen's height over a
 * screen of scroll, so it moves under the wheel exactly as a page would.
 */
const LIFT_VH = 100;
/**
 * The About act sets off as the page goes up, its line coming up into the
 * middle of the window; then, after a beat, the line goes up to the top, the
 * window opening under it as it nears; and after a beat on the window the row
 * is dealt out. Everything after it counts from here.
 */
const ABOUT_VH = SHIFT_VH + LIFT_VH - 30;
/**
 * The About act's resting place: its line at the top and its body in. The
 * page holds here, coming down, until the window under the line has dealt its
 * pictures out into the row (HOLD below); from here the About act and the
 * services scroll on together like one page, the About going up out of the
 * top as the services come up from the bottom edge, a screen's height over a
 * screen of scroll.
 */
const ABOUT_REST = ABOUT_VH + 130;
const SVC_FROM = ABOUT_REST;
const SVC_VH = 100;
/**
 * After a beat on their introduction, the services go on through the
 * disciplines a screen of scroll to each, as their left-hand column is a
 * screen to each.
 */
const SVC_RUN_FROM = SVC_FROM + SVC_VH + 20;
const SVC_RUN_VH = 100 * services.length;
/**
 * Through them the page goes a discipline a gesture (see the stepping effect
 * in HomeNarrative): each step glides this long, and input closer than the
 * gap to the last is the same gesture.
 */
const STEP_MS = 850;
const STEP_GAP_MS = 220;
/**
 * Straight on from the last card, the services go out to the left and the
 * works come in from the right, a screen's width over a screen of scroll,
 * keeping the row's sideways motion going.
 */
const WORKS_FROM = SVC_RUN_FROM + SVC_RUN_VH;
const WORKS_VH = 100;
/** A beat on the heading, its letters rolling, before the works come up. */
const HOLD_VH = 60;
/**
 * The frame going up from the heading to the works: Figma puts 824 between
 * them, a little over a screen at 1440×750.
 */
const ENTER_FROM = WORKS_FROM + WORKS_VH + HOLD_VH;
const ENTER_VH = 110;
/**
 * And, after a beat on the first project, the column through all five, a
 * screen and a bit for each.
 */
const COLUMN_FROM = ENTER_FROM + ENTER_VH + 20;
const COLUMN_VH = 329;
/**
 * The pixel wipe sets off after a beat on the last project, and hands the
 * screen over to the Experiences.
 */
const WIPE_FROM = COLUMN_FROM + COLUMN_VH + 30;
const WIPE_VH = 100;
const WIPE_END = WIPE_FROM + WIPE_VH;
/**
 * Then, after a beat on the first card, the cards run past the logo: about
 * twice the scroll the column itself travels, so each can be read on the way.
 */
const EXP_RUN_FROM = WIPE_END + 20;
const EXP_RUN_VH = 280;

/**
 * Scroll length of the pinned sequence, in `vh` of scrolling. The stage is
 * pinned for all but the last viewport of the track, so the track is one
 * viewport longer than this.
 */
const SCROLL_VH = EXP_RUN_FROM + EXP_RUN_VH + 21;
const TRACK_VH = SCROLL_VH + 100;

/** A phase, given in `vh` of scrolling, as a fraction of the sequence. */
const span = (from: number, to: number) => [from / SCROLL_VH, to / SCROLL_VH] as const;

const SHIFT = span(0, SHIFT_VH);
const LIFT = span(SHIFT_VH, SHIFT_VH + LIFT_VH);
/**
 * The About act: the layer is there from ABOUT_VH, and its line comes in
 * once the page has all but gone (REVEAL); only a short beat on it in the
 * middle — long enough for the line to be read, never a stretch of scroll
 * where nothing moves — then it goes up to the top, the window opening under
 * it (on its own clock from there) a little past halfway, and the body
 * coming up a beat behind.
 */
const ABOUT_IN = span(ABOUT_VH, ABOUT_VH + 50);
const REVEAL = 0.5;
const HEAD_UP = span(ABOUT_VH + 45, ABOUT_VH + 115);
const OPEN_AT = 0.6;
const BODY_IN = span(ABOUT_VH + 100, ABOUT_VH + 130);
/**
 * The band under the nav comes up as the page starts to climb under it — the bio sits
 * just below the nav at rest, and would otherwise be washed out the moment
 * the wheel moves — and goes as the About line sets off for the top, where
 * it rests just under the nav.
 *
 * It comes back while the heading goes up past the nav, and goes again before
 * the works' titles arrive just under it, where it would wash them out.
 */
const VEIL_IN = span(SHIFT_VH, SHIFT_VH + 15);
const VEIL_OUT = span(ABOUT_VH + 45, ABOUT_VH + 65);
const VEIL_BACK = span(ENTER_FROM + ENTER_VH * 0.15, ENTER_FROM + ENTER_VH * 0.25);
const VEIL_GONE = span(ENTER_FROM + ENTER_VH * 0.8, ENTER_FROM + ENTER_VH * 0.95);
/**
 * And while the About goes up past the nav with the services under it, going
 * before the services' line comes to rest just under the nav.
 */
const VEIL_SVC_IN = span(ABOUT_REST, ABOUT_REST + 15);
const VEIL_SVC_OUT = span(ABOUT_REST + 75, ABOUT_REST + 95);
const SVC_IN = span(SVC_FROM, SVC_FROM + SVC_VH);
const SVC_RUN = span(SVC_RUN_FROM, SVC_RUN_FROM + SVC_RUN_VH);
const WORKS_IN = span(WORKS_FROM, WORKS_FROM + WORKS_VH);
const ENTER = span(ENTER_FROM, ENTER_FROM + ENTER_VH);
const COLUMN = span(COLUMN_FROM, COLUMN_FROM + COLUMN_VH);
const WIPE = span(WIPE_FROM, WIPE_END);
const EXP_RUN = span(EXP_RUN_FROM, EXP_RUN_FROM + EXP_RUN_VH);

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);
/** Progress through `[a, b]`, clamped flat outside it. */
const at = (p: number, [a, b]: readonly [number, number]) => clamp01((p - a) / (b - a));

/**
 * The acts, memoized. The sequence re-renders on every scrolled frame, but
 * `at` holds each act's values flat outside its own span, so an act that is
 * not moving gets the same props and is skipped rather than rendered again.
 */
const HomeHero = memo(HomeHeroAct);
const AboutIntro = memo(AboutIntroAct);
const HomeServices = memo(HomeServicesAct);
const HomeWorks = memo(HomeWorksAct);
const InfoExperiences = memo(InfoExperiencesAct);

export function HomeNarrative() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(0);
  useHomeScrollMemory();

  // Coming down, the page holds at the About's resting place until its row of
  // pictures is out — the wheel, a swipe and the keys that scroll go no
  // further, and anything that got past is brought back — and then lets go.
  // Only on the way down from above it: a page put back further on (by the
  // back button) or going back up is never held.
  const aboutOut = useRef(false);
  const onAboutSettled = useCallback((out: boolean) => {
    aboutOut.current = out;
  }, []);
  useEffect(() => {
    const stage = window.matchMedia("(min-width: 64rem)");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const holdAt = () => {
      const track = trackRef.current;
      if (!track) return Infinity;
      return track.getBoundingClientRect().top + window.scrollY + (ABOUT_REST / 100) * window.innerHeight;
    };
    // Whether the reader is coming down to the hold from above it.
    let above = window.scrollY < holdAt() - 2;
    const holding = () => stage.matches && above && !aboutOut.current;
    const atHold = (ahead = 0) => window.scrollY + ahead >= holdAt() - 1;
    const pin = () => window.scrollTo({ top: holdAt(), behavior: "instant" });

    const onWheel = (e: WheelEvent) => {
      if (!holding() || e.deltaY <= 0 || !atHold(e.deltaY)) return;
      e.preventDefault();
      if (!atHold()) pin();
    };
    let touchY = 0;
    const onTouchStart = (e: TouchEvent) => {
      touchY = e.touches[0]?.clientY ?? 0;
    };
    const onTouchMove = (e: TouchEvent) => {
      const y = e.touches[0]?.clientY ?? touchY;
      // A finger going up scrolls the page down.
      if (holding() && y < touchY && atHold()) e.preventDefault();
      touchY = y;
    };
    const DOWN_KEYS = new Set(["ArrowDown", "PageDown", "End", " ", "Spacebar"]);
    const onKey = (e: KeyboardEvent) => {
      if (!holding() || !DOWN_KEYS.has(e.key) || e.shiftKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, [contenteditable]")) return;
      if (atHold(window.innerHeight * 0.5)) {
        e.preventDefault();
        if (!atHold()) pin();
      }
    };
    const onScroll = () => {
      const at = holdAt();
      if (window.scrollY < at - 2) above = true;
      else if (aboutOut.current) above = false;
      // Got past some other way (a scrollbar drag, a fling): back to the hold.
      if (holding() && window.scrollY > at + 2) pin();
    };

    const active = { passive: false } as AddEventListenerOptions;
    window.addEventListener("wheel", onWheel, active);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, active);
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel, active);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove, active);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // Through the services, one scroll is one discipline: a turn of the wheel,
  // a swipe or a key glides the page to the next stop (the introduction,
  // then each discipline) instead of running it freely, and the rest of that
  // gesture is spent. Past the last one, or above the introduction, the page
  // scrolls as usual.
  useEffect(() => {
    const stage = window.matchMedia("(min-width: 64rem)");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stops = () => {
      const track = trackRef.current;
      if (!track) return [];
      const top = track.getBoundingClientRect().top + window.scrollY;
      const vh = window.innerHeight / 100;
      return Array.from(
        { length: services.length + 1 },
        (_, k) => top + (SVC_RUN_FROM + 100 * k) * vh,
      );
    };
    let gliding = 0;
    let lastInput = 0;
    const glide = (to: number) => {
      cancelAnimationFrame(gliding);
      if (still.matches) {
        window.scrollTo({ top: to, behavior: "instant" });
        return;
      }
      const from = window.scrollY;
      const start = performance.now();
      const step = (now: number) => {
        const k = Math.min(1, (now - start) / STEP_MS);
        const e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
        window.scrollTo({ top: from + (to - from) * e, behavior: "instant" });
        gliding = k < 1 ? requestAnimationFrame(step) : 0;
      };
      gliding = requestAnimationFrame(step);
    };
    /** Where a step `dir` (1 down, -1 up) goes from here, or null outside the services. */
    const next = (dir: number) => {
      const s = stops();
      if (!s.length) return null;
      const y = window.scrollY;
      if (y < s[0] - 2 || y > s[s.length - 1] + 2) return null;
      if (dir > 0) return s.find((t) => t > y + 2) ?? null;
      return [...s].reverse().find((t) => t < y - 2) ?? null;
    };
    const onWheel = (e: WheelEvent) => {
      if (!stage.matches || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      const s = stops();
      if (!s.length) return;
      const y = window.scrollY;
      const dir = Math.sign(e.deltaY);
      const first = s[0];
      const last = s[s.length - 1];
      const now = performance.now();
      // One gesture, one step: the rest of it (a trackpad's run-on, the
      // wheel's next few notches) only keeps the step it took.
      const same = gliding !== 0 || now - lastInput < STEP_GAP_MS;
      let to: number | null = null;
      if (y >= first - 2 && y <= last + 2) {
        to = next(dir);
        // At either end, the run-on of the gesture that got there stays.
        if (to === null && same) {
          e.preventDefault();
          lastInput = now;
          return;
        }
      } else if (dir > 0 && y + e.deltaY >= first && y < first) {
        // A free run down into the services stops on the introduction.
        to = first;
      } else if (dir < 0 && y + e.deltaY <= last && y > last) {
        to = last;
      }
      if (to === null) return;
      e.preventDefault();
      lastInput = now;
      if (!same) glide(to);
    };
    const KEYS: Record<string, number> = {
      ArrowDown: 1,
      PageDown: 1,
      " ": 1,
      ArrowUp: -1,
      PageUp: -1,
    };
    const onKey = (e: KeyboardEvent) => {
      if (!stage.matches) return;
      let dir = KEYS[e.key];
      if (!dir) return;
      if (e.key === " " && e.shiftKey) dir = -1;
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, [contenteditable]")) return;
      const to = next(dir);
      if (to === null) return;
      e.preventDefault();
      if (!gliding) glide(to);
    };
    let touchY = 0;
    let swiped = false;
    const onTouchStart = (e: TouchEvent) => {
      touchY = e.touches[0]?.clientY ?? 0;
      swiped = false;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!stage.matches) return;
      const dy = touchY - (e.touches[0]?.clientY ?? touchY);
      const to = next(Math.sign(dy) || 1);
      if (to === null) return;
      e.preventDefault();
      if (!swiped && Math.abs(dy) > 30 && !gliding) {
        swiped = true;
        glide(to);
      }
    };

    const active = { passive: false } as AddEventListenerOptions;
    window.addEventListener("wheel", onWheel, active);
    window.addEventListener("keydown", onKey);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, active);
    return () => {
      cancelAnimationFrame(gliding);
      window.removeEventListener("wheel", onWheel, active);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove, active);
    };
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    // Matches the `lg` breakpoint the pinned layers are gated on. Below it the
    // track is just the hero in flow, and reading scroll against it would run
    // the hero sideways on a phone.
    const stage = window.matchMedia("(min-width: 64rem)");
    let frame = 0;

    const read = () => {
      frame = 0;
      if (!stage.matches) return setP(0);
      const box = el.getBoundingClientRect();
      // The stage is pinned for all but the last viewport of the track, so
      // that remainder is the full range of the sequence.
      const range = box.height - window.innerHeight;
      setP(range <= 0 ? 0 : clamp01(-box.top / range));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };

    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    stage.addEventListener("change", onScroll);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      stage.removeEventListener("change", onScroll);
    };
  }, []);

  const wipe = at(p, WIPE);
  const enter = at(p, ENTER);
  const svcIn = at(p, SVC_IN);
  const worksIn = at(p, WORKS_IN);

  return (
    <>
      <div
        ref={trackRef}
        className="relative lg:h-[var(--track)]"
        style={{ ["--track" as string]: `${TRACK_VH}vh` }}
      >
        <div className="lg:sticky lg:top-0 lg:h-screen lg:overflow-hidden">
          {/* The home frame. Each act below sits on a `stage-fit` stage, which
              narrows and centres on a window too short for the frame. */}
          <div className="lg:absolute lg:inset-0">
            <HomeHero shift={at(p, SHIFT)} lift={at(p, LIFT)} />
          </div>

          {/* The About act, there from when its line starts to come up until
              it has gone up out of the top ahead of the services, scrolling
              with them as one page rather than held for them to cover. */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 hidden aspect-[1440/750] stage-fit lg:block"
            style={{
              transform: svcIn ? `translateY(${-svcIn * 100}vh)` : undefined,
              visibility: at(p, ABOUT_IN) <= 0 || svcIn >= 1 ? "hidden" : undefined,
            }}
          >
            <AboutIntro
              revealed={at(p, ABOUT_IN) >= REVEAL}
              headUp={at(p, HEAD_UP)}
              open={at(p, HEAD_UP) >= OPEN_AT}
              bodyIn={at(p, BODY_IN)}
              running={at(p, ABOUT_IN) > 0 && svcIn < 1}
              onSettled={onAboutSettled}
            />
          </div>

          {/* The services, the next page coming up under the About copy, then
              pushed out to the left by the works. */}
          <div
            className="absolute inset-0 hidden bg-canvas lg:block"
            style={{
              transform: `translate(${-worksIn * 100}%, ${(1 - svcIn) * 100}%)`,
              visibility: svcIn <= 0 || worksIn >= 1 ? "hidden" : undefined,
            }}
          >
            <div className="absolute inset-0 stage-fit">
              <HomeServices
                progress={at(p, SVC_RUN)}
                // The line comes in while the panel is still on its way up.
                revealed={svcIn >= 0.55}
                rolling={svcIn >= 1 && worksIn < 1}
              />
            </div>
          </div>

          {/* The works, coming in from the right beside the services, and
              gone from under the wipe once it has passed. */}
          <div
            className="absolute inset-0 hidden bg-canvas lg:block"
            style={{
              transform: `translateX(${(1 - worksIn) * 100}%)`,
              visibility: worksIn <= 0 || wipe >= 1 ? "hidden" : undefined,
            }}
          >
            <div className="absolute inset-x-0 top-0 aspect-[1440/750] stage-fit">
              <HomeWorks
                enter={enter}
                column={at(p, COLUMN)}
                revealed={worksIn >= 1}
                rolling={worksIn >= 1 && enter < 1}
              />
            </div>
          </div>

          {/* The Experiences, gone until the wipe starts: at rest the layer
              still spans the frame and would take the clicks meant for Home. */}
          <div
            className="absolute inset-0 hidden lg:block"
            style={{ visibility: wipe <= 0 ? "hidden" : undefined }}
          >
            {/* On the band the site opened on, as the loading screen gave way. */}
            <PixelWipe progress={wipe} columns={OPENING_COLUMNS} palette={OPENING_PALETTE}>
              <div className="absolute inset-0 bg-canvas">
                <div className="absolute inset-0 stage-fit">
                  <ExperiencesHeading revealed={wipe >= 1} rolling={wipe >= 1} />
                  {/* Figma 329:16581: 949 wide at 475, from the foot of the nav.
                      The cards rise in once the heading's line is in. */}
                  <div className="absolute inset-0" style={riseAfterHeading(wipe >= 1)}>
                    <InfoExperiences
                      progress={at(p, EXP_RUN)}
                      className="lg:absolute lg:top-[8.75cqw] lg:bottom-0 lg:left-[32.986%] lg:w-[65.903%]"
                    />
                  </div>
                </div>
              </div>
            </PixelWipe>
          </div>

          <NavVeil
            shown={Math.max(
              Math.min(at(p, VEIL_IN), 1 - at(p, VEIL_OUT)),
              Math.min(at(p, VEIL_BACK), 1 - at(p, VEIL_GONE)),
              Math.min(at(p, VEIL_SVC_IN), 1 - at(p, VEIL_SVC_OUT)),
            )}
          />
        </div>
      </div>

      <FlowFallback />
    </>
  );
}

/**
 * The Experiences' heading, down the left of the cards (Figma 330:16599): 329
 * wide at 73, from the foot of the nav — the line set 36/38 in the display
 * face, and 46 under it the note, 14 in Inter Medium and 285 wide.
 *
 * It comes in as the works' heading does: once the panel has come to rest,
 * with the navy block reveal, the note a beat after the line's last bar, and
 * from then on, while the panel is on screen, the line's letters roll over one
 * at a time.
 */
const ExperiencesHeading = memo(function ExperiencesHeading({
  revealed,
  rolling,
}: {
  revealed: boolean;
  rolling: boolean;
}) {
  return (
    <div className="absolute top-[8.75cqw] left-[5.069%] flex w-[22.847cqw] flex-col gap-[3.194cqw] text-strong">
      <h2 className="font-display text-[2.5cqw] leading-[2.639cqw]">
        <BlockReveal
          text={experiencesIntro.heading}
          play={revealed}
          after={<RollingText text={experiencesIntro.heading} active={rolling} />}
        />
      </h2>
      <p className="w-[19.792cqw] font-sans text-[0.972cqw] leading-[normal] font-medium">
        <BlockReveal
          text={experiencesIntro.body}
          play={revealed}
          delay={BLOCK_MS / 2 + 3 * BLOCK_STAGGER_MS}
        />
      </p>
    </div>
  );
});

/**
 * The page climbs right up under the nav, which is transparent, so while it is
 * going past a band across the top of the window blurs it and washes it out
 * into the canvas before it reaches the nav's lines. Both fall off down the
 * band, so there is no edge where the copy goes soft.
 *
 * The blur is stacked in layers, each stronger than the last and masked to a
 * shorter stretch from the top, which gives a blur that deepens towards the
 * nav rather than one uniform frosted strip.
 */
/**
 * The band runs this far past the bottom of the nav, which is measured: below
 * `xl` its row wraps onto a second line and the nav grows. At 1440 that puts
 * the end of it at the rails' first word, which it leaves alone.
 */
const VEIL_PAST = 12;
const VEIL_LAYERS = [
  { blur: 2, to: 100 },
  { blur: 6, to: 70 },
  { blur: 14, to: 45 },
];

const NavVeil = memo(function NavVeil({ shown }: { shown: number }) {
  const [nav, setNav] = useState(126);

  useEffect(() => {
    const el = document.querySelector<HTMLElement>("[data-site-nav]");
    if (!el) return;
    const observer = new ResizeObserver(() => setNav(el.offsetHeight));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0"
      style={{ height: nav + VEIL_PAST, opacity: shown }}
    >
      {VEIL_LAYERS.map(({ blur, to }) => {
        const mask = `linear-gradient(to bottom, #000 ${to / 2}%, transparent ${to}%)`;
        return (
          <div
            key={blur}
            className="absolute inset-0"
            style={{
              backdropFilter: `blur(${blur}px)`,
              WebkitBackdropFilter: `blur(${blur}px)`,
              maskImage: mask,
              WebkitMaskImage: mask,
            }}
          />
        );
      })}
      <div className="absolute inset-0 bg-gradient-to-b from-canvas from-25% to-canvas/0" />
    </div>
  );
});

/**
 * Below `lg` there is no stage to pin, so the same content simply stacks, and
 * the wipe and the works' column, which only exist as scrubbed movement, are
 * left out.
 */
function FlowFallback() {
  return (
    <div className="px-4 py-20 lg:hidden">
      <AboutFlow />

      {/* The services, one under another, read down the page with the rest. */}
      <div className="mt-24">
        <h2 className="font-display text-[28px] leading-[1.05] text-strong">
          <RollingText text={servicesIntro.heading} />
        </h2>
        <p className="mt-6 mb-10 max-w-[320px] font-sans text-[14px] leading-[normal] font-medium text-strong">
          {servicesIntro.body}
        </p>
        <ul className="flex flex-col gap-12">
          {services.map((service, i) => (
            <li key={service.title}>
              <div className="aspect-video overflow-hidden bg-white">
                {service.video ? (
                  <LoopVideo
                    src={service.video}
                    small={service.videoSmall}
                    poster={service.poster}
                    className="size-full object-cover"
                    style={cropStyle(service.crop)}
                  />
                ) : null}
              </div>
              <div className="mt-4">
                <ServiceCaption service={service} index={i} compact />
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-24 flex flex-col items-center gap-4 text-center">
        <p className="font-text text-[16px] leading-normal text-black uppercase">
          Selected works
        </p>
        <h2 className="font-display text-[40px] leading-[0.85] text-strong">
          <RollingText text="A few years, a few products, a lot of learning" />
        </h2>
      </div>

      {/* The works, just each one's plate with its name under it and the year
          at the other end, opening onto the project's page. */}
      <ul className="mt-12 flex flex-col gap-10">
        {workStories.map((story) => (
          <li key={story.slug}>
            <Link href={`/work/${story.slug}`} className="block">
              <span className="relative block aspect-[750/504] overflow-hidden rounded-[12px] bg-[#f8f7f2]">
                <Image src={story.hero} alt="" fill sizes="100vw" quality={90} className="object-cover" />
              </span>
              <span className="mt-3 flex items-baseline justify-between gap-4">
                <span className="font-display text-[24px] leading-[1.1] text-strong">{story.title}</span>
                <span className="font-sans text-[16px] leading-none font-medium text-strong">{story.year}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {/* And the way through to all of it: the desktop's "View all", on white
          here, the whole width, with the arrow in its graphite square. */}
      <Link href="/work" aria-label="View all projects" className="mt-12 flex h-11">
        <span className="flex flex-1 items-center gap-2 bg-white px-4">
          <span aria-hidden className="size-[5px] rounded-full bg-strong" />
          <span className="font-text text-[14px] leading-none text-strong uppercase">View all</span>
        </span>
        <span aria-hidden className="relative w-11 shrink-0 bg-graphite">
          <span className="absolute inset-[30%]">
            <Image src="/assets/icon-arrow-right.svg" alt="" fill sizes="20px" />
          </span>
        </span>
      </Link>

      <div className="mt-24">
        <h2 className="font-display text-[28px] leading-[1.05] text-strong">
          <RollingText text={experiencesIntro.heading} />
        </h2>
        <p className="mt-6 mb-10 max-w-[320px] font-sans text-[14px] leading-[normal] font-medium text-strong">
          {experiencesIntro.body}
        </p>
        <InfoExperiences wheel={false} className="" />
      </div>
    </div>
  );
}
