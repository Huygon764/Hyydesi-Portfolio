import Image from "next/image";
import type { ReactNode } from "react";
import { type WorkStory, workStories } from "@/data/projects";
import { ProjectSwitch } from "./ProjectSwitch";
import { RevealBlock, type Still } from "./Reveal";
import { ScrollCoin } from "./ScrollCoin";

/**
 * The parts of a project's hero that stay put when it slides over to another
 * project — the strip of thumbnails across the top and the prompt in the
 * bottom-right corner. The page draws them, and so does SlideLayer, on top of
 * the picture it slides in, so they are one and the same on both.
 *
 * Every size is in `cqw` of whatever holds them: the page's <main>, or the
 * slide layer, both as wide as the window.
 */

export const INSET = "max(4.167cqw,20px)";

/** The bar across the top: the name (Figma's 40 Bold) on the left, the strip on the right. */
export function ProjectTopBar({ children }: { children: ReactNode }) {
  return (
    <div
      className="absolute inset-x-0 top-0 flex items-center justify-between gap-6"
      style={{ paddingInline: INSET, paddingBlock: "max(1.389cqw,16px)" }}
    >
      {children}
    </div>
  );
}

export const TITLE_CLASS = "font-display text-[max(2.778cqw,26px)] leading-normal";

/** Every project as a thumbnail — this one outlined in white, the rest held back until the cursor is on them. */
export function ProjectStrip({ story, still }: { story: WorkStory; still?: Still }) {
  return (
    <nav aria-label="Projects" className="hidden items-center gap-[1.111cqw] sm:flex">
      {workStories.map((other, i) => {
        const current = other.slug === story.slug;
        return (
          <RevealBlock
            key={other.slug}
            delay={120 + i * 70}
            still={still}
            className="h-[4.167cqw] w-[6.181cqw]"
          >
            <ProjectSwitch
              from={story}
              to={other}
              className={[
                "relative block size-full overflow-hidden bg-[#f8f7f2] transition-opacity duration-300",
                current ? "border-2 border-white" : "opacity-30 hover:opacity-100",
              ].join(" ")}
            >
              {/* A little wider than it shows (6.181cqw of the page), so a wide or sharp screen gets a picture at least that size, not a 90px one blown up. */}
              <Image src={other.hero} alt="" fill sizes="max(8vw, 120px)" quality={90} className="object-cover" />
            </ProjectSwitch>
          </RevealBlock>
        );
      })}
    </nav>
  );
}

/**
 * Figma 209:20954 — the row along the foot of the window: the paragraph on the
 * left (209:20807, 20 on 20), the prompt on the right.
 */
export function ProjectFoot({ children }: { children: ReactNode }) {
  return (
    <div
      // On a phone, raised clear of the pill nav at the foot.
      className="fixed bottom-[9.333vh] flex items-end justify-between gap-6 font-text max-md:bottom-[96px]"
      style={{ left: INSET, right: INSET }}
    >
      {children}
    </div>
  );
}

/** On a phone the paragraph takes the whole width, set smaller. */
export const ABOUT_CLASS =
  "max-w-[max(26.875cqw,280px)] text-[max(1.389cqw,16px)] leading-[1.4] max-md:max-w-none max-md:text-[14px] max-md:leading-[1.4]";

/**
 * The prompt in the bottom-right corner, a coin: a round badge in a white
 * stroke, "Scroll to Explore" running round it over the top and again under
 * the foot, and an arrow down in the middle bobbing as if to lead the way.
 * Every so often the whole coin flips over, front to back and round to the
 * front again — the same face on both sides, so it never reads backwards.
 *
 * `compact` is the phone's, smaller, up in the top bar's right-hand corner:
 * there the paragraph takes the foot's whole row, and the strip of projects
 * that holds the corner on a wider window is left off.
 */
export function ScrollPrompt({ still, compact = false }: { still?: Still; compact?: boolean }) {
  return (
    <RevealBlock
      delay={700}
      still={still}
      className={`shrink-0 ${compact ? "md:hidden" : "max-md:hidden"}`}
    >
      {/* It turns as it comes in, behind the mask that brings it up. */}
      <ScrollCoin
        className={`text-white ${compact ? "size-[68px]" : "size-[max(9.028cqw,112px)]"}`}
        delay={700}
      />
    </RevealBlock>
  );
}

