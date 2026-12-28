'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Download, Eye, FileText, Image, Loader2, Plus, Search, Trash2, X } from 'lucide-react';
import { adminFetch, getAdminToken } from '@/lib/admin-api';
import { BASE_PATH } from '@/lib/api';
import {
  approvalInput, approvalLabel, approvalTypes, readApprovalFile,
  type ApprovalList, type ApprovalRecord, type ApprovalStatus, type ApprovalType,
} from '@/lib/approvals';
import { StyledSelect } from '@/components/ui/styled-select';

const empty = {
  titleEn: '', titleBn: '', type: 'CERTIFICATE' as ApprovalType,
  issuingAuthorityEn: '', issuingAuthorityBn: '', issueDate: '', status: 'DRAFT' as ApprovalStatus,
};

export function AdminApprovals() {
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [rev, setRev] = useState(0);
  const [list, setList] = useState<ApprovalList | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState<ApprovalRecord | 'new' | null>(null);
  const [form, setForm] = useState({ ...empty });
  const [file, setFile] = useState<File | null>(null);
  const [deleting, setDeleting] = useState<ApprovalRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    let alive = true; setList(null); setError('');
    const q = new URLSearchParams({ search, page: String(page), status, ...(typeFilter !== 'all' ? { type: typeFilter } : {}) });
    adminFetch<ApprovalList>('/admin/approvals?' + q)
      .then((d) => { if (alive) setList(d); })
      .catch((e) => { if (alive) setError(e instanceof Error ? e.message : 'Could not load.'); });
    return () => { alive = false; };
  }, [search, typeFilter, status, page, rev]);

  useEffect(() => {
    if (!editing && !deleting) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape' && !busy) { setEditing(null); setDeleting(null); } };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [editing, deleting, busy]);

  function open(item?: ApprovalRecord, preType?: ApprovalType) {
    setForm(item ? {
      titleEn: item.titleEn, titleBn: item.titleBn, type: item.type,
      issuingAuthorityEn: item.issuingAuthorityEn ?? '',
      issuingAuthorityBn: item.issuingAuthorityBn ?? '',
      issueDate: item.issueDate ? item.issueDate.slice(0, 10) : '',
      status: item.status,
    } : { ...empty, ...(preType ? { type: preType } : {}) });
    setFile(null); setFormError(''); setEditing(item ?? 'new'); setNotice('');
  }

  async function save(e: FormEvent) {
    e.preventDefault(); setFormError('');
    if (editing === 'new' && !file) { setFormError('Choose a file to upload.'); return; }
    setBusy(true);
    try {
      const fileFields = file
        ? { fileName: file.name, fileType: file.type, fileData: await readApprovalFile(file) }
        : {};
      const isNew = editing === 'new';
      const id = editing && editing !== 'new' ? editing.id : '';
      await adminFetch('/approvals' + (isNew ? '' : '/' + id), {
        method: isNew ? 'POST' : 'PATCH',
        body: JSON.stringify({
          ...form,
          issuingAuthorityEn: form.issuingAuthorityEn || undefined,
          issuingAuthorityBn: form.issuingAuthorityBn || undefined,
          issueDate: form.issueDate || undefined,
          ...fileFields,
        }),
      });
      setEditing(null); setNotice(isNew ? 'Record created.' : 'Record updated.'); setPage(1); setRev((n) => n + 1);
    } catch (err) { setFormError(err instanceof Error ? err.message : 'Could not save.'); }
    finally { setBusy(false); }
  }

  async function remove() {
    if (!deleting) return;
    setBusy(true); setFormError('');
    try {
      await adminFetch('/approvals/' + deleting.id, { method: 'DELETE' });
      setDeleting(null); setNotice('Record deleted.'); setPage(1); setRev((n) => n + 1);
    } catch (err) { setFormError(err instanceof Error ? err.message : 'Could not delete.'); }
    finally { setBusy(false); }
  }

  async function viewFile(r: ApprovalRecord, dl = false) {
    const tab = dl ? null : window.open('', '_blank');
    try {
      const res = await fetch(`${BASE_PATH}/api/v1/admin/approvals/${r.id}/file${dl ? '?download=1' : ''}`, {
        headers: { Authorization: 'Bearer ' + getAdminToken() },
      });
      if (!res.ok) throw new Error('File unavailable.');
      const url = URL.createObjectURL(await res.blob());
      if (dl) {
        const a = document.createElement('a'); a.href = url; a.download = r.fileName; a.click();
      } else {
        if (!tab) { URL.revokeObjectURL(url); throw new Error('Allow a new tab.'); }
        tab.location.href = url;
      }
      setTimeout(() => URL.revokeObjectURL(url), 300_000);
    } catch (err) {
      tab?.close();
      setFormError(err instanceof Error ? err.message : 'File error.');
    }
  }

  const summary = list?.summary;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Approvals & Registration</h1>
          <p className="text-sm text-[var(--color-ink-soft)]">Certificates, crests and registration documents.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => open(undefined, 'CERTIFICATE')} className="inline-flex items-center gap-2 rounded-xl border-2 border-green-700 px-4 py-2.5 font-bold text-green-700 hover:bg-green-50 cursor-pointer">
            <Plus size={16} /> Add Certificate
          </button>
          <button onClick={() => open(undefined, 'CREST')} className="inline-flex items-center gap-2 rounded-xl border-2 border-green-700 px-4 py-2.5 font-bold text-green-700 hover:bg-green-50 cursor-pointer">
            <Plus size={16} /> Add Crest
          </button>
          <button onClick={() => open()} className="inline-flex items-center gap-2 rounded-xl bg-green-700 px-4 py-2.5 font-bold text-white cursor-pointer">
            <Plus size={18} /> Add record
          </button>
        </div>
      </header>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          ['Total records', summary?.total ?? 0],
          ['Certificates', summary?.certificates ?? 0],
          ['Crests', summary?.crests ?? 0],
          ['Published', summary?.published ?? 0],
        ].map(([label, count]) => (
          <div key={label} className="rounded-2xl border border-black/10 bg-white p-4">
            <p className="text-sm font-semibold text-[var(--color-ink-soft)]">{label}</p>
            <p className="mt-1 text-2xl font-bold text-green-700">{count}</p>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <form
        onSubmit={(e) => { e.preventDefault(); setSearch(input); setPage(1); }}
        className="flex flex-wrap items-end gap-3 rounded-2xl border border-black/10 bg-white p-4"
      >
        <label className="flex-1 min-w-40 text-sm font-semibold">
          Search
          <input value={input} onChange={(e) => setInput(e.target.value)} className={approvalInput} placeholder="Title…" />
        </label>
        <label className="text-sm font-semibold">
          Type
          <StyledSelect value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }} className={approvalInput}>
            <option value="all">All types</option>
            {approvalTypes.map((t) => <option key={t} value={t}>{approvalLabel(t)}</option>)}
          </StyledSelect>
        </label>
        <label className="text-sm font-semibold">
          Status
          <StyledSelect value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={approvalInput}>
            <option value="all">All statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="PUBLISHED">Published</option>
          </StyledSelect>
        </label>
        <button className="inline-flex items-center gap-2 rounded-xl bg-green-700 px-4 py-3 text-white cursor-pointer">
          <Search size={16} /> Search
        </button>
      </form>

      {notice && <p role="status" className="rounded-xl bg-green-50 p-3 text-green-800">{notice}</p>}
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {!list && !error && <p role="status"><Loader2 size={18} className="inline animate-spin mr-2" />Loading…</p>}
      {list && !list.items.length && <p className="py-6 text-center text-sm text-[var(--color-ink-soft)]">No records found.</p>}

      {list && list.items.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-black/10 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-[var(--color-mist)]">
              <tr>{['Record', 'Type', 'Date', 'File', 'Status', 'Actions'].map((h) => (
                <th key={h} className="p-3 font-semibold">{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {list.items.map((r) => (
                <tr key={r.id} className="border-t border-black/5">
                  <td className="min-w-48 p-3">
                    <strong>{r.titleEn}</strong>
                    <p className="text-[var(--color-ink-soft)]">{r.titleBn}</p>
                    {r.issuingAuthorityEn && <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">{r.issuingAuthorityEn}</p>}
                  </td>
                  <td className="whitespace-nowrap p-3">
                    <span className="rounded-full bg-[var(--color-primary-lighter)] px-2.5 py-1 text-xs font-semibold text-[var(--color-primary-dark)]">
                      {approvalLabel(r.type)}
                    </span>
                  </td>
                  <td className="whitespace-nowrap p-3 text-xs text-[var(--color-ink-soft)]">
                    {r.issueDate ? r.issueDate.slice(0, 10) : '—'}
                  </td>
                  <td className="p-3">
                    {r.fileType === 'application/pdf'
                      ? <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700"><FileText size={13} /> PDF</span>
                      : <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700"><Image size={13} /> Image</span>}
                  </td>
                  <td className="p-3">
                    <span className={`rounded-full px-2 py-1 text-xs font-bold ${r.status === 'PUBLISHED' ? 'bg-green-50 text-green-800' : 'bg-gray-100 text-gray-700'}`}>
                      {approvalLabel(r.status)}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-2">
                      <button onClick={() => void viewFile(r)} className="cursor-pointer rounded-lg border p-2" aria-label="View file"><Eye size={15} /></button>
                      <button onClick={() => void viewFile(r, true)} className="cursor-pointer rounded-lg border p-2" aria-label="Download"><Download size={15} /></button>
                      <button onClick={() => open(r)} className="cursor-pointer rounded-lg border px-3 py-2 text-xs">Edit</button>
                      <button onClick={() => { setFormError(''); setDeleting(r); }} className="cursor-pointer rounded-lg border p-2 text-red-700" aria-label="Delete"><Trash2 size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {list && list.total > list.pageSize && (
        <div className="flex gap-4 items-center justify-center text-sm">
          <button disabled={page === 1} onClick={() => setPage(page - 1)} className="rounded-xl border px-4 py-2 disabled:opacity-40">Previous</button>
          <span>{page}</span>
          <button disabled={page * list.pageSize >= list.total} onClick={() => setPage(page + 1)} className="rounded-xl border px-4 py-2 disabled:opacity-40">Next</button>
        </div>
      )}

      {/* Add / Edit modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3">
          <section role="dialog" aria-modal="true" aria-labelledby="approval-modal-title"
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-7">
            <header className="mb-5 flex justify-between">
              <h2 id="approval-modal-title" className="text-xl font-bold">
                {editing === 'new' ? 'Add record' : 'Edit record'}
              </h2>
              <button aria-label="Close" disabled={busy} onClick={() => setEditing(null)}><X size={20} /></button>
            </header>
            <form onSubmit={save} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold">
                  Title (English) <span className="text-red-600">*</span>
                  <input required maxLength={300} value={form.titleEn}
                    onChange={(e) => setForm({ ...form, titleEn: e.target.value })} className={approvalInput} />
                </label>
                <label className="block text-sm font-semibold">
                  শিরোনাম (বাংলা) <span className="text-red-600">*</span>
                  <input required maxLength={300} value={form.titleBn}
                    onChange={(e) => setForm({ ...form, titleBn: e.target.value })} className={approvalInput} />
                </label>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold">
                  Type
                  <StyledSelect value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as ApprovalType })} className={approvalInput}>
                    {approvalTypes.map((t) => <option key={t} value={t}>{approvalLabel(t)}</option>)}
                  </StyledSelect>
                </label>
                <label className="block text-sm font-semibold">
                  Status
                  <StyledSelect value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ApprovalStatus })} className={approvalInput}>
                    <option value="DRAFT">Draft</option>
                    <option value="PUBLISHED">Published</option>
                  </StyledSelect>
                </label>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold">
                  Issuing Authority (EN)
                  <input maxLength={300} value={form.issuingAuthorityEn}
                    onChange={(e) => setForm({ ...form, issuingAuthorityEn: e.target.value })} className={approvalInput} />
                </label>
                <label className="block text-sm font-semibold">
                  প্রদানকারী সংস্থা (BN)
                  <input maxLength={300} value={form.issuingAuthorityBn}
                    onChange={(e) => setForm({ ...form, issuingAuthorityBn: e.target.value })} className={approvalInput} />
                </label>
              </div>
              <label className="block text-sm font-semibold">
                Issue / Registration Date
                <input type="date" value={form.issueDate}
                  onChange={(e) => setForm({ ...form, issueDate: e.target.value })} className={approvalInput} />
              </label>

              {editing !== 'new' && (
                <div className="flex flex-wrap gap-3 text-sm">
                  <span className="text-[var(--color-ink-soft)]">Current file: {editing.fileName}</span>
                  <button type="button" onClick={() => void viewFile(editing)} className="inline-flex items-center gap-1 text-green-700 cursor-pointer"><Eye size={14} /> View</button>
                  <button type="button" onClick={() => void viewFile(editing, true)} className="inline-flex items-center gap-1 text-green-700 cursor-pointer"><Download size={14} /> Download</button>
                </div>
              )}

              <label className="block text-sm font-semibold">
                {editing === 'new' ? 'File (PDF / JPG / PNG / WebP, max 8 MB)' : 'Replace file (optional)'}
                <input
                  type="file"
                  required={editing === 'new'}
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  className="mt-2 block w-full text-sm file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-green-700 file:px-3 file:py-2 file:text-white"
                />
              </label>

              {formError && <p role="alert" className="text-sm text-red-700">{formError}</p>}
              <div className="flex justify-end gap-3">
                <button type="button" disabled={busy} onClick={() => setEditing(null)} className="rounded-xl border px-4 py-2">Cancel</button>
                <button disabled={busy} className="cursor-pointer rounded-xl bg-green-700 px-4 py-2 font-bold text-white">
                  {busy ? 'Saving…' : 'Save'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* Delete confirmation */}
      {deleting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3">
          <section role="dialog" aria-modal="true" aria-label="Delete record" className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-xl font-bold">Delete this record?</h2>
            <p className="text-sm text-[var(--color-ink-soft)]"><strong>{deleting.titleEn}</strong> will be permanently deleted including its file.</p>
            {formError && <p role="alert" className="text-sm text-red-700">{formError}</p>}
            <div className="flex justify-end gap-3">
              <button disabled={busy} onClick={() => setDeleting(null)} className="rounded-xl border px-4 py-2">Cancel</button>
              <button disabled={busy} onClick={() => void remove()} className="cursor-pointer rounded-xl bg-red-700 px-4 py-2 font-bold text-white">
                {busy ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
