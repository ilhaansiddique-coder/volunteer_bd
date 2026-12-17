import Link from "next/link";
import { assetUrl } from "@/lib/api";
import { getCmsStyles } from "@/lib/cms-style";
import { formatDate, pickField } from "@/lib/lang";
import { getServerLang } from "@/lib/server-lang";
import type { BlogPost } from "@/types";

export async function BlogPostGrid({
  posts,
  listing = false,
}: {
  posts: BlogPost[];
  listing?: boolean;
}) {
  const lang = await getServerLang();

  return (
    <div
      className={`grid gap-6 ${listing ? "md:grid-cols-2 lg:grid-cols-3" : "md:grid-cols-3"}`}
    >
      {posts.map((post) => {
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
              {post.image ? (
                <img
                  src={assetUrl(post.image)}
                  alt={title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              ) : null}
            </div>
            <div className="flex flex-1 flex-col p-5">
              <p
                className="text-xs font-medium text-[var(--color-ink-soft)]"
                style={accentTextStyle}
              >
                {formatDate(post.publishedAt, lang)}
                {listing && post.author ? ` · ${post.author}` : ""}
              </p>
              <h2
                className="mt-2 line-clamp-2 text-lg font-bold text-[var(--color-ink)] transition-colors group-hover:text-[#087f42]"
                style={titleStyle}
              >
                {title}
              </h2>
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
  );
}
