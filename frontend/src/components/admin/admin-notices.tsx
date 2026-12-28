'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Download, ExternalLink, FileText, Image as ImageIcon, Plus, Search, Trash2, X } from 'lucide-react';
import { StyledSelect } from '@/components/ui/styled-select';
import { adminFetch, getAdminToken } from '@/lib/admin-api';
import { BASE_PATH } from '@/lib/api';
import { noticeCategoryLabel, noticeDate, noticeInput, noticeLabel, noticeStatuses, type NoticeCategory, type NoticeItem, type NoticeList, type NoticeStatus } from '@/lib/notices';

const empty = { titleEn: '', titleBn: '', contentEn: '', contentBn: '', category: '',
  publishedAt: '', status: 'DRAFT' as NoticeStatus, pinned: false, expiresAt: '' };
const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

export function AdminNotices() {
  const [input, setInput] = useState('');
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('all');
  const [categories, setCategories] = useState<NoticeCategory[]>([]);
  const [categoryError, setCategoryError] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [list, setList] = useState<NoticeList | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState<NoticeItem | 'new' | null>(null);
  const [form, setForm] = useState(empty);
  const [file, setFile] = useState<File | null>(null);
  const [deleting, setDeleting] = useState<NoticeItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    let current = true;
    adminFetch<NoticeCategory[]>('/admin/notices/categories')
      .then((data) => { if (current) setCategories(data); })
      .catch((reason) => { if (current) setCategoryError(reason instanceof Error ? reason.message : 'Could not load categories.'); });
    return () => { current = false; };
  }, []);
  useEffect(() => {
    let current = true;
    setList(null); setError('');
    const query = new URLSearchParams({ q, category, status, page: String(page) });
    adminFetch<NoticeList>('/admin/notices?' + query)
      .then((data) => { if (current) setList(data); })
      .catch((reason) => { if (current) setError(reason instanceof Error ? reason.message : 'Could not load notices.'); });
    return () => { current = false; };
  }, [q, category, status, page, revision]);
  useEffect(() => {
    if (!editing && !deleting) return;
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented && !busy) { setEditing(null); setDeleting(null); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [editing, deleting, busy]);

  function open(item?: NoticeItem) {
    setForm(item ? { titleEn: item.titleEn, titleBn: item.titleBn || '', contentEn: item.contentEn || '', contentBn: item.contentBn || '',
      category: item.category, publishedAt: item.publishedAt.slice(0, 10), status: item.status, pinned: item.pinned,
      expiresAt: item.expiresAt?.slice(0, 10) || '' } : { ...empty, category: categories.find((c) => c.active)?.id || '', publishedAt: new Date().toISOString().slice(0, 10) });
    setFile(null); setFormError(''); setEditing(item || 'new'); setMessage('');
  }
  async function save(event: FormEvent) {
    event.preventDefault(); setFormError('');
    if (!form.category) { setFormError('Choose a category first.'); return; }
    if (editing === 'new' && !file) { setFormError('Choose an attachment.'); return; }
    if (file && (!allowed.includes(file.type) || file.size > 10 * 1024 * 1024)) {
      setFormError('Choose a PDF, JPG, PNG or WebP up to 10 MB.'); return;
    }
    if (form.expiresAt && form.expiresAt < form.publishedAt) { setFormError('Expiry must be on or after the publication date.'); return; }
    setBusy(true);
    try {
      const body = new FormData();
      Object.entries(form).forEach(([key, value]) => body.append(key, String(value)));
      if (file) body.append('file', file);
      const isNew = editing === 'new';
      const id = editing && editing !== 'new' ? editing.id : '';
      const response = await fetch(BASE_PATH + '/api/v1/notices' + (isNew ? '' : '/' + id), {
        method: isNew ? 'POST' : 'PATCH', headers: { Authorization: 'Bearer ' + getAdminToken() }, body,
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({})) as { message?: string | string[] };
        throw new Error(Array.isArray(data.message) ? data.message.join(', ') : data.message || 'Could not save notice.');
      }
      setEditing(null); setMessage(isNew ? 'Notice created.' : 'Notice updated.'); setPage(1); setRevision((n) => n + 1);
    } catch (reason) { setFormError(reason instanceof Error ? reason.message : 'Could not save notice.'); }
    finally { setBusy(false); }
  }
  async function remove() {
    if (!deleting) return;
    setBusy(true); setFormError('');
    try {
      await adminFetch('/notices/' + deleting.id, { method: 'DELETE' });
      setDeleting(null); setMessage('Notice and attachment deleted.'); setPage(1); setRevision((n) => n + 1);
    } catch (reason) { setFormError(reason instanceof Error ? reason.message : 'Could not delete notice.'); }
    finally { setBusy(false); }
  }
  async function openFile(item: NoticeItem, download = false) {
    const tab = download ? null : window.open('', '_blank');
    try {
      const res = await fetch(BASE_PATH + '/api/v1/admin/notices/' + item.id + '/file', {
        headers: { Authorization: 'Bearer ' + getAdminToken() },
      });
      if (!res.ok) throw new Error('Attachment unavailable.');
      const url = URL.createObjectURL(await res.blob());
      if (download) {
        const link = document.createElement('a'); link.href = url; link.download = item.fileName || 'notice'; link.click();
      } else {
        if (!tab) { URL.revokeObjectURL(url); throw new Error('Allow a new tab to view the attachment.'); }
        tab.location.href = url;
      }
      window.setTimeout(() => URL.revokeObjectURL(url), 300_000);
    } catch (reason) { tab?.close(); const text = reason instanceof Error ? reason.message : 'Could not open attachment.'; setError(text); setFormError(text); }
  }
  async function changeStatus(item: NoticeItem, next: NoticeStatus) {
    setBusy(true); setError(''); setMessage('');
    try {
      const updated = await adminFetch<NoticeItem>('/admin/notices/' + item.id + '/status', { method: 'PATCH', body: JSON.stringify({ status: next }) });
      const now = Date.now();
      const visibility = next === 'PUBLISHED' && new Date(updated.publishedAt).getTime() > now ? ' It will appear on the publication date.'
        : next === 'PUBLISHED' && updated.expiresAt && new Date(updated.expiresAt).getTime() <= now ? ' Its expiry date has passed; update it to show publicly.' : '';
      setMessage('Notice changed to ' + noticeLabel(next) + '.' + visibility); setRevision((n) => n + 1);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not update status.'); }
    finally { setBusy(false); }
  }
  const textField = (key: 'titleEn' | 'titleBn' | 'publishedAt' | 'expiresAt', label: string, type = 'text', required = false) =>
    <label className="block text-sm font-semibold">{label}<input type={type} required={required} maxLength={250} value={form[key]}
      onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={noticeInput} /></label>;

  return <div className="space-y-5">
    <header className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold">Notices</h1>
      <p className="text-sm text-[var(--color-ink-soft)]">Manage announcements and their attachments.</p></div>
      <div className="flex flex-wrap gap-2"><Link href="/admin/notices/categories" className="rounded-xl border border-green-700 px-4 py-2.5 font-semibold text-green-800">Manage categories</Link>
      <button disabled={!categories.some((c) => c.active)} onClick={() => open()} className="inline-flex items-center gap-2 rounded-xl bg-green-700 px-4 py-2.5 font-bold text-white disabled:opacity-50"><Plus size={18} /> New notice</button></div></header>
    {categoryError && <p role="alert" className="text-red-700">{categoryError}</p>}
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-5">{[
      ['Total notices', list?.summary?.total], ['Published', list?.summary?.published], ['Drafts', list?.summary?.drafts],
      ['PDFs', list?.summary?.pdfs], ['Images', list?.summary?.images],
    ].map(([label, count]) => <div key={label} className="rounded-2xl border border-black/10 bg-white p-4"><p className="text-sm font-semibold">{label}</p><p className="text-2xl font-bold text-green-700">{count ?? '—'}</p></div>)}</div>
    <form onSubmit={(e) => { e.preventDefault(); setQ(input); setPage(1); }} className="flex flex-wrap items-end gap-3 rounded-2xl border border-black/10 bg-white p-4">
      <label className="min-w-40 flex-1 text-sm font-semibold">Search<input value={input} onChange={(e) => setInput(e.target.value)} className={noticeInput} /></label>
      <label className="text-sm font-semibold">Category<StyledSelect value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className={noticeInput}>
        <option value="all">All categories</option>{categories.map((v) => <option key={v.id} value={v.id}>{noticeCategoryLabel(v)}{!v.active ? ' (Disabled)' : ''}</option>)}</StyledSelect></label>
      <label className="text-sm font-semibold">Status<StyledSelect value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={noticeInput}>
        <option value="all">All statuses</option>{noticeStatuses.map((v) => <option key={v} value={v}>{noticeLabel(v)}</option>)}</StyledSelect></label>
      <button className="inline-flex items-center gap-2 rounded-xl bg-green-700 px-4 py-3 text-white"><Search size={16} /> Search</button>
    </form>
    {message && <p role="status" className="rounded-xl bg-green-50 p-3 text-green-800">{message}</p>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {!list && !error ? <p role="status">Loading notices…</p> : list && !list.items.length ? <p>No notices found.</p> :
      list && <div className="overflow-x-auto rounded-2xl border border-black/10 bg-white"><table className="w-full text-left text-sm">
        <thead className="bg-[var(--color-mist)]"><tr>{['Date', 'Title', 'Category', 'File', 'Status', 'Actions'].map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead>
        <tbody>{list.items.map((item) => <tr key={item.id} className="border-t border-black/10">
          <td className="whitespace-nowrap p-3">{noticeDate(item.publishedAt, 'en')}</td>
          <td className="min-w-40 p-3"><strong>{item.titleEn}</strong>{item.pinned && <span className="ml-2 text-xs text-green-700">Pinned</span>}<p className="text-[var(--color-ink-soft)]">{item.titleBn}</p></td>
          <td className="p-3"><span className="rounded-full bg-green-50 px-2 py-1 text-green-800">{noticeCategoryLabel(item.categoryInfo)}</span></td>
          <td className="p-3">{item.fileMime === 'application/pdf' ? <span><FileText size={16} className="inline" /> PDF</span> : item.fileMime ? <span><ImageIcon size={16} className="inline" /> Image</span> : '—'}</td>
          <td className="p-3"><span className="rounded-full bg-[var(--color-mist)] px-2 py-1 font-semibold">{noticeLabel(item.status)}</span>
            {item.status === 'PUBLISHED' && new Date(item.publishedAt).getTime() > Date.now() && <p className="mt-1 text-xs text-amber-700">Scheduled</p>}
            {item.status === 'PUBLISHED' && item.expiresAt && new Date(item.expiresAt).getTime() <= Date.now() && <p className="mt-1 text-xs text-amber-700">Expired</p>}</td>
          <td className="p-3"><div className="flex flex-wrap gap-2">
            {item.fileMime && <button onClick={() => void openFile(item)} className="rounded-lg border p-2" aria-label="Open attachment"><ExternalLink size={16} /></button>}
            <button onClick={() => open(item)} className="rounded-lg border px-3 py-2">Edit</button>
            <button disabled={busy || item.status === 'PUBLISHED'} onClick={() => void changeStatus(item, 'PUBLISHED')} className="rounded-lg border border-green-700 px-3 py-2 text-green-800 disabled:opacity-40">Publish</button>
            <button disabled={busy || item.status === 'DRAFT'} onClick={() => void changeStatus(item, 'DRAFT')} className="rounded-lg border px-3 py-2 disabled:opacity-40">Unpublish</button>
            <button disabled={busy || item.status === 'ARCHIVED'} onClick={() => void changeStatus(item, 'ARCHIVED')} className="rounded-lg border px-3 py-2 disabled:opacity-40">Archive</button>
            <button onClick={() => { setFormError(''); setDeleting(item); }} className="rounded-lg border p-2 text-red-700" aria-label="Delete notice"><Trash2 size={16} /></button>
          </div></td>
        </tr>)}</tbody></table></div>}
    {list && list.total > list.limit && <div className="flex gap-4"><button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button><span>{page}</span><button disabled={page * list.limit >= list.total} onClick={() => setPage(page + 1)}>Next</button></div>}
    {editing && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3"><section role="dialog" aria-modal="true" aria-labelledby="notice-editor-title" className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-7">
      <header className="mb-5 flex justify-between"><h2 id="notice-editor-title" className="text-xl font-bold">{editing === 'new' ? 'New notice' : 'Edit notice'}</h2>
        <button disabled={busy} aria-label="Close" onClick={() => setEditing(null)}><X size={20} /></button></header>
      <form onSubmit={save} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">{textField('titleEn', 'Title (English)', 'text', true)}{textField('titleBn', 'শিরোনাম (বাংলা)')}</div>
        {(['contentEn', 'contentBn'] as const).map((key) => <label key={key} className="block text-sm font-semibold">{key === 'contentEn' ? 'Details (English, optional)' : 'বিস্তারিত (বাংলা, ঐচ্ছিক)'}
          <textarea rows={3} maxLength={10000} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={noticeInput} /></label>)}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold">Category<StyledSelect value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={noticeInput}>
            <option value="">Choose category</option>{categories.filter((v) => v.active || v.id === form.category).map((v) => <option key={v.id} value={v.id} disabled={!v.active}>{noticeCategoryLabel(v)}{!v.active ? ' (Disabled)' : ''}</option>)}</StyledSelect></label>
          <label className="text-sm font-semibold">Status<StyledSelect value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as NoticeStatus })} className={noticeInput}>
            {noticeStatuses.map((v) => <option key={v} value={v}>{noticeLabel(v)}</option>)}</StyledSelect></label>
          {textField('publishedAt', 'Publication date', 'date', true)}{textField('expiresAt', 'Expiry date (optional)', 'date')}
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.pinned} onChange={(e) => setForm({ ...form, pinned: e.target.checked })} /> Pin notice</label>
        {editing !== 'new' && editing.fileName && <div className="flex flex-wrap items-center gap-3 text-sm"><span>Current: {editing.fileName}</span>
          <button type="button" onClick={() => void openFile(editing)} className="text-green-700"><ExternalLink size={15} className="inline" /> Preview</button>
          <button type="button" onClick={() => void openFile(editing, true)} className="text-green-700"><Download size={15} className="inline" /> Download</button></div>}
        <label className="block text-sm font-semibold">Attachment {editing === 'new' ? '(required)' : '(replace optionally)'} · PDF, JPG, PNG or WebP, 10 MB
          <input type="file" required={editing === 'new'} accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="mt-2 block w-full text-sm file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-green-700 file:px-3 file:py-2 file:text-white" /></label>
        {formError && <p role="alert" className="text-sm text-red-700">{formError}</p>}
        <div className="flex justify-end gap-3"><button type="button" disabled={busy} onClick={() => setEditing(null)} className="rounded-xl border px-4 py-2">Cancel</button>
          <button disabled={busy} className="rounded-xl bg-green-700 px-4 py-2 font-bold text-white">{busy ? 'Saving…' : 'Save notice'}</button></div>
      </form>
    </section></div>}
    {deleting && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3"><section role="dialog" aria-modal="true" aria-label="Delete notice" className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6">
      <h2 className="text-xl font-bold">Delete notice?</h2><p>The notice and its attachment will be permanently removed.</p>
      {formError && <p role="alert" className="text-red-700">{formError}</p>}
      <div className="flex justify-end gap-3"><button disabled={busy} onClick={() => setDeleting(null)}>Cancel</button><button disabled={busy} onClick={() => void remove()} className="rounded-xl bg-red-700 px-4 py-2 text-white">Delete</button></div>
    </section></div>}
  </div>;
}
