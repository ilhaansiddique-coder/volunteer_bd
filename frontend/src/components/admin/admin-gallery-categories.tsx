'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { adminFetch } from '@/lib/admin-api';
import { galleryInput, type GalleryCategory } from '@/lib/album-gallery';
import { MediaDialog } from './media-tools';

export function AdminGalleryCategories() {
  const [items, setItems] = useState<GalleryCategory[] | null>(null);
  const [editing, setEditing] = useState<GalleryCategory | 'new' | null>(null);
  const [deleting, setDeleting] = useState<GalleryCategory | null>(null);
  const [form, setForm] = useState({ nameEn: '', nameBn: '' });
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    adminFetch<GalleryCategory[]>('/gallery-categories').then(data => { if (active) setItems(data); })
      .catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [revision]);
  function open(item?: GalleryCategory) {
    setForm({ nameEn: item?.nameEn || '', nameBn: item?.nameBn || '' }); setError(''); setEditing(item || 'new');
  }
  async function save(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      await adminFetch('/admin/gallery-categories' + (editing && editing !== 'new' ? '/' + editing.id : ''), {
        method: editing === 'new' ? 'POST' : 'PATCH', body: JSON.stringify(form),
      });
      setEditing(null); setRevision(n => n + 1);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not save category.'); } finally { setBusy(false); }
  }
  async function remove() {
    if (!deleting) return;
    setBusy(true); setError('');
    try { await adminFetch('/admin/gallery-categories/' + deleting.id, { method: 'DELETE' }); setDeleting(null); setRevision(n => n + 1); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not delete category.'); } finally { setBusy(false); }
  }
  return <div className="space-y-5">
    <Link href="/admin/gallery" className="text-sm font-semibold text-green-800">← Photo Gallery</Link>
    <header className="flex items-center justify-between gap-3"><h1 className="text-2xl font-bold">Gallery categories</h1>
      <button onClick={() => open()} className="rounded-xl bg-green-700 px-4 py-2 text-white"><Plus size={16} className="mr-1 inline" />Add category</button></header>
    {error && !editing && !deleting && <p role="alert" className="text-red-700">{error}</p>}
    {!items && !error && <p>Loading categories…</p>}
    {items && <div className="rounded-2xl border bg-white">{items.map(c => <div key={c.id} className="flex items-center justify-between border-b p-4 last:border-0">
      <div><b>{c.nameEn}</b>{c.nameBn && <p className="text-sm text-slate-600">{c.nameBn}</p>}</div>
      <div className="flex gap-2"><button onClick={() => open(c)} aria-label="Edit category" className="rounded-lg border p-2"><Pencil size={16} /></button>
        <button onClick={() => { setError(''); setDeleting(c); }} aria-label="Delete category" className="rounded-lg border p-2 text-red-700"><Trash2 size={16} /></button></div></div>)}
      {!items.length && <p className="p-4">No categories yet.</p>}</div>}
    {editing && <MediaDialog title={editing === 'new' ? 'Add category' : 'Edit category'} close={() => { if (!busy) setEditing(null); }}>
      <form onSubmit={save} className="space-y-4"><label className="block text-sm font-semibold">Name (English)<input required minLength={2} maxLength={100} className={galleryInput} value={form.nameEn} onChange={e => setForm({ ...form, nameEn: e.target.value })} /></label>
        <label className="block text-sm font-semibold">Name (Bangla)<input maxLength={100} className={galleryInput} value={form.nameBn} onChange={e => setForm({ ...form, nameBn: e.target.value })} /></label>
        {error && <p role="alert" className="text-red-700">{error}</p>}<button disabled={busy} className="rounded-xl bg-green-700 px-4 py-2 text-white">Save category</button></form>
    </MediaDialog>}
    {deleting && <MediaDialog title="Delete category?" close={() => { if (!busy) setDeleting(null); }}>
      <p>Delete “{deleting.nameEn}”? Albums will remain without a category.</p>{error && <p role="alert" className="text-red-700">{error}</p>}
      <div className="mt-4 flex justify-end gap-2"><button onClick={() => setDeleting(null)} className="rounded-lg border px-4 py-2">Cancel</button><button disabled={busy} onClick={remove} className="rounded-lg bg-red-700 px-4 py-2 text-white">Delete</button></div>
    </MediaDialog>}
  </div>;
}
