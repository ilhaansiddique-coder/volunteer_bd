'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { adminFetch } from '@/lib/admin-api';
import { mediaInput, type MediaTypeRecord } from '@/lib/media-coverage';
import { MediaDialog } from './media-tools';

export function AdminMediaTypes() {
  const [types, setTypes] = useState<MediaTypeRecord[] | null>(null);
  const [editing, setEditing] = useState<MediaTypeRecord | 'new' | null>(null);
  const [deleting, setDeleting] = useState<MediaTypeRecord | null>(null);
  const [form, setForm] = useState({ nameEn: '', nameBn: '' });
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  useEffect(() => {
    let current = true;
    adminFetch<MediaTypeRecord[]>('/media-types').then(data => { if (current) setTypes(data); })
      .catch(e => { if (current) setError(e.message); });
    return () => { current = false; };
  }, [revision]);
  function open(item?: MediaTypeRecord) {
    setForm({ nameEn: item?.nameEn || '', nameBn: item?.nameBn || '' });
    setError(''); setMessage(''); setEditing(item || 'new');
  }
  async function save(e: FormEvent) {
    e.preventDefault(); setError(''); setBusy(true);
    try {
      const isNew = editing === 'new';
      await adminFetch('/admin/media-types' + (editing && editing !== 'new' ? '/' + editing.id : ''), {
        method: isNew ? 'POST' : 'PATCH', body: JSON.stringify(form),
      });
      setEditing(null); setMessage(isNew ? 'Media type created.' : 'Media type updated.'); setRevision(n => n + 1);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not save media type.'); } finally { setBusy(false); }
  }
  async function remove() {
    if (!deleting) return;
    setError(''); setBusy(true);
    try {
      await adminFetch('/admin/media-types/' + deleting.id, { method: 'DELETE' });
      setDeleting(null); setMessage('Media type deleted.'); setRevision(n => n + 1);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not delete media type.'); } finally { setBusy(false); }
  }
  return <div className="space-y-5">
    <div className="flex flex-wrap gap-4 text-sm font-semibold text-green-800">
      <Link href="/admin/media-coverage">← Media coverage</Link>
      <Link href="/admin/media-coverage/sources">Media directory</Link>
    </div>
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-2xl font-bold">Media types</h1><p className="text-sm text-slate-600">Manage the types available when creating media outlets.</p></div>
      <button onClick={() => open()} className="rounded-xl bg-green-700 px-4 py-2 font-semibold text-white"><Plus size={16} className="mr-1 inline" />Add media type</button>
    </header>
    {message && <p role="status" className="rounded-xl bg-green-50 p-3 text-green-800">{message}</p>}
    {error && !editing && !deleting && <p role="alert" className="text-red-700">{error}</p>}
    {!types && !error && <p>Loading media types…</p>}
    {types && <div className="overflow-x-auto rounded-2xl border bg-white"><table className="w-full text-left text-sm">
      <thead className="bg-slate-100"><tr>{['English name', 'Bangla name', 'Actions'].map(v => <th key={v} className="px-4 py-3">{v}</th>)}</tr></thead>
      <tbody>{types.map(item => <tr key={item.id} className="border-t"><td className="px-4 py-3 font-semibold">{item.nameEn}</td>
        <td className="px-4 py-3">{item.nameBn || '—'}</td><td className="px-4 py-3"><div className="flex gap-2">
          <button onClick={() => open(item)} aria-label={'Edit ' + item.nameEn} className="rounded-lg border p-2"><Pencil size={16} /></button>
          <button onClick={() => { setError(''); setDeleting(item); }} aria-label={'Delete ' + item.nameEn} className="rounded-lg border p-2 text-red-700"><Trash2 size={16} /></button>
        </div></td></tr>)}</tbody>
    </table>{!types.length && <p className="p-5">No media types yet.</p>}</div>}
    {editing && <MediaDialog title={editing === 'new' ? 'Add media type' : 'Edit media type'} close={() => { if (!busy) setEditing(null); }}>
      <form onSubmit={save} className="space-y-4">
        <label className="block text-sm font-semibold">Name (English)<input required minLength={2} maxLength={160} className={mediaInput} value={form.nameEn} onChange={e => setForm({ ...form, nameEn: e.target.value })} /></label>
        <label className="block text-sm font-semibold">Name (Bangla)<input maxLength={160} className={mediaInput} value={form.nameBn} onChange={e => setForm({ ...form, nameBn: e.target.value })} /></label>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <div className="flex justify-end gap-2"><button type="button" onClick={() => setEditing(null)} className="rounded-xl border px-4 py-2">Cancel</button>
          <button disabled={busy} className="rounded-xl bg-green-700 px-4 py-2 text-white">{busy ? 'Saving…' : 'Save type'}</button></div>
      </form>
    </MediaDialog>}
    {deleting && <MediaDialog title="Delete media type?" close={() => { if (!busy) setDeleting(null); }}>
      <p>Delete “{deleting.nameEn}”? Types used by media outlets cannot be deleted until those outlets are reassigned.</p>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <div className="mt-5 flex justify-end gap-2"><button onClick={() => setDeleting(null)} className="rounded-xl border px-4 py-2">Cancel</button>
        <button disabled={busy} onClick={remove} className="rounded-xl bg-red-700 px-4 py-2 text-white">Delete</button></div>
    </MediaDialog>}
  </div>;
}
