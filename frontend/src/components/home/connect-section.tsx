import Link from "next/link";
import { Icon } from "@/components/icon";
import { SectionHeader } from "@/components/ui/button";
import { pickField } from "@/lib/lang";
import { getServerLang } from "@/lib/server-lang";
import type { ConnectSection } from "@/types";

const CARD_COLORS = [
  "bg-[#246ea4] hover:bg-[#1d5d8c]", // Blue
  "bg-[#e8b65d] hover:bg-[#dca74b]", // Gold/Amber
  "bg-[#8e24aa] hover:bg-[#7b1fa2]", // Purple
];

export async function ConnectSection({
  connect,
}: {
  connect: ConnectSection | null;
}) {
  const lang = await getServerLang();
  if (!connect) return null;

  const title = pickField(lang, connect.titleEn, connect.titleBn);
  const subtitle = pickField(lang, connect.subtitleEn, connect.subtitleBn);
  const items = connect.items ?? [];
  if (!items.length) return null;

  const primary = items[0];
  const secondary = items.slice(1, 4);

  return (
    <section id="get-involved" className="bg-white py-9 sm:py-12">
      <div className="container-site">
        <SectionHeader
          title={
            title ||
            (lang === "bn" ? "আমাদের সাথে যুক্ত হোন" : "Connect With Us")
          }
          subtitle={subtitle}
        />

        <div className="mx-auto mt-7 max-w-4xl space-y-5">
          {/* Top full-width green card */}
          <Link
            href={primary.link}
            className="group relative flex flex-col items-center justify-center overflow-hidden rounded-2xl bg-[#087f42] px-6 py-9 text-center text-white shadow-[0_12px_30px_rgba(0,148,68,0.20)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#00823b] sm:py-11"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-14 -left-10 h-40 w-40 rounded-full bg-white/10"
            />
            <div className="relative z-10 mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-white/20 text-white transition-transform duration-300 group-hover:scale-110">
              <Icon name={primary.icon} size={24} />
            </div>
            <h3 className="relative z-10 text-xl font-bold text-white sm:text-2xl">
              {pickField(lang, primary.titleEn, primary.titleBn)}
            </h3>
          </Link>

          {/* Bottom 3 colored cards */}
          {secondary.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              {secondary.map((item, i) => {
                const itemTitle = pickField(lang, item.titleEn, item.titleBn);
                const colorCls = CARD_COLORS[i % CARD_COLORS.length];
                return (
                  <Link
                    key={i}
                    href={item.link}
                    className={`group relative flex flex-col items-center justify-center overflow-hidden rounded-2xl px-5 py-8 text-center shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${i === 1 ? "text-[#4a3008]" : "text-white"} ${colorCls}`}
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-white/10"
                    />
                    <div className="relative z-10 mb-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/20 text-inherit transition-transform duration-300 group-hover:scale-110">
                      <Icon name={item.icon} size={22} />
                    </div>
                    <h3 className="relative z-10 text-base font-bold text-inherit sm:text-lg">
                      {itemTitle}
                    </h3>
                  </Link>
                );
              })}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
