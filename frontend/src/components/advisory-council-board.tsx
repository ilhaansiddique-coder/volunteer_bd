'use client';

import { useEffect, useState } from 'react';
import { Building2, Loader2, Mail, User, Users } from 'lucide-react';
import { BASE_PATH, clientApi } from '@/lib/api';
import type { Advisor, AdvisorList } from '@/lib/advisory-council';

function AdvisorAvatar({ advisor, name }: { advisor: Advisor; name: string }) {
  const [imgFailed, setImgFailed] = useState(false);
  const hasPhoto = Boolean(advisor.photoMime) && !imgFailed;

  if (hasPhoto) {
    return (
      <div className="mx-auto h-28 w-28 overflow-hidden rounded-full border-2 border-[var(--color-primary-light)] bg-[var(--color-mist)] shadow-xs">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`${BASE_PATH}/api/v1/advisory-council/${advisor.id}/photo`}
          alt={name}
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className="mx-auto flex h-28 w-28 items-center justify-center rounded-full border-2 border-[var(--color-primary-light)] bg-[var(--color-primary-lighter)] text-[var(--color-primary)]"
      aria-hidden="true"
    >
      <User className="h-12 w-12" strokeWidth={1.75} />
    </div>
  );
}

export function AdvisoryCouncilBoard({ lang }: { lang: 'en' | 'bn' }) {
  const bn = lang === 'bn';
  const [items, setItems] = useState<Advisor[] | null>(null);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let alive = true;
    setItems(null);
    setError('');

    clientApi<AdvisorList>('/advisory-council?pageSize=50')
      .then((res) => {
        if (!alive) return;
        setItems(Array.isArray(res?.items) ? res.items : []);
      })
      .catch((err) => {
        if (!alive) return;
        setError(
          err instanceof Error
            ? err.message
            : bn
              ? 'উপদেষ্টা পরিষদের তথ্য লোড করা যায়নি।'
              : 'Could not load advisory council members.',
        );
      });

    return () => {
      alive = false;
    };
  }, [reloadKey, bn]);

  return (
    <>
      <header className="transparency-hero px-2 md:px-6">
        <div className="mx-auto w-full max-w-[1440px]">
          <p className="transparency-eyebrow">
            {bn ? 'ভলান্টিয়ার বাংলাদেশ ট্রাস্ট' : 'Volunteer Bangladesh Trust'}
          </p>
          <h1>{bn ? 'উপদেষ্টা পরিষদ' : 'Advisory Council'}</h1>
          <p className="transparency-subtitle">
            {bn
              ? 'আমাদের সংগঠনের সম্মানিত উপদেষ্টা পরিষদের সদস্যদের সাথে পরিচিত হোন।'
              : 'Meet the distinguished members guiding our mission and governance.'}
          </p>
        </div>
      </header>

      <section className="section-pad bg-[var(--color-mist)] px-2 md:px-6">
        <div className="mx-auto w-full max-w-[1440px]">
          {error ? (
            <div
              role="alert"
              className="rounded-2xl border border-[var(--color-crimson)]/20 bg-white p-8 text-center text-sm text-[var(--color-crimson)] shadow-sm"
            >
              <p>{error}</p>
              <button
                type="button"
                onClick={() => setReloadKey((k) => k + 1)}
                className="mt-4 rounded-xl bg-[var(--color-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--color-primary-dark)]"
              >
                {bn ? 'আবার চেষ্টা করুন' : 'Retry'}
              </button>
            </div>
          ) : !items ? (
            <div className="py-16 text-center text-sm text-[var(--color-ink-soft)]">
              <Loader2 size={22} className="mr-2 inline animate-spin text-[var(--color-primary)]" />
              {bn ? 'লোড হচ্ছে…' : 'Loading…'}
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-2xl border border-black/5 bg-white px-6 py-14 text-center shadow-sm">
              <Users size={36} className="mx-auto text-[var(--color-ink-muted)]" />
              <p className="mt-3 text-sm font-medium text-[var(--color-ink-soft)]">
                {bn
                  ? 'এখনও কোনো উপদেষ্টা পরিষদের সদস্য যুক্ত করা হয়নি।'
                  : 'No advisory council members have been added yet.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {items.map((advisor) => {
                const name = bn
                  ? advisor.nameBn || advisor.nameEn
                  : advisor.nameEn || advisor.nameBn;
                const designation = bn
                  ? advisor.designationBn || advisor.designationEn
                  : advisor.designationEn || advisor.designationBn;
                const organization = bn
                  ? advisor.organizationBn || advisor.organizationEn
                  : advisor.organizationEn || advisor.organizationBn;

                return (
                  <article
                    key={advisor.id}
                    className="flex flex-col items-center rounded-2xl border border-black/10 bg-white px-6 py-8 text-center shadow-sm transition hover:-translate-y-0.5 hover:border-[var(--color-primary)]/30 hover:shadow-md"
                  >
                    <AdvisorAvatar advisor={advisor} name={name} />
                    <h2 className="mt-5 text-lg font-bold text-[var(--color-ink)]">
                      {name}
                    </h2>
                    <p className="mt-1 text-sm font-semibold text-[var(--color-primary-dark)]">
                      {designation}
                    </p>
                    <p className="mt-2 inline-flex items-center justify-center gap-1.5 text-sm text-[var(--color-ink-soft)]">
                      <Building2 size={14} className="shrink-0 text-[var(--color-ink-muted)]" />
                      <span>{organization}</span>
                    </p>
                    {advisor.emailPublic && advisor.email ? (
                      <a
                        href={`mailto:${advisor.email}`}
                        className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[var(--color-primary)]/20 bg-[var(--color-primary-lighter)] px-3.5 py-1.5 text-xs font-semibold text-[var(--color-primary-dark)] transition hover:bg-[var(--color-primary-light)]"
                      >
                        <Mail size={13} />
                        <span className="truncate">{advisor.email}</span>
                      </a>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
