'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Pencil, Plus, Trash2, ExternalLink, Newspaper } from 'lucide-react';
import { adminFetch } from '@/lib/admin-api';
import { StyledSelect } from '@/components/ui/styled-select';
import { AdminMediaLogo, LogoPicker, MediaDialog, sendMediaForm } from './media-tools';
import { mediaInput, mediaLabel, mediaStatuses, mediaTypeLabel, type MediaTypeRecord, type MediaCoverage, type MediaList, type MediaSource, type MediaStatus } from '@/lib/media-coverage';

const initial = { sourceId: '', publishedOn: '', headlineEn: '', headlineBn: '', descriptionEn: '', descriptionBn: '', newsUrl: '', status: 'DRAFT' as MediaStatus, featured: false };

export function AdminMediaCoverage() {
  const [list, setList] = useState<MediaList | null>(null);
  const [sources, setSources] = useState<MediaSource[]>([]);
  const [mediaTypes, setMediaTypes] = useState<MediaTypeRecord[]>([]);
  const [input, setInput] = useState('');
  const [q, setQ] = useState('');
  const [type, setType] = useState('all');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState<MediaCoverage | 'new' | null>(null);
  const [deleting, setDeleting] = useState<MediaCoverage | null>(null);
  const [form, setForm] = useState(initial);
  const [file, setFile] = useState<File | null>(null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [sourceSearch, setSourceSearch] = useState('');
  const [addingSource, setAddingSource] = useState(false);
  const [newSource, setNewSource] = useState({ nameEn: '', nameBn: '', mediaType: '' });
  const [sourceError, setSourceError] = useState('');
  const [sourceBusy, setSourceBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  useEffect(() => {
    let current = true;
    setList(null); setError('');
    const query = new URLSearchParams({ q, mediaType: type, status, page: String(page) });
    Promise.all([adminFetch<MediaList>('/admin/media-coverage?' + query), adminFetch<MediaSource[]>('/admin/media-sources'), adminFetch<MediaTypeRecord[]>('/media-types')])
      .then(([data, directory, types]) => { if (current) { setList(data); setSources(directory); setMediaTypes(types); } })
      .catch(e => { if (current) setError(e.message); });
    return () => { current = false; };
  }, [q, type, status, page, revision]);
  function open(item?: MediaCoverage) {
    setForm(item ? { sourceId: item.sourceId, publishedOn: item.publishedOn.slice(0, 10), headlineEn: item.headlineEn,
      headlineBn: item.headlineBn || '', descriptionEn: item.descriptionEn, descriptionBn: item.descriptionBn || '',
      newsUrl: item.newsUrl || '', status: item.status, featured: item.featured } : { ...initial });
    setFile(null); setRemoveLogo(false); setSourceSearch(''); setAddingSource(false); setSourceError('');
    setError(''); setMessage(''); setEditing(item || 'new');
  }
  function startSource() {
    setNewSource({ nameEn: sourceSearch.trim(), nameBn: '', mediaType: mediaTypes[0]?.id || '' });
    setSourceError(''); setAddingSource(true);
  }
  async function createSource() {
    if (newSource.nameEn.trim().length < 2 || !newSource.mediaType) {
      setSourceError('Enter a media name and choose a media type.'); return;
    }
    setSourceBusy(true); setSourceError('');
    try {
      const source = await adminFetch<MediaSource>('/admin/media-sources', {
        method: 'POST', body: JSON.stringify({ ...newSource, nameEn: newSource.nameEn.trim() }),
      });
      setSources(previous => [...previous, source].sort((a, b) => a.nameEn.localeCompare(b.nameEn)));
      setForm(previous => ({ ...previous, sourceId: source.id }));
      setSourceSearch(''); setAddingSource(false); setError('');
    } catch (e) { setSourceError(e instanceof Error ? e.message : 'Could not create media outlet.'); }
    finally { setSourceBusy(false); }
  }
  async function changeStatus(item: MediaCoverage, next: MediaStatus) {
    setError(''); setBusy(true);
    try {
      await adminFetch('/media-coverage/' + item.id, { method: 'PATCH', body: JSON.stringify({ status: next }) });
      setMessage('Status updated.'); setRevision(n => n + 1);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not update status.'); }
    finally { setBusy(false); }
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    if (addingSource) { setSourceError('Create the outlet or cancel first.'); return; }
    if (!form.sourceId) { setError('Choose a media outlet or add a new one before saving.'); return; }
    setError(''); setBusy(true);
    try {
      const data = new FormData();
      Object.entries({ ...form, removeLogo }).forEach(([key, value]) => data.set(key, String(value)));
      if (file) data.set('logo', file);
      const isNew = editing === 'new';
      await sendMediaForm('/media-coverage' + (editing && !isNew ? '/' + editing.id : ''), isNew ? 'POST' : 'PATCH', data);
      setEditing(null); setMessage(isNew ? 'Coverage created.' : 'Coverage updated.'); setPage(1); setRevision(n => n + 1);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not save coverage.'); }
    finally { setBusy(false); }
  }
  async function remove() {
    if (!deleting) return;
    setBusy(true); setError('');
    try {
      await adminFetch('/media-coverage/' + deleting.id, { method: 'DELETE' });
      setDeleting(null); setMessage('Coverage deleted.'); setPage(1); setRevision(n => n + 1);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not delete.'); } finally { setBusy(false); }
  }
  const field = (key: 'headlineEn' | 'headlineBn' | 'publishedOn' | 'newsUrl', label: string, required = false, kind = 'text') =>
    <label className="text-sm font-semibold">{label}<input type={kind} required={required} value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} className={mediaInput} /></label>;
  const description = (key: 'descriptionEn' | 'descriptionBn', label: string, required = false) =>
    <label className="text-sm font-semibold">{label}<textarea required={required} rows={3} value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} className={mediaInput} /></label>;
  return <div className="space-y-5">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-2xl font-bold">Media & Press Coverage</h1><p className="text-sm text-slate-600">Manage press stories and media outlets.</p></div>
      <div className="flex flex-wrap gap-2"><Link href="/admin/media-coverage/sources" className="rounded-xl border px-4 py-2 text-sm font-semibold"><Newspaper className="mr-2 inline" size={16} />Media directory</Link>
        <Link href="/admin/media-coverage/types" className="rounded-xl border px-4 py-2 text-sm font-semibold">Manage media types</Link>
        <button onClick={() => open()} className="rounded-xl bg-green-700 px-4 py-2 font-semibold text-white"><Plus className="mr-1 inline" size={17} />Add coverage</button></div>
    </header>
    {list?.summary && <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">{[
      ['Total', list.summary.total], ['Published', list.summary.published], ['Drafts', list.summary.drafts],
      ['Archived', list.summary.archived], ['Media types', list.summary.mediaTypes],
    ].map(([label, value]) => <div key={label} className="rounded-xl border bg-white p-4"><p className="text-sm text-slate-600">{label}</p><p className="text-2xl font-bold text-green-800">{value}</p></div>)}</div>}
    <form onSubmit={e => { e.preventDefault(); setQ(input); setPage(1); }} className="grid items-end gap-3 rounded-2xl border bg-white p-4 sm:grid-cols-2 lg:grid-cols-[1fr_12rem_12rem_auto]">
      <label className="text-sm font-semibold">Search<input className={mediaInput} value={input} onChange={e => setInput(e.target.value)} placeholder="Headline or media name" /></label>
      <label className="text-sm font-semibold">Media type<StyledSelect className={mediaInput} value={type} onChange={e => { setType(e.target.value); setPage(1); }}><option value="all">All types</option>{mediaTypes.map(v => <option key={v.id} value={v.id}>{v.nameEn}</option>)}</StyledSelect></label>
      <label className="text-sm font-semibold">Status<StyledSelect className={mediaInput} value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}><option value="all">All statuses</option>{mediaStatuses.map(v => <option key={v} value={v}>{mediaLabel(v)}</option>)}</StyledSelect></label>
      <button className="rounded-xl bg-green-700 px-4 py-3 font-semibold text-white">Search</button>
    </form>
    {message && <p role="status" className="rounded-lg bg-green-50 p-3 text-green-800">{message}</p>}
    {error && !editing && !deleting && <p role="alert" className="text-red-700">{error}</p>}
    {!list && !error && <p role="status">Loading coverage…</p>}
    {list && <div className="overflow-x-auto rounded-2xl border bg-white"><table className="w-full text-left text-sm">
      <thead className="bg-slate-100"><tr>{['Date', 'Media', 'Headline', 'Status', 'Actions'].map(v => <th key={v} className="px-4 py-3">{v}</th>)}</tr></thead>
      <tbody>{list.items.map(item => <tr key={item.id} className="border-t align-middle">
        <td className="whitespace-nowrap px-4 py-3">{item.publishedOn.slice(0, 10)}</td>
        <td className="px-4 py-3"><div className="flex items-center gap-2">{(item.logoMime || item.source.logoMime) && <AdminMediaLogo path={'/admin/media-coverage/' + item.id + '/logo'} />}<div><b>{item.source.nameEn}</b><p className="text-xs text-slate-500">{mediaTypeLabel(item.source.mediaType, mediaTypes)}</p></div></div></td>
        <td className="px-4 py-3"><b>{item.headlineEn}</b>{item.featured && <p className="text-xs text-green-700">Featured</p>}{!item.newsUrl && <p className="text-xs text-slate-500">No news link</p>}</td>
        <td className="px-4 py-3"><StyledSelect aria-label="Coverage status" disabled={busy} className="min-w-28 rounded-lg border bg-white px-2 py-1 text-xs" value={item.status}
          onChange={e => changeStatus(item, e.target.value as MediaStatus)}>{mediaStatuses.map(v => <option key={v} value={v}>{mediaLabel(v)}</option>)}</StyledSelect></td>
        <td className="px-4 py-3"><div className="flex gap-2">
          {item.newsUrl && <a href={item.newsUrl} target="_blank" rel="noopener noreferrer" aria-label="Open news" className="rounded-lg border p-2"><ExternalLink size={16} /></a>}
          <button onClick={() => open(item)} aria-label="Edit coverage" className="rounded-lg border p-2"><Pencil size={16} /></button>
          <button onClick={() => { setError(''); setDeleting(item); }} aria-label="Delete coverage" className="rounded-lg border p-2 text-red-700"><Trash2 size={16} /></button>
        </div></td>
      </tr>)}</tbody>
    </table>{!list.items.length && <p className="p-5 text-slate-600">No coverage found.</p>}</div>}
    {list && list.total > list.limit && <div className="flex items-center justify-center gap-3"><button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button><span>{page} / {Math.ceil(list.total / list.limit)}</span><button disabled={page * list.limit >= list.total} onClick={() => setPage(page + 1)}>Next</button></div>}
    {editing && <MediaDialog title={editing === 'new' ? 'Add media coverage' : 'Edit media coverage'} close={() => { if (!busy && !sourceBusy) { setEditing(null); setError(''); } }}>
      <form onSubmit={save} className="space-y-4">
        <p className="rounded-lg bg-green-50 p-3 text-sm text-green-900">A media outlet is the newspaper, TV channel or online portal that published the story. Choose an existing outlet or add one here. Its saved logo can be reused.</p>
        <label className="block text-sm font-semibold">Find media outlet<input className={mediaInput} value={sourceSearch}
          onChange={e => setSourceSearch(e.target.value)} placeholder="Search saved outlets" /></label>
        <label className="block text-sm font-semibold">Media outlet<StyledSelect className={mediaInput} value={form.sourceId} onChange={e => setForm({ ...form, sourceId: e.target.value })}>
          <option value="">Choose an outlet</option>{sources.filter(s => s.id === form.sourceId || (s.nameEn + ' ' + (s.nameBn || '')).toLowerCase().includes(sourceSearch.toLowerCase())).map(s => <option key={s.id} value={s.id}>{s.nameEn} · {mediaTypeLabel(s.mediaType, mediaTypes)}</option>)}</StyledSelect></label>
        {!sources.some(s => (s.nameEn + ' ' + (s.nameBn || '')).toLowerCase().includes(sourceSearch.toLowerCase())) &&
          <p className="text-sm text-slate-600">No matching outlets. Add a new one below.</p>}
        {error && !form.sourceId && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
        {!addingSource ? <button type="button" onClick={startSource} className="rounded-lg border border-green-700 px-3 py-2 text-sm font-semibold text-green-800"><Plus size={15} className="mr-1 inline" />Add new media outlet</button>
          : <div onKeyDown={e => { if (e.key === 'Enter' && e.target instanceof HTMLInputElement) { e.preventDefault(); void createSource(); } }}
              className="space-y-3 rounded-xl border border-green-700/25 bg-green-50/40 p-4">
            <h3 className="font-semibold">New media outlet</h3>
            <label className="block text-sm font-semibold">Outlet name (English)<input className={mediaInput} value={newSource.nameEn} maxLength={160}
              onChange={e => setNewSource({ ...newSource, nameEn: e.target.value })} /></label>
            <label className="block text-sm font-semibold">Outlet name (Bangla, optional)<input className={mediaInput} value={newSource.nameBn} maxLength={160}
              onChange={e => setNewSource({ ...newSource, nameBn: e.target.value })} /></label>
            <label className="block text-sm font-semibold">Media type<StyledSelect className={mediaInput} value={newSource.mediaType}
              onChange={e => setNewSource({ ...newSource, mediaType: e.target.value })}>
              <option value="">Choose a type</option>{mediaTypes.map(v => <option key={v.id} value={v.id}>{v.nameEn}</option>)}</StyledSelect></label>
            {!mediaTypes.length && <Link href="/admin/media-coverage/types" className="text-sm text-green-800 underline">Create a media type first</Link>}
            {sourceError && <p role="alert" className="text-sm text-red-700">{sourceError}</p>}
            <div className="flex gap-2"><button type="button" disabled={sourceBusy} onClick={() => setAddingSource(false)} className="rounded-lg border px-3 py-2 text-sm">Cancel</button>
              <button type="button" disabled={sourceBusy} onClick={createSource} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white">{sourceBusy ? 'Creating…' : 'Create and select outlet'}</button></div>
          </div>}
        <div className="grid gap-3 sm:grid-cols-2">{field('publishedOn', 'Publication date', true, 'date')}
          <label className="text-sm font-semibold">Status<StyledSelect className={mediaInput} value={form.status} onChange={e => setForm({ ...form, status: e.target.value as MediaStatus })}>{mediaStatuses.map(v => <option key={v} value={v}>{mediaLabel(v)}</option>)}</StyledSelect></label>
          {field('headlineEn', 'Headline (English)', true)}{field('headlineBn', 'Headline (Bangla)')}
          {description('descriptionEn', 'Description (English)', true)}{description('descriptionBn', 'Description (Bangla)')}</div>
        {field('newsUrl', 'News URL (optional)', false, 'url')}
        <LogoPicker file={file} setFile={setFile} remove={removeLogo} setRemove={setRemoveLogo}
          existing={editing !== 'new' && editing.logoMime ? '/admin/media-coverage/' + editing.id + '/logo' : undefined} />
        <p className="text-xs text-slate-500">An uploaded logo overrides the outlet logo for this story.</p>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.featured} onChange={e => setForm({ ...form, featured: e.target.checked })} /> Featured / pin</label>
        {error && form.sourceId && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <div className="flex justify-end gap-2"><button type="button" onClick={() => setEditing(null)} disabled={busy} className="rounded-xl border px-4 py-2">Cancel</button>
          <button disabled={busy || sourceBusy || addingSource} className="rounded-xl bg-green-700 px-4 py-2 font-semibold text-white disabled:opacity-50">{busy ? 'Saving…' : 'Save coverage'}</button></div>
      </form>
    </MediaDialog>}
    {deleting && <MediaDialog title="Delete coverage?" close={() => { if (!busy) setDeleting(null); }}>
      <p>Delete “{deleting.headlineEn}”? Its story-specific logo will also be removed.</p>{error && <p role="alert" className="text-red-700">{error}</p>}
      <div className="mt-5 flex justify-end gap-2"><button onClick={() => setDeleting(null)} className="rounded-xl border px-4 py-2">Cancel</button><button disabled={busy} onClick={remove} className="rounded-xl bg-red-700 px-4 py-2 text-white">Delete</button></div>
    </MediaDialog>}
  </div>;
}
