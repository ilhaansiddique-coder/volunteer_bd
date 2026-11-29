import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Button, SectionHeader } from "@/components/ui/button";
import { assetUrl } from "@/lib/api";
import { pickField } from "@/lib/lang";
import { getServerLang } from "@/lib/server-lang";
import type { GalleryImage } from "@/types";

export async function GallerySection({ images }: { images: GalleryImage[] }) {
  const lang = await getServerLang();
  if (!images?.length) return null;

  const bn = lang === "bn";
  const preview = images.slice(0, 6);

  return (
    <section className="bg-white py-9 sm:py-12">
      <div className="container-site">
        <SectionHeader
          title={bn ? "ছবিসমূহ" : "Gallery"}
          subtitle={
            bn
              ? "আমাদের চলমান মাঠপর্যায়ের কার্যক্রম ও মানবিক সেবার কিছু মুহূর্ত"
              : "Highlights from our field initiatives and community service programmes"
          }
        />

        <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {preview.map((img) => {
            const title = pickField(lang, img.titleEn, img.titleBn);
            return (
              <Link
                key={img.id}
                href="/gallery"
                className="group relative aspect-[16/10] overflow-hidden rounded-xl bg-[var(--color-mist)] shadow-sm transition-shadow hover:shadow-md"
              >
                <img
                  src={assetUrl(img.image)}
                  alt={title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </Link>
            );
          })}
        </div>

        <div className="mt-7 flex justify-center">
          <Button
            href="/gallery"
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
