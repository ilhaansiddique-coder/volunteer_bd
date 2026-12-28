import { permanentRedirect } from 'next/navigation';
export default async function OldAlbumPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  permanentRedirect('/pages/photo-gallery/' + encodeURIComponent(slug));
}
