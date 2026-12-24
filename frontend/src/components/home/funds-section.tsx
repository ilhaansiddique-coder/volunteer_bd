import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Button, SectionHeader } from "@/components/ui/button";
import { assetUrl } from "@/lib/api";
import { getCmsStyles } from "@/lib/cms-style";
import { pickField } from "@/lib/lang";
import { getServerLang } from "@/lib/server-lang";
import type { Fund } from "@/types";

const FALLBACK_FUND_IMAGES = [
  "/images/activities/relief.svg",
  "/images/activities/scholarship.svg",
  "/images/activities/qurbani.svg",
];

export async function FundsSection({ funds }: { funds: Fund[] }) {
  const lang = await getServerLang();
  if (!funds?.length) return null;

  const bn = lang === "bn";
  const items = funds.slice(0, 3);

  return (
    <section
      className="relative overflow-hidden py-9 sm:py-12"
      style={{
        backgroundColor: "#f3f6f4",
        backgroundImage: `radial-gradient(rgba(9, 144, 74, 0.06) 1px, transparent 1px)`,
        backgroundSize: "22px 22px",
      }}
    >
      <div className="container-site relative z-10">
        <SectionHeader
          title={bn ? "অর্জন ও সাফল্য" : "Achievements & Success Stories"}
          subtitle={
            bn
              ? "সর্বসাধারণের কল্যাণে পরিচালিত আমাদের অনুদান তহবিলসমূহে অংশগ্রহণ করুন"
              : "Contribute directly to our verified humanitarian and welfare funds"
          }
        />

        <div className="mt-7 grid gap-6 md:grid-cols-3">
          {items.map((fund, i) => {
            const title = pickField(lang, fund.titleEn, fund.titleBn);
            const desc = pickField(
              lang,
              fund.descriptionEn,
              fund.descriptionBn,
            );
            const imgSrc = assetUrl(
              fund.image ||
                FALLBACK_FUND_IMAGES[i % FALLBACK_FUND_IMAGES.length],
            );
            const { containerStyle, titleStyle, bodyStyle, accentBgStyle } =
              getCmsStyles(fund.style);

            return (
              <div
                key={fund.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-black/5 bg-white p-4 shadow-[var(--shadow-card)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-card-hover)]"
                style={containerStyle}
              >
                <div className="aspect-[16/10] overflow-hidden rounded-xl bg-[var(--color-mist)]">
                  <img
                    src={imgSrc}
                    alt={title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>

                <div className="mt-4 flex flex-1 flex-col text-center">
                  <h3
                    className="text-lg font-bold text-[var(--color-ink)]"
                    style={titleStyle}
                  >
                    {title}
                  </h3>
                  {desc ? (
                    <p
                      className="mt-2 line-clamp-3 text-sm leading-relaxed text-[var(--color-ink-soft)]"
                      style={bodyStyle}
                    >
                      {desc}
                    </p>
                  ) : null}

                  <div className="mt-auto pt-5">
                    <Link
                      href="/donate"
                      className="flex w-full items-center justify-center rounded-lg bg-[#087f42] py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#007a3e]"
                      style={accentBgStyle}
                    >
                      {bn ? "দান করুন" : "Donate"}
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-7 flex justify-center">
          <Button
            href="/donate"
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
