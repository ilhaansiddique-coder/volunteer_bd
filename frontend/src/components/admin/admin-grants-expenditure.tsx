'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Download, Eye, FileText, Loader2, Plus, Search, Trash2, X } from 'lucide-react';
import { adminFetch, getAdminToken } from '@/lib/admin-api';
import { BASE_PATH } from '@/lib/api';
import { categoryLabel, readReportFile, reportInput, reportLabel, type GrantCategory, type GrantExpenditure, type ReportList, type ReportStatus } from '@/lib/grants-expenditure';
import { StyledSelect } from '@/components/ui/styled-select';

const empty = { titleEn: '', titleBn: '', descriptionEn: '', descriptionBn: '', publishedOn: '', fiscalYear: '',
  category: '', status: 'DRAFT' as ReportStatus };

export function AdminGrantsExpenditure() {
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [year, setYear] = useState('');
  const [status, setStatus] = useState('all');
  const [category, setCategory] = useState('all');
  const [categories, setCategories] = useState<GrantCategory[]>([]);
  const [categoryError, setCategoryError] = useState('');
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [list, setList] = useState<ReportList | null>(null);
  const [years, setYears] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState<GrantExpenditure | 'new' | null>(null);
  const [form, setForm] = useState(empty);
  const [pdf, setPdf] = useState<File | null>(null);
  const [cover, setCover] = useState<File | null>(null);
  const [removeCover, setRemoveCover] = useState(false);
  const [deleting, setDeleting] = useState<GrantExpenditure | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    let current = true;
    adminFetch<GrantCategory[]>('/admin/grants-expenditure/categories')
      .then((data) => { if (current) setCategories(data); })
      .catch((reason) => { if (current) setCategoryError(reason instanceof Error ? reason.message : 'Could not load categories.'); });
    return () => { current = false; };
  }, []);
  useEffect(() => {
    let current = true;
    setList(null); setError('');
    const query = new URLSearchParams({ search, year, status, category, page: String(page) });
    adminFetch<ReportList>('/admin/grants-expenditure?' + query)
      .then((data) => { if (current) { setList(data); setYears(data.years); } })
      .catch((reason) => { if (current) setError(reason instanceof Error ? reason.message : 'Could not load reports.'); });
    return () => { current = false; };
  }, [search, year, status, category, page, revision]);
  useEffect(() => {
    if (!editing && !deleting) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !busy) { setEditing(null); setDeleting(null); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [editing, deleting, busy]);

  function open(item?: GrantExpenditure) {
    setForm(item ? { titleEn: item.titleEn, titleBn: item.titleBn, descriptionEn: item.descriptionEn, descriptionBn: item.descriptionBn,
      publishedOn: item.publishedOn.slice(0, 10), fiscalYear: item.fiscalYear, category: item.category, status: item.status } : { ...empty, category: categories.find((c) => c.active)?.id || '' });
    setPdf(null); setCover(null); setRemoveCover(false); setFormError(''); setEditing(item || 'new'); setNotice('');
  }
  async function save(e: FormEvent) {
    e.preventDefault(); setFormError('');
    if (!form.category) { setFormError('Choose a category first.'); return; }
    if (editing === 'new' && !pdf) { setFormError('Choose a PDF report.'); return; }
    setBusy(true);
    try {
      const files = {
        ...(pdf ? { pdfName: pdf.name, pdfType: pdf.type, pdfData: await readReportFile(pdf) } : {}),
        ...(cover ? { coverType: cover.type, coverData: await readReportFile(cover, true) } : {}),
      };
      const isNew = editing === 'new';
      const id = editing && editing !== 'new' ? editing.id : '';
      await adminFetch('/grants-expenditure' + (isNew ? '' : '/' + id), {
        method: isNew ? 'POST' : 'PATCH', body: JSON.stringify({ ...form, ...files, ...(!isNew ? { removeCover } : {}) }),
      });
      setEditing(null); setNotice(isNew ? 'Report created.' : 'Report updated.'); setPage(1); setRevision((n) => n + 1);
    } catch (reason) { setFormError(reason instanceof Error ? reason.message : 'Could not save report.'); }
    finally { setBusy(false); }
  }
  async function remove() {
    if (!deleting) return;
    setBusy(true); setFormError('');
    try {
      await adminFetch('/grants-expenditure/' + deleting.id, { method: 'DELETE' });
      setDeleting(null); setNotice('Report deleted.'); setPage(1); setRevision((n) => n + 1);
    } catch (reason) { setFormError(reason instanceof Error ? reason.message : 'Could not delete report.'); }
    finally { setBusy(false); }
  }
  async function toggleStatus(item: GrantExpenditure) {
    setBusy(true); setError(''); setNotice('');
    try {
      await adminFetch('/grants-expenditure/' + item.id, { method: 'PATCH', body: JSON.stringify({ status: item.status === 'DRAFT' ? 'PUBLISHED' : 'DRAFT' }) });
      setNotice('Report status updated.'); setRevision((n) => n + 1);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not update status.'); }
    finally { setBusy(false); }
  }
  async function viewFile(item: GrantExpenditure, download = false, coverFile = false) {
    const tab = download ? null : window.open('', '_blank');
    try {
      const query = new URLSearchParams({ ...(download ? { download: '1' } : {}), ...(coverFile ? { kind: 'cover' } : {}) });
      const res = await fetch(BASE_PATH + '/api/v1/admin/grants-expenditure/' + item.id + '/file?' + query, {
        headers: { Authorization: 'Bearer ' + getAdminToken() },
      });
      if (!res.ok) throw new Error('Could not open file.');
      const url = URL.createObjectURL(await res.blob());
      if (download) {
        const link = document.createElement('a'); link.href = url; link.download = item.pdfName; link.click();
      } else {
        if (!tab) { URL.revokeObjectURL(url); throw new Error('Allow a new tab to view the file.'); }
        tab.location.href = url;
      }
      window.setTimeout(() => URL.revokeObjectURL(url), 300_000);
    } catch (reason) {
      tab?.close();
      const message = reason instanceof Error ? reason.message : 'File unavailable.';
      setFormError(message); setError(message);
    }
  }
  const field = (key: 'titleEn' | 'titleBn' | 'publishedOn' | 'fiscalYear', label: string, type = 'text') =>
    <label className="block text-sm font-semibold">{label}<input required type={type} maxLength={key === 'fiscalYear' ? 9 : 200}
      placeholder={key === 'fiscalYear' ? '2025-26' : undefined} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={reportInput} /></label>;
  const description = (key: 'descriptionEn' | 'descriptionBn', label: string) =>
    <label className="block text-sm font-semibold">{label}<textarea required minLength={3} maxLength={10000} rows={4} value={form[key]}
      onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={reportInput} /></label>;

  return <div className="space-y-5">
    <header className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold">Grants & Expenditure</h1>
      <p className="text-sm text-[var(--color-ink-soft)]">Manage grants received and project expenditures.</p></div>
      <div className="flex flex-wrap gap-2"><Link href="/admin/grants-expenditure/categories" className="rounded-xl border border-green-700 px-4 py-2.5 font-semibold text-green-800">Manage categories</Link>
      <button disabled={!categories.some((c) => c.active)} onClick={() => open()} className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-green-700 px-4 py-2.5 font-bold text-white disabled:opacity-50"><Plus size={18} /> Add statement</button></div></header>
    {categoryError && <p role="alert" className="text-red-700">{categoryError}</p>}
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {[
        ['Total statements', list?.summary?.total ?? 0], ['Latest year', list?.summary?.latestYear ?? '—'],
        ['Published', list?.summary?.published ?? 0], ['With cover image', list?.summary?.covers ?? 0],
      ].map(([label, count]) => <div key={label} className="rounded-2xl border border-black/10 bg-white p-4"><p className="text-sm font-semibold">{label}</p><p className="mt-1 text-2xl font-bold text-green-700">{count}</p></div>)}
    </div>
    <form onSubmit={(e) => { e.preventDefault(); setSearch(input); setPage(1); }} className="flex flex-wrap items-end gap-3 rounded-2xl border border-black/10 bg-white p-4">
      <label className="min-w-40 flex-1 text-sm font-semibold">Search<input value={input} onChange={(e) => setInput(e.target.value)} className={reportInput} /></label>
      <label className="text-sm font-semibold">Fiscal year<StyledSelect value={year} onChange={(e) => { setYear(e.target.value); setPage(1); }} className={reportInput}>
        <option value="">All years</option>{years.map((y) => <option key={y} value={y}>{y}</option>)}</StyledSelect></label>
      <label className="text-sm font-semibold">Status<StyledSelect value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={reportInput}>
        <option value="all">All statuses</option><option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option></StyledSelect></label>
      <label className="text-sm font-semibold">Category<StyledSelect value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className={reportInput}>
        <option value="all">All categories</option>{categories.map((v) => <option key={v.id} value={v.id}>{categoryLabel(v)}{!v.active ? ' (Disabled)' : ''}</option>)}</StyledSelect></label>
      <button className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-green-700 px-4 py-3 text-white"><Search size={16} /> Search</button>
    </form>
    {notice && <p role="status" className="rounded-xl bg-green-50 p-3 text-green-800">{notice}</p>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {!list && !error ? <p role="status"><Loader2 size={18} className="inline animate-spin" /> Loading…</p> : list && !list.items.length ? <p>No reports found.</p> :
      list && <div className="overflow-x-auto rounded-2xl border border-black/10 bg-white"><table className="w-full text-left text-sm">
        <thead className="bg-[var(--color-mist)]"><tr>{['Report', 'Publication', 'Files', 'Status', 'Actions'].map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead>
        <tbody>{list.items.map((item) => <tr key={item.id} className="border-t border-black/10">
          <td className="min-w-48 p-3"><strong>{item.titleEn}</strong><p className="text-[var(--color-ink-soft)]">{item.titleBn}</p><p className="mt-1 max-w-xs truncate text-xs">{item.descriptionEn}</p><p className="mt-1 text-xs font-semibold text-green-700">{categoryLabel(item.categoryInfo)}</p></td>
          <td className="whitespace-nowrap p-3">{item.fiscalYear}<p className="text-xs">{item.publishedOn.slice(0, 10)}</p></td>
          <td className="p-3"><FileText size={15} className="inline text-green-700" /> PDF {item.coverType && <span className="text-xs"> · Cover</span>}</td>
          <td className="p-3"><button type="button" disabled={busy} title="Toggle draft / published" onClick={() => void toggleStatus(item)}
            className="cursor-pointer rounded-full bg-green-50 px-3 py-1 font-semibold text-green-800 disabled:opacity-50">{reportLabel(item.status)} ↻</button></td>
          <td className="p-3"><div className="flex flex-wrap gap-2"><button onClick={() => void viewFile(item)} className="cursor-pointer rounded-lg border p-2" aria-label="View PDF"><Eye size={16} /></button>
            <button onClick={() => open(item)} className="cursor-pointer rounded-lg border px-3 py-2">Edit</button>
            <button onClick={() => { setFormError(''); setDeleting(item); }} className="cursor-pointer rounded-lg border p-2 text-red-700" aria-label="Delete report"><Trash2 size={16} /></button></div></td>
        </tr>)}</tbody></table></div>}
    {list && list.total > list.pageSize && <div className="flex gap-4"><button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button><span>{page}</span><button disabled={page * list.pageSize >= list.total} onClick={() => setPage(page + 1)}>Next</button></div>}
    {editing && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3"><section role="dialog" aria-modal="true" aria-labelledby="report-editor-title" className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-7">
      <header className="mb-5 flex justify-between"><h2 id="report-editor-title" className="text-xl font-bold">{editing === 'new' ? 'Add statement' : 'Edit statement'}</h2>
        <button aria-label="Close" disabled={busy} onClick={() => setEditing(null)}><X size={20} /></button></header>
      <form onSubmit={save} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">{field('titleEn', 'Title (English)')}{field('titleBn', 'শিরোনাম (বাংলা)')}</div>
        <div className="grid gap-4 sm:grid-cols-2">{description('descriptionEn', 'Description (English)')}{description('descriptionBn', 'বিবরণ (বাংলা)')}</div>
        <div className="grid gap-4 sm:grid-cols-2">{field('publishedOn', 'Publication date', 'date')}{field('fiscalYear', 'Fiscal / calendar year')}</div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold">Category<StyledSelect value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={reportInput}>
            <option value="">Choose category</option>{categories.filter((v) => v.active || v.id === form.category).map((v) => <option key={v.id} value={v.id} disabled={!v.active}>{categoryLabel(v)}{!v.active ? ' (Disabled)' : ''}</option>)}</StyledSelect></label>
          <label className="text-sm font-semibold">Status<StyledSelect value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ReportStatus })} className={reportInput}>
            <option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option></StyledSelect></label>
        </div>
        {editing !== 'new' && <div className="flex flex-wrap gap-3 text-sm"><span>Current PDF: {editing.pdfName}</span>
          <button type="button" onClick={() => void viewFile(editing)} className="inline-flex items-center gap-1 text-green-700"><Eye size={16} /> View</button>
          <button type="button" onClick={() => void viewFile(editing, true)} className="inline-flex items-center gap-1 text-green-700"><Download size={16} /> Download</button>
          {editing.coverType && !removeCover && <><button type="button" onClick={() => void viewFile(editing, false, true)} className="text-green-700">View cover</button>
            <button type="button" onClick={() => setRemoveCover(true)} className="text-red-700">Remove cover</button></>}</div>}
        {([false, true] as const).map((isCover) => <label key={String(isCover)} className="block text-sm font-semibold">
          {isCover ? 'Cover image (optional, JPG/PNG, 1 MB)' : 'PDF report (up to 4 MB)'}
          <input type="file" required={!isCover && editing === 'new'} accept={isCover ? '.jpg,.jpeg,.png' : '.pdf'}
            onChange={(e) => { if (isCover) { setCover(e.target.files?.[0] ?? null); setRemoveCover(false); } else setPdf(e.target.files?.[0] ?? null); }}
            className="mt-2 block w-full text-sm file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-green-700 file:px-3 file:py-2 file:text-white" /></label>)}
        {formError && <p role="alert" className="text-sm text-red-700">{formError}</p>}
        <div className="flex justify-end gap-3"><button type="button" disabled={busy} onClick={() => setEditing(null)} className="rounded-xl border px-4 py-2">Cancel</button>
          <button disabled={busy} className="cursor-pointer rounded-xl bg-green-700 px-4 py-2 font-bold text-white">{busy ? 'Saving…' : 'Save statement'}</button></div>
      </form>
    </section></div>}
    {deleting && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3"><section role="dialog" aria-modal="true" aria-label="Delete report" className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6">
      <h2 className="text-xl font-bold">Delete this report?</h2><p>The PDF and cover will be permanently removed.</p>
      {formError && <p role="alert" className="text-red-700">{formError}</p>}
      <div className="flex justify-end gap-3"><button disabled={busy} onClick={() => setDeleting(null)}>Cancel</button><button disabled={busy} onClick={() => void remove()} className="rounded-xl bg-red-700 px-4 py-2 text-white">Delete</button></div>
    </section></div>}
  </div>;
}
