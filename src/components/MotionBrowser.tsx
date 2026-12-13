"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { LoopVideo } from "@/components/LoopVideo";
import { type MotionFilm, motionFilms, motionYears } from "@/data/motion";
import { RevealBlock } from "./Reveal";
import { FilterGroup, WorkShell } from "./WorkShell";
import { useIntroSettled } from "./useIntroSettled";
import { EmptyState } from "@/components/EmptyState";

/**
 * /work/motion-design — the films (Figma 231:25535), in the same frame as the
 * case studies and the logos, with a rail of years and two films to a row
 * (one on a phone).
 * This page alone lets the service row scroll away rather than pinning it, by
 * request — the films are big enough that a bar over them just gets in the way.
 */
export function MotionBrowser() {
  const [year, setYear] = useState(motionYears[0]);
  const settled = useIntroSettled();

  const visible = useMemo(
    () => motionFilms.filter((film) => year === "all" || film.year === year),
    [year],
  );

  return (
    <WorkShell
      service="Motion design"
      count={visible.length}
      intro={settled}
      pinServices={false}
      rail={<FilterGroup label="year" options={motionYears} value={year} onChange={setYear} />}
    >
      {visible.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-16 md:grid-cols-2">
          {visible.map((film) => (
            <Film key={film.slug} film={film} />
          ))}
        </div>
      )}
    </WorkShell>
  );
}

/**
 * One film: its preview, then its title on the left and its year on the
 * right, 20px under it (231:25654).
 *
 * The preview is the film's first ten seconds, cut and served with the site
 * (LoopVideo): silent, looping, fetched only as it nears the window and
 * playing while it is in it. It used to be Vimeo's background player, which
 * held on the still for a couple of seconds the first time the tab was
 * opened while it fetched its own scripts and settled on a rendition; a
 * plain file starts at once. The link laid over it opens the whole film on
 * Vimeo in a new tab.
 */
function Film({ film }: { film: MotionFilm }) {
  const page = `https://vimeo.com/${film.vimeoId}`;

  return (
    <article className="flex flex-col gap-5">
      <RevealBlock className="relative aspect-video w-full overflow-hidden rounded-[8px] bg-ink">
        <Image
          src={film.poster}
          alt=""
          fill
          priority
          sizes="(min-width: 768px) 50vw, 100vw"
          className="object-cover"
        />
        <LoopVideo
          src={film.preview.src}
          small={film.preview.small}
          className="pointer-events-none absolute inset-0 size-full object-cover"
        />
        <a
          href={page}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Watch ${film.title} on Vimeo`}
          className="absolute inset-0"
        />
      </RevealBlock>

      <p className="flex flex-wrap items-center justify-between gap-x-8 gap-y-1 font-display text-[16px] leading-normal tracking-[0.32px] text-strong sm:text-[18px]">
        <span>{film.title}</span>
        <span className="text-grey">{film.year}</span>
      </p>
    </article>
  );
}
