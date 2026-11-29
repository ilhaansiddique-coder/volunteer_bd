import Link from 'next/link';
import { PageHero } from '@/components/page-hero';
import { Icon } from '@/components/icon';
import { assetUrl } from '@/lib/api';
import { getCmsStyles } from '@/lib/cms-style';
import { getActivities } from '@/lib/get-site';
import { pickField } from '@/lib/lang';
import { getServerLang } from '@/lib/server-lang';

export default async function ActivitiesPage() {
  const lang = await getServerLang();
  const activities = await getActivities();

  return (
    <>
      <PageHero
        title={lang === 'bn' ? 'ইভেন্ট ও প্রোগ্রাম' : 'Event & Program'}
        subtitle={
          lang === 'bn'
            ? 'শিক্ষা, দুর্যোগ ত্রাণ, স্বাস্থ্যসেবা ও স্বেচ্ছাসেবার মাধ্যমে দেশব্যাপী আমাদের চলমান উদ্যোগ।'
            : 'Charitable events, community drives, and ongoing programmes across Bangladesh.'
        }
      />
      <section className="section-pad">
        <div className="container-site grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {activities.map((activity) => {
            const title = pickField(lang, activity.titleEn, activity.titleBn);
            const tag = pickField(lang, activity.tagEn, activity.tagBn);
            const excerpt = pickField(lang, activity.excerptEn, activity.excerptBn);
            const { containerStyle, titleStyle, bodyStyle, accentBgStyle, accentTextStyle } = getCmsStyles(activity.style);
            return (
              <Link
                key={activity.slug}
                href={`/activities/${activity.slug}`}
                className="group overflow-hidden rounded-2xl border border-black/5 bg-white shadow-[var(--shadow-card)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-card-hover)]"
                style={containerStyle}
              >
                <div className="relative h-52 overflow-hidden">
                  <img
                    src={assetUrl(activity.image)}
                    alt={title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {tag ? (
                    <span className="absolute left-4 top-4 rounded-full bg-[var(--color-primary)] px-3 py-1 text-xs font-bold text-white" style={accentBgStyle}>
                      {tag}
                    </span>
                  ) : null}
                </div>
                <div className="p-5">
                  <div className="mb-2 flex flex-wrap items-center gap-1.5">
                    {activity.startDate ? (
                      <span className="rounded bg-[var(--color-mist)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-ink-soft)]">
                        {new Date(activity.startDate).toLocaleDateString('en-US', { dateStyle: 'medium', timeZone: activity.timezone || 'Asia/Dhaka' })}
                      </span>
                    ) : null}
                    {activity.registrationEnabled ? (
                      <span className="rounded bg-[var(--color-primary-light)] px-2 py-0.5 text-[11px] font-bold text-[var(--color-primary-dark)]">
                        {lang === 'bn' ? 'নিবন্ধন খোলা' : 'Registration Open'}
                      </span>
                    ) : null}
                  </div>
                  <h2 className="line-clamp-2 text-lg font-bold" style={titleStyle}>
                    {title}
                  </h2>
                  {excerpt ? (
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[var(--color-ink-soft)]" style={bodyStyle}>
                      {excerpt}
                    </p>
                  ) : null}
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[var(--color-primary)]" style={accentTextStyle}>
                    {lang === 'bn' ? 'বিস্তারিত' : 'Read More'} <Icon name="arrow-right" size={16} />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </>
  );
}
