'use client';

import { useEffect, useState } from 'react';
import { Download, Eye, FileText, Image, Loader2, Search } from 'lucide-react';
import { clientApi, BASE_PATH } from '@/lib/api';
import { approvalLabel, type ApprovalList, type ApprovalRecord, type ApprovalType } from '@/lib/approvals';
import { StyledSelect } from '@/components/ui/styled-select';

const inputCls =
  'rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-light)]';

function isPdf(r: ApprovalRecord) {
  return r.fileType === 'application/pdf';
}

async function fetchFile(id: string, download: boolean): Promise<void> {
  const res = await fetch(
    `${BASE_PATH}/api/v1/approvals/${id}/file${download ? '?download=1' : ''}`,
  );
  if (!res.ok) throw new Error('File unavailable.');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  if (download) {
    const a = document.createElement('a');
    a.href = url;
    a.download = '';
    a.click();
  } else {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
  setTimeout(() => URL.revokeObjectURL(url), 300_000);
}

export function ApprovalsBoard({ lang }: { lang: 'en' | 'bn' }) {
  const bn = lang === 'bn';
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [type, setType] = useState('all');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ApprovalList | null>(null);
  const [error, setError] = useState('');
  const [fileError, setFileError] = useState('');

  useEffect(() => {
    let alive = true;
    setData(null); setError('');
    const q = new URLSearchParams({ search, page: String(page), ...(type !== 'all' ? { type } : {}) });
    clientApi<ApprovalList>('/approvals?' + q)
      .then((d) => { if (alive) setData(d); })
      .catch((e) => { if (alive) setError(e instanceof Error ? e.message : 'Could not load records.'); });
    return () => { alive = false; };
  }, [search, type, page]);

  async function open(r: ApprovalRecord, dl: boolean) {
    setFileError('');
    try { await fetchFile(r.id, dl); }
    catch (e) { setFileError(e instanceof Error ? e.message : 'Error.'); }
  }

  return (
    <section className="section-pad bg-[var(--color-mist)]">
      <div className="container-site">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-[var(--color-ink)]">
            {bn ? 'অনুমোদন ও নিবন্ধন' : 'Approvals & Registration'}
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[var(--color-ink-soft)]">
            {bn
              ? 'এখানে আমাদের অনুমোদন ও নিবন্ধন সার্টিফিকেট অথবা কোনো ক্রেস্টের ইমেজ বা পিডিএফ থাকবে।'
              : 'This section displays our approval and registration certificates, or images/PDFs of crests/awards.'}
          </p>
        </div>

        {/* Filters */}
        <form
          onSubmit={(e) => { e.preventDefault(); setSearch(input); setPage(1); }}
          className="mb-6 flex flex-wrap items-end gap-3"
        >
          <label className="flex-1 min-w-48 text-sm font-semibold text-[var(--color-ink-soft)]">
            {bn ? 'খুঁজুন' : 'Search'}
            <div className="relative mt-1.5">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-ink-muted)]" />
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                className={inputCls + ' pl-9 w-full'}
                placeholder={bn ? 'শিরোনাম…' : 'Title…'}
              />
            </div>
          </label>
          <label className="text-sm font-semibold text-[var(--color-ink-soft)]">
            {bn ? 'ধরন' : 'Type'}
            <StyledSelect value={type} onChange={(e) => { setType(e.target.value); setPage(1); }} className={inputCls + ' mt-1.5'}>
              <option value="all">{bn ? 'সব' : 'All'}</option>
              <option value="CERTIFICATE">{approvalLabel('CERTIFICATE', lang)}</option>
              <option value="CREST">{approvalLabel('CREST', lang)}</option>
            </StyledSelect>
          </label>
          <button className="rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-sm font-bold text-white hover:bg-[var(--color-primary-dark)]">
            {bn ? 'খুঁজুন' : 'Search'}
          </button>
        </form>

        {fileError && <p role="alert" className="mb-4 text-sm text-[var(--color-crimson)]">{fileError}</p>}
        {error && <p role="alert" className="text-sm text-[var(--color-crimson)]">{error}</p>}
        {!data && !error && <p className="py-10 text-center text-sm"><Loader2 size={18} className="inline animate-spin mr-2" />{bn ? 'লোড হচ্ছে…' : 'Loading…'}</p>}

        {data && !data.items.length && (
          <p className="py-10 text-center text-sm text-[var(--color-ink-soft)]">
            {bn ? 'কোনো রেকর্ড পাওয়া যায়নি।' : 'No records found.'}
          </p>
        )}

        {data && data.items.length > 0 && (
          <div className="overflow-x-auto rounded-2xl border border-black/5 bg-white shadow-[var(--shadow-card)]">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--color-mist)] text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">
                <tr>
                  <th className="px-4 py-3">{bn ? 'শিরোনাম' : 'Title'}</th>
                  <th className="px-4 py-3">{bn ? 'ধরন' : 'Type'}</th>
                  <th className="whitespace-nowrap px-4 py-3">{bn ? 'তারিখ' : 'Date'}</th>
                  <th className="px-4 py-3">{bn ? 'ফাইল' : 'File'}</th>
                  <th className="px-4 py-3">{bn ? 'কার্যক্রম' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((r) => (
                  <tr key={r.id} className="border-t border-black/5 transition hover:bg-[var(--color-mist)]">
                    <td className="max-w-xs px-4 py-3">
                      <p className="font-semibold text-[var(--color-ink)]">{bn ? r.titleBn : r.titleEn}</p>
                      {(bn ? r.issuingAuthorityBn : r.issuingAuthorityEn) && (
                        <p className="mt-0.5 text-xs text-[var(--color-ink-soft)]">
                          {bn ? r.issuingAuthorityBn : r.issuingAuthorityEn}
                        </p>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs">
                      <span className="rounded-full bg-[var(--color-primary-lighter)] px-2.5 py-1 font-semibold text-[var(--color-primary-dark)]">
                        {approvalLabel(r.type, lang)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-[var(--color-ink-soft)]">
                      {r.issueDate ? r.issueDate.slice(0, 10) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      {isPdf(r)
                        ? <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700"><FileText size={14} /> PDF</span>
                        : <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700"><Image size={14} /> {bn ? 'ছবি' : 'Image'}</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => void open(r, false)}
                          className="inline-flex items-center gap-1 rounded-lg border border-black/10 px-3 py-1.5 text-xs font-semibold hover:bg-[var(--color-mist)]"
                          aria-label={bn ? 'দেখুন' : 'View'}
                        >
                          <Eye size={13} /> {bn ? 'দেখুন' : 'View'}
                        </button>
                        <button
                          onClick={() => void open(r, true)}
                          className="inline-flex items-center gap-1 rounded-lg border border-black/10 px-3 py-1.5 text-xs font-semibold hover:bg-[var(--color-mist)]"
                          aria-label={bn ? 'ডাউনলোড' : 'Download'}
                        >
                          <Download size={13} /> {bn ? 'ডাউনলোড' : 'Download'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {data && data.total > data.pageSize && (
          <div className="mt-6 flex items-center justify-center gap-4 text-sm">
            <button
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
              className="rounded-xl border px-4 py-2 disabled:opacity-40"
            >
              {bn ? 'আগের' : 'Previous'}
            </button>
            <span className="text-[var(--color-ink-soft)]">{bn ? `পাতা ${page}` : `Page ${page}`}</span>
            <button
              disabled={page * data.pageSize >= data.total}
              onClick={() => setPage(page + 1)}
              className="rounded-xl border px-4 py-2 disabled:opacity-40"
            >
              {bn ? 'পরের' : 'Next'}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
