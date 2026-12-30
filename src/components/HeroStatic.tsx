import Image from "next/image";
import { HERO } from "@/data/site";
import HeroIntro from "./HeroIntro";

/** No-WebGL / reduced-motion hero: the same photo and copy, without the 3D scene. */
export default function HeroStatic() {
  return (
    <section
      id="top"
      className="relative h-svh min-h-[620px] w-full overflow-hidden bg-cream"
      aria-label="Fuji.rentbyAlie — Fujifilm X-M5 and X-T30 II rental kits"
    >
      <Image
        src={HERO.image}
        alt="Sunset on the horizon behind bare trees, shot straight out of camera on the Fujifilm X-M5"
        fill
        priority
        sizes="100vw"
        className="object-cover"
      />
      <div className="absolute inset-0 z-10">
        <HeroIntro />
      </div>
    </section>
  );
}
