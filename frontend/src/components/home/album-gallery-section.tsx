import Link from 'next/link';
import { AlbumCard } from '@/components/album-card';
import { serverFetch } from '@/lib/api';
import { getServerLang } from '@/lib/server-lang';
import type { GalleryList } from '@/lib/album-gallery';
import { SectionHeader } from '@/components/ui/button';

export async function AlbumGallerySection() {
  const lang = await getServerLang();
  const data = await serverFetch<GalleryList>('/home/gallery').catch(() => null);
  if (!data?.items.length) return null;
  return <section className="bg-white py-9 sm:py-12"><div className="container-site">
    <SectionHeader title={lang === 'bn' ? 'ফটো ও ভিডিও গ্যালারি' : 'Featured Media Gallery'}
      subtitle={lang === 'bn' ? 'আমাদের কার্যক্রমের কিছু মুহূর্ত' : 'Moments from our programmes and community initiatives'} />
    <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{data.items.map(a => <AlbumCard key={a.id} album={a} lang={lang} />)}</div>
    <div className="mt-7 text-center"><Link href="/pages/photo-gallery" className="inline-block rounded-xl bg-green-700 px-5 py-3 text-sm font-bold text-white">{lang === 'bn' ? 'সব অ্যালবাম দেখুন' : 'View all albums'}</Link></div>
  </div></section>;
}
