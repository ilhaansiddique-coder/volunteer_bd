import { notFound } from 'next/navigation';
import { EventInteractivePanel } from '@/components/events/event-interactive-panel';
import { PageHero } from '@/components/page-hero';
import { assetUrl } from '@/lib/api';
import { getCmsStyles } from '@/lib/cms-style';
import { getActivityBySlugSafe } from '@/lib/get-site';
import { pickField } from '@/lib/lang';
import { getServerLang } from '@/lib/server-lang';

export default async function ActivityDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const lang = await getServerLang();
  const activity = await getActivityBySlugSafe(slug);
  if (!activity) notFound();

  const title = pickField(lang, activity.titleEn, activity.titleBn);
  const tag = pickField(lang, activity.tagEn, activity.tagBn);
  const excerpt = pickField(lang, activity.excerptEn, activity.excerptBn);
  const content = pickField(lang, activity.contentEn, activity.contentBn);
  const { containerStyle, bodyStyle, accentBgStyle } = getCmsStyles(activity.style);

  return (
    <>
      <PageHero title={title} subtitle={tag || undefined} />
      <section className="section-pad" style={containerStyle}>
        <div className="container-site grid gap-10 lg:grid-cols-[1.25fr_0.95fr]">
          <article>
            {activity.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={assetUrl(activity.image)}
                alt={title}
                className="mb-8 h-72 w-full rounded-2xl object-cover sm:h-96"
              />
            ) : null}
            {excerpt ? (
              <p className="mb-5 text-lg font-semibold leading-relaxed text-[var(--color-ink)]">
                {excerpt}
              </p>
            ) : null}
            <div
              className="whitespace-pre-line text-base leading-relaxed text-[var(--color-ink-soft)]"
              style={bodyStyle}
            >
              {content}
            </div>
          </article>

          <aside className="h-fit">
            <EventInteractivePanel activity={activity} accentStyle={accentBgStyle} />
          </aside>
        </div>
      </section>
    </>
  );
}
