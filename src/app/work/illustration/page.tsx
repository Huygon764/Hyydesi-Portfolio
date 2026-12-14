import type { Metadata } from "next";
import { IllustrationBrowser } from "@/components/IllustrationBrowser";

export const metadata: Metadata = {
  title: "Illustration — Hyydesi Phan",
};

export default function IllustrationPage() {
  return (
    // 110px is where Figma starts the headline; the nav floats over it.
    <main className="flex min-h-screen flex-col pt-[110px] pb-[96px] max-md:pt-[150px]">
      <IllustrationBrowser />
    </main>
  );
}
