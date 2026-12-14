import Image from "next/image";
import type { ComponentType } from "react";
import { type WorkStory, workStories } from "@/data/projects";
import { BackLine, BackLink } from "./BackLink";
import { DrawLine } from "./DrawLine";
import { atLeast, fluid } from "./CaseFrame";
import { CASE_STUDY_TYPE } from "./caseStudyType";
import { EchoVerseCaseStudy } from "./EchoVerseCaseStudy";
import { HeroParallax } from "./HeroParallax";
import { KleverCaseStudy } from "./KleverCaseStudy";
import { NextProject } from "./NextProject";
import { PinnedSection } from "./PinnedSection";
import { QashCaseStudy } from "./QashCaseStudy";
import {
  ABOUT_CLASS,
  INSET,
  ProjectFoot,
  ProjectStrip,
  ProjectTopBar,
  ScrollPrompt,
  TITLE_CLASS,
} from "./ProjectChrome";
import { ProjectHero } from "./ProjectHero";
import { noWidow } from "./noWidow";
import { RevealBlock, RevealText } from "./Reveal";

/**
 * A project's page (Figma 209:20780).
 *
 * The hero is a screen tall and scrolls away like the rest of the page, with
 * the name and the strip of projects across its top, while its picture drifts
 * behind at half speed and darkens (HeroParallax). Only the row of facets
 * across the middle and the paragraph along the foot hold still: they are
 * fixed to the window, and the hero's `clip-path` — which, unlike `overflow`,
 * clips fixed descendants too — cuts them off at its bottom edge, so as the
 * write-up rides up they are wiped away under it rather than sitting on top.
 *
 * Over the hero, words come in with the /work headlines' block reveal and the
 * thumbnails under the rails' rising mask (see Reveal). The write-up below has
 * no entrance of its own: it is simply there as it rides up.
 *
 * Every size is in `cqw` of the page, which is Figma's 1440 frame, with a floor
 * under the type so it stays readable on a narrow window, where the write-up's
 * two columns also stack.
 *
 * A project drawn in full carries on past the write-up into its case study,
 * and ends on the next project (NextProject).
 */

type Fact = { label: string; values: string[] };

/** The projects whose case study is built, by slug. */
const CASE_STUDIES: Partial<Record<string, ComponentType>> = {
  "echo-verse": EchoVerseCaseStudy,
  klever: KleverCaseStudy,
  qash: QashCaseStudy,
};

/**
 * The read and the facts, set the way Echo Verse's revised frames set them:
 * 16/24 on the 1440 frame, growing to 24/36 on the 2560 one rather than
 * scaling with it.
 */
const READ = atLeast(fluid(16, 24), 15);

export function ProjectDetail({ story }: { story: WorkStory }) {
  const { detail } = story;
  const CaseStudy = CASE_STUDIES[story.slug];
  const next = workStories[(workStories.findIndex((s) => s.slug === story.slug) + 1) % workStories.length];

  const facts: Fact[] = [
    { label: "Project name", values: [detail.fullName ?? story.name] },
    ...(detail.industries ? [{ label: "Industries", values: detail.industries }] : []),
    { label: "Year", values: [story.year] },
    { label: "Roles", values: detail.roles ?? story.roles },
    ...(detail.types ? [{ label: "Types", values: detail.types }] : []),
    ...(detail.tools ? [{ label: "Tools", values: detail.tools }] : []),
  ];

  return (
    <main className="relative [container-type:inline-size]">
      <section data-project-top className="relative h-screen bg-[#f8f7f2] text-white [clip-path:inset(0)]">
        <HeroParallax>
          <ProjectHero story={story} priority />
        </HeroParallax>

        {/* The name, and the strip of projects. The strip and the prompt
            below stay on screen through a slide to another project, so a page
            arrived at that way shows them without an entrance. */}
        <ProjectTopBar>
          {/* The way back, an arrow ahead of the name, coming in with it: to
              the page the reader came from — past any projects gone through
              one after another — or Home when they landed here. */}
          {/* Over the name, a small line saying where the arrow goes, on a
              row of its own and set in to the name's first letter, so the
              arrow stays level with the name under it. */}
          <div className="flex flex-col">
            <RevealBlock className="-mb-[max(0.694cqw,7px)] ml-[calc(max(2.778cqw,32px)+max(1.111cqw,12px))] w-max">
              <BackLine
                href="/"
                overProjects
                className="block font-text text-[max(0.972cqw,12px)] leading-normal uppercase opacity-80 transition-opacity duration-300 hover:opacity-100"
              />
            </RevealBlock>
            <div className="flex items-center gap-[max(1.111cqw,12px)]">
              <RevealBlock className="shrink-0">
                <BackLink
                  href="/"
                  overProjects
                  aria-label="Back"
                  className="group grid size-[max(2.778cqw,32px)] place-items-center"
                >
                  <Image
                    src="/assets/icon-arrow-right.svg"
                    alt=""
                    width={19}
                    height={19}
                    className="h-auto w-[max(1.667cqw,20px)] rotate-180 transition-transform duration-300 group-hover:-translate-x-[max(0.278cqw,4px)]"
                  />
                </BackLink>
              </RevealBlock>
              <RevealText as="h1" text={story.title} bar="bg-white" className={TITLE_CLASS} />
            </div>
          </div>
          <div data-slide-keep className="flex items-center gap-4">
            <ProjectStrip story={story} still="slide" />
            <ScrollPrompt compact still="slide" />
          </div>
        </ProjectTopBar>

        {/* Figma 209:20874 — the facets, fixed across the middle of the window. */}
        <ul
          className="fixed inset-x-0 top-1/2 flex -translate-y-1/2 justify-between gap-4 font-text text-[max(1.389cqw,12px)] leading-normal uppercase"
          style={{ paddingInline: INSET }}
        >
          {detail.facets.map((facet, i) => (
            <RevealText key={facet} as="li" text={facet} bar="bg-white" delay={250 + i * 80} />
          ))}
        </ul>

        <ProjectFoot>
          <RevealText text={story.about} bar="bg-white" delay={550} className={ABOUT_CLASS} />
          <div data-slide-keep className="shrink-0 max-md:hidden">
            <ScrollPrompt still="slide" />
          </div>
        </ProjectFoot>
      </section>

      {/* Figma 209:21200 — the write-up, which rides up over the hero's fixed words.
          A faint rule across its foot parts it from the content below, as far
          under the write-up as the project's name is from the top. Read to its
          end, it stays pinned while the case study rides up over it in turn. */}
      <PinnedSection
        data-project-writeup
        className="flex min-h-screen flex-col gap-12 bg-canvas py-[max(8.333cqw,64px)] lg:flex-row lg:items-start lg:gap-[6.944cqw]"
        style={{ paddingInline: INSET }}
      >
        {/* Held where it lands, at the section's top padding, while the facts
            run on beside it; once they end, the two leave together. */}
        <div className="flex flex-1 flex-col gap-[max(2.222cqw,24px)] lg:sticky lg:top-[max(8.333cqw,64px)]">
          <div className="flex flex-col gap-[max(1.111cqw,12px)]">
            {detail.wordmark ? (
              // At its own height on the 1440 frame (32 for most; a little
              // more where the file leaves room for a shadow), floored at 13/16
              // of that on a narrow window.
              <Image
                src={detail.wordmark.src}
                alt={story.name}
                width={detail.wordmark.width}
                height={detail.wordmark.height}
                className="w-auto self-start"
                style={{
                  height: `max(${((detail.wordmark.height / 1440) * 100).toFixed(3)}cqw, ${(
                    (detail.wordmark.height * 13) /
                    16
                  ).toFixed(1)}px)`,
                }}
              />
            ) : (
              <div className="flex items-center gap-[max(0.88cqw,10px)]">
                {detail.logo ? (
                  <Image
                    src={detail.logo}
                    alt=""
                    width={36}
                    height={36}
                    className="size-[max(2.222cqw,28px)] shrink-0"
                  />
                ) : null}
                {/* SF Pro Display Semibold in Figma; Inter stands in for it. */}
                <p className="font-sans text-[max(1.389cqw,16px)] leading-normal font-semibold text-[#3e3e3e]">
                  {story.name}
                </p>
              </div>
            )}
            {detail.headline ? (
              <h2 className="font-text text-[max(3.333cqw,30px)] leading-[1.1] text-strong capitalize">
                {detail.headline.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </h2>
            ) : null}
          </div>
          {/* As wide as the role under it, 663 on the 1440 frame — about the
              headline's own width, so the read keeps a comfortable measure. */}
          <p className="font-text leading-[1.5] text-strong lg:max-w-[46.042cqw]" style={{ fontSize: READ }}>
            {noWidow(detail.body)}
          </p>
          {detail.role ? (
            // Figma 342:42899 — 20 navy over the read, 663 wide.
            <div className="flex flex-col gap-[max(0.833cqw,10px)] font-text lg:w-[46.042cqw]">
              <h3 className="text-[max(1.389cqw,18px)] leading-none text-navy">My Role</h3>
              <p className="leading-[1.5] text-ink" style={{ fontSize: READ }}>
                {noWidow(detail.role)}
              </p>
            </div>
          ) : null}
          {/* Figma 336:38218 — the graphite tab, with the sand dot: out to
              Behance, or to the product's own site. */}
          {[
            ...(detail.behance ? [{ href: detail.behance, label: "View on Behance" }] : []),
            ...(detail.site ? [{ href: detail.site, label: `Visit ${story.name}` }] : []),
          ].map((link) => (
            <a
              key={link.href}
              href={link.href}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-[max(0.556cqw,8px)] self-start bg-graphite px-[max(1.111cqw,14px)] py-[max(0.556cqw,8px)] font-text text-[max(0.972cqw,13px)] leading-none text-white uppercase transition-opacity hover:opacity-80"
            >
              <span aria-hidden className="size-[max(0.347cqw,5px)] rounded-full bg-sand" />
              {link.label}
            </a>
          ))}
        </div>

        {/* Figma 209:21199 — label and values in 16, a hairline between each
            pair with 16 either side of it. */}
        <dl className="flex w-full flex-col lg:w-[30.972cqw]">
          {facts.map((fact, i) => (
            <div
              key={fact.label}
              className={[
                "flex gap-[max(2.222cqw,20px)] py-[max(1.111cqw,12px)] font-sans first:pt-0 last:pb-0",
                // Figma sets these at the face's own line height, 19 on 16 for
                // Inter — not Tailwind's `leading-normal`, which is 1.5.
                "leading-[1.2]",
                i > 0 ? "border-t border-grey/30" : "",
                fact.values.length > 1 ? "items-start" : "items-center",
              ].join(" ")}
              style={{ fontSize: READ }}
            >
              <dt className="w-[max(10.417cqw,120px)] shrink-0 text-muted">{fact.label}</dt>
              <dd className="flex flex-col gap-[max(0.833cqw,8px)] font-semibold text-strong">
                {fact.values.map((value) => (
                  <span key={value}>{value}</span>
                ))}
              </dd>
            </div>
          ))}
        </dl>
        {/* With no case study to follow, the rule closes the overview here;
            otherwise it rides on the case study's top edge (below). */}
        {CaseStudy ? null : <DrawLine className="absolute inset-x-0 bottom-0" />}
      </PinnedSection>

      {CaseStudy ? (
        <>
          {/* Set in Unica77 as drawn. Positioned, so it paints over the
              pinned write-up as it rides up. */}
          <div className={`relative ${CASE_STUDY_TYPE}`}>
            <CaseStudy />
            {/* The rule between the overview and the case study, drawn in
                from the left as it comes into view: on the case study's top
                edge, faint, so it marks where the case study starts as it
                rides up over the pinned overview, which is the same colour. */}
            <DrawLine className="absolute inset-x-0 top-0 bg-black/10!" />
          </div>
          <div className="relative">
            <NextProject next={next} />
          </div>
        </>
      ) : null}
    </main>
  );
}
