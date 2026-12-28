'use client';
import { StyledSelect } from '@/components/ui/styled-select';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Download, Eye, Loader2, Trash2, X } from 'lucide-react';
import { adminFetch, getAdminToken } from '@/lib/admin-api';
import { BASE_PATH } from '@/lib/api';
import { applicationAdminApi, circularDate, type ApplicationStatus, type CareerApplication, type CircularKind } from '@/lib/circulars';

interface ApplicationList {
  items: CareerApplication[];
  total: number;
  pageSize: number;
  summary: Partial<Record<ApplicationStatus, number>>;
}

const statuses: ApplicationStatus[] = ['SUBMITTED', 'SHORTLISTED', 'REJECTED', 'SELECTED'];
const labels: Record<ApplicationStatus, string> = {
  SUBMITTED: 'Submitted', SHORTLISTED: 'Shortlisted', REJECTED: 'Rejected', SELECTED: 'Selected',
};
const badge: Record<ApplicationStatus, string> = {
  SUBMITTED: 'bg-blue-100 text-blue-800', SHORTLISTED: 'bg-amber-100 text-amber-800',
  REJECTED: 'bg-red-100 text-red-800', SELECTED: 'bg-emerald-100 text-emerald-800',
};

export function AdminCareerApplications({ initialCircularId, kind = 'career' }: { initialCircularId?: string; kind?: CircularKind }) {
  const internship = kind === 'internship';
  const volunteer = kind === 'volunteer';
  const api = applicationAdminApi(kind);
  const [circularId, setCircularId] = useState(initialCircularId || '');
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [list, setList] = useState<ApplicationList | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [detail, setDetail] = useState<CareerApplication | null>(null);
  const [deleting, setDeleting] = useState<CareerApplication | null>(null);
  const [nextStatus, setNextStatus] = useState<ApplicationStatus>('SUBMITTED');

  useEffect(() => {
    let current = true;
    setLoading(true); setError('');
    const query = new URLSearchParams({ search, status, page: String(page), pageSize: '10' });
    if (circularId) query.set('circularId', circularId);
    adminFetch<ApplicationList>(api + '?' + query.toString())
      .then((data) => { if (current) setList(data); })
      .catch((reason: unknown) => { if (current) setError(reason instanceof Error ? reason.message : 'Could not load applications.'); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [circularId, search, status, page, revision, api]);

  useEffect(() => {
    if (!detail && !deleting) return;
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) { setDetail(null); setDeleting(null); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [detail, deleting, busy]);

  async function saveStatus() {
    if (!detail) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await adminFetch(api + '/' + detail.id, { method: 'PATCH', body: JSON.stringify({ status: nextStatus }) });
      setDetail(null); setNotice('Application status updated.'); setRevision((value) => value + 1);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not update application.'); }
    finally { setBusy(false); }
  }

  async function remove() {
    if (!deleting) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await adminFetch(api + '/' + deleting.id, { method: 'DELETE' });
      setDeleting(null); setNotice('Application and CV deleted.'); setPage(1); setRevision((value) => value + 1);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not delete application.'); }
    finally { setBusy(false); }
  }

  async function downloadCv(item: CareerApplication) {
    setError('');
    try {
      const response = await fetch(BASE_PATH + '/api/v1' + api + '/' + item.id + '/cv', {
        headers: { Authorization: 'Bearer ' + getAdminToken() },
      });
      if (!response.ok) throw new Error('Could not download CV.');
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = url; link.download = item.cvName; link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not download CV.'); }
  }

  function openDetail(item: CareerApplication) {
    setDetail(item); setNextStatus(item.status); setError(''); setNotice('');
  }

  return <div className="space-y-5">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-2xl font-bold">{volunteer ? 'Volunteer Applications' : internship ? 'Internship Applications' : 'Career Applications'}</h1><p className="mt-1 text-sm text-[var(--color-ink-soft)]">Review applicants, CVs and recruitment decisions.</p></div>
      <Link href={volunteer ? '/admin/volunteer-circulars' : internship ? '/admin/internships' : '/admin/circulars'} className="rounded-xl border border-black/10 bg-white px-4 py-2 text-sm font-semibold">{volunteer ? 'Volunteer Circulars' : internship ? 'Internships' : 'Career Circulars'}</Link>
    </header>
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {statuses.map((value) => <button key={value} type="button" onClick={() => { setStatus(value); setPage(1); }}
        className={`cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[var(--shadow-card)] ${status === value ? 'border-[var(--color-primary)]' : 'border-black/5'}`}>
        <p className="text-xs font-semibold text-[var(--color-ink-soft)]">{labels[value]}</p>
        <p className="mt-1 text-2xl font-bold text-[var(--color-primary)]">{list?.summary[value] ?? 0}</p>
      </button>)}
    </div>
    {notice && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-emerald-800">{notice}</p>}
    {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-800">{error}</p>}
    <section className="rounded-2xl border border-black/5 bg-white p-4 shadow-[var(--shadow-card)]">
      {circularId && <div className="mb-3 flex items-center gap-2 rounded-xl bg-[var(--color-mist)] p-3 text-sm">
        Showing one circular <button type="button" onClick={() => { setCircularId(''); setPage(1); }} className="cursor-pointer font-semibold text-[var(--color-primary)] underline">Show all</button>
      </div>}
      <form onSubmit={(event) => { event.preventDefault(); setSearch(input.trim()); setPage(1); }} className="mb-4 flex flex-wrap items-end gap-3">
        <label className="min-w-40 flex-1 text-sm font-semibold">Search applicants or circulars
          <input value={input} onChange={(event) => setInput(event.target.value)} className="mt-1 block w-full rounded-xl border border-black/10 px-3 py-2" />
        </label>
        <label className="text-sm font-semibold">Status
          <StyledSelect value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="mt-1 block rounded-xl border border-black/10 bg-white px-3 py-2">
            <option value="all">All</option>{statuses.map((value) => <option key={value} value={value}>{labels[value]}</option>)}
          </StyledSelect>
        </label>
        <button className="cursor-pointer rounded-xl bg-[var(--color-primary)] px-4 py-2.5 font-bold text-white">Search</button>
      </form>
      {loading ? <p role="status" className="flex gap-2 py-6"><Loader2 size={18} className="animate-spin" /> Loading…</p>
      : !list?.items.length ? <p className="py-8 text-center text-[var(--color-ink-soft)]">No applications found.</p>
      : <div className="space-y-3">
        {list.items.map((item) => <article key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-black/10 p-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2"><h2 className="font-bold">{item.fullName}</h2>
              <span className={`rounded-full px-2 py-1 text-xs font-bold ${badge[item.status]}`}>{labels[item.status]}</span></div>
            <p className="mt-1 break-all text-sm text-[var(--color-ink-soft)]">{item.email} · {item.phone}</p>
            <p className="mt-1 text-sm font-semibold">{item.circular.titleEn}</p>
            <p className="text-xs text-[var(--color-ink-muted)]">Submitted {circularDate(item.createdAt, 'en')}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => openDetail(item)} className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-black/10 px-3 py-2 text-sm font-semibold"><Eye size={15} /> Review</button>
            <button type="button" onClick={() => void downloadCv(item)} className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-black/10 px-3 py-2 text-sm font-semibold"><Download size={15} /> CV</button>
            <button type="button" onClick={() => { setDeleting(item); setError(''); }} aria-label={'Delete application for ' + item.fullName} className="cursor-pointer rounded-lg border border-black/10 p-2 text-red-700"><Trash2 size={16} /></button>
          </div>
        </article>)}
      </div>}
      {list && list.total > list.pageSize && <div className="mt-4 flex items-center justify-end gap-3 text-sm">
        <button disabled={page <= 1 || loading} onClick={() => setPage(page - 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Previous</button>
        <span>{page} / {Math.ceil(list.total / list.pageSize)}</span>
        <button disabled={page * list.pageSize >= list.total || loading} onClick={() => setPage(page + 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Next</button>
      </div>}
    </section>
    {detail && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3">
      <section role="dialog" aria-modal="true" aria-labelledby="application-detail-title" className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <header className="flex items-center justify-between"><h2 id="application-detail-title" className="text-xl font-bold">Review application</h2>
          <button disabled={busy} onClick={() => setDetail(null)} aria-label="Close" className="cursor-pointer rounded-lg p-2"><X size={20} /></button></header>
        <p className="mt-2 text-sm font-semibold text-[var(--color-primary)]">{detail.circular.titleEn}</p>
        <dl className="mt-4 space-y-3 text-sm">
          {[['Name', detail.fullName], ['Email', detail.email], ['Phone', detail.phone], ['Education', detail.education],
            ['Experience', detail.experience], ['Cover letter', detail.coverLetter]].map(([label, value]) => value && <div key={label}>
            <dt className="font-bold">{label}</dt><dd className="whitespace-pre-wrap break-words text-[var(--color-ink-soft)]">{value}</dd>
          </div>)}
        </dl>
        <button onClick={() => void downloadCv(detail)} className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-black/10 px-3 py-2 text-sm font-semibold"><Download size={16} /> Download CV</button>
        <label className="mt-5 block text-sm font-semibold">Application status
          <StyledSelect value={nextStatus} onChange={(event) => setNextStatus(event.target.value as ApplicationStatus)} className="mt-1 block w-full rounded-xl border border-black/10 bg-white px-3 py-2">
            {statuses.map((value) => <option key={value} value={value}>{labels[value]}</option>)}
          </StyledSelect>
        </label>
        {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
        <button disabled={busy} onClick={() => void saveStatus()} className="mt-4 cursor-pointer rounded-xl bg-[var(--color-primary)] px-4 py-2 font-bold text-white disabled:opacity-50">Save status</button>
      </section>
    </div>}
    {deleting && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3">
      <section role="dialog" aria-modal="true" aria-labelledby="delete-application-title" className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <h2 id="delete-application-title" className="text-lg font-bold">Delete application?</h2>
        <p className="my-3 text-sm">This permanently removes the application and CV for {deleting.fullName}.</p>
        <div className="flex justify-end gap-2"><button disabled={busy} onClick={() => setDeleting(null)} className="rounded-lg border px-3 py-2">Cancel</button>
          <button disabled={busy} onClick={() => void remove()} className="rounded-lg bg-red-700 px-3 py-2 font-bold text-white">Delete</button></div>
      </section>
    </div>}
  </div>;
}
