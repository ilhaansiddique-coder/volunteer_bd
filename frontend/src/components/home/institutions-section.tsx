import { SectionHeader } from '@/components/ui/button';
import { assetUrl } from '@/lib/api';
import { getCmsStyles } from '@/lib/cms-style';
import { getServerLang } from '@/lib/server-lang';
import type { Institution } from '@/types';

export async function InstitutionsSection({ institutions }: { institutions: Institution[] }) {
  const lang = await getServerLang();
  if (!institutions?.length) return null;

  const bn = lang === 'bn';

  return (
    <section className="bg-white py-12 sm:py-14">
      <div className="container-site">
        <SectionHeader
          title={bn ? 'আমাদের প্রতিষ্ঠান' : 'Our Institutions'}
          subtitle={
            bn
              ? 'শিক্ষা, দক্ষতা উন্নয়ন ও গবেষণায় নিবেদিত আমাদের সহযোগী প্রতিষ্ঠানসমূহ'
              : 'Our dedicated institutions serving education, skills, and community growth'
          }
        />

        <div className="mx-auto mt-10 flex max-w-4xl flex-wrap items-center justify-center gap-8 sm:gap-12">
          {institutions.map((inst) => {
            const { containerStyle, titleStyle } = getCmsStyles(inst.style);
            return (
              <a
                key={inst.id}
                href={inst.website}
                target="_blank"
                rel="noreferrer"
                className="group flex items-center gap-3 rounded-xl px-4 py-2.5 transition-all hover:bg-[var(--color-mist)]"
                style={containerStyle}
              >
                {inst.logo ? (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white p-1 shadow-xs ring-1 ring-black/5">
                    <img src={assetUrl(inst.logo)} alt={inst.name} className="h-full w-full object-contain" />
                  </div>
                ) : null}
                <span
                  className="max-w-[200px] text-sm font-bold leading-snug text-[var(--color-ink)] transition-colors group-hover:text-[#008e48]"
                  style={titleStyle}
                >
                  {inst.name}
                </span>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}
