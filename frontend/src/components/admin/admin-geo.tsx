'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Loader2, Plus, Trash2, X } from 'lucide-react';
import { adminFetch } from '@/lib/admin-api';
import { CustomSelect } from '@/components/ui/custom-select';
import { cn } from '@/lib/utils';

type Tab = 'divisions' | 'districts' | 'stations';

interface DivisionItem {
  id: string;
  nameEn: string;
  nameBn: string | null;
  sortOrder: number;
  _count?: { districts: number };
}

interface DistrictItem {
  id: string;
  nameEn: string;
  nameBn: string | null;
  sortOrder: number;
  divisionId: string;
  division?: { id: string; nameEn: string; nameBn: string | null };
  _count?: { stations: number };
}

interface StationItem {
  id: string;
  nameEn: string;
  nameBn: string | null;
  sortOrder: number;
  districtId: string;
  district?: {
    id: string;
    nameEn: string;
    nameBn: string | null;
    division?: { id: string; nameEn: string; nameBn: string | null };
  };
}

const inputClass =
  'mt-1.5 w-full rounded-xl border border-black/10 bg-white px-4 py-2.5 text-sm font-normal text-[var(--color-ink)] outline-none transition focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-light)]';

const TABS: { key: Tab; en: string; bn: string }[] = [
  { key: 'divisions', en: 'Divisions', bn: 'বিভাগ' },
  { key: 'districts', en: 'Districts', bn: 'জেলা' },
  { key: 'stations', en: 'Police Stations', bn: 'থানা' },
];

export function AdminGeo() {
  const [tab, setTab] = useState<Tab>('divisions');
  const [divisions, setDivisions] = useState<DivisionItem[] | null>(null);
  const [districts, setDistricts] = useState<DistrictItem[] | null>(null);
  const [stations, setStations] = useState<StationItem[] | null>(null);
  const [editing, setEditing] = useState<{ kind: Tab; item: any } | 'new' | null>(null);
  const [formKind, setFormKind] = useState<Tab>('divisions');
  const [form, setForm] = useState({ nameEn: '', nameBn: '', parentId: '' });
  const [deleting, setDeleting] = useState<{ kind: Tab; item: any } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    const [d, dist, st] = await Promise.all([
      adminFetch<DivisionItem[]>('/admin/geo/divisions'),
      adminFetch<DistrictItem[]>('/admin/geo/districts'),
      adminFetch<StationItem[]>('/admin/geo/police-stations'),
    ]);
    setDivisions(d);
    setDistricts(dist);
    setStations(st);
  }, []);

  useEffect(() => {
    load().catch((reason) =>
      setError(reason instanceof Error ? reason.message : 'Could not load geo data.'),
    );
  }, [load]);

  function open(kind: Tab, item?: any) {
    setFormKind(kind);
    setForm({
      nameEn: item?.nameEn ?? '',
      nameBn: item?.nameBn ?? '',
      parentId:
        kind === 'districts'
          ? item?.divisionId ?? ''
          : kind === 'stations'
            ? item?.districtId ?? ''
            : '',
    });
    setEditing(item ? { kind, item } : 'new');
    setError('');
    setNotice('');
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!editing) return;
    setBusy(true);
    setError('');
    try {
      const isNew = editing === 'new';
      const base =
        formKind === 'divisions'
          ? '/admin/geo/divisions'
          : formKind === 'districts'
            ? '/admin/geo/districts'
            : '/admin/geo/police-stations';
      const body: Record<string, string> = { nameEn: form.nameEn.trim(), nameBn: form.nameBn.trim() };
      if (formKind === 'districts') body.divisionId = form.parentId;
      if (formKind === 'stations') body.districtId = form.parentId;
      const id = isNew ? '' : `/${(editing as { item: any }).item.id}`;
      await adminFetch(base + id, { method: isNew ? 'POST' : 'PUT', body: JSON.stringify(body) });
      setEditing(null);
      setNotice(isNew ? 'Entry created.' : 'Entry updated.');
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save.');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!deleting) return;
    setBusy(true);
    setError('');
    try {
      const base =
        deleting.kind === 'divisions'
          ? '/admin/geo/divisions'
          : deleting.kind === 'districts'
            ? '/admin/geo/districts'
            : '/admin/geo/police-stations';
      await adminFetch(`${base}/${deleting.item.id}`, { method: 'DELETE' });
      setDeleting(null);
      setNotice('Entry deleted.');
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not delete.');
    } finally {
      setBusy(false);
    }
  }

  const currentLoading =
    (tab === 'divisions' && !divisions) ||
    (tab === 'districts' && !districts) ||
    (tab === 'stations' && !stations);

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold">Bangladesh locations</h1>
        <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
          Manage divisions, districts and police stations (thanas) used in profile addresses.
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              'rounded-xl px-4 py-2 text-sm font-bold',
              tab === t.key
                ? 'bg-[var(--color-primary)] text-white'
                : 'border border-black/10 bg-white text-[var(--color-ink-soft)] hover:bg-[var(--color-mist)]',
            )}
          >
            {t.en} <span className="font-normal opacity-80">({t.bn})</span>
          </button>
        ))}
        <button
          onClick={() => open(tab)}
          className="ml-auto inline-flex items-center gap-2 rounded-xl bg-green-700 px-4 py-2 font-bold text-white"
        >
          <Plus size={16} /> Add
        </button>
      </div>

      {notice ? <p role="status" className="rounded-xl bg-green-50 p-3 text-green-800">{notice}</p> : null}
      {error && !editing && !deleting ? <p role="alert" className="text-red-700">{error}</p> : null}

      {currentLoading ? (
        <p role="status" className="flex items-center gap-2 text-[var(--color-ink-soft)]">
          <Loader2 size={16} className="animate-spin" /> Loading…
        </p>
      ) : tab === 'divisions' ? (
        <Table
          head={['English name', 'Bangla name', 'Districts', 'Actions']}
          rows={(divisions || []).map((d) => [
            d.nameEn,
            d.nameBn || '—',
            String(d._count?.districts ?? 0),
            <RowActions key="a" onEdit={() => open('divisions', d)} onDelete={() => { setError(''); setDeleting({ kind: 'divisions', item: d }); }} />,
          ])}
          empty="No divisions found."
        />
      ) : tab === 'districts' ? (
        <Table
          head={['English name', 'Bangla name', 'Division', 'Stations', 'Actions']}
          rows={(districts || []).map((d) => [
            d.nameEn,
            d.nameBn || '—',
            d.division ? `${d.division.nameEn}${d.division.nameBn ? ` (${d.division.nameBn})` : ''}` : '—',
            String(d._count?.stations ?? 0),
            <RowActions key="a" onEdit={() => open('districts', d)} onDelete={() => { setError(''); setDeleting({ kind: 'districts', item: d }); }} />,
          ])}
          empty="No districts found."
        />
      ) : (
        <Table
          head={['English name', 'Bangla name', 'District', 'Division', 'Actions']}
          rows={(stations || []).map((s) => [
            s.nameEn,
            s.nameBn || '—',
            s.district ? `${s.district.nameEn}${s.district.nameBn ? ` (${s.district.nameBn})` : ''}` : '—',
            s.district?.division ? `${s.district.division.nameEn}` : '—',
            <RowActions key="a" onEdit={() => open('stations', s)} onDelete={() => { setError(''); setDeleting({ kind: 'stations', item: s }); }} />,
          ])}
          empty="No police stations found."
        />
      )}

      {editing ? (
        <Modal title={editing === 'new' ? `Add ${TABS.find((t) => t.key === formKind)?.en}` : 'Edit entry'} onClose={() => setEditing(null)} busy={busy}>
          <form onSubmit={save} className="space-y-4">
            {formKind === 'districts' ? (
              <label className="block text-sm font-semibold">
                Division *
                <CustomSelect
                  options={(divisions || []).map((d) => ({ value: d.id, label: `${d.nameEn}${d.nameBn ? ` (${d.nameBn})` : ''}` }))}
                  value={form.parentId}
                  onChange={(v) => setForm({ ...form, parentId: v })}
                  placeholder="Select division"
                  required
                />
              </label>
            ) : null}
            {formKind === 'stations' ? (
              <label className="block text-sm font-semibold">
                District *
                <CustomSelect
                  options={(districts || []).map((d) => ({
                    value: d.id,
                    label: `${d.nameEn}${d.division ? ` — ${d.division.nameEn}` : ''}`,
                  }))}
                  value={form.parentId}
                  onChange={(v) => setForm({ ...form, parentId: v })}
                  placeholder="Select district"
                  required
                />
              </label>
            ) : null}
            <label className="block text-sm font-semibold">
              Name (English) *
              <input required minLength={2} maxLength={160} value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} className={inputClass} />
            </label>
            <label className="block text-sm font-semibold">
              নাম (বাংলা)
              <input maxLength={160} value={form.nameBn} onChange={(e) => setForm({ ...form, nameBn: e.target.value })} className={inputClass} />
            </label>
            {formKind !== 'divisions' && !form.parentId ? (
              <p className="text-sm text-red-700">Please select a parent first.</p>
            ) : null}
            {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
            <div className="flex justify-end gap-3">
              <button type="button" disabled={busy} onClick={() => setEditing(null)} className="rounded-lg border px-4 py-2">Cancel</button>
              <button disabled={busy || (formKind !== 'divisions' && !form.parentId)} className="rounded-lg bg-green-700 px-4 py-2 font-bold text-white">
                {busy ? 'Saving…' : 'Save'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {deleting ? (
        <Modal title="Delete entry?" onClose={() => setDeleting(null)} busy={busy}>
          <p className="text-sm text-[var(--color-ink-soft)]">
            Delete <strong>{deleting.item.nameEn}</strong>?
            {deleting.kind === 'divisions'
              ? ' This also deletes all its districts and police stations.'
              : deleting.kind === 'districts'
                ? ' This also deletes all police stations in this district.'
                : ''}
          </p>
          {error ? <p role="alert" className="mt-2 text-sm text-red-700">{error}</p> : null}
          <div className="mt-4 flex justify-end gap-3">
            <button disabled={busy} onClick={() => setDeleting(null)} className="rounded-lg border px-4 py-2">Cancel</button>
            <button disabled={busy} onClick={() => void remove()} className="rounded-lg bg-red-700 px-4 py-2 text-white">Delete</button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

function RowActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="flex gap-2">
      <button onClick={onEdit} className="rounded-lg border px-3 py-1.5 text-xs font-semibold">Edit</button>
      <button onClick={onDelete} aria-label="Delete" className="rounded-lg border p-1.5 text-red-700"><Trash2 size={14} /></button>
    </div>
  );
}

function Table({ head, rows, empty }: { head: string[]; rows: React.ReactNode[][]; empty: string }) {
  if (!rows.length) return <p className="text-sm text-[var(--color-ink-soft)]">{empty}</p>;
  return (
    <div className="overflow-x-auto rounded-2xl border border-black/10 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-[var(--color-mist)]">
          <tr>{head.map((h) => <th key={h} className="p-3">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-t border-black/10">
              {row.map((cell, j) => (
                <td key={j} className={cn('p-3', j === head.length - 1 ? '' : 'align-top')}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Modal({ title, children, onClose, busy }: { title: string; children: React.ReactNode; onClose: () => void; busy: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3">
      <section role="dialog" aria-modal="true" className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl">
        <header className="flex items-center justify-between">
          <h2 className="text-xl font-bold">{title}</h2>
          <button aria-label="Close" disabled={busy} onClick={onClose}><X size={20} /></button>
        </header>
        {children}
      </section>
    </div>
  );
}
