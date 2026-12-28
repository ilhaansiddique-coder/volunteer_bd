import { notFound } from 'next/navigation';
import { AlbumDetail } from '@/components/album-gallery';
import { serverFetch } from '@/lib/api';
import { getServerLang } from '@/lib/server-lang';
import type { GalleryAlbum } from '@/lib/album-gallery';
export const dynamic = 'force-dynamic';
export default async function AlbumPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [album, lang] = await Promise.all([serverFetch<GalleryAlbum>('/albums/' + encodeURIComponent(slug)).catch(() => null), getServerLang()]);
  if (!album) notFound();
  return <AlbumDetail album={album} lang={lang} />;
}
