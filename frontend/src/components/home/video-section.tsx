import { getCmsStyles } from "@/lib/cms-style";
import { pickField } from "@/lib/lang";
import { getServerLang } from "@/lib/server-lang";
import { toYouTubeEmbed } from "@/lib/youtube";
import type { HomeVideo } from "@/types";

export async function VideoSection({ videos }: { videos: HomeVideo[] }) {
  const lang = await getServerLang();
  const video = videos?.[0];
  const embedUrl = toYouTubeEmbed(video?.youtubeUrl);
  if (!video?.youtubeUrl || !embedUrl) return null;

  const bn = lang === "bn";
  const badge = pickField(lang, video.badgeEn, video.badgeBn);
  const title = pickField(lang, video.titleEn, video.titleBn);
  const { containerStyle, titleStyle, bodyStyle, accentBgStyle } = getCmsStyles(
    video.style,
  );

  return (
    <section className="bg-white py-9 sm:py-12" style={containerStyle}>
      <div className="container-site">
        <div className="mx-auto max-w-2xl text-center">
          {badge ? (
            <span
              className="mb-3 inline-flex items-center rounded-full bg-[#e6f6ee] px-3.5 py-1 text-xs font-bold text-[#008e48]"
              style={
                accentBgStyle
                  ? { ...accentBgStyle, color: "#ffffff" }
                  : undefined
              }
            >
              {badge}
            </span>
          ) : null}
          {title ? (
            <h2
              className="text-balance text-2xl font-bold tracking-tight text-[var(--color-ink)] sm:text-3xl"
              style={titleStyle}
            >
              {title}
            </h2>
          ) : null}
          <p
            className="mx-auto mt-2.5 max-w-lg text-sm leading-relaxed text-[var(--color-ink-soft)] sm:text-base"
            style={bodyStyle}
          >
            {bn
              ? "আমাদের চলমান সেবা, ত্রাণ ও উন্নয়নমূলক কার্যক্রম সম্পর্কে সংক্ষিপ্ত ভিডিও দেখুন"
              : "Watch a quick overview of our humanitarian relief, education, and welfare programmes"}
          </p>
        </div>

        <div className="mx-auto mt-7 max-w-4xl overflow-hidden rounded-2xl bg-black shadow-[0_18px_45px_rgba(0,0,0,0.14)]">
          <iframe
            src={embedUrl}
            title={title}
            className="aspect-video w-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            loading="lazy"
            allowFullScreen
          />
        </div>
      </div>
    </section>
  );
}
