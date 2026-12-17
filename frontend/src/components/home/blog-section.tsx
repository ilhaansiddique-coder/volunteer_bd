import { ChevronRight } from "lucide-react";
import { Button, SectionHeader } from "@/components/ui/button";
import { BlogPostGrid } from "@/components/blog/blog-post-grid";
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

        <div className="mt-7">
          <BlogPostGrid posts={recent} />
        </div>

        <div className="mt-7 flex justify-center">
          <Button
            href="/pages/blog-articles"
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
