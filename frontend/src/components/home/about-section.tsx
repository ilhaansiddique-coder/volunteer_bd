import { Icon } from "@/components/icon";
import { SectionHeader } from "@/components/ui/button";
import { getCmsStyles } from "@/lib/cms-style";
import { pickField } from "@/lib/lang";
import { getServerLang } from "@/lib/server-lang";
import type { AboutSection } from "@/types";

export async function HomeAbout({ about }: { about: AboutSection | null }) {
  const lang = await getServerLang();
  if (!about) return null;

  const { containerStyle, titleStyle, bodyStyle } = getCmsStyles(about.style);

  const tagline = pickField(lang, about.taglineEn, about.taglineBn);
  const title = pickField(lang, about.titleEn, about.titleBn);
  const content = pickField(lang, about.contentEn, about.contentBn);
  const items = about.items ?? [];

  const heading =
    tagline ||
    title ||
    (lang === "bn"
      ? "উম্মাহর স্বার্থে, সুন্নাহর সাথে"
      : "For the Ummah, with the Sunnah");
  const subtitle =
    content ||
    (lang === "bn"
      ? "শিক্ষা, সেবা ও দাওয়াহর মাধ্যমে একটি কল্যাণমূলক সমাজ বিনির্মাণ"
      : "Building a compassionate society through education, service, and Dawah");

  return (
    <section
      id="about"
      className="bg-white py-9 sm:py-12"
      style={containerStyle}
    >
      <div className="container-site">
        <SectionHeader
          title={heading}
          subtitle={subtitle}
          titleStyle={titleStyle}
          subtitleStyle={bodyStyle}
        />

        <div className="mx-auto mt-7 grid max-w-5xl gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, i) => {
            const itemTitle = pickField(lang, item.titleEn, item.titleBn);
            const itemDesc = pickField(lang, item.descEn, item.descBn);
            return (
              <div key={i} className="px-2 text-center">
                <div className="mx-auto mb-3.5 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#fef3d6] text-[#d49522]">
                  <Icon name={item.icon} size={22} />
                </div>
                <h3
                  className="text-lg font-bold text-[var(--color-ink)]"
                  style={titleStyle}
                >
                  {itemTitle}
                </h3>
                <p
                  className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-[var(--color-ink-soft)]"
                  style={bodyStyle}
                >
                  {itemDesc}
                </p>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
