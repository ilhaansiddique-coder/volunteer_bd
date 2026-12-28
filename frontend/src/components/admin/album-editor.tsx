'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowDown, ArrowUp, Check, ImagePlus, Image, Play, Star, Trash2, Upload } from 'lucide-react';
import { adminFetch, getAdminToken } from '@/lib/admin-api';
import { BASE_PATH } from '@/lib/api';
import { galleryInput, type GalleryAlbum, type GalleryCategory, type GalleryPhoto } from '@/lib/album-gallery';
import { StyledSelect } from '@/components/ui/styled-select';
import { MediaDialog } from './media-tools';
import { AdminGalleryImage } from './admin-gallery-image';
import { AlbumVideoAdder, saveVideoPoster } from './album-video-adder';
import { AdminVideoPreview } from './admin-video-preview';

const empty = { titleEn: '', titleBn: '', descriptionEn: '', descriptionBn: '', eventDate: '', categoryId: '', featured: false, status: 'DRAFT' as 'DRAFT' | 'PUBLISHED', sortOrder: 0 };
type QueueItem = { key: string; file: File; preview: string; progress: number; state: 'waiting' | 'uploading' | 'done' | 'error'; error?: string };

async function preparePhoto(file: File): Promise<File> {
  if (file.size < 2 * 1024 * 1024 || typeof createImageBitmap === 'undefined') return file;
  try {
    const image = await createImageBitmap(file);
    const scale = Math.min(1, 2000 / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.width * scale); canvas.height = Math.round(image.height * scale);
    const context = canvas.getContext('2d');
    if (!context) { image.close(); return file; }
    context.drawImage(image, 0, 0, canvas.width, canvas.height); image.close();
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', 0.88));
    return blob && blob.size < file.size ? new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp' }) : file;
  } catch { return file; }
}
function uploadPhoto(id: string, file: File, progress: (n: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', BASE_PATH + '/api/v1/admin/albums/' + id + '/photos');
    xhr.setRequestHeader('Authorization', 'Bearer ' + getAdminToken());
    xhr.upload.onprogress = e => { if (e.lengthComputable) progress(Math.round(e.loaded / e.total * 95)); };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) { progress(100); resolve(); }
      else { let message = 'Upload failed.'; try { const body = JSON.parse(xhr.responseText); if (typeof body.message === 'string') message = body.message; } catch {} reject(new Error(message)); }
    };
    xhr.onerror = () => reject(new Error('Upload connection failed.'));
    const data = new FormData(); data.append('photos', file); xhr.send(data);
  });
}

export function AlbumEditor({ id }: { id?: string }) {
  const router = useRouter();
  const [albumId, setAlbumId] = useState(id);
  const [album, setAlbum] = useState<GalleryAlbum | null>(null);
  const [categories, setCategories] = useState<GalleryCategory[]>([]);
  const [form, setForm] = useState(empty);
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [quickCategory, setQuickCategory] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [deleteIds, setDeleteIds] = useState<string[] | null>(null);
  const [previewVideo, setPreviewVideo] = useState<GalleryPhoto | null>(null);
  const [dragId, setDragId] = useState('');
  const [dropFiles, setDropFiles] = useState(false);
  const [captions, setCaptions] = useState<Record<string, string>>({});
  const fileInput = useRef<HTMLInputElement>(null);
  const urls = useRef<string[]>([]);
  async function reloadPhotos(currentId: string) {
    const data = await adminFetch<GalleryAlbum>('/admin/albums/' + currentId);
    setAlbum(data); setPhotos(data.photos || []);
    setCaptions(Object.fromEntries((data.photos || []).map(p => [p.id, p.caption || ''])));
    return data;
  }
  useEffect(() => {
    let active = true;
    adminFetch<GalleryCategory[]>('/gallery-categories').then(data => { if (active) setCategories(data); }).catch(e => { if (active) setError(e.message); });
    if (id) adminFetch<GalleryAlbum>('/admin/albums/' + id).then(data => {
      if (!active) return;
      setAlbumId(id); setAlbum(data); setPhotos(data.photos || []);
      setCaptions(Object.fromEntries((data.photos || []).map(p => [p.id, p.caption || ''])));
      setForm({ titleEn: data.titleEn, titleBn: data.titleBn || '', descriptionEn: data.descriptionEn || '',
        descriptionBn: data.descriptionBn || '', eventDate: data.eventDate?.slice(0, 10) || '', categoryId: data.categoryId || '',
        featured: data.featured, status: data.status, sortOrder: data.sortOrder });
    }).catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [id]);
  useEffect(() => () => { urls.current.forEach(url => URL.revokeObjectURL(url)); }, []);
  async function save(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      const data = await adminFetch<GalleryAlbum>('/admin/albums' + (albumId ? '/' + albumId : ''), {
        method: albumId ? 'PATCH' : 'POST', body: JSON.stringify({ ...form, eventDate: form.eventDate || null, categoryId: form.categoryId || null }),
      });
      setAlbum(data); setAlbumId(data.id); setMessage('Album saved. You can manage photos below.');
      if (!albumId) router.replace('/admin/gallery/' + data.id);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not save album.'); } finally { setBusy(false); }
  }
  async function addCategory() {
    if (quickCategory.trim().length < 2) return;
    setBusy(true); setError('');
    try {
      const c = await adminFetch<GalleryCategory>('/admin/gallery-categories', { method: 'POST', body: JSON.stringify({ nameEn: quickCategory.trim() }) });
      setCategories(old => [...old, c].sort((a, b) => a.nameEn.localeCompare(b.nameEn))); setForm(old => ({ ...old, categoryId: c.id }));
      setQuickCategory(''); setAddingCategory(false);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not create category.'); } finally { setBusy(false); }
  }
  function addFiles(files: FileList | File[]) {
    const valid: QueueItem[] = [];
    let invalid = false;
    for (const file of Array.from(files)) {
      if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type) || file.size > 10 * 1024 * 1024) { invalid = true; continue; }
      const preview = URL.createObjectURL(file); urls.current.push(preview);
      valid.push({ key: crypto.randomUUID(), file, preview, progress: 0, state: 'waiting' });
    }
    setError(invalid ? 'Skipped files. Choose JPG, PNG, WebP or AVIF up to 10 MB each.' : '');
    setQueue(old => [...old, ...valid]);
  }
  function updateQueue(key: string, data: Partial<QueueItem>) {
    setQueue(old => old.map(item => item.key === key ? { ...item, ...data } : item));
  }
  async function upload() {
    if (!albumId || uploading) return;
    const pending = queue.filter(x => x.state === 'waiting' || x.state === 'error');
    if (!pending.length) return;
    setUploading(true); setError(''); setMessage('');
    let index = 0;
    async function worker() {
      while (index < pending.length) {
        const item = pending[index++]; updateQueue(item.key, { state: 'uploading', progress: 0, error: undefined });
        try {
          const file = await preparePhoto(item.file);
          await uploadPhoto(albumId!, file, progress => updateQueue(item.key, { progress }));
          updateQueue(item.key, { state: 'done', progress: 100 });
        } catch (e) { updateQueue(item.key, { state: 'error', error: e instanceof Error ? e.message : 'Upload failed.' }); }
      }
    }
    try { await Promise.all(Array.from({ length: Math.min(4, pending.length) }, worker)); await reloadPhotos(albumId); setMessage('Upload finished. Review any failed files below.'); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not refresh photos.'); } finally { setUploading(false); }
  }
  async function photoAction(photoId: string, data: object) {
    if (!albumId) return;
    setBusy(true); setError('');
    try { await adminFetch('/admin/albums/' + albumId + '/media/' + photoId, { method: 'PATCH', body: JSON.stringify(data) }); await reloadPhotos(albumId); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not update photo.'); } finally { setBusy(false); }
  }
  async function replacePoster(mediaId: string, file: File) {
    if (!albumId) return;
    setBusy(true); setError('');
    try { await saveVideoPoster(albumId, mediaId, file); await reloadPhotos(albumId); setMessage('Poster updated.'); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not save poster.'); } finally { setBusy(false); }
  }
  async function reorder(from: string, to: string) {
    if (!albumId || from === to) return;
    const next = [...photos], a = next.findIndex(p => p.id === from), b = next.findIndex(p => p.id === to);
    if (a < 0 || b < 0) return;
    next.splice(b, 0, next.splice(a, 1)[0]); setPhotos(next); setBusy(true); setError('');
    try { await adminFetch('/admin/albums/' + albumId + '/photos/reorder', { method: 'PATCH', body: JSON.stringify({ ids: next.map(p => p.id) }) }); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not reorder photos.'); await reloadPhotos(albumId).catch(() => {}); } finally { setBusy(false); }
  }
  async function removePhotos() {
    if (!albumId || !deleteIds?.length) return;
    setBusy(true); setError('');
    try {
      await adminFetch('/admin/albums/' + albumId + '/photos/delete', { method: 'POST', body: JSON.stringify({ ids: deleteIds }) });
      setDeleteIds(null); setSelected([]); await reloadPhotos(albumId);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not delete photos.'); } finally { setBusy(false); }
  }
  const textField = (key: 'titleEn' | 'titleBn' | 'eventDate', label: string, required = false, type = 'text') =>
    <label className="block text-sm font-semibold">{label}<input type={type} required={required} value={form[key]} className={galleryInput} onChange={e => setForm({ ...form, [key]: e.target.value })} /></label>;
  const desc = (key: 'descriptionEn' | 'descriptionBn', label: string) =>
    <label className="block text-sm font-semibold">{label}<textarea rows={3} maxLength={10000} className={galleryInput} value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} /></label>;
  return <div className="space-y-5">
    <Link href="/admin/gallery" className="text-sm font-semibold text-green-800">← Photo Gallery</Link>
    <h1 className="text-2xl font-bold">{albumId ? 'Edit album' : 'Create album'}</h1>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}
    {message && <p role="status" className="rounded-lg bg-green-50 p-3 text-green-800">{message}</p>}
    <form onSubmit={save} className="space-y-4 rounded-2xl border bg-white p-5">
      <h2 className="text-lg font-bold">Album details</h2>
      <div className="grid gap-4 md:grid-cols-2">{textField('titleEn', 'Album title (English)', true)}{textField('titleBn', 'Album title (Bangla)')}
        {desc('descriptionEn', 'Description (English)')}{desc('descriptionBn', 'Description (Bangla)')}{textField('eventDate', 'Event date', false, 'date')}
        <label className="block text-sm font-semibold">Category<StyledSelect className={galleryInput} value={form.categoryId} onChange={e => setForm({ ...form, categoryId: e.target.value })}>
          <option value="">No category</option>{categories.map(c => <option key={c.id} value={c.id}>{c.nameEn}</option>)}</StyledSelect></label>
        <label className="block text-sm font-semibold">Status<StyledSelect className={galleryInput} value={form.status} onChange={e => setForm({ ...form, status: e.target.value as typeof form.status })}>
          <option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option></StyledSelect></label>
        <label className="block text-sm font-semibold">Sort order<input type="number" min={0} className={galleryInput} value={form.sortOrder} onChange={e => setForm({ ...form, sortOrder: Number(e.target.value) })} /></label>
      </div>
      {!addingCategory ? <button type="button" onClick={() => setAddingCategory(true)} className="text-sm font-semibold text-green-800 underline">+ Add category</button>
        : <div className="flex flex-wrap items-center gap-2"><input placeholder="New category name" value={quickCategory} onChange={e => setQuickCategory(e.target.value)} className={galleryInput + ' max-w-xs'} />
          <button type="button" disabled={busy || quickCategory.trim().length < 2} onClick={addCategory} className="rounded-lg bg-green-700 px-3 py-2 text-white">Add</button>
          <button type="button" onClick={() => setAddingCategory(false)} className="rounded-lg border px-3 py-2">Cancel</button></div>}
      <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={form.featured} onChange={e => setForm({ ...form, featured: e.target.checked })} /> Feature on homepage</label>
      <button disabled={busy || uploading} className="rounded-xl bg-green-700 px-5 py-2.5 font-semibold text-white">{busy ? 'Saving…' : 'Save album'}</button>
    </form>
    {albumId && <section className="space-y-4 rounded-2xl border bg-white p-5">
      <h2 className="text-lg font-bold">Album media</h2>
      <h3 className="font-semibold">Upload photos</h3>
      <div onDragOver={e => { e.preventDefault(); setDropFiles(true); }} onDragLeave={() => setDropFiles(false)}
        onDrop={e => { e.preventDefault(); setDropFiles(false); if (!uploading) addFiles(e.dataTransfer.files); }}
        className={'rounded-xl border-2 border-dashed p-6 text-center ' + (dropFiles ? 'border-green-700 bg-green-50' : 'border-green-700/30')}>
        <ImagePlus className="mx-auto text-green-700" /><p className="mt-2 font-semibold">Drop photos here or choose files</p>
        <p className="text-sm text-slate-600">JPG, PNG, WebP or AVIF · up to 10 MB each</p>
        <input ref={fileInput} type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" onChange={e => { if (e.target.files) addFiles(e.target.files); e.target.value = ''; }} />
        <button type="button" disabled={uploading} onClick={() => fileInput.current?.click()} className="mt-3 rounded-lg bg-green-700 px-4 py-2 text-white">Choose photos</button>
      </div>
      {!!queue.length && <div className="space-y-2">{queue.map(item => <div key={item.key} className="flex items-center gap-3 rounded-lg border p-2">
        <img src={item.preview} alt="" className="h-12 w-16 rounded object-cover" /><div className="min-w-0 flex-1"><p className="truncate text-sm">{item.file.name}</p>
          <div className="h-1.5 overflow-hidden rounded bg-slate-200"><div className="h-full bg-green-700" style={{ width: item.progress + '%' }} /></div>
          <p className="text-xs text-slate-600">{item.state} · {item.progress}% {item.error}</p></div></div>)}
        <div className="flex gap-2"><button disabled={uploading || !queue.some(x => x.state !== 'done')} onClick={upload} className="rounded-lg bg-green-700 px-4 py-2 text-white"><Upload size={16} className="mr-1 inline" />{uploading ? 'Uploading…' : 'Upload photos'}</button>
          <button disabled={uploading} onClick={() => setQueue(old => old.filter(x => x.state !== 'done'))} className="rounded-lg border px-3 py-2">Clear completed</button></div>
      </div>}
      {!!selected.length && <button onClick={() => setDeleteIds(selected)} className="rounded-lg bg-red-700 px-3 py-2 text-white">Delete selected ({selected.length})</button>}
      {!photos.length && <p className="text-sm text-slate-600">No photos or videos yet.</p>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{photos.map((p, i) => <article key={p.id} draggable={!busy && !uploading}
        onDragStart={() => setDragId(p.id)} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); if (dragId) void reorder(dragId, p.id); setDragId(''); }}
        className="space-y-2 rounded-xl border p-3">
        <AdminGalleryImage photo={p} className="aspect-[4/3] w-full rounded-lg object-cover" />
        <div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold">{p.mediaType === 'VIDEO' ? 'Video' : 'Photo'}</span>
          <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={selected.includes(p.id)} onChange={e => setSelected(old => e.target.checked ? [...old, p.id] : old.filter(x => x !== p.id))} />Select</label>
          {album?.coverPhotoId === p.id && <span className="rounded-full bg-green-50 px-2 py-1 text-xs font-semibold text-green-800">Cover</span>}</div>
        <input aria-label="Media caption" placeholder="Caption" maxLength={255} className={galleryInput} value={captions[p.id] || ''} onChange={e => setCaptions(old => ({ ...old, [p.id]: e.target.value }))} />
        {p.mediaType === 'VIDEO' && <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold">
          <Image size={15} />Set poster<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy}
            onChange={e => { const file = e.target.files?.[0]; if (file) void replacePoster(p.id, file); e.target.value = ''; }} /></label>}
        <div className="flex flex-wrap gap-1">
          {p.mediaType === 'VIDEO' && <button onClick={() => setPreviewVideo(p)} title="Preview or edit video" className="rounded-lg border p-2"><Play size={16} /></button>}
          <button disabled={busy} onClick={() => photoAction(p.id, { caption: captions[p.id] || '' })} title="Save caption" className="rounded-lg border p-2"><Check size={16} /></button>
          <button disabled={busy || album?.coverPhotoId === p.id} onClick={() => photoAction(p.id, { cover: true })} title="Set as cover" className="rounded-lg border p-2"><Star size={16} /></button>
          <button disabled={busy || uploading || i === 0} onClick={() => reorder(p.id, photos[i - 1].id)} title="Move earlier" className="rounded-lg border p-2"><ArrowUp size={16} /></button>
          <button disabled={busy || uploading || i === photos.length - 1} onClick={() => reorder(p.id, photos[i + 1].id)} title="Move later" className="rounded-lg border p-2"><ArrowDown size={16} /></button>
          <button onClick={() => setDeleteIds([p.id])} title="Delete media" className="rounded-lg border p-2 text-red-700"><Trash2 size={16} /></button>
        </div>
      </article>)}</div>
    </section>}
    {albumId && <AlbumVideoAdder albumId={albumId} onAdded={() => reloadPhotos(albumId)} />}
    {albumId && previewVideo && <AdminVideoPreview albumId={albumId} media={previewVideo} close={() => setPreviewVideo(null)} onUpdated={() => reloadPhotos(albumId)} />}
    {deleteIds && <MediaDialog title="Delete media?" close={() => { if (!busy) setDeleteIds(null); }}>
      <p>Permanently delete {deleteIds.length} media item(s)?</p>{error && <p role="alert" className="text-red-700">{error}</p>}
      <div className="mt-4 flex justify-end gap-2"><button onClick={() => setDeleteIds(null)} className="rounded-lg border px-3 py-2">Cancel</button>
        <button disabled={busy} onClick={removePhotos} className="rounded-lg bg-red-700 px-3 py-2 text-white">Delete</button></div>
    </MediaDialog>}
  </div>;
}
