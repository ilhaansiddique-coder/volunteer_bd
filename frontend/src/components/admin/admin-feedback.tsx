'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Download, Eye, FileText, Loader2, Plus, Search, Trash2, X } from 'lucide-react';
import { adminFetch, getAdminToken } from '@/lib/admin-api';
import { BASE_PATH } from '@/lib/api';
import { feedbackCategories, feedbackStatuses, feedbackInput, feedbackLabel, readFeedbackFile, type FeedbackCategory, type FeedbackEntry, type FeedbackList, type FeedbackStatus } from '@/lib/feedback';
import { StyledSelect } from '@/components/ui/styled-select';

const empty = {
  name: '', contact: '', category: 'COMPLAINT' as FeedbackCategory, subject: '', details: '',
  status: 'PENDING' as FeedbackStatus, response: '', responsePublic: false, publishSummary: false, publicSubject: '', internalNotes: '',
};

export function AdminFeedback() {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [list, setList] = useState<FeedbackList<FeedbackEntry> | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState(empty);
  const [attachmentName, setAttachmentName] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [removeFile, setRemoveFile] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    let current = true;
    const query = new URLSearchParams({ search, category, status, page: String(page) });
    setList(null); setError('');
    adminFetch<FeedbackList<FeedbackEntry>>('/admin/feedback?' + query)
      .then((data) => { if (current) setList(data); })
      .catch((reason) => { if (current) setError(reason instanceof Error ? reason.message : 'Could not load entries.'); });
    return () => { current = false; };
  }, [search, category, status, page, revision]);
  useEffect(() => {
    if (!editing && !deleting) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy && !event.defaultPrevented) { setEditing(null); setDeleting(null); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editing, deleting, busy]);

  function open(item?: FeedbackEntry) {
    setForm(item ? { name: item.name, contact: item.contact, category: item.category, subject: item.subject, details: item.details,
      status: item.status, response: item.response || '', responsePublic: item.responsePublic, publishSummary: item.publishSummary,
      publicSubject: item.publicSubject || '', internalNotes: item.internalNotes || '' } : { ...empty });
    setAttachmentName(item?.attachmentName || null); setFile(null); setRemoveFile(false);
    setFormError(''); setEditing(item?.id || 'new'); setNotice('');
  }
  async function save(event: FormEvent) {
    event.preventDefault(); setBusy(true); setFormError('');
    try {
      const attachment = file ? await readFeedbackFile(file) : {};
      if (editing === 'new') {
        const { name, contact, category: kind, subject, details } = form;
        const created = await adminFetch<{ reference: string }>('/admin/feedback', {
          method: 'POST', body: JSON.stringify({ name, contact, category: kind, subject, details, ...attachment }),
        });
        setEditing(null); setNotice('Entry created. You can now edit its status and response.');
        setPage(1); setRevision((n) => n + 1);
        const entry = await adminFetch<FeedbackEntry>('/admin/feedback/' + created.reference);
        open(entry);
      } else if (editing) {
        await adminFetch('/admin/feedback/' + editing, { method: 'PATCH', body: JSON.stringify({ ...form, ...attachment, removeAttachment: removeFile }) });
        setEditing(null); setNotice('Entry updated.'); setRevision((n) => n + 1);
      }
    } catch (reason) { setFormError(reason instanceof Error ? reason.message : 'Could not save entry.'); }
    finally { setBusy(false); }
  }
  async function remove() {
    if (!deleting) return;
    setBusy(true); setFormError('');
    try {
      await adminFetch('/admin/feedback/' + deleting, { method: 'DELETE' });
      setDeleting(null); setNotice('Entry deleted.'); setPage(1); setRevision((n) => n + 1);
    } catch (reason) { setFormError(reason instanceof Error ? reason.message : 'Could not delete entry.'); }
    finally { setBusy(false); }
  }
  async function openAttachment(preview = false) {
    if (!editing || editing === 'new') return;
    const tab = preview ? window.open('', '_blank') : null;
    try {
      const res = await fetch(BASE_PATH + '/api/v1/admin/feedback/' + editing + '/attachment' + (preview ? '' : '?download=1'), {
        headers: { Authorization: 'Bearer ' + getAdminToken() },
      });
      if (!res.ok) throw new Error('Could not open attachment.');
      const url = URL.createObjectURL(await res.blob());
      if (preview) {
        if (!tab) { URL.revokeObjectURL(url); throw new Error('Allow a new tab to preview the attachment.'); }
        tab.location.href = url;
      } else {
        const link = document.createElement('a'); link.href = url; link.download = attachmentName || 'attachment'; link.click();
      }
      window.setTimeout(() => URL.revokeObjectURL(url), 300_000);
    } catch (reason) { tab?.close(); setFormError(reason instanceof Error ? reason.message : 'Attachment unavailable.'); }
  }
  const textField = (key: 'name' | 'contact' | 'subject' | 'publicSubject', label: string, required = true) =>
    <label className="block text-sm font-semibold">{label}<input required={required} maxLength={key === 'name' ? 150 : key === 'contact' ? 254 : 200} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={feedbackInput} /></label>;
  const area = (key: 'details' | 'response' | 'internalNotes', label: string, required = false) =>
    <label className="block text-sm font-semibold">{label}<textarea required={required} rows={4} maxLength={10000} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={feedbackInput} /></label>;

  return <div className="space-y-5">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-2xl font-bold">Complaints & Suggestions</h1><p className="text-sm text-[var(--color-ink-soft)]">Review submissions, respond and manage public updates.</p></div>
      <button onClick={() => open()} className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-green-700 px-4 py-2.5 font-bold text-white"><Plus size={18} /> Add entry</button>
    </header>
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {['all', 'PENDING', 'IN_REVIEW', 'RESOLVED'].map((value) => <button key={value} onClick={() => { setStatus(value); setPage(1); }}
        className={'cursor-pointer rounded-2xl border bg-white p-4 text-left ' + (status === value ? 'border-green-700' : 'border-black/10')}>
        <p className="text-sm font-semibold">{value === 'all' ? 'Total' : feedbackLabel(value)}</p>
        <p className="mt-1 text-2xl font-bold text-green-700">{value === 'all' ? Object.values(list?.summary || {}).reduce((a, b) => a + b, 0) : list?.summary?.[value as FeedbackStatus] || 0}</p>
      </button>)}
    </div>
    <form onSubmit={(e) => { e.preventDefault(); setSearch(searchInput); setPage(1); }} className="flex flex-wrap items-end gap-3 rounded-2xl border border-black/10 bg-white p-4">
      <label className="min-w-40 flex-1 text-sm font-semibold">Search<input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Reference, name or subject" className={feedbackInput} /></label>
      <label className="text-sm font-semibold">Category<StyledSelect value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className={feedbackInput}>
        <option value="all">All categories</option>{feedbackCategories.map((v) => <option key={v} value={v}>{feedbackLabel(v)}</option>)}
      </StyledSelect></label>
      <label className="text-sm font-semibold">Status<StyledSelect value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={feedbackInput}>
        <option value="all">All statuses</option>{feedbackStatuses.map((v) => <option key={v} value={v}>{feedbackLabel(v)}</option>)}
      </StyledSelect></label>
      <button className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-green-700 px-4 py-3 text-white"><Search size={16} /> Search</button>
    </form>
    {notice && <p role="status" className="rounded-xl bg-green-50 p-3 text-green-800">{notice}</p>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {!list && !error ? <p role="status"><Loader2 className="inline animate-spin" size={18} /> Loading…</p> : list && !list.items.length ? <p>No entries found.</p> :
      list && <div className="overflow-x-auto rounded-2xl border border-black/10 bg-white"><table className="w-full text-left text-sm">
        <thead className="bg-[var(--color-mist)]"><tr>{['Reference', 'Submitter', 'Category', 'Subject', 'Status', 'Response', 'Actions'].map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead>
        <tbody>{list.items.map((item) => <tr key={item.id} className="border-t border-black/10">
          <td className="max-w-28 break-all p-3 text-xs">{item.id}</td><td className="p-3"><strong>{item.name}</strong><p>{item.contact}</p></td>
          <td className="p-3">{feedbackLabel(item.category)}</td><td className="p-3">{item.subject}{item.attachmentName && <p className="text-xs text-green-700"><FileText size={13} className="inline" /> Attachment</p>}</td>
          <td className="p-3"><span className="rounded-full bg-green-50 px-2 py-1 text-green-800">{feedbackLabel(item.status)}</span></td>
          <td className="max-w-44 truncate p-3">{item.response || '—'}</td>
          <td className="p-3"><div className="flex gap-2"><button onClick={() => open(item)} className="cursor-pointer rounded-lg border px-3 py-2">Review</button>
            <button aria-label="Delete entry" onClick={() => { setFormError(''); setDeleting(item.id); }} className="cursor-pointer rounded-lg border px-2 text-red-700"><Trash2 size={16} /></button></div></td>
        </tr>)}</tbody></table></div>}
    {list && list.total > list.pageSize && <div className="flex gap-4"><button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button><span>{page}</span><button disabled={page * list.pageSize >= list.total} onClick={() => setPage(page + 1)}>Next</button></div>}
    {editing && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3">
      <section role="dialog" aria-modal="true" aria-labelledby="feedback-editor-title" className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-7">
        <header className="mb-5 flex items-center justify-between"><h2 id="feedback-editor-title" className="text-xl font-bold">{editing === 'new' ? 'Add entry' : 'Review & respond'}</h2>
          <button aria-label="Close" disabled={busy} onClick={() => setEditing(null)} className="cursor-pointer"><X size={20} /></button></header>
        <form onSubmit={save} className="space-y-4">
          {editing !== 'new' && <p className="break-all text-xs text-[var(--color-ink-soft)]">Reference: {editing}</p>}
          <div className="grid gap-4 sm:grid-cols-2">{textField('name', 'Name')}{textField('contact', 'Mobile or email')}</div>
          <label className="block text-sm font-semibold">Category<StyledSelect value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as FeedbackCategory })} className={feedbackInput}>
            {feedbackCategories.map((v) => <option key={v} value={v}>{feedbackLabel(v)}</option>)}</StyledSelect></label>
          {textField('subject', 'Subject')}{area('details', 'Details', true)}
          {attachmentName && !removeFile && <div className="flex flex-wrap items-center gap-3 text-sm"><span className="break-all">{attachmentName}</span>
            <button type="button" onClick={() => void openAttachment(true)} className="inline-flex cursor-pointer items-center gap-1 text-green-700"><Eye size={16} /> Preview</button>
            <button type="button" onClick={() => void openAttachment()} className="inline-flex cursor-pointer items-center gap-1 text-green-700"><Download size={16} /> Download</button>
            <button type="button" onClick={() => setRemoveFile(true)} className="cursor-pointer text-red-700">Remove attachment</button></div>}
          <label className="block text-sm font-semibold">Add or replace attachment (PDF/JPG/PNG, 5 MB)<input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="mt-2 block w-full text-sm file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-green-700 file:px-3 file:py-2 file:text-white" /></label>
          {editing !== 'new' && <>
            <label className="block text-sm font-semibold">Status<StyledSelect value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as FeedbackStatus })} className={feedbackInput}>
              {feedbackStatuses.map((v) => <option key={v} value={v}>{feedbackLabel(v)}</option>)}</StyledSelect></label>
            {area('response', 'Admin response')}
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.responsePublic} onChange={(e) => setForm({ ...form, responsePublic: e.target.checked })} /> Show response in public updates and reference lookup</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.publishSummary} onChange={(e) => setForm({ ...form, publishSummary: e.target.checked })} /> Publish a public summary</label>
            {form.publishSummary && textField('publicSubject', 'Public subject (omit personal details)')}
            {area('internalNotes', 'Internal admin notes')}
          </>}
          {formError && <p role="alert" className="text-sm text-red-700">{formError}</p>}
          <div className="flex justify-end gap-3"><button type="button" disabled={busy} onClick={() => setEditing(null)} className="cursor-pointer rounded-xl border px-4 py-2">Cancel</button>
            <button disabled={busy} className="cursor-pointer rounded-xl bg-green-700 px-4 py-2 font-bold text-white">{busy ? 'Saving…' : 'Save entry'}</button></div>
        </form>
      </section>
    </div>}
    {deleting && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3"><section role="dialog" aria-modal="true" aria-label="Delete entry" className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6">
      <h2 className="text-xl font-bold">Delete this entry?</h2><p>This permanently removes the entry and its attachment.</p>
      {formError && <p role="alert" className="text-red-700">{formError}</p>}
      <div className="flex justify-end gap-3"><button disabled={busy} onClick={() => setDeleting(null)}>Cancel</button><button disabled={busy} onClick={() => void remove()} className="cursor-pointer rounded-xl bg-red-700 px-4 py-2 text-white">Delete</button></div>
    </section></div>}
  </div>;
}
