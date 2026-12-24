'use client';

import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { assetUrl } from '@/lib/api';
import type { Institution } from '@/types';

function getWebsiteUrl(website: string): string | null {
  try {
    const url = new URL(website);
    return url.protocol === 'http:' || url.protocol === 'https:'
      ? url.href
      : null;
  } catch {
    return null;
  }
}

export function PartnerCarousel({
  partners,
  lang,
}: {
  partners: Institution[];
  lang: 'en' | 'bn';
}) {
  const [visibleCount, setVisibleCount] = useState(2);
  const [activeIndex, setActiveIndex] = useState(0);
  const maxIndex = Math.max(0, partners.length - 1);
  const slidePartners =
    partners.length > 1
      ? [...partners, ...partners.slice(0, visibleCount)]
      : partners;

  useEffect(() => {
    const tablet = window.matchMedia('(min-width: 640px)');
    const desktop = window.matchMedia('(min-width: 1024px)');
    const updateVisibleCount = () => {
      setVisibleCount(desktop.matches ? 4 : tablet.matches ? 3 : 2);
    };

    updateVisibleCount();
    tablet.addEventListener('change', updateVisibleCount);
    desktop.addEventListener('change', updateVisibleCount);
    return () => {
      tablet.removeEventListener('change', updateVisibleCount);
      desktop.removeEventListener('change', updateVisibleCount);
    };
  }, []);

  useEffect(() => {
    setActiveIndex((index) => Math.min(index, maxIndex));
  }, [maxIndex]);

  useEffect(() => {
    if (
      maxIndex === 0 ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index >= maxIndex ? 0 : index + 1));
    }, 5000);
    return () => window.clearInterval(timer);
  }, [maxIndex]);

  if (!partners.length) return null;

  const bn = lang === 'bn';

  return (
    <section
      aria-label={bn ? 'আমাদের অংশীদার' : 'Our partners'}
      className="bg-[var(--color-mist)] py-10 sm:py-12"
    >
      <div className="container-site">
        <div className="mb-6 text-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--color-primary)]">
              {bn ? 'একসাথে এগিয়ে' : 'Growing together'}
            </p>
            <h2 className="mt-1 text-xl font-bold text-[var(--color-ink)] sm:text-2xl">
              {bn ? 'আমাদের অংশীদার' : 'Our Partners'}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {maxIndex > 0 ? (
            <button
              type="button"
              aria-label={bn ? 'আগের অংশীদার' : 'Previous partners'}
              onClick={() =>
                setActiveIndex((index) => (index <= 0 ? maxIndex : index - 1))
              }
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--color-primary)] bg-white text-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/20 transition-colors hover:bg-[var(--color-primary)] hover:text-white"
            >
              <ChevronLeft size={18} />
            </button>
          ) : null}

          <div className="min-w-0 flex-1 overflow-hidden">
            <div
              className="flex transition-transform duration-500 ease-out motion-reduce:transition-none"
              style={{
                transform: `translateX(-${activeIndex * (100 / visibleCount)}%)`,
              }}
            >
              {slidePartners.map((partner, index) => {
                const href = getWebsiteUrl(partner.website);
                const content = (
                  <div className="flex h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-black/5 bg-white px-3 py-4 text-center shadow-[var(--shadow-card)] transition-shadow hover:shadow-md sm:h-32 sm:gap-3 sm:px-5">
                    {partner.logo ? (
                      <img
                        src={assetUrl(partner.logo)}
                        alt=""
                        className="h-12 max-w-full object-contain sm:h-14"
                      />
                    ) : null}
                    <span className="line-clamp-2 text-xs font-semibold leading-snug text-[var(--color-ink)] sm:text-sm">
                      {partner.name}
                    </span>
                  </div>
                );

                return (
                  <div
                    key={`${partner.id}-${index}`}
                    className="min-w-0 flex-[0_0_50%] px-2 sm:flex-[0_0_33.333%] sm:px-3 lg:flex-[0_0_25%]"
                  >
                    {href ? (
                      <a
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={partner.name}
                      >
                        {content}
                      </a>
                    ) : (
                      content
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {maxIndex > 0 ? (
            <button
              type="button"
              aria-label={bn ? 'পরের অংশীদার' : 'Next partners'}
              onClick={() =>
                setActiveIndex((index) => (index >= maxIndex ? 0 : index + 1))
              }
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--color-primary)] bg-white text-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/20 transition-colors hover:bg-[var(--color-primary)] hover:text-white"
            >
              <ChevronRight size={18} />
            </button>
          ) : null}
        </div>

        {maxIndex > 0 ? (
          <div
            className="mt-5 flex justify-center gap-1.5"
            aria-label={bn ? 'স্লাইড নির্বাচন' : 'Choose slide'}
          >
            {Array.from({ length: maxIndex + 1 }, (_, index) => (
              <button
                key={index}
                type="button"
                aria-label={bn ? `স্লাইড ${index + 1}` : `Slide ${index + 1}`}
                aria-current={index === activeIndex}
                onClick={() => setActiveIndex(index)}
                className={`h-2 rounded-full transition-all ${
                  index === activeIndex
                    ? 'w-6 bg-[var(--color-primary)]'
                    : 'w-2 bg-black/20'
                }`}
              />
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
