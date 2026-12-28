'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { adminFetch } from '@/lib/admin-api';
import { StyledSelect } from '@/components/ui/styled-select';
import { AdminMediaLogo, LogoPicker, MediaDialog, sendMediaForm } from './media-tools';
import { mediaInput, mediaTypeLabel, type MediaSource, type MediaTypeRecord } from '@/lib/media-coverage';

const initial = { nameEn: '', nameBn: '', mediaType: '' };
export function AdminMediaSources() {
  const [sources, setSources] = useState<MediaSource[] | null>(null);
  const [mediaTypes, setMediaTypes] = useState<MediaTypeRecord[]>([]);
  const [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState<MediaSource | 'new' | null>(null);
  const [deleting, setDeleting] = useState<MediaSource | null>(null);
  const [form, setForm] = useState(initial);
  const [file, setFile] = useState<File | null>(null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  useEffect(() => {
    let current = true;
    Promise.all([adminFetch<MediaSource[]>('/admin/media-sources'), adminFetch<MediaTypeRecord[]>('/media-types')]).then(([data, types]) => { if (current) { setSources(data); setMediaTypes(types); } })
      .catch(e => { if (current) setError(e.message); });
    return () => { current = false; };
  }, [revision]);
  function open(item?: MediaSource) {
    setForm(item ? { nameEn: item.nameEn, nameBn: item.nameBn || '', mediaType: item.mediaType } : { ...initial, mediaType: mediaTypes[0]?.id || '' });
    setFile(null); setRemoveLogo(false); setError(''); setMessage(''); setEditing(item || 'new');
  }
  async function save(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const data = new FormData();
      Object.entries({ ...form, removeLogo }).forEach(([k, v]) => data.set(k, String(v)));
      if (file) data.set('logo', file);
      const isNew = editing === 'new';
      await sendMediaForm('/admin/media-sources' + (editing && !isNew ? '/' + editing.id : ''), isNew ? 'POST' : 'PATCH', data);
      setEditing(null); setMessage(isNew ? 'Media outlet created.' : 'Media outlet updated.'); setRevision(n => n + 1);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not save outlet.'); } finally { setBusy(false); }
  }
  async function remove() {
    if (!deleting) return;
    setBusy(true); setError('');
    try {
      await adminFetch('/admin/media-sources/' + deleting.id, { method: 'DELETE' });
      setDeleting(null); setMessage('Media outlet deleted.'); setRevision(n => n + 1);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not delete outlet.'); } finally { setBusy(false); }
  }
  return <div className="space-y-5">
    <Link href="/admin/media-coverage" className="text-sm font-semibold text-green-800">← Media & Press Coverage</Link>
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-2xl font-bold">Media directory</h1><p className="text-sm text-slate-600">Save outlets and logos for reuse in coverage.</p></div>
      <div className="flex flex-wrap gap-2"><Link href="/admin/media-coverage/types" className="rounded-xl border px-4 py-2 font-semibold">Manage media types</Link>
      <button onClick={() => open()} className="rounded-xl bg-green-700 px-4 py-2 font-semibold text-white"><Plus size={16} className="mr-1 inline" />Add media outlet</button></div>
    </header>
    {message && <p role="status" className="rounded-xl bg-green-50 p-3 text-green-800">{message}</p>}
    {error && !editing && !deleting && <p role="alert" className="text-red-700">{error}</p>}
    {!sources && !error && <p>Loading directory…</p>}
    {sources && <div className="overflow-x-auto rounded-2xl border bg-white"><table className="w-full text-left text-sm">
      <thead className="bg-slate-100"><tr>{['Logo', 'Media outlet', 'Type', 'Coverage', 'Actions'].map(v => <th key={v} className="px-4 py-3">{v}</th>)}</tr></thead>
      <tbody>{sources.map(s => <tr key={s.id} className="border-t"><td className="px-4 py-3"><AdminMediaLogo path={s.logoMime ? '/admin/media-sources/' + s.id + '/logo' : undefined} /></td>
        <td className="px-4 py-3"><b>{s.nameEn}</b>{s.nameBn && <p className="text-slate-500">{s.nameBn}</p>}</td><td className="px-4 py-3">{mediaTypeLabel(s.mediaType, mediaTypes)}</td>
        <td className="px-4 py-3">{s._count?.coverage || 0}</td><td className="px-4 py-3"><div className="flex gap-2">
          <button onClick={() => open(s)} aria-label="Edit outlet" className="rounded-lg border p-2"><Pencil size={16} /></button>
          <button onClick={() => { setError(''); setDeleting(s); }} aria-label="Delete outlet" className="rounded-lg border p-2 text-red-700"><Trash2 size={16} /></button>
        </div></td></tr>)}</tbody>
    </table>{!sources.length && <p className="p-5">No media outlets yet.</p>}</div>}
    {editing && <MediaDialog title={editing === 'new' ? 'Add media outlet' : 'Edit media outlet'} close={() => { if (!busy) { setEditing(null); setError(''); } }}>
      <form onSubmit={save} className="space-y-4">
        <label className="block text-sm font-semibold">Media name (English)<input required minLength={2} maxLength={160} className={mediaInput} value={form.nameEn} onChange={e => setForm({ ...form, nameEn: e.target.value })} /></label>
        <label className="block text-sm font-semibold">Media name (Bangla)<input maxLength={160} className={mediaInput} value={form.nameBn} onChange={e => setForm({ ...form, nameBn: e.target.value })} /></label>
        <label className="block text-sm font-semibold">Media type<StyledSelect className={mediaInput} required value={form.mediaType} onChange={e => setForm({ ...form, mediaType: e.target.value })}>
          <option value="">Choose a type</option>{mediaTypes.map(v => <option key={v.id} value={v.id}>{v.nameEn}</option>)}</StyledSelect></label>
        <Link href="/admin/media-coverage/types" className="text-sm font-semibold text-green-800 underline">Manage media types</Link>
        <LogoPicker file={file} setFile={setFile} remove={removeLogo} setRemove={setRemoveLogo}
          existing={editing !== 'new' && editing.logoMime ? '/admin/media-sources/' + editing.id + '/logo' : undefined} />
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <div className="flex justify-end gap-2"><button type="button" onClick={() => setEditing(null)} className="rounded-xl border px-4 py-2">Cancel</button>
          <button disabled={busy || !form.mediaType} className="rounded-xl bg-green-700 px-4 py-2 font-semibold text-white">{busy ? 'Saving…' : 'Save outlet'}</button></div>
      </form>
    </MediaDialog>}
    {deleting && <MediaDialog title="Delete media outlet?" close={() => { if (!busy) setDeleting(null); }}>
      <p>Delete “{deleting.nameEn}”? Outlets used by coverage cannot be deleted.</p>{error && <p role="alert" className="text-red-700">{error}</p>}
      <div className="mt-5 flex justify-end gap-2"><button onClick={() => setDeleting(null)} className="rounded-xl border px-4 py-2">Cancel</button><button disabled={busy} onClick={remove} className="rounded-xl bg-red-700 px-4 py-2 text-white">Delete</button></div>
    </MediaDialog>}
  </div>;
}
