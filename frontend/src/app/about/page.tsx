import { AboutPageContent } from '@/components/about-page-content';
import { PageLayoutCanvas } from '@/components/page-layout-canvas';
import { getNavigationPage, getSiteSettings } from '@/lib/get-site';
import { pickField } from '@/lib/lang';
import { getServerLang } from '@/lib/server-lang';

export default async function AboutPage() {
  const page = await getNavigationPage('about-us');
  if (page?.publishedLayout) {
    const lang = await getServerLang();
    const title = pickField(lang, page.titleEn, page.titleBn);
    const usesSiteFacts = page.publishedLayout.rows.some((row) =>
      row.columns.some((column) => column.blocks.some((block) => block.type === 'site-facts')),
    );
    const siteFacts = usesSiteFacts ? await getSiteSettings() : undefined;
    return (
      <PageLayoutCanvas
        layout={page.publishedLayout}
        title={title}
        lang={lang}
        pageSlug={page.slug}
        siteFacts={siteFacts}
      />
    );
  }
  return <AboutPageContent />;
}