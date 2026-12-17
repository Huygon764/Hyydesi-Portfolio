import type { Metadata } from "next";
import { Noto_Serif, Schoolbell } from "next/font/google";
import localFont from "next/font/local";
import { INTRO_SEEN_SCRIPT } from "@/components/introSeen";
import { SiteChrome } from "@/components/SiteChrome";
import { site } from "@/data/site";
import "./globals.css";

const notoSerif = Noto_Serif({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-noto-serif",
  display: "swap",
});

const schoolbell = Schoolbell({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-schoolbell",
  display: "swap",
});

// Dinh Tuong (OFL, github.com/alexduonguiux-hub/DinhTuong-Typeface), a
// variable 400–800 face drawn for Vietnamese. On trial as the site's only
// sans: it fills every slot Unica77 and its Polestar cut held (see the font
// tokens in globals.css), so neither of those is loaded. Its own line is 1.4
// em tall, so it needs none of the line gap Unica77 was given.
const dinhTuong = localFont({
  src: "../fonts/dinh-tuong.woff2",
  weight: "400 800",
  variable: "--font-dinh-tuong",
  display: "swap",
});

/**
 * The live site, and what every relative URL in the metadata is resolved
 * against. A share card's image has to be an absolute URL, and without a base
 * Next falls back to localhost — the card then comes up blank everywhere.
 * `hyydesi.com` redirects here, so this is the canonical one of the two.
 */
const SITE_URL = "https://www.hyydesi.com";

/**
 * `opengraph-image.png` beside this file is the share card (Figma 1024:22286,
 * exported at the 1200x630 the platforms ask for). Next reads the file by its
 * name and writes both the og:image and the twitter:image tags from it, with
 * the alt coming from `opengraph-image.alt.txt`; neither image is declared
 * here. What the twitter block does add is the card type — X draws the image
 * full width only when `summary_large_image` says to.
 */
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Hyydesi Phan — Product Designer",
  description: site.intro,
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Hyydesi Phan",
    title: "Hyydesi Phan — Product Designer",
    description: site.intro,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Hyydesi Phan — Product Designer",
    description: site.intro,
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // The font variables must live on <html>: Tailwind's @theme defines
  // --font-mono / --font-serif on :root, and a var() reference that resolves
  // nowhere turns the whole custom property invalid.
  return (
    <html
      lang="en"
      className={`${notoSerif.variable} ${schoolbell.variable} ${dinhTuong.variable}`}
      // The <head> script may mark <html> before React gets to it.
      suppressHydrationWarning
    >
      <head>
        {/* Settles before the first paint whether this load gets the intro. */}
        <script dangerouslySetInnerHTML={{ __html: INTRO_SEEN_SCRIPT }} />
      </head>
      <body className="bg-canvas font-mono antialiased">
        <SiteChrome />
        <div className="w-full">{children}</div>
      </body>
    </html>
  );
}
