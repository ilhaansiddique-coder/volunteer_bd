import Link from 'next/link';
import { PageHero } from '@/components/page-hero';
import { assetUrl } from '@/lib/api';
import { getLandingPages } from '@/lib/get-site';
import { pickField } from '@/lib/lang';
import { getServerLang } from '@/lib/server-lang';

export default async function CampaignsDirectoryPage() {
  const lang = await getServerLang();
  const bn = lang === 'bn';
  const pages = await getLandingPages();

  return (
    <>
      <PageHero
        title={bn ? 'ক্যাম্পেইন ও ইভেন্ট পেজসমূহ' : 'Campaigns & Special Events'}
        subtitle={
          bn
            ? 'আমাদের চলমান বিশেষ ক্যাম্পেইন, সফর ও নিবন্ধন পেজসমূহ।'
            : 'Explore our published campaign pages, drives, and special events.'
        }
      />
      <section className="section-pad">
        <div className="container-site grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {pages.map((p) => {
            const title = pickField(lang, p.titleEn, p.titleBn);
            const subtitle = pickField(lang, p.subtitleEn, p.subtitleBn);
            const cover = p.coverPhoto
              ? /^data:image/.test(p.coverPhoto)
                ? p.coverPhoto
                : assetUrl(p.coverPhoto)
              : p.slug === 'saint-martin-trip-2026'
                ? assetUrl('/images/landing/saint-martin-hero.jpg')
                : '';
            return (
              <Link
                key={p.id}
                href={`/l/${p.slug}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-black/5 bg-white shadow-[var(--shadow-card)] transition-all hover:-translate-y-1 hover:shadow-[var(--shadow-card-hover)]"
              >
                {cover ? (
                  <div className="aspect-[16/10] overflow-hidden bg-[var(--color-mist)]">
                    <img
                      src={cover}
                      alt={title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                ) : null}
                <div className="flex flex-1 flex-col p-5">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">
                    {bn ? 'ক্যাম্পেইন' : 'Campaign'}
                  </span>
                  <h2 className="mt-1.5 line-clamp-2 text-lg font-bold text-[var(--color-ink)]">{title}</h2>
                  {subtitle ? (
                    <p className="mt-2 line-clamp-3 text-sm text-[var(--color-ink-soft)]">{subtitle}</p>
                  ) : null}
                </div>
              </Link>
            );
          })}
          {pages.length === 0 ? (
            <p className="col-span-full text-center text-sm text-[var(--color-ink-muted)]">
              {bn ? 'কোনো প্রকাশিত ক্যাম্পেইন নেই।' : 'No published campaign pages yet.'}
            </p>
          ) : null}
        </div>
      </section>
    </>
  );
}
