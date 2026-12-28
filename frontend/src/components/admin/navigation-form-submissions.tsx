'use client';
import { StyledSelect } from '@/components/ui/styled-select';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Loader2, Save, Trash2 } from 'lucide-react';
import { adminFetch } from '@/lib/admin-api';

interface FormSubmission {
  id: string;
  answers: Record<string, unknown>;
  status: string;
  adminNote: string | null;
  createdAt: string;
  navigationPage: { slug: string; titleEn: string; titleBn: string | null };
}

export function NavigationFormSubmissions() {
  const [items, setItems] = useState<FormSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setItems(await adminFetch<FormSubmission[]>('/admin/navigation/form-submissions'));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load form submissions.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const updateItem = <K extends keyof FormSubmission>(
    id: string,
    key: K,
    value: FormSubmission[K],
  ) => {
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, [key]: value } : item)),
    );
  };

  const save = async (item: FormSubmission) => {
    setSavingId(item.id);
    setError('');
    setNotice('');
    try {
      await adminFetch(`/admin/navigation/form-submissions/${item.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: item.status, adminNote: item.adminNote }),
      });
      setNotice('Submission updated.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not update the form submission.');
    } finally {
      setSavingId(null);
    }
  };

  const remove = async (item: FormSubmission) => {
    if (!window.confirm('Delete this form submission? This cannot be undone.')) return;
    setSavingId(item.id);
    setError('');
    setNotice('');
    try {
      await adminFetch(`/admin/navigation/form-submissions/${item.id}`, {
        method: 'DELETE',
      });
      setItems((current) => current.filter((entry) => entry.id !== item.id));
      setNotice('Submission deleted.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not delete the form submission.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div>
      <header className="mb-5">
        <Link href="/admin/navigation" className="text-xs font-semibold text-[var(--color-primary)]">← Navigation menus</Link>
        <h1 className="mt-2 text-2xl font-bold">Page form submissions</h1>
        <p className="mt-1 text-sm text-[var(--color-ink-soft)]">Responses are visible only to authorized admins.</p>
      </header>
      {notice ? <p role="status" className="mb-3 text-sm font-semibold text-[var(--color-primary-dark)]">{notice}</p> : null}
      {error ? <p role="alert" className="mb-3 text-sm text-[var(--color-crimson)]">{error}</p> : null}
      {error ? (
        <button type="button" onClick={() => void load()} className="mb-3 rounded-lg border border-black/10 px-3 py-2 text-sm font-semibold">
          Try again
        </button>
      ) : null}
      {loading ? (
        <div className="flex items-center gap-2 rounded-2xl bg-white p-12"><Loader2 size={16} className="animate-spin" /> Loading submissions…</div>
      ) : items.length ? (
        <div className="space-y-4">
          {items.map((item) => (
            <article key={item.id} className="rounded-2xl border border-black/5 bg-white p-5 shadow-[var(--shadow-card)]">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-bold">{item.navigationPage.titleEn}</h2>
                  <p className="mt-1 font-mono text-xs text-[var(--color-ink-muted)]">/{item.navigationPage.slug} · {new Date(item.createdAt).toLocaleString()}</p>
                </div>
                <label className="text-xs font-semibold">
                  Status
                  <StyledSelect value={item.status} onChange={(event) => updateItem(item.id, 'status', event.target.value)} className="ml-2 rounded-lg border border-black/10 bg-white px-2.5 py-2">
                    <option value="NEW">New</option>
                    <option value="REVIEWED">Reviewed</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="SPAM">Spam</option>
                  </StyledSelect>
                </label>
              </div>
              <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                {Object.entries(item.answers).map(([key, value]) => (
                  <div key={key} className="rounded-xl bg-[var(--color-mist)] p-3">
                    <dt className="text-xs font-semibold text-[var(--color-ink-muted)]">{key}</dt>
                    <dd className="mt-1 whitespace-pre-wrap break-words text-sm">{typeof value === 'string' ? value : JSON.stringify(value)}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-4 flex flex-wrap items-end gap-3">
                <label className="min-w-[220px] flex-1 text-xs font-semibold">
                  Admin note
                  <textarea value={item.adminNote ?? ''} onChange={(event) => updateItem(item.id, 'adminNote', event.target.value)} rows={2} maxLength={2000} className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2 text-sm font-normal" />
                </label>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => void save(item)} disabled={savingId === item.id} className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">
                    {savingId === item.id ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Save
                  </button>
                  <button type="button" onClick={() => void remove(item)} disabled={savingId === item.id} aria-label="Delete submission" className="rounded-xl border border-[var(--color-crimson)]/20 p-2.5 text-[var(--color-crimson)] disabled:opacity-50">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : !error ? (
        <p className="rounded-2xl border border-black/5 bg-white p-12 text-center text-sm text-[var(--color-ink-muted)]">No page form submissions yet.</p>
      ) : null}
    </div>
  );
}
