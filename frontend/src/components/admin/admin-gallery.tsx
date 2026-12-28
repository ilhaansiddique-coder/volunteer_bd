'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { adminFetch } from '@/lib/admin-api';
import { StyledSelect } from '@/components/ui/styled-select';
import { galleryInput, type GalleryAlbum, type GalleryList } from '@/lib/album-gallery';
import { MediaDialog } from './media-tools';
import { AdminGalleryImage } from './admin-gallery-image';

export function AdminGallery() {
  const [list, setList] = useState<GalleryList | null>(null);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [deleting, setDeleting] = useState<GalleryAlbum | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ search: query, category, page: String(page) });
    adminFetch<GalleryList>('/admin/albums?' + params).then(data => { if (active) setList(data); })
      .catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [query, category, page, revision]);
  async function remove() {
    if (!deleting) return;
    setBusy(true); setError('');
    try { await adminFetch('/admin/albums/' + deleting.id, { method: 'DELETE' }); setDeleting(null); setPage(1); setRevision(n => n + 1); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not delete album.'); } finally { setBusy(false); }
  }
  async function update(album: GalleryAlbum, data: object) {
    setBusy(true); setError('');
    try { await adminFetch('/admin/albums/' + album.id, { method: 'PATCH', body: JSON.stringify(data) }); setRevision(n => n + 1); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not update album.'); } finally { setBusy(false); }
  }
  return <div className="space-y-5">
    <header className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold">Media Gallery</h1><p className="text-sm text-slate-600">Manage albums, photos, videos and homepage features.</p></div>
      <div className="flex gap-2"><Link href="/admin/gallery/categories" className="rounded-xl border px-4 py-2 font-semibold">Categories</Link>
        <Link href="/admin/gallery/new" className="rounded-xl bg-green-700 px-4 py-2 font-semibold text-white"><Plus size={16} className="mr-1 inline" />New album</Link></div></header>
    <form onSubmit={e => { e.preventDefault(); setQuery(search); setPage(1); }} className="flex flex-wrap items-end gap-3 rounded-xl border bg-white p-4">
      <label className="min-w-40 flex-1 text-sm font-semibold">Search<input className={galleryInput} value={search} onChange={e => setSearch(e.target.value)} /></label>
      <label className="min-w-40 text-sm font-semibold">Category<StyledSelect className={galleryInput} value={category} onChange={e => { setCategory(e.target.value); setPage(1); }}>
        <option value="all">All categories</option>{list?.categories.map(c => <option key={c.id} value={c.id}>{c.nameEn}</option>)}</StyledSelect></label>
      <button className="rounded-xl bg-green-700 px-4 py-3 text-white">Search</button></form>
    {error && !deleting && <p role="alert" className="text-red-700">{error}</p>}
    {!list && !error && <p>Loading albums…</p>}
    {list && <div className="overflow-x-auto rounded-2xl border bg-white"><table className="w-full text-left text-sm">
      <thead className="bg-slate-100"><tr>{['Album', 'Category', 'Date', 'Photos / Videos', 'Featured', 'Status', 'Actions'].map(s => <th key={s} className="px-4 py-3">{s}</th>)}</tr></thead>
      <tbody>{list.items.map(a => <tr key={a.id} className="border-t">
        <td className="px-4 py-3"><div className="flex items-center gap-3">{a.cover && <AdminGalleryImage photo={a.cover} className="h-12 w-20 rounded-lg object-cover" />}
          <Link href={'/admin/gallery/' + a.id} className="font-bold text-green-800">{a.titleEn}</Link></div></td>
        <td className="px-4 py-3">{a.category?.nameEn || '—'}</td><td className="whitespace-nowrap px-4 py-3">{a.eventDate?.slice(0, 10) || '—'}</td>
        <td className="px-4 py-3">{a.photoCount} / {a.videoCount}</td><td className="px-4 py-3"><input type="checkbox" aria-label={'Feature ' + a.titleEn} checked={a.featured} disabled={busy} onChange={e => update(a, { featured: e.target.checked })} /></td>
        <td className="px-4 py-3"><StyledSelect value={a.status} disabled={busy} onChange={e => update(a, { status: e.target.value })}><option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option></StyledSelect></td>
        <td className="px-4 py-3"><div className="flex gap-2"><Link href={'/admin/gallery/' + a.id} aria-label="Edit album" className="rounded-lg border p-2"><Pencil size={16} /></Link>
          <button onClick={() => { setError(''); setDeleting(a); }} aria-label="Delete album" className="rounded-lg border p-2 text-red-700"><Trash2 size={16} /></button></div></td>
      </tr>)}</tbody></table>{!list.items.length && <p className="p-5">No albums yet.</p>}</div>}
    {list && list.total > list.limit && <div className="flex justify-center gap-4"><button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button><span>{page}</span><button disabled={page * list.limit >= list.total} onClick={() => setPage(page + 1)}>Next</button></div>}
    {deleting && <MediaDialog title="Delete album?" close={() => { if (!busy) setDeleting(null); }}><p>Delete “{deleting.titleEn}” and all its photos and videos?</p>
      {error && <p role="alert" className="text-red-700">{error}</p>}<div className="mt-4 flex justify-end gap-2"><button onClick={() => setDeleting(null)} className="rounded-lg border px-4 py-2">Cancel</button>
      <button disabled={busy} onClick={remove} className="rounded-lg bg-red-700 px-4 py-2 text-white">Delete</button></div></MediaDialog>}
  </div>;
}
