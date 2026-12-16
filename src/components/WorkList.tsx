"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { THUMB, type WorkProject } from "@/data/projects";
import { SwapText } from "./SwapText";

/**
 * /work in list view, laid out as an index: on the left, what the project in
 * ink shipped as, and when under the third tab, rolling over a letter at a time as it changes; the
 * projects' names stacked large in grey beside it, the one under the pointer
 * (the first, until one is) in ink; and on the right its picture, the pictures all mounted and stacked so moving down
 * the names dissolves one into the next with nothing to load. Each name is
 * the link into its project's page.
 *
 * On a phone it is the names alone, each with its platform under it.
 */
export function WorkList({ projects }: { projects: WorkProject[] }) {
  const [hovered, setActive] = useState(0);
  // A filter can leave fewer names than the one last pointed at.
  const active = Math.min(hovered, projects.length - 1);
  const on = projects[active];

  return (
    // On the service tabs' own grid — five equal columns 8px apart — so the
    // platform, the names, the year and the picture each start under a tab's edge.
    <div className="mt-[max(3.472cqw,32px)] grid grid-cols-1 gap-y-6 md:grid-cols-5 md:gap-x-2">
      {/* What the one in ink shipped as, in the first column. */}
      <div className="font-sans text-[max(0.903cqw,12px)] leading-[1.3] font-medium text-strong max-md:hidden">
        <SwapText text={on.platform} by="letter" />
      </div>

      <ul className="flex flex-col">
        {projects.map((project, index) => (
          <li key={project.slug}>
            <Link
              href={`/work/${project.slug}`}
              onMouseEnter={() => setActive(index)}
              onFocus={() => setActive(index)}
              className={[
                "block font-sans text-[max(1.528cqw,22px)] leading-[1.2] font-semibold transition-colors duration-300",
                index === active ? "text-strong" : "text-[#c4c4c4] hover:text-strong",
              ].join(" ")}
            >
              {project.listName}
              <span className="block text-[13px] leading-normal font-normal text-muted md:hidden">
                {project.platform} · {project.year}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {/* And when, under the third tab's edge. */}
      <div className="font-sans text-[max(0.903cqw,12px)] leading-[1.3] font-medium text-muted max-md:hidden">
        <SwapText text={on.year} by="letter" />
      </div>

      {/* All mounted and stacked, the active one alone showing; the first is
          the one in flow and so gives the box its height. 362 wide on the
          1317 frame (Figma 1005:22504), its right edge on the last tab's and
          reaching back into the fourth column. */}
      <div
        aria-hidden
        className="relative self-start max-md:hidden md:col-span-2 md:col-start-4 md:w-[27.487cqw] md:justify-self-end"
      >
        {projects.map((project, index) => (
          <Image
            key={project.slug}
            src={project.thumb}
            alt=""
            width={THUMB.width}
            height={THUMB.height}
            sizes="28vw"
            quality={90}
            className={[
              "h-auto w-full transition-opacity duration-300",
              index > 0 ? "absolute inset-x-0 top-0" : "",
            ].join(" ")}
            style={{ opacity: index === active ? 1 : 0 }}
          />
        ))}
      </div>
    </div>
  );
}
