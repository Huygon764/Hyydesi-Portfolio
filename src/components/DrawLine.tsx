"use client";

import { useInView } from "./useInView";

/**
 * A hairline that draws itself in from the left the first time it comes into
 * view (the rule under a project's overview).
 */
export function DrawLine({ className = "" }: { className?: string }) {
  const [ref, inView] = useInView<HTMLDivElement>("0px 0px -8% 0px");
  return (
    <div
      ref={ref}
      aria-hidden
      className={`h-px origin-left bg-black/25 transition-transform duration-[1400ms] ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none ${
        inView ? "scale-x-100" : "scale-x-0"
      } ${className}`}
    />
  );
}
