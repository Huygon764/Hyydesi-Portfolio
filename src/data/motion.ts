/**
 * Figma 231:25535 — /work/motion-design.
 *
 * Two films, each a 16:9 frame with its title and year under it. The frame
 * loops the film's first ten seconds silently in place, cut from the film
 * and served with the site, so it starts as soon as it is in view; a click
 * on it opens the whole film on Vimeo in a new tab.
 */
export type MotionFilm = {
  slug: string;
  /** Set in the display face in square brackets, as the design does. */
  title: string;
  year: string;
  /** Vimeo's numeric id — the link to the whole film is built from it. */
  vimeoId: string;
  /** Vimeo's own thumbnail, 1920 wide, shown until the preview is playing. */
  poster: string;
  /** The film's first ten seconds, silent: 1280 wide, and 960 for phones. */
  preview: { src: string; small: string };
};

export const motionFilms: MotionFilm[] = [
  {
    slug: "newpay",
    title: "[NewPay Design Language]",
    year: "2026",
    vimeoId: "1222122809",
    poster: "/motion/newpay-poster.jpg",
    preview: { src: "/motion/newpay-preview.mp4", small: "/motion/newpay-preview-sm.mp4" },
  },
  {
    slug: "qash",
    title: "[Qash Product Launch Video]",
    year: "2025",
    vimeoId: "1227928757",
    poster: "/motion/qash-poster.jpg",
    preview: { src: "/motion/qash-preview.mp4", small: "/motion/qash-preview-sm.mp4" },
  },
];

/** The rail's one group (231:25543). */
export const motionYears = ["all", "2026", "2025"];
