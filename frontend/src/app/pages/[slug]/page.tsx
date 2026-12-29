import { notFound } from "next/navigation";
import { BlogPostGrid } from "@/components/blog/blog-post-grid";
import { AboutPageContent } from "@/components/about-page-content";
import { AdvisoryCouncilBoard } from "@/components/advisory-council-board";
import { BoardOfTrusteesBoard } from "@/components/board-of-trustees-board";
import { CareerCirculars } from "@/components/career-circulars";
import { FeedbackPage } from "@/components/feedback-page";
import { FinancialReports } from "@/components/financial-reports";
import { AnnualReports } from "@/components/annual-reports";
import { ReportLibrary } from "@/components/report-library";
import { AlbumGallery } from "@/components/album-gallery";
import { ApprovalsBoard } from "@/components/approvals-board";
import { MediaCoverageBoard } from "@/components/media-coverage-board";
import { MembersDirectory } from "@/components/members-directory";
import { NoticesBoard } from "@/components/notices-board";
import { CommitteeBoard } from "@/components/committee-board";
import { CollectionBoard } from "@/components/collection-board";
import { TransparencyHeader } from "@/components/transparency-layout";
import { PageHero } from "@/components/page-hero";
import { PageLayoutCanvas } from "@/components/page-layout-canvas";
import { getBlogs, getNavigationPage, getSiteSettings } from "@/lib/get-site";
import { pickField } from "@/lib/lang";
import { getServerLang } from "@/lib/server-lang";

type RouteProps = { params: Promise<{ slug: string }> };

export default async function NavigationPageRoute(props: RouteProps) {
  return renderNavigationPage(props);
}

async function renderNavigationPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const [{ slug }, lang] = await Promise.all([params, getServerLang()]);
  if (slug === "photo-gallery") return <AlbumGallery key="media" lang={lang} />;
  if (slug === "video-gallery") return <AlbumGallery key="video" lang={lang} initialType="video" />;
  if (slug === "media-coverage") return <MediaCoverageBoard lang={lang} />;
  if (slug === "notices") return <NoticesBoard lang={lang} />;
  if (slug === "donations-expenditure") return <ReportLibrary lang={lang} kind="grants" />;
  if (slug === "annual-activity-reports") return <AnnualReports lang={lang} />;
  if (slug === "financial-reports") return <FinancialReports lang={lang} />;
  if (slug === "complaints-suggestions") return <FeedbackPage lang={lang} />;
  if (slug === "career-opportunities") return <CareerCirculars lang={lang} />;
  if (slug === "internship-opportunities") return <CareerCirculars lang={lang} kind="internship" />;
  if (slug === "volunteer-recruitment") return <CareerCirculars lang={lang} kind="volunteer" />;
  if (slug === "approval-registration") return <ApprovalsBoard lang={lang} />;
  if (slug === "advisory-council") return <AdvisoryCouncilBoard lang={lang} />;
  if (slug === "board-of-trustees") return <BoardOfTrusteesBoard lang={lang} />;
  if (slug === "central-committee") return <CommitteeBoard type="central" lang={lang} />;
  if (slug === "district-upazila-committees") return <CommitteeBoard type="district-upazila" lang={lang} />;
  if (slug === "previous-committee") return <CommitteeBoard type="previous" lang={lang} />;
  if (slug === "publications-brochures" || slug === "publications") return <CollectionBoard type="publications" lang={lang} />;
  if (slug === "achievements" || slug === "achievements-success-stories") return <CollectionBoard type="achievements" lang={lang} />;
  if (slug === "policies-guidelines") return <CollectionBoard type="policies" lang={lang} />;
  if (slug === "members-directory") return <MembersDirectory lang={lang} />;
  const page = await getNavigationPage(slug);
  if (!page) notFound();
  const title = pickField(lang, page.titleEn, page.titleBn);
  const compact = slug === "policies-guidelines";
  if (compact) {
    if (page.publishedLayout) {
      const usesSiteFacts = page.publishedLayout.rows.some((row) =>
        row.columns.some((column) => column.blocks.some((block) => block.type === "site-facts")),
      );
      return <PageLayoutCanvas layout={page.publishedLayout} title={title} lang={lang} pageSlug={slug}
        siteFacts={usesSiteFacts ? await getSiteSettings() : undefined} compact />;
    }
    const body = pickField(lang, page.bodyEn, page.bodyBn);
    return <>
      <TransparencyHeader title={title} eyebrow={lang === 'bn' ? 'স্বচ্ছতা ও জবাবদিহিতা' : 'Transparency & Accountability'} />
      {body && <section className="transparency-shell transparency-content">
        <div className="transparency-cms-row whitespace-pre-line leading-relaxed text-[var(--color-ink-soft)]">{body}</div>
      </section>}
    </>;
  }

  if (slug === "blog-articles") {
    const posts = await getBlogs();
    const body = pickField(lang, page.bodyEn, page.bodyBn);
    const layout = page.publishedLayout
      ? {
          ...page.publishedLayout,
          hero: {
            variant: page.publishedLayout.hero?.variant ?? "light",
            subtitleEn: page.publishedLayout.hero?.subtitleEn || page.bodyEn,
            subtitleBn: page.publishedLayout.hero?.subtitleBn || page.bodyBn,
          },
        }
      : null;

    return (
      <>
        {layout ? (
          <PageLayoutCanvas
            layout={layout}
            title={title}
            lang={lang}
            pageSlug={slug}
          />
        ) : (
          <PageHero title={title} subtitle={body || undefined} />
        )}
        <section className="section-pad">
          <div className="container-site">
            {posts.length ? (
              <BlogPostGrid posts={posts} listing />
            ) : (
              <p className="py-12 text-center text-sm text-[var(--color-ink-muted)]">
                {lang === "bn"
                  ? "এখনও কোনো প্রকাশিত ব্লগ নেই।"
                  : "There are no published articles yet."}
              </p>
            )}
          </div>
        </section>
      </>
    );
  }

  if (page.publishedLayout) {
    const usesSiteFacts = page.publishedLayout.rows.some((row) =>
      row.columns.some((column) =>
        column.blocks.some((block) => block.type === "site-facts"),
      ),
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
  if (slug === "about-us") return <AboutPageContent />;
  const body = pickField(lang, page.bodyEn, page.bodyBn);

  return (
    <>
      <section className="page-hero-section border-b border-black/5 bg-[var(--color-primary-darker)] text-white">
        <div className="container-site px-6 pb-10 pt-28 text-center sm:pb-14 sm:pt-36">
          <h1 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">
            {title}
          </h1>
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
