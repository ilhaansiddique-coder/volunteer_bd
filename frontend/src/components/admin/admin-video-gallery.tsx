'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import { adminFetch } from '@/lib/admin-api';
import { galleryInput, type GalleryAlbum, type GalleryList, type GalleryPhoto } from '@/lib/album-gallery';
import { StyledSelect } from '@/components/ui/styled-select';
import { MediaDialog } from './media-tools';
import { AdminGalleryImage } from './admin-gallery-image';
import { AlbumVideoAdder, saveVideoPoster } from './album-video-adder';
import { AdminVideoPreview } from './admin-video-preview';

type Video = GalleryPhoto & { album: { id: string; titleEn: string; titleBn: string | null; status: string; coverPhotoId: string | null } };
type VideoList = { items: Video[]; total: number; page: number; limit: number };

export function AdminVideoGallery() {
  const [list, setList] = useState<VideoList | null>(null);
  const [albums, setAlbums] = useState<GalleryAlbum[]>([]);
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [albumFilter, setAlbumFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [adding, setAdding] = useState(false);
  const [selectedAlbum, setSelectedAlbum] = useState('');
  const [newAlbumTitle, setNewAlbumTitle] = useState('');
  const [creatingAlbum, setCreatingAlbum] = useState(false);
  const [editing, setEditing] = useState<Video | null>(null);
  const [preview, setPreview] = useState<Video | null>(null);
  const [deleting, setDeleting] = useState<Video | null>(null);
  const [publishing, setPublishing] = useState<Video | null>(null);
  const [caption, setCaption] = useState('');
  const [url, setUrl] = useState('');
  const [cover, setCover] = useState(false);
  const [poster, setPoster] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    setList(null); setError('');
    const query = new URLSearchParams({ search, page: String(page) });
    if (albumFilter !== 'all') query.set('albumId', albumFilter);
    async function load() {
      const videos = await adminFetch<VideoList>('/admin/videos?' + query);
      const all: GalleryAlbum[] = [];
      let n = 1, total = Infinity;
      while (all.length < total) {
        const batch = await adminFetch<GalleryList>('/admin/albums?limit=50&page=' + n++);
        all.push(...batch.items); total = batch.total;
        if (!batch.items.length) break;
      }
      if (active) { setList(videos); setAlbums(all); }
    }
    load().catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [search, albumFilter, page, revision]);
  function refresh() { setRevision(n => n + 1); }
  function openEdit(item: Video) {
    setEditing(item); setCaption(item.caption || ''); setUrl(item.externalUrl || '');
    setCover(item.album.coverPhotoId === item.id); setPoster(null); setError(''); setMessage('');
  }
  async function save(e: FormEvent) {
    e.preventDefault(); if (!editing) return;
    setBusy(true); setError('');
    try {
      await adminFetch('/admin/albums/' + editing.album.id + '/media/' + editing.id, {
        method: 'PATCH', body: JSON.stringify({ caption, ...(editing.sourceType !== 'UPLOAD' && url !== editing.externalUrl ? { externalUrl: url } : {}), ...(cover ? { cover: true } : {}) }),
      });
      if (poster) await saveVideoPoster(editing.album.id, editing.id, poster);
      setEditing(null); setMessage('Video updated.'); refresh();
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not update video.'); } finally { setBusy(false); }
  }
  async function remove() {
    if (!deleting) return;
    setBusy(true); setError('');
    try {
      await adminFetch('/admin/albums/' + deleting.album.id + '/media/' + deleting.id, { method: 'DELETE' });
      setDeleting(null); setMessage('Video deleted.'); refresh();
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not delete video.'); } finally { setBusy(false); }
  }
  async function publishAlbum() {
    if (!publishing) return;
    setBusy(true); setError('');
    try {
      await adminFetch('/admin/albums/' + publishing.album.id, { method: 'PATCH', body: JSON.stringify({ status: 'PUBLISHED' }) });
      setPublishing(null); setMessage('Album published. Its videos are now public.'); refresh();
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not publish album.'); } finally { setBusy(false); }
  }
  async function createAlbum() {
    if (newAlbumTitle.trim().length < 2) { setError('Enter an album title.'); return; }
    setBusy(true); setError('');
    try {
      const album = await adminFetch<GalleryAlbum>('/admin/albums', {
        method: 'POST', body: JSON.stringify({ titleEn: newAlbumTitle.trim(), status: 'DRAFT' }),
      });
      setAlbums(old => [album, ...old]); setSelectedAlbum(album.id); setCreatingAlbum(false); setNewAlbumTitle('');
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not create album.'); } finally { setBusy(false); }
  }
  return <div className="space-y-5">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-2xl font-bold">Video Gallery</h1><p className="text-sm text-slate-600">Manage videos across gallery albums.</p></div>
      <div className="flex gap-2"><Link href="/admin/gallery" className="rounded-xl border px-4 py-2 font-semibold">Albums</Link>
        <button onClick={() => { setAdding(true); setSelectedAlbum(''); setError(''); setMessage(''); }} className="rounded-xl bg-green-700 px-4 py-2 font-semibold text-white"><Plus size={16} className="mr-1 inline" />Add video</button></div>
    </header>
    <form onSubmit={e => { e.preventDefault(); setSearch(input); setPage(1); }} className="flex flex-wrap items-end gap-3 rounded-xl border bg-white p-4">
      <label className="min-w-40 flex-1 text-sm font-semibold">Search<input className={galleryInput} value={input} onChange={e => setInput(e.target.value)} placeholder="Video or album title" /></label>
      <label className="min-w-48 text-sm font-semibold">Album<StyledSelect className={galleryInput} value={albumFilter} onChange={e => { setAlbumFilter(e.target.value); setPage(1); }}>
        <option value="all">All albums</option>{albums.map(a => <option key={a.id} value={a.id}>{a.titleEn}</option>)}</StyledSelect></label>
      <button className="rounded-xl bg-green-700 px-4 py-3 text-white">Search</button>
    </form>
    {message && <p role="status" className="rounded-lg bg-green-50 p-3 text-green-800">{message}</p>}
    {error && !adding && !editing && !deleting && <p role="alert" className="text-red-700">{error}</p>}
    {!list && !error && <p>Loading videos…</p>}
    {list && <div className="overflow-x-auto rounded-2xl border bg-white"><table className="w-full text-left text-sm">
      <thead className="bg-slate-100"><tr>{['Video', 'Album', 'Source', 'Album status', 'Actions'].map(s => <th key={s} className="px-4 py-3">{s}</th>)}</tr></thead>
      <tbody>{list.items.map(v => <tr key={v.id} className="border-t">
        <td className="px-4 py-3"><div className="flex items-center gap-3"><AdminGalleryImage photo={v} className="h-14 w-24 rounded-lg object-cover" /><b>{v.caption || 'Untitled video'}</b></div></td>
        <td className="px-4 py-3"><Link href={'/admin/gallery/' + v.album.id} className="text-green-800 underline">{v.album.titleEn}</Link></td>
        <td className="px-4 py-3">{v.sourceType.replaceAll('_', ' ')}</td><td className="px-4 py-3"><span className="font-semibold">{v.album.status}</span>
          {v.album.status === 'DRAFT' && <button onClick={() => { setError(''); setPublishing(v); }} className="ml-2 text-green-800 underline">Publish album</button>}</td>
        <td className="px-4 py-3"><div className="flex gap-2">
          <button onClick={() => setPreview(v)} aria-label="Preview video" className="rounded-lg border p-2"><Eye size={16} /></button>
          <button onClick={() => openEdit(v)} aria-label="Edit video" className="rounded-lg border p-2"><Pencil size={16} /></button>
          <button onClick={() => { setError(''); setDeleting(v); }} aria-label="Delete video" className="rounded-lg border p-2 text-red-700"><Trash2 size={16} /></button>
        </div></td>
      </tr>)}</tbody></table>{!list.items.length && <p className="p-5 text-slate-600">No videos yet. Use Add video to upload or link one.</p>}</div>}
    {list && list.total > list.limit && <div className="flex justify-center gap-4"><button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button><span>{page} / {Math.ceil(list.total / list.limit)}</span><button disabled={page * list.limit >= list.total} onClick={() => setPage(page + 1)}>Next</button></div>}
    {adding && <MediaDialog title="Add video" close={() => { if (!busy) { setAdding(false); setError(''); } }}>
      <div className="space-y-4">
        <label className="block text-sm font-semibold">Album<StyledSelect className={galleryInput} value={selectedAlbum} onChange={e => setSelectedAlbum(e.target.value)}>
          <option value="">Choose an album</option>{albums.map(a => <option key={a.id} value={a.id}>{a.titleEn} · {a.status}</option>)}</StyledSelect></label>
        {!creatingAlbum ? <button onClick={() => setCreatingAlbum(true)} className="text-sm font-semibold text-green-800 underline">+ Create album</button>
          : <div className="flex flex-wrap items-end gap-2"><label className="flex-1 text-sm font-semibold">New draft album title<input className={galleryInput} value={newAlbumTitle} onChange={e => setNewAlbumTitle(e.target.value)} /></label>
            <button disabled={busy} onClick={createAlbum} className="rounded-lg bg-green-700 px-3 py-2 text-white">Create</button><button onClick={() => setCreatingAlbum(false)} className="rounded-lg border px-3 py-2">Cancel</button></div>}
        {error && <p role="alert" className="text-red-700">{error}</p>}
        {selectedAlbum && <AlbumVideoAdder albumId={selectedAlbum} onBusyChange={setBusy} onAdded={async () => { setAdding(false); setMessage('Video added.'); setPage(1); refresh(); }} />}
        {selectedAlbum && <p className="text-xs text-slate-600">Videos become public when their album is published. Edit the album to publish it.</p>}
      </div>
    </MediaDialog>}
    {editing && <MediaDialog title="Edit video" close={() => { if (!busy) setEditing(null); }}>
      <form onSubmit={save} className="space-y-4">
        <label className="block text-sm font-semibold">Title / caption<input maxLength={255} className={galleryInput} value={caption} onChange={e => setCaption(e.target.value)} /></label>
        {editing.sourceType !== 'UPLOAD' && <label className="block text-sm font-semibold">Video URL<input required type="url" className={galleryInput} value={url} onChange={e => setUrl(e.target.value)} /></label>}
        <label className="block text-sm font-semibold">Replace poster<input type="file" accept="image/jpeg,image/png,image/webp" className={galleryInput} onChange={e => setPoster(e.target.files?.[0] || null)} /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={cover} onChange={e => setCover(e.target.checked)} /> Set as album cover</label>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <div className="flex justify-end gap-2"><button type="button" onClick={() => setEditing(null)} className="rounded-lg border px-3 py-2">Cancel</button><button disabled={busy} className="rounded-lg bg-green-700 px-4 py-2 text-white">Save video</button></div>
      </form>
    </MediaDialog>}
    {preview && <AdminVideoPreview albumId={preview.album.id} media={preview} close={() => setPreview(null)} onUpdated={async () => { refresh(); }} />}
    {publishing && <MediaDialog title="Publish album?" close={() => { if (!busy) setPublishing(null); }}>
      <p>Publishing “{publishing.album.titleEn}” makes all of its photos and videos public.</p>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <div className="mt-4 flex justify-end gap-2"><button onClick={() => setPublishing(null)} className="rounded-lg border px-3 py-2">Cancel</button>
        <button disabled={busy} onClick={publishAlbum} className="rounded-lg bg-green-700 px-4 py-2 text-white">Publish album</button></div>
    </MediaDialog>}
    {deleting && <MediaDialog title="Delete video?" close={() => { if (!busy) setDeleting(null); }}>
      <p>Delete “{deleting.caption || 'Untitled video'}” from its album?</p>{error && <p role="alert" className="text-red-700">{error}</p>}
      <div className="mt-4 flex justify-end gap-2"><button onClick={() => setDeleting(null)} className="rounded-lg border px-3 py-2">Cancel</button><button disabled={busy} onClick={remove} className="rounded-lg bg-red-700 px-4 py-2 text-white">Delete</button></div>
    </MediaDialog>}
  </div>;
}
