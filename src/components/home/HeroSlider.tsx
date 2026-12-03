"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";

export type Slide = { title: string; text: string; cta: { href: string; label: string } };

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
              className="flex min-h-[480px] w-full shrink-0 snap-center flex-col justify-center gap-4 p-4 pb-14 lg:min-h-[400px] lg:px-[72px]"
            >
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
