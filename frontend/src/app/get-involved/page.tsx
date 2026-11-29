import { PageHero } from '@/components/page-hero';
import { ApplicationForm } from '@/components/application-form';
import { getServerLang } from '@/lib/server-lang';

export default async function GetInvolvedPage({
  searchParams,
}: {
  searchParams: Promise<{ active?: string }>;
}) {
  const lang = await getServerLang();
  const { active } = await searchParams;

  return (
    <>
      <PageHero
        title={lang === 'bn' ? 'যুক্ত হন' : 'Get Involved'}
        subtitle={
          lang === 'bn'
            ? 'আপনার সময়, দক্ষতা ও সহযোগিতা মানবিক সেবা ও বাংলাদেশের কল্যাণকে এগিয়ে নিয়ে যায়।'
            : 'Every bit of support — time, skill, or contribution — powers community service and relief across Bangladesh.'
        }
      />
      <section className="section-pad">
        <div className="container-site max-w-2xl">
          <ApplicationForm initialTab={active} />
        </div>
      </section>
    </>
  );
}
