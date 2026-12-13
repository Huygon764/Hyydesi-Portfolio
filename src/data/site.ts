import type { Mark } from "@/components/ScrollRevealText";

export const site = {
  name: "Hyydesi Phan",
  email: "hyydesiphan@gmail.com",
  /** Where "Book a call" goes: a 30-minute slot on Calendly. */
  booking: "https://calendly.com/hyydesiphan/30min",
  /** The resume as a PDF, opened in a new tab from /info. */
  resume: "/resume/Hyydesi-Phan-Resume.pdf",
  /** Shown as "Working Globally — <city> <local time>" in the nav and menu. */
  city: "HCMC",
  timeZone: "Asia/Ho_Chi_Minh",
  intro:
    "Hi there, I’m Hyydesi, a product designer with a passion for combining technology and art , like a bridge, I bring the softness of aesthetics into the tech world, and make technology more friendly and accessible to people.",
  introShort:
    "Hi there, I’m Hyydesi, a product designer with a passion for combining technology and art , like a bridge",
};

export type Social = {
  label: string;
  href: string;
  /** Full 56×56 artwork exported from Figma (card + glyph baked in). */
  card?: string;
  /** Bare glyph that sits inside a white rounded card. */
  glyph?: string;
  glyphWidth?: number;
  glyphHeight?: number;
};

/** The profiles, kept in one place so every list on the site points the same way. */
const links = {
  behance: "https://www.behance.net/hyythe27",
  x: "https://x.com/Dehayshj",
  linkedin: "https://www.linkedin.com/in/hyythe/",
  telegram: "https://t.me/hyydesi",
  instagram: "https://www.instagram.com/hyydesiphan/",
};

export const socials: Social[] = [
  {
    label: "Behance",
    href: links.behance,
    glyph: "/assets/icon-behance.svg",
    glyphWidth: 28.531,
    glyphHeight: 18.771,
  },
  { label: "Telegram", href: links.telegram, card: "/assets/icon-telegram-card.svg" },
  {
    label: "LinkedIn",
    href: links.linkedin,
    glyph: "/assets/icon-linkedin.svg",
    glyphWidth: 29,
    glyphHeight: 28,
  },
  { label: "X", href: links.x, card: "/assets/icon-x-card.svg" },
];

/**
 * The menu's row (Figma 538:28004): white on the dark panel, each in a faint
 * rounded tile — three exported with the tile, two as the bare glyph.
 */
export const menuSocials: Social[] = [
  {
    label: "Behance",
    href: links.behance,
    glyph: "/assets/menu-behance.svg",
    glyphWidth: 23.657,
    glyphHeight: 15.573,
  },
  { label: "Instagram", href: links.instagram, card: "/assets/menu-instagram.svg" },
  { label: "Telegram", href: links.telegram, card: "/assets/menu-telegram.svg" },
  {
    label: "LinkedIn",
    href: links.linkedin,
    glyph: "/assets/menu-linkedin.svg",
    glyphWidth: 19.238,
    glyphHeight: 18.576,
  },
  { label: "X", href: links.x, card: "/assets/menu-x.svg" },
];

/**
 * The wheel menu's row (Figma 830:32047): each on a #353535 tile, three
 * exported with the tile, two as the bare glyph.
 */
export const wheelMenuSocials: Social[] = [
  { label: "Behance", href: links.behance, glyph: "/assets/menu/behance.svg", glyphWidth: 23.657, glyphHeight: 15.573 },
  { label: "Instagram", href: links.instagram, card: "/assets/menu/instagram.svg" },
  { label: "Telegram", href: links.telegram, card: "/assets/menu/telegram.svg" },
  { label: "LinkedIn", href: links.linkedin, glyph: "/assets/menu/linkedin.svg", glyphWidth: 19.238, glyphHeight: 18.576 },
  { label: "X", href: links.x, card: "/assets/menu/x.svg" },
];

/** The menu's greeting (Figma 538:28102), beside the portrait. */
export const menuGreeting = { hello: "Xin chào", lead: "I’m ", name: "Hyy", rest: ", Let’s create a remarkable journey" };

export type NavLink = {
  label: string;
  href: string;
  /**
   * `false` for a destination the design lists but the site doesn't
   * have yet — it renders in the same style but doesn't navigate. Flip to
   * `true` once /blog exists.
   */
  ready: boolean;
};

/** The links in the nav (Figma 150:10275), beside the square that opens the menu. */
export const compactNavLinks: NavLink[] = [
  { label: "work", href: "/work", ready: true },
  { label: "universe", href: "/universe", ready: true },
  { label: "info", href: "/info", ready: true },
];

/**
 * The menu's destinations (Figma 538:28097), with Home added at the head by
 * request; contact is its buttons now.
 */
export const menuLinks: NavLink[] = [
  { label: "home", href: "/", ready: true },
  { label: "work", href: "/work", ready: true },
  { label: "about hyy", href: "/info", ready: true },
  { label: "universe", href: "/universe", ready: true },
  { label: "blog", href: "/blog", ready: false },
];

/** Every destination, for the page hand-over's labels (PageTransition). */
export const navLinks: NavLink[] = [
  { label: "work", href: "/work", ready: true },
  { label: "about hyy", href: "/info", ready: true },
  { label: "universe", href: "/universe", ready: true },
  { label: "contact", href: "/#contact", ready: true },
  // Last while it's still to come.
  { label: "blog", href: "/blog", ready: false },
];

/**
 * The screensaver (IdleScreen): the words it drifts between and the colours
 * it cuts through on each bounce — the palette sampled off the reference
 * recording. Add words freely; a phrase over eight characters is set smaller.
 */
export const idleWords = ["Hyydesi", "Phan", "Product Designer", "Visual Narrator"];
export const idleColors = ["#8fd6f2", "#8f8cf2", "#e08ae8", "#f2908e", "#f2dc9a", "#a8ee7a"];

/** The role line in the nav (Figma 150:10265). */
export const navRole = "Product Designer, Brand Designer";

/** The loading screen's role, beside the name (Figma 328:16319). */
export const loadingRole = "Visual Narrator";

/**
 * The words down both edges of the loading screen (Figma 328:16276), the same
 * list either side.
 */
export const loadingWords = [
  "soul",
  "pixels",
  "unreal",
  "craft",
  "flow",
  "human",
  "technology",
  "narrator",
  "worlds",
  "identity",
  "work",
  "approachable",
  "motion",
  "systems",
  "curious",
  "machine",
  "translate",
  "playful",
  "brand",
  "ship",
];

/**
 * Home (Figma 283:29567, the bio and its buttons from 283:29647). The copy is
 * read straight off the frame.
 */
export const home = {
  bio: "Telling stories with visuals. Mixing art and technology to build brands, shape interfaces and make machines feel a little more human.",
  founded: "ninefive seven",
  services: [
    "product design",
    "logo & branding",
    "Websites & Landing Page",
    "motion design",
    "game design",
    "no-code development",
  ],
  tools: ["figma", "after effect", "framer", "claude code"],
  /** The "Media" list down the left; booking is on Book a call. */
  media: [
    { label: "X", href: links.x },
    { label: "behance", href: links.behance },
    { label: "instagram", href: links.instagram },
    { label: "telegram", href: links.telegram },
    { label: "linkedin", href: links.linkedin },
  ],
  /** The row of figures under the bio (Figma 597:27338). */
  stats: [
    { figure: "60+", caption: "Products shipped across Web3 & fintech" },
    { figure: "$1M+", caption: "Raised by products Hyy designed" },
    { figure: "5", caption: "Products led from zero to launch" },
  ],
  /**
   * Down the right (Figma 599:27349). A project with a page of its own links
   * to it; Laciana hasn't one yet.
   */
  featured: [
    { label: "Surfcash", href: "/work/surfcash" },
    { label: "newpay", href: "/work/newpay-finance" },
    { label: "qash", href: "/work/qash" },
    { label: "klever", href: "/work/klever" },
    { label: "echo verse", href: "/work/echo-verse" },
    { label: "laciana" },
  ] as { label: string; href?: string }[],
  currently: ["freelance", "remote worldwide", "open for projects"],
};

/**
 * Home's About act (Figma 793:22982): the line, its two dot marks lit once it
 * is in, and the body under the window of work, its two figures in black.
 */
export const aboutIntro = {
  heading: "Hyydesi Phan is a product designer who gives tech a soul.",
  body: "Art is what makes tech feel friendly. That's the whole idea. 4+ years of putting it into Web3 and digital finance, across 60+ projects, from the first sketch to the final deploy. Along the way, the products have raised $1M+ and found users in 7 countries.",
  marks: [
    "Art is what makes tech feel friendly.",
    "4+ years",
    "Web3 and digital finance",
    "60+ projects",
    "$1M+",
    "7 countries",
  ],
};

/**
 * /info's About (Figma 809:30246): the line it opens on, read word by word
 * as it climbs, and the panel on the right — what he works in, two to a row,
 * and how strong each capability is, as a share of its bar (Figma's fills on
 * a 328 track).
 */
export const infoAbout = {
  /**
   * The intro in /info's hero, grey with its `introMark` in ink. Its closing
   * "makes tech feel friendly." is held together with no-break spaces, so it
   * always lands on one line.
   */
  intro:
    "Product & brand designer with 4+ years in Web3 and digital finance. 60+ projects shipped, with products that have raised $1M+ and reached users in 7 countries. One belief runs through all of it: art is what makes tech feel friendly.",
  introMark: "4+ years",
  /** The About's copy (809:30315), a paragraph each, read word by word. */
  story: [
    "Hyy mainly designs products in fintech and Web3. Beyond that, he also works across brand identity, web design, motion, basic 3D and digital illustration, and likes to stay with an idea the whole way through, from the first rough sketch to the finished product. The work doesn't stop at the design file either. With Framer and AI, he turns those designs into real, live websites, so what gets imagined is exactly\u00a0what\u00a0gets\u00a0shipped.",
    "Along the way, he founded 957, a design studio started with close friends to help startups around the world with design and development. The thinking behind it is simple and hasn't changed since day one: technology should feel easy and friendly, and a little art is often what makes it feel human.",
  ],
  /** Each led by a dot mark: a dollar, Home's figure and code, and a red 9. */
  storyMarks: [
    { text: "fintech", dot: "dollar" },
    { text: "brand identity", dot: "figure" },
    { text: "Framer", dot: "code" },
    { text: "957", dot: "nine" },
  ] satisfies Mark[] as Mark[],
  expertise: [
    ["Product Design", "Logo Design", "Motion Design"],
    ["Visual Identity", "Graphic Design"],
  ],
  capabilities: [
    { label: "Mobile App Design", level: 138 / 328 },
    { label: "Web App Design", level: 138 / 328 },
    { label: "Storytelling", level: 225 / 328 },
    { label: "Design system", level: 201 / 328 },
    { label: "Animation", level: 154 / 328 },
    { label: "Website Design", level: 221 / 328 },
    { label: "Vibecode", level: 201 / 328 },
  ],
};

/** Figma 273:29055 — the centre column of the About stage, one entry a paragraph. */
export const about = [
  "Hyydesi Phan is a Product Designer with 4 years of experience, specializing in Web3 and digital finance products. Beyond his core role, he works across Visual Identity, Social Media Design, Web Design, Motion Design, Basic 3D, Digital Illustration. He doesn't just design. He also builds real websites, using no-code tools like Framer or Claude Code to turn his designs into live sites. Starting with consulting and strategy, he carries ideas from first sketch to finished product. He has worked on more than 60 projects, big and small, from Web3 products on Solana, Ethereum, BRC-20, Arbitrum, and Starknet to brands and businesses outside of blockchain.",
  "He is the founder of 957, a design studio he started with close friends to help startups around the world with design and development. Hyydesi loves bringing technology and art together. He believes technology should feel easy and friendly, so he uses art to make it feel more human.",
];

/**
 * /info's profile down the left (Figma 610:35480): the name with its badge,
 * the handle under it, then a line each for the role, the place and X, each
 * with its icon.
 */
export const aboutProfile = {
  name: "Phan Huy Thế",
  handle: "@hyydesiphan",
  facts: [
    { icon: "/assets/icon-briefcase.svg", label: "Product Designer" },
    { icon: "/assets/icon-pin.svg", label: "Vietnam" },
    { icon: "/assets/icon-x-grey.svg", label: "@Dehayshj", href: links.x },
  ],
};

/**
 * The phrases in the About copy picked out as they ink in (ScrollRevealText's
 * `marks`), each at its first appearance in its paragraph: a highlighter swept
 * behind them — the studio's name in red — the two build tools led by
 * their voxel marks from /info, and the disciplines by little pictures.
 */
/**
 * /info's About card (Figma 610:35510): its heading, and the copy — Home's
 * (`about`), word for word, so the two never drift apart.
 */
export const aboutCard = {
  heading: "A little bit about HYY",
  copy: about,
};

export const aboutMarks: Mark[] = [
  "4 years",
  "Web3",
  "60 projects",
  { text: "957", tone: "red" },
  { text: "Framer", tool: "framer" },
  { text: "Claude Code", tool: "claude-code" },
  // The disciplines, each led by its picture (Figma 289:30280).
  { text: "Visual Identity", icon: "/assets/services/icons/eye.webp" },
  { text: "Social Media Design", icon: "/assets/services/icons/social-like.webp" },
  { text: "Web Design", icon: "/assets/services/icons/web.webp" },
  { text: "Motion Design", icon: "/assets/services/icons/ae.webp" },
  { text: "Basic 3D", icon: "/assets/services/icons/3d.webp" },
  { text: "Digital Illustration", icon: "/assets/services/icons/palette.webp" },
];

/**
 * The /info page (Figma 319:12050): the index of its sections. The ones not
 * written yet are listed but not reachable — flip `ready` as each one lands.
 */
export const info = {
  sections: [
    { id: "about", label: "about hyy", ready: true },
    { id: "experiences", label: "experiences", ready: true },
    { id: "skills", label: "skills", ready: true },
    { id: "tools", label: "tools use", ready: true },
    { id: "offline", label: "when not in figma", ready: false },
  ],
};

/**
 * /info's last section, When not in Figma (Figma 896:44542): a hobby a disc
 * (Figma 930:22241's captioned discs, polished into CDs), its name under it
 * and a few lines about it beside it (Figma 930:22241's copy).
 */
export const offline = {
  intro: {
    heading: "Hyydesi’s B-side",
    body: "The flip side of the work. Where most of the ideas quietly come from.",
  },
  // In Figma's order on the board, left to right and top to bottom.
  hobbies: [
    {
      name: "photography",
      line: "He loves taking photos of everything he sees and recording all the important moments in his life. Sometimes he looks back at them and smile at those moments",
    },
    {
      name: "music",
      line: "He doesn’t stick to one genre. His playlists jump between cultures and artists from all over the world, playing through working, cooking, long walks, gym sessions or even taking a shower. For him, music works like a mental pill that helps him create more ideas and lifts his mood after a stressful day.",
    },
    {
      name: "reading",
      line: "Unlike his music taste, his book list is surprisingly focused: finance, psychology, art, design and technology, nothing else. He seems to be genuinely interested in these topics.",
    },
    {
      name: "drawing",
      line: "As a kid, he drew everything in his world. Then he got into architecture school, and drawing slowly turned from a passion into just another subject. Once he started working, he no longer had time for it and rarely drew after that. But whenever he has free time or feels stressed, drawing helps him feel free again.",
    },
    {
      name: "sports",
      line: "He loves playing football the most. In secondary school, he played every week with his friends. But as they grew up and went their separate ways, they stopped meeting up to play. Since then, he mostly watches football matches and plays badminton with colleagues after work. He also tries other sports like swimming, volleyball, hiking and biking but he’s not very good at them haha",
    },
    {
      name: "gym",
      line: "He cares a lot about his health, so he spends much of his free time at the gym and pays close attention to the food he eats. For him, lifting is about more than good looking. Every rep builds a stronger mind too, helping him get through challenges at work and his life.",
    },
    {
      name: "guitar",
      line: "Hyy isn't a skilled guitar player. He can only play simple chords and songs. Back in high school, he often practiced and played in his free time. Whenever he plays, he feels peaceful and free.",
    },
    {
      name: "traveling",
      line: "As true Aquarius, Hyy can’t sit still for a long. On every journey, he gets to discover new places and meet strangers who give him new stories, new experiences and lessons that help him grow",
    },
    {
      name: "friends",
      line: "No story of his would be complete without his friends. Together, they've created unforgettable memories of youth, and Hyy truly appreciates and feels grateful for these friendships.",
    },
    {
      name: "journaling",
      line: "Even though there are plenty of devices and apps for taking notes nowadays, he still uses notebooks. This habit has stayed with him from high school until now. He draws mind maps, makes plans, takes notes and, on bad days, write down every feeling in his head. It helps him see everything in front of him, which makes problem easier to solve.",
    },
  ].map((h) => ({ ...h, disc: `/assets/offline/${h.name}.webp` })),
};

/** /info's third section (Figma 319:12230): a line on what Hyydesi does, and the skills under three heads. */
export const skills = {
  intro:
    "Product thinking, brand craft in motion and graphics, plus the people skills to bring everyone along. Hyydesi does all three.",
  groups: [
    {
      title: "Product & UX",
      items: [
        "User Research & Analysis",
        "User Flows & Journey Mapping",
        "Information Architecture",
        "Wireframing & Prototyping",
        "Design Systems",
        "Responsive Web & Mobile UI",
      ],
    },
    {
      title: "Brand & Visual",
      items: [
        "Brand Identity & Logo",
        "Art Direction",
        "Social & Marketing Assets",
        "Pitch Decks",
        "Motion Design & Video Editing",
        "3D & Interactive (Spline, Rive)",
      ],
    },
    {
      title: "Build & Lead",
      items: [
        "AI-Assisted Prototyping (Claude Code)",
        "Deployment (Vercel, Framer, Figma Sites)",
        "Developer Handoff & QA",
        "Team Leadership & Mentorship",
        "Stakeholder Presentations",
      ],
    },
  ],
};

export type Tool = {
  name: string;
  /** The voxel mark in /assets/tools, `<slug>.webp`. */
  slug: string;
  level: "Advanced" | "Intermediate" | "Basic";
  use: "daily" | "regularly" | "occasionally";
};

/** /info's fourth section (Figma 319:12273): a line, and the tools, each behind a cover until tapped. */
export const tools: { intro: string; items: Tool[] } = {
  intro:
    "These are the weapons Hyydesi relies on to turn ideas into real things. Tap any one to take a closer look.",
  items: [
    { name: "Figma", slug: "figma", level: "Advanced", use: "daily" },
    { name: "Claude Code", slug: "claude-code", level: "Intermediate", use: "daily" },
    { name: "Adobe After Effects", slug: "after-effects", level: "Intermediate", use: "regularly" },
    { name: "Jitter", slug: "jitter", level: "Intermediate", use: "regularly" },
    { name: "Notion", slug: "notion", level: "Intermediate", use: "daily" },
    { name: "Linear", slug: "linear", level: "Intermediate", use: "daily" },
    { name: "Framer", slug: "framer", level: "Basic", use: "regularly" },
    { name: "Adobe Photoshop", slug: "photoshop", level: "Intermediate", use: "occasionally" },
    { name: "Adobe Premiere Pro", slug: "premiere-pro", level: "Basic", use: "occasionally" },
    { name: "Adobe Illustrator", slug: "illustrator", level: "Intermediate", use: "occasionally" },
    { name: "Spline 3D", slug: "spline", level: "Basic", use: "occasionally" },
    { name: "Rive", slug: "rive", level: "Basic", use: "occasionally" },
  ],
};

export type Experience = {
  company: string;
  role: string;
  dates: string;
  place: string;
  /** Freelance and contract work, which the resume groups on its own. */
  freelance?: boolean;
  points: string[];
  /**
   * The picture that stands in the middle while the row passes it: the
   * company's logo, from Figma's 500-square plates (328:16408 and on).
   */
  image: string;
};

/** Home's services, after About (Figma 371:79756): the heading row over a card a discipline. */
export const servicesIntro = {
  heading: "Tech, with a little soul",
  body: "From the first sketch to the final deploy, every detail is crafted to feel warm, clear and a little delightful.",
};

export type Service = {
  title: string;
  items: string[];
  /** A looping clip for the card; without one the card is left white. */
  video?: string;
  /** The same clip cut small for phones (960 wide). */
  videoSmall?: string;
  /** A still of the clip, shown from the first paint until it plays. */
  poster?: string;
  /**
   * Bars the recording carries of its own (a letterbox, with a light
   * hairline at its edge), as shares of its height, top and bottom: the clip
   * is zoomed into its box far enough to cut them off (see `cropStyle`).
   */
  crop?: { top: number; bottom: number };
};

/**
 * The transform that cuts a clip's own bars off: scaled up until what is
 * between them fills the box, and moved so it sits centred.
 */
export function cropStyle(crop?: { top: number; bottom: number }) {
  if (!crop) return undefined;
  const scale = 1 / (1 - crop.top - crop.bottom);
  const shift = ((crop.bottom - crop.top) / 2) * 100;
  return { transform: `scale(${scale.toFixed(4)}) translateY(${shift.toFixed(2)}%)` };
}

/** A card without a clip is left white. */
export const services: Service[] = [
  {
    title: "Product Design",
    items: ["Design System", "Web App", "Mobile App", "Prototyping by Claude Code"],
    video: "/assets/services/product-design.mp4",
    videoSmall: "/assets/services/product-design-sm.mp4",
    poster: "/assets/services/product-design-poster.webp",
  },
  {
    title: "Logo & Branding",
    items: ["Logo Design", "Visual Identity", "Brand Guidelines", "Social Media Kit"],
    video: "/assets/services/logo-branding.mp4",
    videoSmall: "/assets/services/logo-branding-sm.mp4",
    poster: "/assets/services/logo-branding-poster.webp",
  },
  {
    title: "Websites & Landingpage",
    items: ["Landingpage", "Company Website", "Responsive Design", "Deploy with Framer or Claude"],
    video: "/assets/services/websites-landingpage.mp4",
    videoSmall: "/assets/services/websites-landingpage-sm.mp4",
    poster: "/assets/services/websites-landingpage-poster.webp",
  },
  {
    title: "Motion Design",
    items: ["UI Animation", "Product Launch Video", "Logo Animation", "Social Motion Content"],
    video: "/assets/services/motion-design.mp4",
    videoSmall: "/assets/services/motion-design-sm.mp4",
    poster: "/assets/services/motion-design-poster.webp",
  },
  {
    title: "Game Design",
    items: ["Game UI / HUD", "Character & Asset Design", "Gameplay Flow", "Web3 Game Interface"],
    video: "/assets/services/game-design.mp4",
    videoSmall: "/assets/services/game-design-sm.mp4",
    poster: "/assets/services/game-design-poster.webp",
    // The recording is letterboxed: a black bar with a light hairline along
    // the top (33 of its 900 rows), and one along the foot that is 33 rows
    // deep for most of it and 80 for a few seconds. Cut past the deepest.
    crop: { top: 0.042, bottom: 0.093 },
  },
  {
    title: "No-Code Development",
    items: ["Framer", "Figma Site", "CMS Setup", "Deploy by Claude Code"],
    video: "/assets/services/no-code-development.mp4",
    videoSmall: "/assets/services/no-code-development-sm.mp4",
    poster: "/assets/services/no-code-development-poster.webp",
  },
];

/** Home's Experiences heading, down the left of the cards (Figma 330:16599). */
export const experiencesIntro = {
  heading: "The people met along the way made all the difference.",
  body: "Every chapter here came with people who taught more than any job description ever could. Patient leads, brilliant teammates and a few friends who stayed long after the projects ended.",
};

/** /info's second section, read off the resume (10/2026), oldest first by start date. */
export const experiences: Experience[] = [
  {
    company: "LACIANA",
    image: "/assets/experiences/laciana.png",
    role: "Graphic Designer",
    dates: "Jul 2022 – May 2023",
    place: "HCMC, Vietnam (On-site)",
    points: [
      "Collaborated with sales, marketing, and manager to shape the “Thu Cũ Đổi Mới” campaign visuals—contributed to concepting, photoshoots, banners, minigames, and social assets; helped increase sales by 25% and attract brand partnerships.",
      "Designed physical brand assets (VIP/staff cards, tags, gift boxes), earning praise from CEO and partners.",
      "Partnered with manager on collection visuals, budgeting shoots, and retouching to maintain consistent image quality.",
      "Co-established product visual identity on e-commerce and Instagram during early brand development.",
      "Created basic animations and product intro videos using After Effects and Premiere for social media and games.",
    ],
  },
  {
    company: "Esol Labs",
    image: "/assets/experiences/esollabs.png",
    role: "Product Designer",
    dates: "Aug 2023 – Oct 2024",
    place: "HCMC, Vietnam (On-site)",
    points: [
      "Led UI design for an NFT marketplace that generated $40K in revenue, working with the CTO, PM, FE, BE, and QA teams.",
      "One of two designers chosen to redesign the company website under a tight deadline; the relaunch coincided with a 50% revenue increase in 2024.",
      "Designed CRM and Virtual Account Management (VAM) apps for banking clients, supporting partnerships with two mid-to-large Vietnamese banks.",
      "Handpicked by the CTO for the SWAT team, contributing to $20K in high-security project revenue (Q3 2023).",
      "Designed Voice To Pay, 3rd place at Aptos x AngelHack “Move on Hackathon” (DeFi & Payment track).",
      "Contributed to 15+ Web3 products (NFTs, dApps, launchpads, wallets) driving $300K+ in revenue (2023–2024); mentored interns and ran internal design sessions.",
    ],
  },
  {
    company: "Solfeggio",
    image: "/assets/experiences/solfeggio.png",
    role: "Freelance Designer",
    dates: "Oct 2023 – Dec 2023",
    place: "Vietnam (Remote)",
    freelance: true,
    points: ["Built a premium brand identity system and key assets (logo, cards, tags, bags)."],
  },
  {
    company: "Superteam Vietnam",
    image: "/assets/experiences/superteam-vn.png",
    role: "Design Direction & Product Designer, GAIAN",
    dates: "Feb 2025 – Jun 2025",
    place: "HCMC, Vietnam (Remote)",
    freelance: true,
    points: [
      "Lead Designer (team of 4) for GAIAN, a Solana app for scan-to-pay in VND using USDC, plus stablecoin savings.",
      "Worked closely with PM, developers, and marketing; GAIAN won 5 blockchain awards and gained traction with international users and partners.",
    ],
  },
  {
    company: "NewPay Finance",
    image: "/assets/experiences/newpay.png",
    role: "Lead Designer (Branding, Web Design & Product)",
    dates: "May 2025 – Aug 2025",
    place: "Malaysia (Remote)",
    freelance: true,
    points: [
      "Art-directed the NewPay brand: logo, identity, brand strategy, social posts, Visa cards (Apple Pay & physical), website, and mobile app.",
      "Led a 4-person design team; researched UX flows, built the design system, and worked directly with developers, QA, and PM.",
      "Designed a 700+ screen mobile app with light/dark modes and multi-language localization.",
      "Designed print-ready card layouts for NewPay and partner brands; created 3D cards and web animations in Spline.",
    ],
  },
  {
    company: "Quantum3labs",
    image: "/assets/experiences/quantum3labs.png",
    role: "Product & Brand Designer",
    dates: "Jul 2025 – Jul 2026",
    place: "Singapore (Hybrid)",
    points: [
      "Led UI/UX and brand design for Qash, a B2B crypto payroll app; a top-10 grantee on Miden (incubated by Polygon Labs), receiving $300K in funding.",
      "Designed Qash's logo, brand identity, and a scalable design system; optimized UI flows and interactions with PM and developers.",
      "Produced Qash's intro motion video (After Effects, Premiere Pro), X social posts, and investor pitch decks.",
      "Led product design for PolyPay, a privacy-focused crypto payroll platform in the Horizen ecosystem.",
      "Designed and shipped landing pages for Scaffold Stylus and Scaffold Stark (Arbitrum) with Figma Sites.",
    ],
  },
  {
    company: "Superteam UAE",
    image: "/assets/experiences/superteam-uae.png",
    role: "Design Direction & Product Designer, SurfCash",
    dates: "Sep 2024 – Oct 2026",
    place: "Dubai, UAE (Remote)",
    freelance: true,
    points: [
      "Art-directed SurfCash from early stage: logo, brand identity, design system, UX flows, app UI, and website, working with the founder, PMs, developers, and marketing.",
      "SurfCash raised $750K on star.fun, launched on the App Store, and is live in 7 countries with plans to scale to 12. Followed and supported by Solana on X, listed as a Circle partner, and praised by users for its app UX.",
      "Also designed branding, social posts, and dApp UI for Aurum, a lending protocol on MetaDAO where users borrow SOL at 0% interest while collateral yield repays the debt.",
    ],
  },
];

/** Figma 150:10530 — the footer the navy window opens onto. */
export const footer = {
  heading: "Let’s create a remarkable journey",
  contacts: [
    { label: "Email", value: site.email, href: `mailto:${site.email}` },
    { label: "X", value: "Hyydesi Phan (@Dehayshj)", href: links.x },
    { label: "Telegram", value: "@hyydesi", href: links.telegram },
  ],
  /** Alt text for the hand-drawn lettering across the bottom. */
  lettering: "Hyydesi Phan",
  credit: ["Made by", "ninefive seven"],
  socials: [
    { label: "Instagram", href: links.instagram },
    { label: "Behance", href: links.behance },
    { label: "Linkedin", href: links.linkedin },
  ],
};
