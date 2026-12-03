"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { assetUrl } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { pickField } from "@/lib/lang";
import type { HomeSlider } from "@/types";

interface SlideItem {
  id: string;
  src: string;
  title: string;
  link?: string | null;
}

const FALLBACK_SLIDES: SlideItem[] = [
  {
    id: "fallback-1",
    src: "/images/gallery/g1.svg",
    title: "Community Relief & Support",
  },
  {
    id: "fallback-2",
    src: "/images/gallery/g2.svg",
    title: "Education & Youth Empowerment",
  },
  {
    id: "fallback-3",
    src: "/images/gallery/g3.svg",
    title: "Healthcare & Humanitarian Aid",
  },
  {
    id: "fallback-4",
    src: "/images/gallery/g4.svg",
    title: "Sustainable Livelihood Programs",
  },
];

function getVisibleCount(): number {
  if (typeof window === "undefined") return 3;
  if (window.innerWidth >= 1024) return 3; // laptop / desktop
  if (window.innerWidth >= 640) return 2; // tablet
  return 1; // mobile
}

export function ImageSlider({ sliders }: { sliders?: HomeSlider[] }) {
  const { lang } = useI18n();
  const slides: SlideItem[] =
    sliders && sliders.length > 0
      ? sliders.map((item) => ({
          id: item.id,
          src: assetUrl(item.image),
          title: pickField(lang, item.titleEn, item.titleBn),
          link: item.link,
        }))
      : FALLBACK_SLIDES;

  const [activeIndex, setActiveIndex] = useState(0);
  const [visibleCount, setVisibleCount] = useState(3);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    const update = () => setVisibleCount(getVisibleCount());
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const count = slides.length;
  const effectiveVisible = Math.min(visibleCount, Math.max(1, count));
  const maxIndex = Math.max(0, count - effectiveVisible);
  const safeIndex = Math.min(activeIndex, maxIndex);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => {
      const current = Math.min(prev, maxIndex);
      return current <= 0 ? maxIndex : current - 1;
    });
  }, [maxIndex]);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => {
      const current = Math.min(prev, maxIndex);
      return current >= maxIndex ? 0 : current + 1;
    });
  }, [maxIndex]);

  useEffect(() => {
    if (maxIndex <= 0 || isPaused) return;
    const timer = window.setInterval(goNext, 5000);
    return () => window.clearInterval(timer);
  }, [maxIndex, isPaused, goNext]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = touchStartX.current - endX;
    if (Math.abs(delta) > 40) {
      if (delta > 0) goNext();
      else goPrev();
    }
    touchStartX.current = null;
  };

  if (count === 0) return null;

  return (
    <section
      aria-label={lang === "bn" ? "কার্যক্রমের ছবিসমূহ" : "Featured Highlights"}
      className="bg-white pt-8 pb-2 sm:pt-10 sm:pb-4"
    >
      <div className="container-site">
        <div
          className="relative"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onFocus={() => setIsPaused(true)}
          onBlur={() => setIsPaused(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div className="overflow-hidden">
            <div
              className="-mx-2 flex transition-transform duration-500 ease-out"
              style={{
                transform: `translateX(-${safeIndex * (100 / effectiveVisible)}%)`,
              }}
            >
              {slides.map((slide) => {
                const card = (
                  <div className="group relative aspect-[16/10] overflow-hidden rounded-xl bg-[var(--color-mist)] shadow-sm">
                    <img
                      src={slide.src}
                      alt={slide.title || "Volunteer Bangladesh Trust"}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                    {slide.title ? (
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-4 pt-10 pb-3.5">
                        <p className="line-clamp-2 text-sm font-semibold text-white drop-shadow sm:text-base">
                          {slide.title}
                        </p>
                      </div>
                    ) : null}
                  </div>
                );
                return (
                  <div
                    key={slide.id}
                    className="w-full shrink-0 px-2 sm:w-1/2 lg:w-1/3"
                  >
                    {slide.link ? (
                      <Link href={slide.link} className="block">
                        {card}
                      </Link>
                    ) : (
                      card
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {maxIndex > 0 && (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label={lang === "bn" ? "পূর্ববর্তী ছবি" : "Previous slide"}
                className="absolute top-1/2 left-2 z-10 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white shadow backdrop-blur-sm transition hover:bg-black/75 focus-visible:outline-2 focus-visible:outline-white sm:left-3 sm:h-10 sm:w-10"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label={lang === "bn" ? "পরবর্তী ছবি" : "Next slide"}
                className="absolute top-1/2 right-2 z-10 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white shadow backdrop-blur-sm transition hover:bg-black/75 focus-visible:outline-2 focus-visible:outline-white sm:right-3 sm:h-10 sm:w-10"
              >
                <ChevronRight className="h-5 w-5" />
              </button>

              <div className="mt-4 flex items-center justify-center gap-1.5 sm:gap-2">
                {Array.from({ length: maxIndex + 1 }).map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`Go to slide ${idx + 1}`}
                    aria-current={idx === safeIndex ? "true" : undefined}
                    className={`h-2 cursor-pointer rounded-full transition-all sm:h-2.5 ${
                      idx === safeIndex
                        ? "w-6 bg-[var(--color-primary)] sm:w-7"
                        : "w-2 bg-black/20 hover:bg-black/40 sm:w-2.5"
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
