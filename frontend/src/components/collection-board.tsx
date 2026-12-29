"use client";

import { useEffect, useMemo, useState } from "react";
import { Calendar, Download, ExternalLink, FileText, Image as ImageIcon, X } from "lucide-react";
import { clientApi } from "@/lib/api";

export type CollectionType = "publications" | "achievements" | "policies";

interface CollectionItem {
  id: string;
  titleEn: string;
  titleBn?: string;
  descriptionEn?: string;
  descriptionBn?: string;
  category?: string;
  publishedDate?: string;
  fileData?: string | null;
  fileName?: string | null;
  fileMime?: string | null;
  displayOrder: number;
}

const META: Record<
  CollectionType,
  { titleEn: string; titleBn: string; subtitleEn: string; subtitleBn: string; emptyEn: string; emptyBn: string }
> = {
  publications: {
    titleEn: "Publications & Brochures",
    titleBn: "প্রকাশনা ও ব্রোশিওর",
    subtitleEn: "Official brochures, booklets, and printable publications from Volunteer Bangladesh Trust.",
    subtitleBn: "ভলান্টিয়ার বাংলাদেশ ট্রাস্টের প্রকাশনা, ব্রোশিওর ও তথ্যপুস্তিকা।",
    emptyEn: "Publications and brochures will be published here soon.",
    emptyBn: "প্রকাশনা ও ব্রোশিওর শীঘ্রই প্রকাশ করা হবে।",
  },
  achievements: {
    titleEn: "Achievements & Success Stories",
    titleBn: "অর্জন ও সাফল্য",
    subtitleEn: "Certificates, recognitions, and stories highlighting our impact across Bangladesh.",
    subtitleBn: "আমাদের অর্জন, সম্মাননা সনদ এবং সাফল্যের গল্পসমূহ।",
    emptyEn: "Achievements and success stories will be added here soon.",
    emptyBn: "অর্জন ও সাফল্যের তথ্য শীঘ্রই যুক্ত করা হবে।",
  },
  policies: {
    titleEn: "Policies & Guidelines",
    titleBn: "নীতিমালা ও গাইডলাইন",
    subtitleEn: "Constitution, governance, financial, and volunteer guidelines with publication dates.",
    subtitleBn: "গঠনতন্ত্র, পরিচালনা, আর্থিক ও স্বেচ্ছাসেবক নীতিমালাসমূহ প্রকাশের তারিখসহ।",
    emptyEn: "Policies and guidelines will be published here soon.",
    emptyBn: "নীতিমালা ও গাইডলাইন শীঘ্রই প্রকাশ করা হবে।",
  },
};

function openFileInNewTab(dataUrl: string, fileName?: string | null) {
  try {
    const [header, base64] = dataUrl.split(",");
    const mimeMatch = header.match(/data:(.*?);base64/);
    const mime = mimeMatch ? mimeMatch[1] : "application/octet-stream";
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    const blob = new Blob([bytes], { type: mime });
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener,noreferrer");
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch {
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = fileName || "document";
    link.click();
  }
}

export function CollectionBoard({ type, lang }: { type: CollectionType; lang: string }) {
  const bn = lang === "bn";
  const meta = META[type];
  const [items, setItems] = useState<CollectionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("");
  const [lightbox, setLightbox] = useState<CollectionItem | null>(null);

  useEffect(() => {
    setLoading(true);
    clientApi<CollectionItem[]>(`/public/collections/${type}`)
      .then((res) => setItems(Array.isArray(res) ? res : []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [type]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    items.forEach((i) => {
      if (i.category?.trim()) set.add(i.category.trim());
    });
    return Array.from(set);
  }, [items]);

  const visible = useMemo(
    () => (category ? items.filter((i) => i.category === category) : items),
    [items, category],
  );

  return (
    <div className="min-h-[70vh] bg-[var(--color-mist)]/40 pb-16">
      <section className="border-b border-black/5 bg-gradient-to-b from-[#eef8f1] via-[#f7fbf5] to-[#fdfaf0] pb-10 pt-28 md:pt-32">
        <div className="px-2 md:px-6">
          <div className="mx-auto w-full max-w-[1440px]">
            <p className="text-xs font-bold uppercase tracking-widest text-[var(--color-primary)]">
              Volunteer Bangladesh Trust
            </p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--color-ink)] sm:text-4xl">
              {bn ? meta.titleBn : meta.titleEn}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[var(--color-ink-soft)] sm:text-base">
              {bn ? meta.subtitleBn : meta.subtitleEn}
            </p>
          </div>
        </div>
      </section>

      <div className="px-2 md:px-6">
        <div className="mx-auto mt-8 w-full max-w-[1440px]">
          {categories.length > 0 ? (
            <div className="mb-6 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setCategory("")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  !category
                    ? "bg-[var(--color-primary)] text-white"
                    : "border border-black/10 bg-white text-[var(--color-ink-soft)] hover:border-[var(--color-primary)]"
                }`}
              >
                {bn ? "সব" : "All"}
              </button>
              {categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    category === c
                      ? "bg-[var(--color-primary)] text-white"
                      : "border border-black/10 bg-white text-[var(--color-ink-soft)] hover:border-[var(--color-primary)]"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          ) : null}

          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-60 animate-pulse rounded-2xl border border-black/5 bg-white" />
              ))}
            </div>
          ) : visible.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-black/15 bg-white px-6 py-16 text-center">
              <p className="text-sm text-[var(--color-ink-muted)]">
                {bn ? meta.emptyBn : meta.emptyEn}
              </p>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {visible.map((item) => {
                const isImage = Boolean(item.fileData && item.fileData.startsWith("data:image/"));
                const isPdf = Boolean(item.fileData && item.fileData.startsWith("data:application/pdf"));
                return (
                  <article
                    key={item.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-black/5 bg-white shadow-[var(--shadow-card)] transition hover:shadow-md"
                  >
                    {isImage && item.fileData ? (
                      <button
                        type="button"
                        onClick={() => setLightbox(item)}
                        className="relative h-48 w-full overflow-hidden bg-[var(--color-mist)] text-left"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.fileData}
                          alt={bn ? item.titleBn || item.titleEn : item.titleEn}
                          className="h-full w-full object-cover transition duration-300 hover:scale-105"
                        />
                      </button>
                    ) : (
                      <div className="flex h-36 items-center justify-center bg-[var(--color-primary-lighter)] text-[var(--color-primary)]">
                        {isPdf ? <FileText size={40} strokeWidth={1.5} /> : <ImageIcon size={40} strokeWidth={1.5} />}
                      </div>
                    )}
                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {item.category ? (
                          <span className="rounded-full bg-[var(--color-primary-lighter)] px-2.5 py-0.5 font-semibold text-[var(--color-primary-dark)]">
                            {item.category}
                          </span>
                        ) : null}
                        {item.publishedDate ? (
                          <span className="inline-flex items-center gap-1 text-[var(--color-ink-muted)]">
                            <Calendar size={12} /> {item.publishedDate}
                          </span>
                        ) : null}
                      </div>
                      <h2 className="mt-2.5 text-lg font-bold text-[var(--color-ink)]">
                        {bn ? item.titleBn || item.titleEn : item.titleEn}
                      </h2>
                      {(bn ? item.descriptionBn || item.descriptionEn : item.descriptionEn) ? (
                        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[var(--color-ink-soft)]">
                          {bn ? item.descriptionBn || item.descriptionEn : item.descriptionEn}
                        </p>
                      ) : null}
                      {item.fileData ? (
                        <div className="mt-auto flex flex-wrap gap-2 pt-4">
                          <button
                            type="button"
                            onClick={() => openFileInNewTab(item.fileData!, item.fileName)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--color-primary-dark)]"
                          >
                            <ExternalLink size={13} /> {bn ? "দেখুন" : "View"}
                          </button>
                          <a
                            href={item.fileData}
                            download={item.fileName || "document"}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-black/15 bg-white px-3 py-1.5 text-xs font-semibold text-[var(--color-ink)] hover:border-[var(--color-primary)]"
                          >
                            <Download size={13} /> {bn ? "ডাউনলোড" : "Download"}
                          </a>
                        </div>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {lightbox && lightbox.fileData ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setLightbox(null)}
        >
          <div className="relative max-h-[90vh] max-w-4xl" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setLightbox(null)}
              aria-label="Close"
              className="absolute -right-3 -top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-black shadow-lg"
            >
              <X size={18} />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightbox.fileData}
              alt={lightbox.titleEn}
              className="max-h-[85vh] rounded-xl bg-white object-contain shadow-2xl"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
