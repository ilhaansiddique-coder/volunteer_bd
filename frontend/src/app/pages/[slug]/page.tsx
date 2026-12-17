import { notFound } from 'next/navigation';
import { AboutPageContent } from '@/components/about-page-content';
import { PageLayoutCanvas } from '@/components/page-layout-canvas';
import { getNavigationPage, getSiteSettings } from '@/lib/get-site';
import { pickField } from '@/lib/lang';
import { getServerLang } from '@/lib/server-lang';

export default async function NavigationPageRoute({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const [{ slug }, lang] = await Promise.all([params, getServerLang()]);
  const page = await getNavigationPage(slug);
  if (!page) notFound();
  const title = pickField(lang, page.titleEn, page.titleBn);
  if (page.publishedLayout) {
    const usesSiteFacts = page.publishedLayout.rows.some((row) =>
      row.columns.some((column) => column.blocks.some((block) => block.type === 'site-facts')),
    );
    const siteFacts = usesSiteFacts ? await getSiteSettings() : undefined;
    return (
      <PageLayoutCanvas
        layout={page.publishedLayout}
        title={title}
        lang={lang}
        pageSlug={slug}
        siteFacts={siteFacts}
      />
    );
  }
  if (slug === 'about-us') return <AboutPageContent />;
  const body = pickField(lang, page.bodyEn, page.bodyBn);

  return (
    <>
      <section className="page-hero-section border-b border-black/5 bg-[var(--color-primary-darker)] text-white">
        <div className="container-site px-6 pb-10 pt-28 text-center sm:pb-14 sm:pt-36">
          <h1 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        </div>
      </section>
      {body ? (
        <section className="section-pad-sm">
          <div className="container-site max-w-3xl">
            <p className="whitespace-pre-line text-base leading-relaxed text-[var(--color-ink-soft)]">
              {body}
            </p>
          </div>
        </section>
      ) : null}
    </>
  );
}
