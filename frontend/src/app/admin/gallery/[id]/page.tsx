import { AlbumEditor } from '@/components/admin/album-editor';
export default async function EditAlbumPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AlbumEditor id={id} />;
}
