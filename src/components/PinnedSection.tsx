"use client";

import { type ComponentProps, useLayoutEffect, useRef } from "react";

/**
 * A section that, once read to its end, stays where it is while what follows
 * rides up over it. It sticks by its foot: taller than the window, it scrolls
 * on until its bottom meets the window's, so none of it is passed unseen;
 * shorter, it simply holds at the top. What follows must be positioned (and
 * painted) to cover it.
 */
export function PinnedSection({ style, ...props }: ComponentProps<"section">) {
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const place = () => {
      el.style.top = `${Math.min(0, window.innerHeight - el.offsetHeight)}px`;
    };
    place();
    const sized = new ResizeObserver(place);
    sized.observe(el);
    window.addEventListener("resize", place);
    return () => {
      sized.disconnect();
      window.removeEventListener("resize", place);
    };
  }, []);

  return <section ref={ref} style={{ position: "sticky", top: 0, ...style }} {...props} />;
}
