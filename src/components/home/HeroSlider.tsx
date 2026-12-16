"use client";

import { useRef, useState } from "react";
import { getImageProps } from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";

export type Slide = {
  title: string;
  text: string;
  cta: { href: string; label: string };
  image: { desktop: string; mobile: string };
};

/**
 * Decorative background (alt=""): a portrait photo below 640px, a landscape one above. Below lg
 * it fills the slide under a surface fade at the top, where the text sits; from lg it takes the
 * right side and fades in from the left, so the products never sit under the text.
 */
function SlideImage({ image, first }: { image: Slide["image"]; first: boolean }) {
  const common = {
    alt: "",
    fill: true,
    loading: first ? "eager" : "lazy",
    fetchPriority: first ? "high" : "auto",
  } as const;
  const { srcSet: mobile } = getImageProps({ ...common, src: image.mobile, sizes: "100vw" }).props;
  const { props } = getImageProps({
    ...common,
    src: image.desktop,
    sizes: "(min-width: 1312px) 768px, (min-width: 1024px) 60vw, 100vw",
  });

  return (
    <div className="absolute inset-0 -z-10 lg:left-[max(40%,600px)] lg:[mask-image:linear-gradient(to_right,transparent,black_30%)]">
      <picture>
        <source media="(max-width: 639px)" srcSet={mobile} sizes="100vw" />
        <img {...props} alt="" className="object-cover" />
      </picture>
      <div className="absolute inset-0 bg-linear-to-b from-surface from-30% to-transparent to-60% lg:hidden" />
    </div>
  );
}

/**
 * Figma hero slider: text slides on the brand surface, arrows and dots. Plain CSS scroll-snap,
 * so touch swipe and keyboard scrolling work without a library; no auto-advance.
 */
export function HeroSlider({ slides }: { slides: Slide[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  const go = (i: number) => {
    const el = track.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Головне"
      className="relative overflow-hidden rounded-xl bg-surface"
    >
      <div
        ref={track}
        onScroll={(e) =>
          setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))
        }
        className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((s, i) => {
          const Heading = i === 0 ? "h1" : "h2"; // one H1 per page
          return (
            <div
              key={s.title}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} з ${slides.length}`}
              className="relative isolate flex min-h-[480px] w-full shrink-0 snap-center flex-col justify-start gap-4 p-4 pb-14 lg:min-h-[400px] lg:justify-center lg:px-[72px]"
            >
              <SlideImage image={s.image} first={i === 0} />
              <Heading className="max-w-[560px] text-[32px] leading-10 font-bold tracking-[-0.3px] lg:text-h1">
                {s.title}
              </Heading>
              <p className="max-w-[520px] text-base text-ink-muted lg:text-lg">{s.text}</p>
              <ButtonLink href={s.cta.href} className="w-full sm:w-fit">
                {s.cta.label}
              </ButtonLink>
            </div>
          );
        })}
      </div>

      {slides.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Попередній слайд"
            disabled={index === 0}
            onClick={() => go(index - 1)}
            className="absolute top-1/2 left-3 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full bg-page shadow-sticky disabled:opacity-40 lg:flex"
          >
            <ChevronLeft className="size-6" aria-hidden />
          </button>
          <button
            type="button"
            aria-label="Наступний слайд"
            disabled={index === slides.length - 1}
            onClick={() => go(index + 1)}
            className="absolute top-1/2 right-3 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full bg-page shadow-sticky disabled:opacity-40 lg:flex"
          >
            <ChevronRight className="size-6" aria-hidden />
          </button>
          <div className="absolute inset-x-0 bottom-4 flex justify-center gap-2">
            {slides.map((s, i) => (
              <button
                key={s.title}
                type="button"
                aria-label={`Слайд ${i + 1}`}
                aria-current={i === index}
                onClick={() => go(i)}
                className={`h-2 w-6 rounded-full ${i === index ? "bg-accent" : "bg-line"}`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
