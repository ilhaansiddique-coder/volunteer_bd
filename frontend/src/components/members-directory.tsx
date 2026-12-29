'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crown,
  Database,
  Loader2,
  Search,
  User,
  UserCheck,
  Users,
} from 'lucide-react';
import { clientApi } from '@/lib/api';
import { cn } from '@/lib/utils';

interface DirectoryCategory {
  key: string;
  labelEn: string;
  labelBn: string;
  count: number;
}

interface DirectoryMember {
  id: string;
  memberId: string;
  fullName: string;
  category: string;
  categoryLabelEn: string;
  categoryLabelBn: string;
  photo: string | null;
  gender: string | null;
  joinedAt: string;
}

interface DirectoryResponse {
  categories: DirectoryCategory[];
  items: DirectoryMember[];
  total: number;
  page: number;
  pageSize: number;
}

const PAGE_SIZE = 24;

function CategoryIcon({ categoryKey, active }: { categoryKey: string; active: boolean }) {
  const cls = cn('h-4 w-4 shrink-0', active ? 'text-[#0a5cc8]' : 'text-[#2b4260]');
  switch (categoryKey) {
    case 'general':
      return <User className={cls} strokeWidth={2.2} />;
    case 'donor':
      return <Database className={cls} strokeWidth={2} />;
    case 'lifetime':
      return <Crown className={cls} strokeWidth={2} />;
    case 'volunteer':
      return <Users className={cls} strokeWidth={2} />;
    default:
      return <UserCheck className={cls} strokeWidth={2} />;
  }
}

function isValidImageSrc(src: string | null | undefined): src is string {
  if (!src) return false;
  return /^(data:image\/(png|jpeg|jpg|webp|gif);base64,|https?:\/\/|\/)/i.test(src.trim());
}

function MemberAvatar({ member }: { member: DirectoryMember }) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = !imgFailed && isValidImageSrc(member.photo) ? member.photo.trim() : null;

  if (src) {
    return (
      <div className="mx-auto h-24 w-24 overflow-hidden rounded-full border-2 border-[#d6e6f7] bg-[#e8f2fc]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={member.fullName}
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#d6e6f7] bg-[#e8f2fc] text-[#0a5cc8]"
      aria-hidden="true"
    >
      <User className="h-12 w-12" strokeWidth={1.75} />
    </div>
  );
}

export function MembersDirectory({ lang }: { lang: 'en' | 'bn' }) {
  const bn = lang === 'bn';

  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [categories, setCategories] = useState<DirectoryCategory[]>([]);
  const [items, setItems] = useState<DirectoryMember[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Autocomplete dropdown state
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const [suggestions, setSuggestions] = useState<DirectoryMember[]>([]);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeSuggestIndex, setActiveSuggestIndex] = useState(-1);
  const skipNextDebounceRef = useRef(false);

  // Close autocomplete dropdown on outside click
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  // Debounced live search for the members grid + database autocomplete
  useEffect(() => {
    if (skipNextDebounceRef.current) {
      skipNextDebounceRef.current = false;
      return;
    }

    const trimmed = input.trim();
    const timer = window.setTimeout(() => {
      setSearch(trimmed);
      setPage(1);
    }, 250);

    return () => window.clearTimeout(timer);
  }, [input]);

  // Fetch autocomplete suggestions across all categories from the database
  useEffect(() => {
    const trimmed = input.trim();
    if (!trimmed) {
      setSuggestions([]);
      setSuggestLoading(false);
      setActiveSuggestIndex(-1);
      return;
    }

    let alive = true;
    setSuggestLoading(true);
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams({
        category: 'all',
        search: trimmed,
        page: '1',
        pageSize: '8',
      });
      clientApi<DirectoryResponse>(`/public/members/directory?${params.toString()}`)
        .then((res) => {
          if (!alive) return;
          setSuggestions(Array.isArray(res.items) ? res.items : []);
          setActiveSuggestIndex(-1);
          setSuggestLoading(false);
        })
        .catch(() => {
          if (!alive) return;
          setSuggestions([]);
          setSuggestLoading(false);
        });
    }, 180);

    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [input]);

  // Main directory query for the active tab & search term
  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');

    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(PAGE_SIZE),
    });
    if (activeCategory) params.set('category', activeCategory);
    if (search.trim()) params.set('search', search.trim());

    clientApi<DirectoryResponse>(`/public/members/directory?${params.toString()}`)
      .then((res) => {
        if (!alive) return;
        const cats = Array.isArray(res.categories) ? res.categories : [];
        setCategories(cats);

        if (!activeCategory && cats.length > 0) {
          setActiveCategory(cats[0].key);
          return;
        }

        // If searching and the current tab has 0 matches but another tab has matches, switch automatically
        if (search.trim() && cats.length > 0) {
          const currentCat = cats.find((c) => c.key === activeCategory);
          const firstWithMatches = cats.find((c) => c.count > 0);
          if ((!currentCat || currentCat.count === 0) && firstWithMatches) {
            setActiveCategory(firstWithMatches.key);
            setPage(1);
            return;
          }
        }

        setItems(Array.isArray(res.items) ? res.items : []);
        setTotal(typeof res.total === 'number' ? res.total : 0);
        setLoading(false);
      })
      .catch((err) => {
        if (!alive) return;
        setError(
          err instanceof Error
            ? err.message
            : bn
              ? 'সদস্য তালিকা লোড করা যায়নি।'
              : 'Could not load members directory.',
        );
        setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [activeCategory, search, page, reloadKey, bn]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const selectSuggestion = (member: DirectoryMember) => {
    skipNextDebounceRef.current = true;
    setInput(member.fullName);
    setSearch(member.fullName);
    setActiveCategory(member.category);
    setPage(1);
    setShowSuggestions(false);
    setActiveSuggestIndex(-1);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeSuggestIndex >= 0 && suggestions[activeSuggestIndex]) {
      selectSuggestion(suggestions[activeSuggestIndex]);
      return;
    }
    skipNextDebounceRef.current = true;
    setSearch(input.trim());
    setPage(1);
    setShowSuggestions(false);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showSuggestions || suggestions.length === 0) {
      if (e.key === 'Escape') setShowSuggestions(false);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveSuggestIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveSuggestIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
      setActiveSuggestIndex(-1);
    }
  };

  const handleCategoryChange = (key: string) => {
    if (key === activeCategory) return;
    setActiveCategory(key);
    setPage(1);
  };

  return (
    <>
      <header className="transparency-hero px-2 md:px-6">
        <div className="mx-auto w-full max-w-[1440px]">
          <p className="transparency-eyebrow">
            {bn ? 'ভলান্টিয়ার বাংলাদেশ ট্রাস্ট' : 'Volunteer Bangladesh Trust'}
          </p>
          <h1>{bn ? 'সদস্য তালিকা' : 'Members Directory'}</h1>
          <p className="transparency-subtitle">
            {bn
              ? 'আমাদের নিবন্ধিত ও অনুমোদিত সদস্যদের তালিকা দেখুন এবং নাম বা সদস্য আইডি দিয়ে খুঁজুন।'
              : 'Browse our registered and approved members and search by name or member ID.'}
          </p>
        </div>
      </header>

      <section className="section-pad bg-[var(--color-mist)] px-2 md:px-6">
        <div className="mx-auto w-full max-w-[1440px]">
          {/* Search bar with database autocomplete */}
          <div ref={searchContainerRef} className="relative">
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center gap-2 rounded-full border border-black/10 bg-white p-1.5 pl-5 shadow-sm transition focus-within:border-[#0a5cc8]/50 focus-within:ring-2 focus-within:ring-[#0a5cc8]/15"
            >
              <Search size={18} className="shrink-0 text-[var(--color-ink-muted)]" />
              <input
                type="text"
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => {
                  if (input.trim()) setShowSuggestions(true);
                }}
                onKeyDown={handleSearchKeyDown}
                autoComplete="off"
                role="combobox"
                aria-expanded={showSuggestions && input.trim().length > 0}
                aria-autocomplete="list"
                aria-controls="member-search-suggestions"
                placeholder={
                  bn
                    ? 'নাম / সদস্য আইডি দিয়ে খুঁজুন'
                    : 'Search by Name / Member ID'
                }
                aria-label={
                  bn
                    ? 'নাম বা সদস্য আইডি দিয়ে খুঁজুন'
                    : 'Search by Name / Member ID'
                }
                className="w-full min-w-0 bg-transparent py-2 text-sm text-[var(--color-ink)] outline-none placeholder:text-[var(--color-ink-muted)]"
              />
              {input && (
                <button
                  type="button"
                  onClick={() => {
                    skipNextDebounceRef.current = true;
                    setInput('');
                    setSearch('');
                    setSuggestions([]);
                    setShowSuggestions(false);
                    setActiveSuggestIndex(-1);
                    setPage(1);
                  }}
                  className="shrink-0 rounded-full px-2.5 py-1 text-xs font-medium text-[var(--color-ink-muted)] hover:bg-black/5 hover:text-[var(--color-ink)]"
                >
                  {bn ? 'মুছুন' : 'Clear'}
                </button>
              )}
              <button
                type="submit"
                className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#0a5cc8] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0849a1]"
              >
                <Search size={15} />
                <span>{bn ? 'খুঁজুন' : 'Search'}</span>
              </button>
            </form>

            {/* Autocomplete suggestions dropdown */}
            {showSuggestions && input.trim().length > 0 && (
              <div
                id="member-search-suggestions"
                role="listbox"
                className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-black/10 bg-white shadow-lg"
              >
                {suggestLoading && suggestions.length === 0 ? (
                  <div className="flex items-center gap-2 px-5 py-4 text-sm text-[var(--color-ink-soft)]">
                    <Loader2 size={15} className="animate-spin text-[#0a5cc8]" />
                    <span>{bn ? 'সদস্য খোঁজা হচ্ছে…' : 'Searching members…'}</span>
                  </div>
                ) : suggestions.length === 0 ? (
                  <div className="px-5 py-4 text-sm text-[var(--color-ink-soft)]">
                    {bn
                      ? `"${input.trim()}" এর সাথে মিলিয়ে কোনো সদস্য পাওয়া যায়নি।`
                      : `No members found matching "${input.trim()}".`}
                  </div>
                ) : (
                  <ul className="max-h-80 divide-y divide-black/5 overflow-y-auto">
                    {suggestions.map((member, idx) => {
                      const active = idx === activeSuggestIndex;
                      const catLabel = bn
                        ? member.categoryLabelBn || member.categoryLabelEn
                        : member.categoryLabelEn;
                      return (
                        <li key={member.id} role="option" aria-selected={active}>
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onMouseEnter={() => setActiveSuggestIndex(idx)}
                            onClick={() => selectSuggestion(member)}
                            className={cn(
                              'flex w-full items-center gap-3 px-4 py-2.5 text-left transition',
                              active ? 'bg-[#edf4fc]' : 'hover:bg-[#f4f8fc]',
                            )}
                          >
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#d6e6f7] bg-[#e8f2fc] text-[#0a5cc8]">
                              {isValidImageSrc(member.photo) ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={member.photo.trim()}
                                  alt={member.fullName}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <User className="h-4 w-4" strokeWidth={2} />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-[#0f2544]">
                                {member.fullName}
                              </p>
                              <p className="truncate text-xs text-[var(--color-ink-soft)]">
                                {catLabel}
                              </p>
                            </div>
                            <span className="shrink-0 rounded-full bg-[#0a5cc8] px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-white">
                              {member.memberId}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Category tabs */}
          {categories.length > 0 && (
            <div className="mt-5 overflow-x-auto rounded-xl border border-black/10 bg-white shadow-sm">
              <div
                role="tablist"
                aria-label={bn ? 'সদস্য শ্রেণি' : 'Member categories'}
                className="grid min-w-[600px] divide-x divide-black/10"
                style={{
                  gridTemplateColumns: `repeat(${categories.length}, minmax(0, 1fr))`,
                }}
              >
                {categories.map((cat) => {
                  const active = cat.key === activeCategory;
                  const label = bn ? cat.labelBn || cat.labelEn : cat.labelEn;
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleCategoryChange(cat.key)}
                      className={cn(
                        'relative flex items-center justify-center gap-2 px-4 py-3.5 text-sm font-semibold transition',
                        active
                          ? 'text-[#0a5cc8]'
                          : 'text-[#2b4260] hover:bg-[#f4f8fc] hover:text-[#0a5cc8]',
                      )}
                    >
                      <CategoryIcon categoryKey={cat.key} active={active} />
                      <span className="truncate">{label}</span>
                      {search.trim() ? (
                        <span
                          className={cn(
                            'rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none',
                            cat.count > 0
                              ? 'bg-[#e8f2fc] text-[#0a5cc8]'
                              : 'bg-black/5 text-[var(--color-ink-muted)]',
                          )}
                        >
                          {cat.count}
                        </span>
                      ) : null}
                      {active && (
                        <span className="absolute inset-x-0 bottom-0 h-[3px] bg-[#0a5cc8]" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Error state */}
          {error && (
            <div
              role="alert"
              className="mt-6 rounded-xl border border-[var(--color-crimson)]/20 bg-white p-6 text-center text-sm text-[var(--color-crimson)] shadow-sm"
            >
              <p>{error}</p>
              <button
                type="button"
                onClick={() => setReloadKey((k) => k + 1)}
                className="mt-3 rounded-lg bg-[#0a5cc8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0849a1]"
              >
                {bn ? 'আবার চেষ্টা করুন' : 'Retry'}
              </button>
            </div>
          )}

          {/* Loading state */}
          {loading && !error && (
            <div className="py-16 text-center text-sm text-[var(--color-ink-soft)]">
              <Loader2 size={22} className="mr-2 inline animate-spin text-[#0a5cc8]" />
              {bn ? 'লোড হচ্ছে…' : 'Loading members…'}
            </div>
          )}

          {/* Empty state */}
          {!loading && !error && items.length === 0 && (
            <div className="mt-6 rounded-2xl border border-black/5 bg-white px-6 py-14 text-center shadow-sm">
              <Users size={36} className="mx-auto text-[var(--color-ink-muted)]" />
              <p className="mt-3 text-sm font-medium text-[var(--color-ink-soft)]">
                {search
                  ? bn
                    ? `"${search}" এর সাথে মিলিয়ে কোনো সদস্য পাওয়া যায়নি।`
                    : `No members found matching "${search}".`
                  : bn
                    ? 'এই শ্রেণিতে এখনও কোনো অনুমোদিত সদস্য নেই।'
                    : 'No approved members found in this category yet.'}
              </p>
            </div>
          )}

          {/* 3-column Member Grid */}
          {!loading && !error && items.length > 0 && (
            <>
              <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((member) => {
                  const categoryLabel = bn
                    ? member.categoryLabelBn || member.categoryLabelEn
                    : member.categoryLabelEn;
                  return (
                    <article
                      key={member.id}
                      className="relative flex flex-col items-center rounded-2xl border border-black/10 bg-white px-5 pb-6 pt-8 text-center shadow-sm transition hover:-translate-y-0.5 hover:border-[#0a5cc8]/30 hover:shadow-md"
                    >
                      <span className="absolute right-3.5 top-3.5 rounded-full bg-[#0a5cc8] px-3 py-1 text-[11px] font-bold tracking-wide text-white shadow-xs">
                        {member.memberId}
                      </span>
                      <MemberAvatar member={member} />
                      <h2 className="mt-4 line-clamp-2 text-lg font-bold text-[#0f2544]">
                        {member.fullName}
                      </h2>
                      <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
                        {categoryLabel}
                      </p>
                    </article>
                  );
                })}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-xl border border-black/10 bg-white px-4 py-2 text-sm font-semibold text-[var(--color-ink)] transition hover:border-[#0a5cc8]/40 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <ChevronLeft size={16} />
                    {bn ? 'পূর্ববর্তী' : 'Previous'}
                  </button>
                  <span className="text-sm font-medium text-[var(--color-ink-soft)]">
                    {bn ? `পৃষ্ঠা ${page} / ${totalPages}` : `Page ${page} of ${totalPages}`}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 rounded-xl border border-black/10 bg-white px-4 py-2 text-sm font-semibold text-[var(--color-ink)] transition hover:border-[#0a5cc8]/40 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {bn ? 'পরবর্তী' : 'Next'}
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
}
