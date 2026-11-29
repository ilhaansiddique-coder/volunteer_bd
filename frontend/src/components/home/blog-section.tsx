import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Button, SectionHeader } from "@/components/ui/button";
import { assetUrl } from "@/lib/api";
import { getCmsStyles } from "@/lib/cms-style";
import { formatDate, pickField } from "@/lib/lang";
import { getServerLang } from "@/lib/server-lang";
import type { BlogPost } from "@/types";

export async function BlogSection({ posts }: { posts: BlogPost[] }) {
  const lang = await getServerLang();
  if (!posts?.length) return null;

  const bn = lang === "bn";
  const recent = posts.slice(0, 3);

  return (
    <section className="bg-white py-9 sm:py-12">
      <div className="container-site">
        <SectionHeader
          title={bn ? "ব্লগসমূহ" : "Latest Blogs"}
          subtitle={
            bn
              ? "আমাদের সাম্প্রতিক প্রতিবেদন, প্রবন্ধ ও কার্যক্রমের বিবরণ পড়ুন"
              : "Read our latest reports, articles, and field updates"
          }
        />

        <div className="mt-7 grid gap-6 md:grid-cols-3">
          {recent.map((post) => {
            const title = pickField(lang, post.titleEn, post.titleBn);
            const excerpt = pickField(lang, post.excerptEn, post.excerptBn);
            const { containerStyle, titleStyle, bodyStyle, accentTextStyle } =
              getCmsStyles(post.style);
            return (
              <Link
                key={post.slug}
                href={`/blog/${post.slug}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-black/5 bg-white shadow-[var(--shadow-card)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-card-hover)]"
                style={containerStyle}
              >
                <div className="aspect-[16/10] overflow-hidden bg-[var(--color-mist)]">
                  <img
                    src={assetUrl(post.image)}
                    alt={title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p
                    className="text-xs font-medium text-[var(--color-ink-soft)]"
                    style={accentTextStyle}
                  >
                    {formatDate(post.publishedAt, lang)}
                  </p>
                  <h3
                    className="mt-2 line-clamp-2 text-lg font-bold text-[var(--color-ink)] transition-colors group-hover:text-[#087f42]"
                    style={titleStyle}
                  >
                    {title}
                  </h3>
                  {excerpt ? (
                    <p
                      className="mt-2 line-clamp-3 text-sm leading-relaxed text-[var(--color-ink-soft)]"
                      style={bodyStyle}
                    >
                      {excerpt}
                    </p>
                  ) : null}
                </div>
              </Link>
            );
          })}
        </div>

        <div className="mt-7 flex justify-center">
          <Button
            href="/blog"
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
