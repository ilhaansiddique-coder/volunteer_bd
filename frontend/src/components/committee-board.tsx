"use client";

import { useEffect, useMemo, useState } from "react";
import { Building2, Calendar, Mail, MapPin, Phone, Search, User } from "lucide-react";
import { clientApi } from "@/lib/api";

export type CommitteeType = "central" | "district-upazila" | "previous";

interface CommitteeMember {
  id: string;
  name: string;
  designation: string;
  designationBn?: string;
  email?: string;
  phone?: string;
  organization?: string;
  area?: string;
  tenure?: string;
  photo?: string | null;
  displayOrder: number;
}

const META: Record<
  CommitteeType,
  { titleEn: string; titleBn: string; subtitleEn: string; subtitleBn: string; emptyEn: string; emptyBn: string }
> = {
  central: {
    titleEn: "Central Committee",
    titleBn: "কেন্দ্রীয় কমিটি",
    subtitleEn: "Meet the leaders guiding Volunteer Bangladesh Trust nationwide.",
    subtitleBn: "দেশব্যাপী ভলান্টিয়ার বাংলাদেশ ট্রাস্ট পরিচালনাকারী কেন্দ্রীয় কমিটির সদস্যবৃন্দ।",
    emptyEn: "Central Committee members will be listed here soon.",
    emptyBn: "কেন্দ্রীয় কমিটির সদস্যদের তালিকা শীঘ্রই প্রকাশ করা হবে।",
  },
  "district-upazila": {
    titleEn: "District & Upazila Committees",
    titleBn: "জেলা ও উপজেলা কমিটি",
    subtitleEn: "Our dedicated representatives serving communities across districts and upazilas.",
    subtitleBn: "জেলা ও উপজেলা পর্যায়ে আমাদের নিবেদিতপ্রাণ প্রতিনিধিবৃন্দ।",
    emptyEn: "District & Upazila committee members will be listed here soon.",
    emptyBn: "জেলা ও উপজেলা কমিটির সদস্যদের তালিকা শীঘ্রই প্রকাশ করা হবে।",
  },
  previous: {
    titleEn: "Previous Committee",
    titleBn: "পূর্ববর্তী কমিটি",
    subtitleEn: "Honoring past committee members who contributed to our journey.",
    subtitleBn: "সংগঠনের অগ্রযাত্রায় অবদান রাখা পূর্ববর্তী কমিটির সম্মানিত সদস্যবৃন্দ।",
    emptyEn: "Previous committee records will be listed here soon.",
    emptyBn: "পূর্ববর্তী কমিটির তথ্য শীঘ্রই প্রকাশ করা হবে।",
  },
};

export function CommitteeBoard({ type, lang }: { type: CommitteeType; lang: string }) {
  const bn = lang === "bn";
  const meta = META[type];
  const [items, setItems] = useState<CommitteeMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");

  useEffect(() => {
    setLoading(true);
    clientApi<CommitteeMember[]>(`/public/committees/${type}`)
      .then((res) => setItems(Array.isArray(res) ? res : []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [type]);

  const filterValues = useMemo(() => {
    const key = type === "district-upazila" ? "area" : type === "previous" ? "tenure" : null;
    if (!key) return [];
    const set = new Set<string>();
    items.forEach((m) => {
      const val = m[key]?.trim();
      if (val) set.add(val);
    });
    return Array.from(set);
  }, [items, type]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((m) => {
      if (filter) {
        if (type === "district-upazila" && m.area !== filter) return false;
        if (type === "previous" && m.tenure !== filter) return false;
      }
      if (!q) return true;
      return [m.name, m.designation, m.designationBn, m.organization, m.area, m.tenure, m.email]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [items, query, filter, type]);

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
          {items.length > 0 ? (
            <div className="mb-6 flex flex-wrap items-center gap-3">
              <div className="relative min-w-[240px] flex-1 max-w-md">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-ink-muted)]"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={bn ? "নাম, পদবি বা এলাকা খুঁজুন..." : "Search name, designation, or area..."}
                  className="w-full rounded-xl border border-black/10 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[var(--color-primary)]"
                />
              </div>
              {filterValues.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setFilter("")}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      !filter
                        ? "bg-[var(--color-primary)] text-white"
                        : "border border-black/10 bg-white text-[var(--color-ink-soft)] hover:border-[var(--color-primary)]"
                    }`}
                  >
                    {bn ? "সব" : "All"}
                  </button>
                  {filterValues.map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setFilter(val)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                        filter === val
                          ? "bg-[var(--color-primary)] text-white"
                          : "border border-black/10 bg-white text-[var(--color-ink-soft)] hover:border-[var(--color-primary)]"
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-72 animate-pulse rounded-2xl border border-black/5 bg-white" />
              ))}
            </div>
          ) : visible.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-black/15 bg-white px-6 py-16 text-center">
              <p className="text-sm text-[var(--color-ink-muted)]">
                {bn ? meta.emptyBn : meta.emptyEn}
              </p>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {visible.map((m) => (
                <article
                  key={m.id}
                  className="flex flex-col items-center rounded-2xl border border-black/5 bg-white p-6 text-center shadow-[var(--shadow-card)] transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="h-24 w-24 overflow-hidden rounded-full border-2 border-[var(--color-primary-light)] bg-[#edf7f0]">
                    {m.photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={m.photo} alt={m.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[var(--color-primary)]">
                        <User size={34} strokeWidth={1.6} />
                      </div>
                    )}
                  </div>
                  <h2 className="mt-4 text-lg font-bold text-[var(--color-ink)]">{m.name}</h2>
                  <p className="mt-1 text-sm font-semibold text-[var(--color-primary)]">
                    {bn ? m.designationBn || m.designation : m.designation}
                  </p>
                  {m.tenure ? (
                    <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-[var(--color-gold-lighter)] px-2.5 py-0.5 text-xs font-semibold text-[#6b4700]">
                      <Calendar size={12} /> {m.tenure}
                    </span>
                  ) : null}
                  {m.area ? (
                    <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-[var(--color-primary-lighter)] px-2.5 py-0.5 text-xs font-semibold text-[var(--color-primary-dark)]">
                      <MapPin size={12} /> {m.area}
                    </span>
                  ) : null}
                  <div className="mt-4 w-full space-y-1.5 border-t border-black/5 pt-3 text-left text-xs text-[var(--color-ink-soft)]">
                    {m.organization ? (
                      <p className="flex items-center gap-2">
                        <Building2 size={13} className="shrink-0 text-[var(--color-ink-muted)]" />
                        <span className="truncate">{m.organization}</span>
                      </p>
                    ) : null}
                    {m.email ? (
                      <p className="flex items-center gap-2">
                        <Mail size={13} className="shrink-0 text-[var(--color-ink-muted)]" />
                        <a href={`mailto:${m.email}`} className="truncate hover:text-[var(--color-primary)]">
                          {m.email}
                        </a>
                      </p>
                    ) : null}
                    {m.phone ? (
                      <p className="flex items-center gap-2">
                        <Phone size={13} className="shrink-0 text-[var(--color-ink-muted)]" />
                        <a href={`tel:${m.phone}`} className="hover:text-[var(--color-primary)]">
                          {m.phone}
                        </a>
                      </p>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
