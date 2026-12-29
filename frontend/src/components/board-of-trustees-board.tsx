'use client';

import { useEffect, useState } from 'react';
import { Loader2, User, Users } from 'lucide-react';
import { clientApi } from '@/lib/api';

interface TrusteeMember {
  id: string;
  memberId: string;
  fullName: string;
  designation: string;
  designationBn: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  photo: string | null;
  fbLink: string | null;
  displayOrder: number;
}

function isValidImageSrc(src: string | null | undefined): src is string {
  if (!src) return false;
  return /^(data:image\/(png|jpeg|jpg|webp|gif);base64,|https?:\/\/|\/)/i.test(src.trim());
}

function TrusteeAvatar({ member }: { member: TrusteeMember }) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = !imgFailed && isValidImageSrc(member.photo) ? member.photo.trim() : null;

  return (
    <div className="relative z-10 mx-auto h-36 w-36 overflow-hidden rounded-full border-4 border-white bg-[#e8f2fc] shadow-sm">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={member.fullName}
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-[#0a5cc8]">
          <User className="h-16 w-16" strokeWidth={1.6} />
        </div>
      )}
    </div>
  );
}

function normalizeUrl(url: string) {
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function BoardOfTrusteesBoard({ lang }: { lang: 'en' | 'bn' }) {
  const bn = lang === 'bn';
  const [items, setItems] = useState<TrusteeMember[] | null>(null);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let alive = true;
    setItems(null);
    setError('');

    clientApi<TrusteeMember[]>('/public/board-of-trustees')
      .then((res) => {
        if (!alive) return;
        setItems(Array.isArray(res) ? res : []);
      })
      .catch((err) => {
        if (!alive) return;
        setError(
          err instanceof Error
            ? err.message
            : bn
              ? 'ট্রাস্টি বোর্ডের তথ্য লোড করা যায়নি।'
              : 'Could not load Board of Trustees.',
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
          <h1>{bn ? 'ট্রাস্টি বোর্ড' : 'Board of Trustees'}</h1>
          <p className="transparency-subtitle">
            {bn
              ? 'আমাদের সংগঠনের সম্মানিত ট্রাস্টি বোর্ড সদস্যদের নাম, পদবি, ইমেইল ও প্রতিষ্ঠানের তথ্য।'
              : 'Meet the trustees providing governance and oversight for our organization.'}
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
                  ? 'এখনও কোনো ট্রাস্টি বোর্ড সদস্য যুক্ত করা হয়নি।'
                  : 'No Board of Trustees members have been added yet.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {items.map((member) => {
                const designation = bn
                  ? member.designationBn || member.designation
                  : member.designation;
                return (
                  <article
                    key={member.id}
                    className="relative overflow-hidden rounded-xl border border-black/10 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    {/* Decorative top-left light-blue diagonal stripes matching design */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -left-8 -top-6 h-24 w-40 -rotate-[25deg] opacity-60"
                    >
                      <div className="h-3.5 w-full rounded-full bg-[#b8daf8]" />
                      <div className="mt-3 h-3.5 w-full rounded-full bg-[#d3e8fb]" />
                    </div>

                    <div className="pt-2">
                      <TrusteeAvatar member={member} />
                    </div>

                    <div className="mt-6 text-left">
                      <h2 className="text-lg font-bold text-[#0f2544]">
                        {member.fullName}
                      </h2>

                      <dl className="mt-3 space-y-1.5 text-sm text-[var(--color-ink-soft)]">
                        <div>
                          <dt className="inline font-semibold text-[var(--color-ink)]">
                            {bn ? 'পদবি: ' : 'Designation: '}
                          </dt>
                          <dd className="inline">{designation}</dd>
                        </div>

                        {member.email ? (
                          <div className="break-all">
                            <dt className="inline font-semibold text-[var(--color-ink)]">
                              {bn ? 'ইমেইল: ' : 'Email: '}
                            </dt>
                            <dd className="inline">
                              <a
                                href={`mailto:${member.email}`}
                                className="hover:text-[#0a5cc8] hover:underline"
                              >
                                {member.email}
                              </a>
                            </dd>
                          </div>
                        ) : null}

                        {member.phone ? (
                          <div>
                            <dt className="inline font-semibold text-[var(--color-ink)]">
                              {bn ? 'ফোন: ' : 'Phone: '}
                            </dt>
                            <dd className="inline">
                              <a
                                href={`tel:${member.phone}`}
                                className="hover:text-[#0a5cc8] hover:underline"
                              >
                                {member.phone}
                              </a>
                            </dd>
                          </div>
                        ) : null}

                        {member.company ? (
                          <div>
                            <dt className="inline font-semibold text-[var(--color-ink)]">
                              {bn ? 'প্রতিষ্ঠান: ' : 'Company: '}
                            </dt>
                            <dd className="inline">{member.company}</dd>
                          </div>
                        ) : null}
                      </dl>

                      {member.fbLink ? (
                        <div className="mt-4 flex items-center gap-2 text-sm text-[var(--color-ink-soft)]">
                          <span>{bn ? 'অনুসরণ করুন:' : 'Follow:'}</span>
                          <a
                            href={normalizeUrl(member.fbLink)}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${member.fullName} Facebook`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#e8f2fc] text-xs font-bold text-[#0a5cc8] transition hover:bg-[#0a5cc8] hover:text-white"
                          >
                            f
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
      </section>
    </>
  );
}
