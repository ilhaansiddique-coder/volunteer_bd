import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Button, SectionHeader } from "@/components/ui/button";
import { assetUrl } from "@/lib/api";
import { getCmsStyles } from "@/lib/cms-style";
import { pickField } from "@/lib/lang";
import { getServerLang } from "@/lib/server-lang";
import type { Activity } from "@/types";

export async function ActivitiesSection({
  activities,
}: {
  activities: Activity[];
}) {
  const lang = await getServerLang();
  if (!activities?.length) return null;

  const bn = lang === "bn";
  const featured = activities.filter((a) => a.featured);
  const items = (featured.length >= 3 ? featured : activities).slice(0, 3);

  return (
    <section className="bg-white py-9 sm:py-12">
      <div className="container-site">
        <SectionHeader
          title={bn ? "চলমান কার্যক্রমসমূহ" : "Ongoing Activities"}
          subtitle={
            bn
              ? "দেশব্যাপী শিক্ষা, মানবসেবা ও দাওয়াহমূলক আমাদের চলমান উদ্যোগসমূহ"
              : "Our ongoing initiatives in education, humanitarian relief, and community welfare"
          }
        />

        <div className="mt-7 grid gap-6 md:grid-cols-3">
          {items.map((activity) => {
            const title = pickField(lang, activity.titleEn, activity.titleBn);
            const tag = pickField(lang, activity.tagEn, activity.tagBn);
            const excerpt = pickField(
              lang,
              activity.excerptEn,
              activity.excerptBn,
            );
            const { containerStyle, titleStyle, bodyStyle, accentTextStyle } =
              getCmsStyles(activity.style);

            return (
              <div
                key={activity.slug}
                className="group flex flex-col overflow-hidden rounded-2xl border border-black/5 bg-white p-4 shadow-[var(--shadow-card)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-card-hover)]"
                style={containerStyle}
              >
                <Link
                  href={`/activities/${activity.slug}`}
                  className="block aspect-[16/10] overflow-hidden rounded-xl"
                >
                  <img
                    src={assetUrl(activity.image)}
                    alt={title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </Link>

                <div className="mt-4 flex flex-1 flex-col">
                  {tag ? (
                    <span
                      className="text-xs font-semibold text-[#e07b24]"
                      style={accentTextStyle}
                    >
                      {tag}
                    </span>
                  ) : null}
                  <h3
                    className="mt-1 line-clamp-2 text-lg font-bold text-[var(--color-ink)]"
                    style={titleStyle}
                  >
                    <Link
                      href={`/activities/${activity.slug}`}
                      className="hover:text-[#087f42] transition-colors"
                    >
                      {title}
                    </Link>
                  </h3>
                  {excerpt ? (
                    <p
                      className="mt-2 line-clamp-2 text-sm leading-relaxed text-[var(--color-ink-soft)]"
                      style={bodyStyle}
                    >
                      {excerpt}
                    </p>
                  ) : null}

                  <div className="mt-auto pt-4">
                    <Link
                      href={`/activities/${activity.slug}`}
                      className="flex w-full items-center justify-center rounded-lg bg-[#f1f4f6] py-2.5 text-sm font-semibold text-[var(--color-ink)] transition-colors hover:bg-[#e3e9ee]"
                    >
                      {bn ? "বিস্তারিত দেখুন" : "View Details"}
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-7 flex justify-center">
          <Button
            href="/activities"
            size="sm"
            variant="primary"
            className="rounded-lg bg-[#087f42] px-5 py-2.5 text-sm font-bold hover:bg-[#007a3e]"
          >
            <span>{bn ? "আরও দেখুন" : "See More"}</span>
            <ChevronRight size={16} />
          </Button>
        </div>
      </div>
    </section>
  );
}
