import { Button } from '@/components/ui/button';
import { assetUrl } from '@/lib/api';
import { getCmsStyles } from '@/lib/cms-style';
import { pickField } from '@/lib/lang';
import { getServerLang } from '@/lib/server-lang';
import type { Hero } from '@/types';

export async function HomeHero({ hero }: { hero: Hero | null }) {
  const lang = await getServerLang();
  if (!hero) return null;

  const { containerStyle, titleStyle, bodyStyle, primaryBtnStyle, secondaryBtnStyle } = getCmsStyles(hero.style);

  const title = pickField(lang, hero.titleEn, hero.titleBn);
  const description = pickField(lang, hero.descriptionEn, hero.descriptionBn);
  const primaryLabel =
    lang === 'bn' && hero.ctaPrimaryText === 'Know More'
      ? 'আমাদের সম্পর্কে'
      : hero.ctaPrimaryText;
  const secondaryLabel =
    lang === 'bn' && hero.ctaSecondaryText === 'All Projects'
      ? 'সকল প্রজেক্ট'
      : hero.ctaSecondaryText;

  return (
    <section
      className="relative flex min-h-[78vh] items-center overflow-hidden sm:min-h-[600px] lg:min-h-[680px]"
      style={{
        backgroundImage: `linear-gradient(96deg, rgba(6, 18, 12, 0.90) 24%, rgba(6, 18, 12, 0.58) 58%, rgba(6, 18, 12, 0.18) 100%), url(${assetUrl(
          hero.backgroundImage,
        )})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        ...containerStyle,
      }}
    >
      {/* Subtle geometric pattern accent matching the reference hero left corner */}
      <svg
        aria-hidden="true"
        viewBox="0 0 240 240"
        className="pointer-events-none absolute -bottom-10 -left-10 h-64 w-64 text-white/10 sm:h-80 sm:w-80"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
      >
        <polygon points="120,16 144,82 214,82 158,124 180,190 120,148 60,190 82,124 26,82 96,82" />
        <polygon points="120,40 138,90 190,90 148,122 164,172 120,140 76,172 92,122 50,90 102,90" />
        <circle cx="120" cy="112" r="88" strokeDasharray="4 6" />
        <circle cx="120" cy="112" r="56" />
      </svg>

      <div className="container-site relative z-10 pt-28 pb-28 sm:pt-36 sm:pb-32 lg:pt-40 lg:pb-36">
        <div className="animate-fade-in-up max-w-2xl">
          <h1
            className="text-balance text-4xl font-bold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-[3.5rem]"
            style={titleStyle}
          >
            {title}
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg" style={bodyStyle}>
            {description}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button
              href={hero.ctaPrimaryLink}
              size="md"
              variant="primary"
              className={
                primaryBtnStyle
                  ? 'rounded-lg px-6 py-2.5 text-sm font-bold shadow-sm hover:opacity-90'
                  : 'rounded-lg bg-[#008e48] px-6 py-2.5 text-sm font-bold hover:bg-[#007a3e]'
              }
              style={primaryBtnStyle}
            >
              {primaryLabel}
            </Button>
            <Button
              href={hero.ctaSecondaryLink}
              size="md"
              variant="outline"
              className={
                secondaryBtnStyle
                  ? 'rounded-lg px-6 py-2.5 text-sm font-semibold shadow-sm hover:opacity-90'
                  : 'rounded-lg border-white/25 bg-black/45 px-6 py-2.5 text-sm font-semibold text-white backdrop-blur-sm hover:bg-black/65'
              }
              style={secondaryBtnStyle}
            >
              {secondaryLabel}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
