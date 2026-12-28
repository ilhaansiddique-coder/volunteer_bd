'use client';
import { StyledSelect } from '@/components/ui/styled-select';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ExternalLink, FileText, Loader2, Pencil, Plus, Search, Trash2, Upload, Users, X } from 'lucide-react';
import { adminFetch, getAdminToken } from '@/lib/admin-api';
import { BASE_PATH } from '@/lib/api';
import { careerApplyPath, circularApi, circularBadge, circularDate, circularQuery, circularStateLabel, opportunitySlug, volunteerFocusAreas, type Circular, type CircularKind, type CircularList, type CircularStatus, type VolunteerFocus } from '@/lib/circulars';

type Form = {
  titleEn: string; titleBn: string; descriptionEn: string; descriptionBn: string;
  publicationDate: string; deadline: string; status: CircularStatus;
  departmentEn: string; departmentBn: string;
  applicationUrl: string;
  focusArea: VolunteerFocus;
};
const emptyForm = (): Form => ({
  titleEn: '', titleBn: '', descriptionEn: '', descriptionBn: '',
  publicationDate: new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Dhaka', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()),
  deadline: '', status: 'DRAFT', departmentEn: '', departmentBn: '', applicationUrl: '', focusArea: 'OTHER',
});

function readPdf(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
    reader.onerror = () => reject(new Error('Could not read PDF.'));
    reader.readAsDataURL(file);
  });
}

export function AdminCirculars({ kind = 'career' }: { kind?: CircularKind }) {
  const internship = kind === 'internship';
  const volunteer = kind === 'volunteer';
  const api = circularApi(kind);
  const title = volunteer ? 'Volunteer Circulars' : internship ? 'Internships' : 'Career Circulars';
  const applicationsPath = volunteer ? '/admin/volunteer-applications' : internship ? '/admin/internship-applications' : '/admin/career-applications';
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [focus, setFocus] = useState('');
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [list, setList] = useState<CircularList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editor, setEditor] = useState<{ id?: string; currentPdf?: string | null } | null>(null);
  const [form, setForm] = useState<Form>(emptyForm);
  const [file, setFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [removePdf, setRemovePdf] = useState(false);
  const [formError, setFormError] = useState('');
  const [deleting, setDeleting] = useState<Circular | null>(null);
  const [deleteApplications, setDeleteApplications] = useState(false);
  const [busy, setBusy] = useState(false);
  const [online, setOnline] = useState(false);
  const [copied, setCopied] = useState(false);

  const refresh = useCallback(() => setRevision((value) => value + 1), []);
  useEffect(() => {
    let current = true;
    setLoading(true);
    setError('');
    const query = new URLSearchParams(circularQuery(search, status, page));
    if (volunteer && focus) query.set('focusArea', focus);
    adminFetch<CircularList>('/admin' + api + '?' + query.toString())
      .then((data) => { if (current) setList(data); })
      .catch((reason: unknown) => { if (current) setError(reason instanceof Error ? reason.message : 'Could not load circulars.'); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [search, status, page, revision, api, volunteer, focus]);

  useEffect(() => {
    if (!editor && !deleting) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) { setEditor(null); setDeleting(null); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editor, deleting, busy]);

  function openEditor(item?: Circular) {
    setForm(item ? {
      titleEn: item.titleEn, titleBn: item.titleBn, descriptionEn: item.descriptionEn, descriptionBn: item.descriptionBn,
      publicationDate: item.publicationDate.slice(0, 10), deadline: item.deadline.slice(0, 10),
      status: item.status,
      departmentEn: item.departmentEn || '', departmentBn: item.departmentBn || '',
      applicationUrl: item.externalApplicationUrl || '',
      focusArea: item.focusArea || 'OTHER',
    } : emptyForm());
    setOnline(Boolean(item?.onlineEnabled));
    setCopied(false);
    setFile(null);
    setRemovePdf(false);
    setFormError('');
    setEditor({ id: item?.id, currentPdf: item?.pdfName });
    setNotice('');
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!editor) return;
    if (![form.titleEn, form.titleBn, form.descriptionEn, form.descriptionBn].every((value) => value.trim())) {
      setFormError('Enter a title and description in both languages.'); return;
    }
    if (form.deadline < form.publicationDate) { setFormError('Deadline must be on or after publication date.'); return; }
    if (file && (file.size > 5 * 1024 * 1024 || !file.name.toLowerCase().endsWith('.pdf'))) {
      setFormError('Select a PDF file up to 5 MB.'); return;
    }
    setBusy(true);
    setFormError('');
    try {
      const payload = {
        ...form, onlineEnabled: online, applicationUrl: kind !== 'career' && online ? form.applicationUrl.trim() || null : null,
        ...(removePdf && !file ? { removePdf: true } : {}),
        ...(file ? { pdfName: file.name, pdfData: await readPdf(file) } : {}),
      };
      await adminFetch(api + (editor.id ? '/' + editor.id : ''), {
        method: editor.id ? 'PATCH' : 'POST', body: JSON.stringify(payload),
      });
      setNotice(editor.id ? 'Circular updated.' : 'Circular created.');
      setEditor(null);
      setPage(1);
      refresh();
    } catch (reason) { setFormError(reason instanceof Error ? reason.message : 'Could not save circular.'); }
    finally { setBusy(false); }
  }

  async function remove() {
    if (!deleting) return;
    setBusy(true);
    setError('');
    try {
      await adminFetch(api + '/' + deleting.id + (volunteer && deleteApplications ? '?deleteApplications=1' : ''), { method: 'DELETE' });
      setDeleting(null);
      setNotice('Circular deleted.');
      setPage(1);
      refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not delete circular.'); setDeleting(null); }
    finally { setBusy(false); }
  }

  async function changeStatus(item: Circular, next: CircularStatus) {
    setBusy(true); setError(''); setNotice('');
    try {
      await adminFetch(api + '/' + item.id, { method: 'PATCH', body: JSON.stringify({ status: next }) });
      setNotice('Status updated.'); refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not update status.'); }
    finally { setBusy(false); }
  }

  async function viewPdf(id: string) {
    const tab = window.open('', '_blank');
    try {
      const response = await fetch(BASE_PATH + '/api/v1/admin' + api + '/' + id + '/pdf', {
        headers: { Authorization: 'Bearer ' + getAdminToken() },
      });
      if (!response.ok) throw new Error('Could not open PDF.');
      const url = URL.createObjectURL(await response.blob());
      if (tab) tab.location.href = url;
      else { URL.revokeObjectURL(url); throw new Error('Allow a new tab to view the PDF.'); }
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (reason) { tab?.close(); setError(reason instanceof Error ? reason.message : 'Could not open PDF.'); }
  }

  async function copyApplyLink(id: string) {
    try {
      await navigator.clipboard.writeText(window.location.origin + BASE_PATH + careerApplyPath(id, kind));
      setCopied(true);
    } catch {
      setFormError('Could not copy the link. Select and copy it from the link field.');
    }
  }

  const field = (key: keyof Form, label: string, type = 'text', required = true) => (
    <label className="block text-sm font-semibold">{label}
      <input type={type} required={required} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })}
        className="mt-1 block w-full rounded-xl border border-black/15 bg-white px-3 py-2.5 font-normal" />
    </label>
  );
  const description = (key: 'descriptionEn' | 'descriptionBn', label: string) => (
    <label className="block text-sm font-semibold">{label}
      <textarea required rows={4} maxLength={4000} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })}
        className="mt-1 block w-full rounded-xl border border-black/15 bg-white px-3 py-2.5 font-normal" />
    </label>
  );

  return <div className="space-y-5">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-2xl font-bold">{title}</h1><p className="mt-1 text-sm text-[var(--color-ink-soft)]">{volunteer ? 'স্বেচ্ছাসেবক নিয়োগ · Manage volunteer notices in both languages.' : internship ? 'ইন্টার্নশিপ · Manage internship opportunities in both languages.' : 'নিয়োগ বিজ্ঞপ্তি · Manage recruitment notices in both languages.'}</p></div>
      <div className="flex gap-2">
        <Link href={'/pages/' + opportunitySlug(kind)} className="inline-flex items-center gap-2 rounded-xl border border-black/10 px-3 py-2 text-sm font-semibold"><ExternalLink size={15} /> Public page</Link>
        <button onClick={() => openEditor()} className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2 text-sm font-bold text-white"><Plus size={16} /> {internship ? 'Add internship' : 'Add circular'}</button>
      </div>
    </header>
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {([[internship ? 'Total internships' : 'Total circulars', 'total'], ['Open', 'active'], ['Expired / closed', 'expired'], ['With online apply', 'online']] as const).map(([label, key]) =>
        <div key={key} className="rounded-2xl border border-black/5 bg-white p-4 shadow-[var(--shadow-card)]">
          <p className="text-xs font-semibold text-[var(--color-ink-soft)]">{label}</p><p className="mt-1 text-2xl font-bold text-[var(--color-primary)]">{list?.summary?.[key] ?? '—'}</p>
        </div>
      )}
    </div>
    {notice && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
    {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    <section className="rounded-2xl border border-black/5 bg-white p-4 shadow-[var(--shadow-card)]">
      <form onSubmit={(event) => { event.preventDefault(); setSearch(searchInput.trim()); setPage(1); }} className="mb-4 flex flex-wrap items-end gap-3">
        <label className="min-w-40 flex-1 text-sm font-semibold">Search
          <input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} className="mt-1 block w-full rounded-xl border border-black/10 px-3 py-2" />
        </label>
        <label className="text-sm font-semibold">Status
          <StyledSelect value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="mt-1 block rounded-xl border border-black/10 bg-white px-3 py-2">
            <option value="all">All</option><option value="open">Active</option><option value="closed">Expired / closed</option><option value="draft">Draft</option><option value="published">Published</option>
          </StyledSelect>
        </label>
        {volunteer && <label className="text-sm font-semibold">Focus area
          <StyledSelect value={focus} onChange={(event) => { setFocus(event.target.value); setPage(1); }} className="mt-1 block rounded-xl border border-black/10 bg-white px-3 py-2">
            <option value="">All focus areas</option>{volunteerFocusAreas.map((area) => <option key={area.value} value={area.value}>{area.en}</option>)}
          </StyledSelect>
        </label>}
        <button className="rounded-xl border border-black/10 px-3 py-2.5 font-semibold"><Search size={16} /> <span className="sr-only">Search</span></button>
      </form>
      {loading ? <p role="status" className="flex gap-2 py-6"><Loader2 className="animate-spin" size={18} /> Loading…</p>
      : !list?.items.length ? <p className="py-8 text-center text-sm text-[var(--color-ink-soft)]">{internship ? 'No internships found.' : 'No circulars found.'}</p>
      : <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm">
        <thead className="bg-[var(--color-mist)]"><tr>{['Title', 'Dates', 'Status', 'Files', 'Actions'].map((label) => <th key={label} className="px-3 py-3">{label}</th>)}</tr></thead>
        <tbody>{list.items.map((item) => <tr key={item.id} className="border-t border-black/5 align-top">
          <td className="px-3 py-4"><p className="font-bold">{item.titleEn}</p><p className="text-[var(--color-ink-soft)]">{item.titleBn}</p>
            {volunteer && <p className="mt-1 text-xs font-semibold text-[var(--color-primary)]">{volunteerFocusAreas.find((area) => area.value === item.focusArea)?.en}</p>}</td>
          <td className="px-3 py-4"><p>Published {circularDate(item.publicationDate, 'en')}</p><p>Deadline {circularDate(item.deadline, 'en')}</p></td>
          <td className="px-3 py-4"><span className={`inline-block rounded-full px-2 py-1 text-xs font-bold ${circularBadge[item.state]}`}>{circularStateLabel(item.state, 'en')}</span>
            <StyledSelect aria-label={'Change status for ' + item.titleEn} disabled={busy} value={item.status} onChange={(event) => void changeStatus(item, event.target.value as CircularStatus)} className="mt-2 block rounded-lg border border-black/10 bg-white px-2 py-1">
              <option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option><option value="CLOSED">Closed</option>
            </StyledSelect>
          </td>
          <td className="px-3 py-4">{item.pdfName ? <button onClick={() => void viewPdf(item.id)} className="flex items-center gap-1 font-semibold text-[var(--color-primary)]"><FileText size={15} /> View PDF</button> : <span>—</span>}
            <p className="mt-1 text-xs">{item.applicationUrl ? 'Online apply enabled' : 'No online apply'}</p></td>
          <td className="px-3 py-4"><div className="flex gap-2">
            {item.onlineEnabled && !item.externalApplicationUrl && <Link href={applicationsPath + '?circularId=' + encodeURIComponent(item.id)} className="rounded-lg border border-black/10 p-2" aria-label={'Applications for ' + item.titleEn}><Users size={16} /></Link>}
            <button onClick={() => openEditor(item)} className="rounded-lg border border-black/10 p-2" aria-label={'Edit ' + item.titleEn}><Pencil size={16} /></button>
            <button onClick={() => { setDeleting(item); setDeleteApplications(false); setNotice(''); }} className="rounded-lg border border-black/10 p-2 text-red-700" aria-label={'Delete ' + item.titleEn}><Trash2 size={16} /></button>
          </div></td>
        </tr>)}</tbody>
      </table></div>}
      {list && list.total > list.pageSize && <div className="mt-4 flex items-center justify-end gap-3 text-sm">
        <button disabled={page <= 1 || loading} onClick={() => setPage(page - 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Previous</button>
        <span>{page} / {Math.ceil(list.total / list.pageSize)}</span>
        <button disabled={page * list.pageSize >= list.total || loading} onClick={() => setPage(page + 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Next</button>
      </div>}
    </section>
    {editor && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3">
      <section role="dialog" aria-modal="true" aria-labelledby="circular-editor-title" className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between"><h2 id="circular-editor-title" className="text-xl font-bold">{editor.id ? (internship ? 'Edit internship' : 'Edit circular') : (internship ? 'Add internship' : 'Add circular')}</h2>
          <button disabled={busy} onClick={() => setEditor(null)} aria-label="Close" className="rounded-lg p-2"><X size={20} /></button></div>
        <form onSubmit={save} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">{field('titleEn', 'Circular title (English)')}{field('titleBn', 'বিজ্ঞপ্তির শিরোনাম (বাংলা)')}</div>
          <div className="grid gap-4 sm:grid-cols-2">{description('descriptionEn', 'Short description (English)')}{description('descriptionBn', 'সংক্ষিপ্ত বিবরণ (বাংলা)')}</div>
          {volunteer && <label className="block text-sm font-semibold">Focus area / কার্যক্রমের ক্ষেত্র
            <StyledSelect value={form.focusArea} onChange={(event) => setForm({ ...form, focusArea: event.target.value as VolunteerFocus })} className="mt-1 block w-full rounded-xl border border-black/15 bg-white px-3 py-2.5">
              {volunteerFocusAreas.map((area) => <option key={area.value} value={area.value}>{area.en} / {area.bn}</option>)}
            </StyledSelect>
          </label>}
          {internship && <div className="grid gap-4 sm:grid-cols-2">{field('departmentEn', 'Department / project (English, optional)', 'text', false)}{field('departmentBn', 'বিভাগ / প্রকল্প (বাংলা, ঐচ্ছিক)', 'text', false)}</div>}
          <div className="grid gap-4 sm:grid-cols-2">{field('publicationDate', 'Publication date', 'date')}{field('deadline', 'Application deadline', 'date')}</div>
          <div className="space-y-2">
            <p className="text-sm font-semibold">PDF upload (up to 5 MB)</p>
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-black/10 bg-[var(--color-mist)] p-3">
              <label className="inline-flex cursor-pointer">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                  className="peer sr-only"
                />
                <span className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-bold text-white hover:bg-[var(--color-primary-dark)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--color-primary)]">
                  <Upload size={16} /> Choose PDF
                </span>
              </label>
              <span className="min-w-0 flex-1 break-all text-sm text-[var(--color-ink-soft)]" aria-live="polite">
                {file ? file.name : 'No PDF selected'}
              </span>
              {file && <button type="button" onClick={() => {
                setFile(null);
                if (fileInputRef.current) fileInputRef.current.value = '';
              }} className="cursor-pointer rounded-lg p-2 text-[var(--color-crimson)]" aria-label="Clear selected PDF"><X size={16} /></button>}
            </div>
          </div>
          {editor.currentPdf && editor.id && <div className="space-y-2 text-sm">
            <p>Current PDF · <button type="button" onClick={() => void viewPdf(editor.id!)} className="font-semibold text-[var(--color-primary)]">{editor.currentPdf}</button> · Select a file to replace it.</p>
            <label className="flex items-center gap-2"><input type="checkbox" checked={removePdf} onChange={(event) => setRemovePdf(event.target.checked)} /> Remove current PDF</label>
          </div>}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-bold text-emerald-900">
              <input type="checkbox" checked={online} onChange={(event) => setOnline(event.target.checked)} /> Enable online application
            </label>
            {online && <div className="mt-2 text-sm text-emerald-900">
              {kind !== 'career' && <div className="mb-3">{field('applicationUrl', 'External application URL (optional)', 'url', false)}</div>}
              <p>{kind !== 'career' ? 'Leave the URL blank to generate an application form automatically.' : 'The application form and link are generated automatically. Applicants can submit their CV and details here.'}</p>
              {editor.id && !(kind !== 'career' && form.applicationUrl.trim()) && <div className="mt-3 flex flex-wrap gap-2">
                <input readOnly aria-label="Generated application link" value={BASE_PATH + careerApplyPath(editor.id, kind)} className="min-w-0 flex-1 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm" />
                <button type="button" onClick={() => void copyApplyLink(editor.id!)} className="cursor-pointer rounded-lg border border-emerald-300 px-3 py-2 font-semibold">{copied ? 'Copied' : 'Copy link'}</button>
              </div>}
              {editor.id && !(kind !== 'career' && form.applicationUrl.trim()) && <p className="mt-2 text-xs">The form opens when the circular is published and its application period begins.</p>}
              {!editor.id && <p className="mt-1 font-semibold">The link will be available after saving.</p>}
            </div>}
          </div>
          <label className="block text-sm font-semibold">Publication status
            <StyledSelect value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as CircularStatus })} className="mt-1 block w-full rounded-xl border border-black/10 bg-white px-3 py-2.5">
              <option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option><option value="CLOSED">Closed</option>
            </StyledSelect>
          </label>
          {formError && <p role="alert" className="text-sm text-red-700">{formError}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" disabled={busy} onClick={() => setEditor(null)} className="rounded-xl border border-black/10 px-4 py-2">Cancel</button>
            <button disabled={busy} className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2 font-bold text-white disabled:opacity-50">{busy && <Loader2 size={16} className="animate-spin" />} {internship ? 'Save internship' : 'Save circular'}</button>
          </div>
        </form>
      </section>
    </div>}
    {deleting && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <section role="dialog" aria-modal="true" aria-labelledby="delete-circular-title" className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
        <h2 id="delete-circular-title" className="text-lg font-bold">Delete circular?</h2>
        <p className="my-3 text-sm">This will remove “{deleting.titleEn}” and its PDF.</p>
        {volunteer && <label className="mb-4 flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-800">
          <input type="checkbox" checked={deleteApplications} onChange={(event) => setDeleteApplications(event.target.checked)} className="mt-1" />
          <span>Also permanently delete associated applications and CVs, if any.</span>
        </label>}
        <div className="flex justify-end gap-2"><button disabled={busy} onClick={() => setDeleting(null)} className="rounded-lg border px-3 py-2">Cancel</button>
          <button disabled={busy} onClick={() => void remove()} className="rounded-lg bg-red-700 px-3 py-2 font-bold text-white">Delete</button></div>
      </section>
    </div>}
  </div>;
}
