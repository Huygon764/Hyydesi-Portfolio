import Image from "next/image";

const PHAN = "/assets/mark-phan-vertical-dark.svg";

/**
 * One word of the wordmark as drawn (standing, reading bottom to top), filling
 * its box. PHAN comes in two layers: the word without its A, and the A on its
 * own over it, which keeps turning over front to back like a coin
 * (`.mark-spin` in globals.css). Both layers share the word's frame, so the A
 * lands exactly where it is drawn.
 */
export function MarkImage({ src, sizes, priority }: { src: string; sizes: string; priority?: boolean }) {
  if (src !== PHAN) return <Image src={src} alt="" fill sizes={sizes} priority={priority} className="max-w-none" />;
  return (
    <>
      <Image
        src="/assets/mark-phan-vertical-dark-body.svg"
        alt=""
        fill
        sizes={sizes}
        priority={priority}
        className="max-w-none"
      />
      <Image src="/assets/mark-phan-a-dark.svg" alt="" fill sizes={sizes} priority={priority} className="mark-spin max-w-none" />
    </>
  );
}
