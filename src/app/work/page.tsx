import type { Metadata } from "next";
import { WorkBrowser } from "@/components/WorkBrowser";

export const metadata: Metadata = {
  title: "All Projects — Hyydesi Phan",
};

export default function WorkPage() {
  return (
    // 110px is where Figma starts the headline; the nav floats over it.
    <main className="flex min-h-screen flex-col pt-[110px] pb-[96px] max-md:pt-[150px]">
      <WorkBrowser />
    </main>
  );
}
