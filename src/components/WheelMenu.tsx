"use client";

import Image from "next/image";
import Link from "next/link";
import { type CSSProperties, type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { playgroundItems } from "@/data/playground";
import { workProjects, workStories } from "@/data/projects";
import { site, wheelMenuSocials } from "@/data/site";
import { CutoutVideo } from "./CutoutVideo";
import { GallerySphere } from "./GallerySphere";
import { LoopVideo } from "./LoopVideo";
import { RollingWord, SoundControl } from "./Nav";
import { SocialIcons } from "./SocialIcons";
import { isSilent, onMuted } from "./soundStore";
import { playUiSound } from "./UiSounds";
import { MarkImage } from "@/components/MarkImage";

/**
 * The menu on a wide window (Figma 830:31934, 830:31225, 830:31595,
 * 830:32109), after a shooter's weapon wheel: the page stays behind it,
 * blurred, and a wheel of five plates sits in the middle. Pointing at a plate
 * picks it — its rim and name go navy, its name comes up in the hub — and
 * the right-hand side shows what is behind it: two product-design flows for
 * Work, the four case studies, the figure turning for About, a turning sphere
 * of the Universe's pictures. The list down the left slides so the one picked
 * always sits in its middle. The pick stays when the pointer leaves the
 * wheel, so the case studies on the right can be reached and opened. It
 * always opens on Work.
 *
 * It comes up the way a game's wheel does: the page dims and blurs, the
 * wheel's ground swells out of the middle, the hub pops, the plates deploy
 * round it one after another clockwise, a ring pulses out from the hub, and
 * then the side's cards drop in one by one from the top. Closed, the plates
 * fold back into the middle the other way round and it all goes.
 *
 * Everything is laid out on Figma's 1440×800 frame in `--u`, a pixel of it
 * scaled to fit the window, and pinned to the window's edges and middle as
 * the frame is.
 *
 * On a narrower window the card menu (MenuOverlay) is used instead.
 */

type Key = "work" | "case" | "about" | "universe" | "home";
type Item = { key: Key; label: string; href: string; ready: boolean };

/** Down the left, in the list's order. */
const ITEMS: Item[] = [
  { key: "work", label: "Work", href: "/work/product-design", ready: true },
  { key: "case", label: "Case study", href: "/work", ready: true },
  { key: "about", label: "About hyy", href: "/info", ready: true },
  { key: "universe", label: "Universe", href: "/universe", ready: true },
  { key: "home", label: "Home", href: "/", ready: true },
];
const item = (key: Key) => ITEMS.find((i) => i.key === key)!;

/** Round the wheel, clockwise from the top. */
const WHEEL: Key[] = ["work", "about", "home", "universe", "case"];

/** The wheel, in Figma's units: its box, the plates' outer and inner radii, the gap between plates. */
const S = 600;
const C = S / 2;
const RO = 290;
const RI = 182;
const GAP = 9;
const RIM = 6;
/** Where a plate's name sits, from the middle. */
const LABEL_R = 232;

const NAVY = "#321ae0";
const SAND = "#d3b394";

/** Figma's pixel, scaled to the window. */
const u = (n: number) => `calc(var(--u) * ${n})`;

/** The coming and going: how long each takes, and the curves. */
const OPEN_MS = 480;
const CLOSE_MS = 260;
/** How long after the close starts the menu is taken away: the last plate's fold, and a little. */
const GONE_MS = 420;
const OUT = "cubic-bezier(0.22, 1, 0.36, 1)";
const POP = "cubic-bezier(0.34, 1.56, 0.64, 1)";
const IN = "cubic-bezier(0.55, 0, 1, 0.45)";
/** When the plates start to deploy, and how far apart. */
const PLATES_AT = 140;
const PLATE_STEP = 55;
/**
 * When the side's cards start to drop in, and how far apart: on opening, once
 * the plates are mostly out; on a new pick, straight away.
 */
const CARDS_ON_OPEN = 420;
const CARDS_ON_PICK = 40;
const CARD_STEP = 90;

/** The list's rows. */
const ROW = 58;

/** The two product-design flows on Work: the first and the last of the clips (productFlows). */
const FLOWS = ["payment-flow", "tophat-perp-mobile"].map((name) => ({
  src: `/assets/works/product/${name}.mp4`,
  small: `/assets/works/product/${name}-sm.mp4`,
  poster: `/assets/works/product/${name}-still.webp`,
}));

/** The four case studies, as Figma lists them. */
const CASES = ["echo-verse", "klever", "qash", "newpay-finance"].map((slug) => ({
  slug,
  name: workStories.find((s) => s.slug === slug)?.name ?? slug,
  thumb: workProjects.find((p) => p.slug === slug)?.thumb ?? "",
}));

/** A spread of the Universe's pictures for the sphere: every other one, so each project shows. */
const SPHERE = playgroundItems
  .filter((_, i) => i % 2 === 0)
  .slice(0, 16)
  .map(({ src, width, height }) => ({ src, width, height }));

const rad = (d: number) => (d * Math.PI) / 180;
const pt = (r: number, a: number) => [C + r * Math.cos(a), C + r * Math.sin(a)] as const;
const f = (n: number) => n.toFixed(2);

/** A plate's outline and its rim along the outer edge, as SVG paths. */
function plate(i: number) {
  const n = WHEEL.length;
  const c = rad(-90 + (i * 360) / n);
  const h = rad(180 / n);
  const at = (r: number, side: -1 | 1) => c + side * (h - Math.asin(GAP / r));
  const [x1, y1] = pt(RO, at(RO, -1));
  const [x2, y2] = pt(RO, at(RO, 1));
  const [x3, y3] = pt(RI, at(RI, 1));
  const [x4, y4] = pt(RI, at(RI, -1));
  const RR = RO - RIM / 2;
  const [a1, b1] = pt(RR, at(RR, -1));
  const [a2, b2] = pt(RR, at(RR, 1));
  return {
    plate: `M${f(x1)} ${f(y1)} A${RO} ${RO} 0 0 1 ${f(x2)} ${f(y2)} L${f(x3)} ${f(y3)} A${RI} ${RI} 0 0 0 ${f(x4)} ${f(y4)} Z`,
    rim: `M${f(a1)} ${f(b1)} A${RR} ${RR} 0 0 1 ${f(a2)} ${f(b2)}`,
    label: pt(LABEL_R, c),
  };
}
const PLATES = WHEEL.map((_, i) => plate(i));

/** The sun's rays in the hub for Work (after Lucide's "sun"), clockwise from the top. */
const SUN_RAYS = [
  "M12 2v2",
  "m19.07 4.93-1.41 1.41",
  "M20 12h2",
  "m17.66 17.66 1.41 1.41",
  "M12 20v2",
  "m6.34 17.66-1.41 1.41",
  "M2 12h2",
  "m4.93 4.93 1.41 1.41",
];

/** The atom's two orbits in the hub for Case study (after Lucide's "atom"). */
const ATOM_ORBITS = [
  "M20.2 20.2c2.04-2.03.02-7.36-4.5-11.9-4.54-4.52-9.87-6.54-11.9-4.5-2.04 2.03-.02 7.36 4.5 11.9 4.54 4.52 9.87 6.54 11.9 4.5Z",
  "M15.7 15.7c4.52-4.54 6.54-9.87 4.5-11.9-2.03-2.04-7.36-.02-11.9 4.5-4.52 4.54-6.54 9.87-4.5 11.9 2.03 2.04 7.36.02 11.9-4.5Z",
];

/** The house in the hub for Home (after Lucide's "house"): its walls and roof, then its door. */
const HOUSE = [
  "M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  "M15 21v-8a1 1 0 0 0-1-1h-2a1 1 0 0 0-1 1v8",
];

type Phase = "closed" | "open" | "closing";

/**
 * The menu's own sounds (scripts/menu-sounds.py) for what can be picked or
 * chosen on it: a HUD blip on hovering, a confirming chirp on choosing
 * (UiSounds).
 */
const HUD = { "data-sound-hover": "menu_hover", "data-sound-click": "menu_select" };

export function WheelMenu({
  open,
  onClose,
  onShownChange,
}: {
  open: boolean;
  onClose: () => void;
  onShownChange?: (shown: boolean) => void;
}) {
  const [phase, setPhase] = useState<Phase>("closed");
  // Mounted first in the closed pose, then let go a frame later, so the
  // entrance has somewhere to come from.
  const [entered, setEntered] = useState(false);
  const [active, setActive] = useState<Key>("work");
  // Where the list stood when the pointer came onto it. Held there while the
  // pointer is on it — picking a row only lights it, so the row stays under
  // the pointer to be pressed — and let go to centre the pick once it leaves.
  const [heldAt, setHeldAt] = useState<number | null>(null);
  // Whether the opening is over, after which a new pick's cards come at once.
  const [settled, setSettled] = useState(false);
  const silent = useSyncExternalStore(onMuted, isSilent, () => false);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (open) {
      setActive("work");
      setHeldAt(null);
      setPhase("open");
      playUiSound("menu_open");
      let second = 0;
      const first = requestAnimationFrame(() => {
        second = requestAnimationFrame(() => setEntered(true));
      });
      wasOpen.current = true;
      return () => {
        cancelAnimationFrame(first);
        cancelAnimationFrame(second);
      };
    }
    if (!wasOpen.current) return;
    wasOpen.current = false;
    setEntered(false);
    setPhase("closing");
    playUiSound("menu_close");
    const id = window.setTimeout(() => setPhase("closed"), GONE_MS);
    return () => window.clearTimeout(id);
  }, [open]);

  useEffect(() => {
    if (!entered) return setSettled(false);
    const id = window.setTimeout(() => setSettled(true), CARDS_ON_OPEN + 600);
    return () => window.clearTimeout(id);
  }, [entered]);

  useEffect(() => {
    onShownChange?.(phase !== "closed");
  }, [phase, onShownChange]);

  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  // The page holds still under it, and Escape closes it. The page is locked
  // outright — its overflow hidden, the scrollbar's gutter kept so nothing
  // shifts sideways — and every wheel, touch drag and scrolling key is taken
  // at the window before anything on the page hears it: Home's acts glide
  // the page along on the wheel themselves, which a locked overflow alone
  // would not stop.
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const y = window.scrollY;
    const was = { overflow: root.style.overflow, gutter: root.style.scrollbarGutter };
    root.style.scrollbarGutter = "stable";
    root.style.overflow = "hidden";
    const scrollKeys = new Set([" ", "PageUp", "PageDown", "Home", "End", "ArrowUp", "ArrowDown"]);
    const stop = (e: Event) => {
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return closeRef.current();
      const onControl = e.target instanceof Element && e.target.closest("a, button, input, textarea") !== null;
      if (scrollKeys.has(e.key) && !onControl) stop(e);
    };
    const hold = () => {
      if (window.scrollY !== y) window.scrollTo(0, y);
    };
    const taken = { passive: false, capture: true } as AddEventListenerOptions;
    window.addEventListener("wheel", stop, taken);
    window.addEventListener("touchmove", stop, taken);
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("scroll", hold);
    return () => {
      window.removeEventListener("wheel", stop, taken);
      window.removeEventListener("touchmove", stop, taken);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("scroll", hold);
      root.style.overflow = was.overflow;
      root.style.scrollbarGutter = was.gutter;
    };
  }, [open]);

  if (phase === "closed") return null;
  const shown = entered;
  const pick = (key: Key) => setActive(key);
  const index = ITEMS.findIndex((i) => i.key === active);

  /** A part that fades and slides in at `delay`, and straight out again. */
  const enter = (delay: number, from = "0 0"): CSSProperties => ({
    opacity: shown ? 1 : 0,
    translate: shown ? "0 0" : from,
    transition: shown
      ? `opacity ${OPEN_MS}ms ${OUT} ${delay}ms, translate ${OPEN_MS}ms ${OUT} ${delay}ms`
      : `opacity ${CLOSE_MS}ms ${IN}, translate ${CLOSE_MS}ms ${IN}`,
  });
  /** A part that pops up from nothing at `delay`, overshooting a little. */
  const pop = (delay: number, from = 0): CSSProperties => ({
    scale: shown ? "1" : String(from),
    opacity: shown ? 1 : 0,
    transition: shown
      ? `scale ${OPEN_MS + 80}ms ${POP} ${delay}ms, opacity 200ms linear ${delay}ms`
      : `scale ${CLOSE_MS}ms ${IN}, opacity ${CLOSE_MS}ms ${IN}`,
  });

  return (
    <div
      role="dialog"
      aria-modal
      aria-label="Menu"
      className="fixed inset-0 z-50 overflow-hidden text-[#1c1c1c]"
      style={{ ["--u" as string]: "min(calc(100vw / 1440), calc(100vh / 800))" } as CSSProperties}
    >
      {/* The page behind, blurred, dimmed a little out of colour as a game
          slows its world under the wheel, and lightened (830:31981) — further
          than Figma's white at a fifth, so a dark page (the Universe) still
          reads as the light ground the menu is drawn on. A press on it, off
          everything else, closes the menu. */}
      <div
        aria-hidden
        onClick={onClose}
        className="absolute inset-0 bg-[#f3f3f3]/15 backdrop-blur-[20px] backdrop-saturate-50"
        style={{
          opacity: shown ? 1 : 0,
          transition: shown ? `opacity 260ms ${OUT}` : `opacity ${CLOSE_MS}ms ${IN} 120ms`,
        }}
      />

      {/* Top left (830:32073): the portrait, the name and the address. */}
      <div
        className="absolute flex items-center"
        style={{ left: u(20), top: u(21), gap: u(20), ...enter(80, "0 -16px") }}
      >
        <div className="relative shrink-0 border-2 border-[#321ae0] bg-white" style={{ width: u(80), height: u(80) }}>
          <Image src="/assets/menu/avatar.webp" alt="" fill sizes="80px" className="object-cover" />
        </div>
        <div className="flex flex-col leading-[1.2]" style={{ gap: u(2), fontSize: u(20) }}>
          <p className="font-display tracking-[-0.02em] uppercase">{site.name}</p>
          <a href={`mailto:${site.email}`} className="font-text tracking-[0.02em] hover:underline">
            {site.email}
          </a>
        </div>
      </div>

      {/* Top middle (830:32085): the wordmark lying flat, HYYDESI over PHAN,
          home. */}
      <Link
        href="/"
        onClick={onClose}
        aria-label={`${site.name} — home`}
        className="absolute left-1/2 block"
        style={{ top: u(16), width: u(83.37), height: u(24.814), marginLeft: u(-41.685), ...enter(80, "0 -16px") }}
      >
        <FlatWord src="/assets/mark-hyydesi-vertical-dark.svg" width={83.37} height={11.017} left={0} top={0} />
        <FlatWord src="/assets/mark-phan-vertical-dark.svg" width={66.16} height={10.797} left={14.017} top={14.017} />
      </Link>

      {/* Top right (830:32079): the sound, and Close where Menu was. */}
      <div className="absolute top-[19px] right-5 flex items-center gap-5" style={enter(80, "0 -16px")}>
        <SoundControl silent={silent} active={shown} onCard />
        <button
          type="button"
          onClick={onClose}
          data-sound-quiet
          className="group/menu flex h-6 w-[66px] items-center justify-center bg-white font-sans text-[14px] leading-none font-semibold tracking-[0.28px] text-[#353535] uppercase"
        >
          <RollingWord text="Close" />
        </button>
      </div>

      {/* The list (830:31982): the one picked held in the middle, the rest
          fading out above and below it — except while the pointer is on it,
          when it holds still (heldAt), every row shows in full so any can be
          reached, and it slides to the pick once the pointer leaves. The box
          is ten rows tall so a row four from the middle still fits; at rest
          its fade is the original six-row one, and only the rows take the
          pointer, so the extra height covers nothing. */}
      <nav
        aria-label="Menu"
        className="pointer-events-none absolute"
        onPointerEnter={(e) => e.pointerType === "mouse" && setHeldAt(index)}
        onPointerLeave={() => setHeldAt(null)}
        style={{
          left: u(20),
          top: `calc(50% - ${u(47 + ROW * 5)})`,
          height: u(ROW * 10),
          width: u(320),
          maskImage:
            heldAt === null
              ? "linear-gradient(to bottom, transparent 20%, black 36.8%, black 63.2%, transparent 80%)"
              : "linear-gradient(to bottom, transparent 0%, black 6%, black 94%, transparent 100%)",
          ...enter(220, "-40px 0"),
        }}
      >
        <ul
          className="absolute inset-x-0 top-1/2 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ transform: `translateY(calc(var(--u) * ${-ROW * ((heldAt ?? index) + 0.5)}))` }}
        >
          {ITEMS.map((it) => {
            const on = it.key === active;
            const row = (
              <>
                <span
                  aria-hidden
                  className="block shrink-0 bg-[#d3b394] transition-[width,opacity] duration-300"
                  style={{ height: u(4), width: on ? u(12) : 0, opacity: on ? 1 : 0 }}
                />
                <span
                  className={`font-display leading-normal tracking-[-0.02em] uppercase transition-colors duration-300 ${
                    on ? "text-[#353535]" : "text-[#c1c1c1]"
                  }`}
                  style={{ fontSize: u(40) }}
                >
                  {it.label}
                </span>
              </>
            );
            const box = "pointer-events-auto flex items-center";
            const boxStyle: CSSProperties = {
              height: u(ROW),
              paddingInline: u(8),
              gap: on ? u(10) : 0,
              transition: "gap 300ms",
            };
            return (
              <li key={it.key}>
                {it.ready ? (
                  <Link
                    href={it.href}
                    onClick={onClose}
                    onPointerEnter={() => pick(it.key)}
                    onFocus={() => pick(it.key)}
                    className={box}
                    style={boxStyle}
                    {...HUD}
                  >
                    {row}
                  </Link>
                ) : (
                  <span
                    aria-disabled
                    tabIndex={0}
                    onPointerEnter={() => pick(it.key)}
                    onFocus={() => pick(it.key)}
                    className={`${box} cursor-default`}
                    style={boxStyle}
                    {...HUD}
                  >
                    {row}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      {/* The wheel (830:32007), in the middle of the window. */}
      <div className="absolute top-1/2 left-1/2" style={{ width: u(S), height: u(S), translate: "-50% -50%" }}>
        {/* Its ground swells out of the middle first. */}
        <div
          aria-hidden
          className="absolute rounded-full bg-[#e4e2df]/48"
          style={{ inset: u(-20), ...pop(0, 0.3) }}
        />

        {/* The plates deploy round the hub one after another, clockwise,
            each swinging out from the middle; they fold back the other way. */}
        {WHEEL.map((key, i) => {
          const it = item(key);
          const on = key === active;
          const { plate: d, rim, label } = PLATES[i];
          const deploy: CSSProperties = {
            scale: shown ? "1" : "0.5",
            rotate: shown ? "0deg" : "-30deg",
            opacity: shown ? 1 : 0,
            transition: shown
              ? `scale ${OPEN_MS}ms ${POP} ${PLATES_AT + i * PLATE_STEP}ms, rotate ${OPEN_MS}ms ${OUT} ${PLATES_AT + i * PLATE_STEP}ms, opacity 180ms linear ${PLATES_AT + i * PLATE_STEP}ms`
              : `scale ${CLOSE_MS}ms ${IN} ${(WHEEL.length - 1 - i) * 30}ms, rotate ${CLOSE_MS}ms ${IN} ${(WHEEL.length - 1 - i) * 30}ms, opacity ${CLOSE_MS}ms ${IN} ${(WHEEL.length - 1 - i) * 30}ms`,
          };
          const svg = (
            <svg viewBox={`0 0 ${S} ${S}`} className="pointer-events-none absolute inset-0 size-full overflow-visible">
              <path
                d={d}
                className="pointer-events-auto cursor-pointer transition-[fill,fill-opacity] duration-300"
                fill={on ? "#ffffff" : "#fbfaf8"}
                fillOpacity={on ? 0.9 : 0.65}
              />
              <path
                d={rim}
                fill="none"
                stroke={on ? NAVY : "#d9d9d9"}
                strokeWidth={RIM}
                className="transition-[stroke] duration-300"
              />
            </svg>
          );
          const name = (
            <span
              className={`pointer-events-none absolute text-center font-display leading-normal tracking-[-0.02em] uppercase transition-colors duration-300 ${
                on ? "text-[#321ae0]" : "text-[#a2a2a2]"
              }`}
              style={{
                left: u(label[0]),
                top: u(label[1]),
                width: u(84),
                translate: "-50% -50%",
                fontSize: u(20),
              }}
            >
              {it.label}
            </span>
          );
          const props = {
            onPointerEnter: () => pick(key),
            onFocus: () => pick(key),
            className: "pointer-events-none absolute inset-0 outline-none",
            style: deploy,
            "aria-label": it.label,
            ...HUD,
          };
          return it.ready ? (
            <Link key={key} href={it.href} onClick={onClose} {...props}>
              {svg}
              {name}
            </Link>
          ) : (
            <span key={key} aria-disabled tabIndex={0} {...props}>
              {svg}
              {name}
            </span>
          );
        })}

        {/* A ring pulses out from the hub as the wheel opens. */}
        {shown ? (
          <div
            aria-hidden
            className="menu-pulse pointer-events-none absolute top-1/2 left-1/2 rounded-full border-[#321ae0]"
            style={{ width: u(140), height: u(140), marginLeft: u(-70), marginTop: u(-70), borderWidth: u(3) }}
          />
        ) : null}

        {/* The hub: the pick's name over the ring with the figure, and the
            key under it. */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute inset-x-0" style={{ top: u(175), ...enter(PLATES_AT + 120, "0 10px") }}>
            <p
              key={active}
              className="menu-swap text-center font-display leading-normal tracking-[-0.02em] whitespace-nowrap text-[#1a1a1a] uppercase"
              style={{ fontSize: u(26) }}
            >
              {item(active).label}
            </p>
          </div>
          <svg
            viewBox="0 0 140 140"
            className="absolute"
            style={{ left: u(230), top: u(230), width: u(140), height: u(140), ...pop(60) }}
          >
            <circle cx="70" cy="70" r="67" fill="#141414" stroke={SAND} strokeWidth="6" />
            {active === "work" ? (
              // Work's mark: a sun whose rays come on one after another round
              // it, clockwise from the top, each time it is picked.
              <g
                key="sun"
                transform="translate(42 42) scale(2.333)"
                fill="none"
                stroke={SAND}
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="4" />
                {SUN_RAYS.map((d, i) => (
                  <path key={d} d={d} className="menu-ray" style={{ animationDelay: `${(i + 1) * 100}ms` }} />
                ))}
              </g>
            ) : active === "case" ? (
              // Case study's mark: an atom — the nucleus, then one orbit and
              // the other drawing round it.
              <g
                key="atom"
                transform="translate(42 42) scale(2.333)"
                fill="none"
                stroke={SAND}
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle pathLength={1} cx="12" cy="12" r="1" className="menu-draw" />
                {ATOM_ORBITS.map((d, i) => (
                  <path
                    key={d}
                    pathLength={1}
                    d={d}
                    className="menu-draw"
                    style={{ animationDelay: `${(i + 1) * 300}ms` }}
                  />
                ))}
              </g>
            ) : active === "about" ? (
              // About's mark: a fan that spins three quarters round and
              // springs to rest.
              <g
                key="fan"
                transform="translate(42 42) scale(2.333)"
                fill="none"
                stroke={SAND}
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <g className="menu-fan">
                  <path d="M10.827 16.379a6.082 6.082 0 0 1-8.618-7.002l5.412 1.45a6.082 6.082 0 0 1 7.002-8.618l-1.45 5.412a6.082 6.082 0 0 1 8.618 7.002l-5.412-1.45a6.082 6.082 0 0 1-7.002 8.618l1.45-5.412Z" />
                  <path d="M12 12v.01" />
                </g>
              </g>
            ) : active === "universe" ? (
              // The Universe's own mark: a globe whose outline and then its
              // land draw themselves in each time it is picked.
              <g
                key="earth"
                className="menu-earth"
                transform="translate(42 42) scale(2.333)"
                fill="none"
                stroke={SAND}
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path pathLength={1} d="M21.54 15H17a2 2 0 0 0-2 2v4.54" />
                <path
                  pathLength={1}
                  d="M7 3.34V5a3 3 0 0 0 3 3a2 2 0 0 1 2 2c0 1.1.9 2 2 2a2 2 0 0 0 2-2c0-1.1.9-2 2-2h3.17"
                />
                <path pathLength={1} d="M11 21.95V18a2 2 0 0 0-2-2a2 2 0 0 1-2-2v-1a2 2 0 0 0-2-2H2.05" />
                <circle pathLength={1} cx="12" cy="12" r="10" />
              </g>
            ) : (
              // Home's mark: a house, its walls and roof drawing round, then
              // its door.
              <g
                key="house"
                className="menu-house"
                transform="translate(42 42) scale(2.333)"
                fill="none"
                stroke={SAND}
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {HOUSE.map((d) => (
                  <path key={d} d={d} pathLength={1} />
                ))}
              </g>
            )}
          </svg>
          <svg
            viewBox="0 0 36 46"
            className="absolute"
            style={{ left: u(282), top: u(352), width: u(36), height: u(46), ...enter(PLATES_AT + 200, "0 -14px") }}
          >
            <circle cx="18" cy="18" r="17" fill={NAVY} />
            <circle cx="18" cy="18" r="11.5" fill="none" stroke="#fff" strokeWidth="2.2" />
            <path
              d="M14.5 24 V12.5 H19 C21.4 12.5 22.8 13.9 22.8 15.9 C22.8 17.9 21.4 19.3 19 19.3 H14.5 M18.8 19.3 L22.6 24"
              fill="none"
              stroke="#fff"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M11 37 L18 42 L25 37" fill="none" stroke={NAVY} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>

      {/* The right-hand side: what the pick holds, its cards dropping in one
          by one from the top. */}
      <div className="absolute" style={{ right: u(20), top: u(80), width: u(300) }}>
        <Panel at={settled ? CARDS_ON_PICK : CARDS_ON_OPEN} on={shown && active === "work"}>
          {(drop) => (
            <div className="flex flex-col" style={{ gap: u(10), paddingTop: u(3) }}>
              {FLOWS.map((flow, i) => (
                <Link
                  key={flow.src}
                  href="/work/product-design"
                  onClick={onClose}
                  {...HUD}
                  className="relative block overflow-hidden bg-[#f8f8f8]"
                  style={{ height: u(212), ...drop(i) }}
                >
                  <LoopVideo
                    src={flow.src}
                    small={flow.small}
                    poster={flow.poster}
                    active={shown && active === "work"}
                    className="size-full object-cover"
                  />
                </Link>
              ))}
            </div>
          )}
        </Panel>

        <Panel at={settled ? CARDS_ON_PICK : CARDS_ON_OPEN} on={shown && active === "case"}>
          {(drop) => (
            <div className="flex flex-col" style={{ gap: u(8) }}>
              {CASES.map((c, i) => (
                <Link
                  key={c.slug}
                  href={`/work/${c.slug}`}
                  onClick={onClose}
                  {...HUD}
                  className="group/case relative block overflow-hidden"
                  style={{ height: u(142), ...drop(i) }}
                >
                  <Image
                    src={c.thumb}
                    alt=""
                    fill
                    sizes="300px"
                    className="object-cover transition-transform duration-500 group-hover/case:scale-105"
                  />
                  <span aria-hidden className="absolute inset-0 bg-black/40" />
                  <span
                    aria-hidden
                    className="absolute inset-0 border-[#d3b394] opacity-0 transition-opacity duration-200 group-hover/case:opacity-100"
                    style={{ borderWidth: u(6) }}
                  />
                  <span
                    className="absolute font-display leading-normal tracking-[-0.02em] text-white uppercase"
                    style={{ left: u(10), bottom: u(10), fontSize: u(20) }}
                  >
                    {c.name}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </Panel>

        <Panel at={settled ? CARDS_ON_PICK : CARDS_ON_OPEN} on={shown && active === "about"}>
          {(drop) => (
            <Link
              href="/info"
              onClick={onClose}
              className="relative ml-auto block"
              style={{ width: u(285), height: u(363), marginTop: u(28), ...drop(0) }}
            >
              <Image
                src="/assets/menu/ring.webp"
                alt=""
                width={267}
                height={267}
                className="menu-spin absolute top-1/2 left-1/2 max-w-none"
                style={{ width: u(267), height: u(267), marginLeft: u(-133.5), marginTop: u(-149.5) }}
              />
              {active === "about" ? (
                <CutoutVideo
                  webm="/assets/info-figure-turn.webm"
                  hevc="/assets/info-figure-turn.mov"
                  poster="/assets/info-figure-turn.webp"
                  className="absolute top-1/2 left-1/2 object-contain"
                  style={{ width: u(223), height: u(332), marginLeft: u(-111.5), marginTop: u(-168.5) }}
                />
              ) : null}
            </Link>
          )}
        </Panel>

        <Panel at={settled ? CARDS_ON_PICK : CARDS_ON_OPEN} on={shown && active === "universe"}>
          {(drop) => (
            <div className="ml-auto" style={{ width: u(300), marginTop: u(10), ...drop(0) }}>
              <GallerySphere pictures={SPHERE} playing={shown && active === "universe"} className="aspect-square w-full" />
            </div>
          )}
        </Panel>

        {/* Home: the hero as Figma draws it (808:22131), 384 wide — out past
            the side's left edge, still flush right — in a grey stroke. */}
        <Panel at={settled ? CARDS_ON_PICK : CARDS_ON_OPEN} on={shown && active === "home"}>
          {(drop) => (
            <Link
              href="/"
              onClick={onClose}
              {...HUD}
              className="group/home relative block aspect-[1440/751] overflow-hidden bg-[#efefef]"
              style={{ width: u(384), marginLeft: u(-84), marginTop: u(3), ...drop(0) }}
            >
              <Image
                src="/assets/menu/home-hero.jpg"
                alt="The home page: Hyydesi Phan's name, figure and figures"
                fill
                sizes="400px"
                className="object-cover transition-transform duration-500 group-hover/home:scale-105"
              />
              <span aria-hidden className="absolute inset-0" style={{ border: `${u(3)} solid #d9d9d9` }} />
            </Link>
          )}
        </Panel>
      </div>

      {/* Bottom left (830:32047): the socials. */}
      <div className="absolute" style={{ left: u(22), bottom: u(26), ...enter(320, "0 16px") }}>
        <SocialIcons items={wheelMenuSocials} gap="gap-[calc(var(--u)*9.951)]" size={46.439} cardClassName="bg-[#353535]" />
      </div>

      {/* Bottom right (830:32040): get in touch, side by side. */}
      <div
        className="absolute flex"
        style={{ right: u(20), bottom: u(26), width: u(364), gap: u(8), ...enter(320, "0 16px") }}
      >
        <a
          href={site.booking}
          target="_blank"
          rel="noreferrer noopener"
          className="btn-wipe flex flex-1 items-center justify-center bg-[#321ae0] font-display leading-normal text-white uppercase [--wipe-ink:#1c1c1c] [--wipe:var(--color-sand)]"
          style={{ height: u(60), fontSize: u(16) }}
        >
          Book a call
        </a>
        <a
          href={`mailto:${site.email}`}
          className="flex flex-1 items-center justify-center bg-white font-display leading-normal tracking-[0.02em] text-[#1c1c1c] uppercase [--wipe-ink:white] [--wipe:#1c1c1c] btn-wipe"
          style={{ height: u(60), fontSize: u(16) }}
        >
          Send email
        </a>
      </div>
    </div>
  );
}

/**
 * One word of the wordmark laid flat: drawn standing (reading bottom to top),
 * turned a quarter to read across, at Figma's place for it in `--u`.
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
  return (
    <span className="absolute block" style={{ left: u(left), top: u(top), width: u(width), height: u(height) }}>
      <span
        className="absolute top-1/2 left-1/2 block rotate-90"
        style={{ width: u(height), height: u(width), marginLeft: u(-height / 2), marginTop: u(-width / 2) }}
      >
        <MarkImage src={src} sizes="16px" />
      </span>
    </span>
  );
}

/**
 * One pick's side. Its cards drop in one by one from the top as it is picked
 * — each opening from its top edge down while it settles — and all go at
 * once, quickly, when another is picked.
 */
function Panel({
  on,
  at,
  children,
}: {
  on: boolean;
  /** When the first card starts. */
  at: number;
  children: (drop: (i: number) => CSSProperties) => ReactNode;
}) {
  const drop = (i: number): CSSProperties => ({
    opacity: on ? 1 : 0,
    translate: on ? "0 0" : "0 -28px",
    clipPath: on ? "inset(0 0 0 0)" : "inset(0 0 100% 0)",
    transition: on
      ? `opacity 300ms linear ${at + i * CARD_STEP}ms, translate 600ms ${OUT} ${at + i * CARD_STEP}ms, clip-path 600ms ${OUT} ${at + i * CARD_STEP}ms`
      : `opacity 180ms ${IN}, translate 180ms ${IN}, clip-path 0ms linear 180ms`,
  });
  return (
    <div
      aria-hidden={!on}
      inert={!on}
      className="absolute inset-x-0 top-0"
      style={{ pointerEvents: on ? undefined : "none" }}
    >
      {children(drop)}
    </div>
  );
}
