'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft, Plus, Trash2, X } from 'lucide-react';
import { adminFetch } from '@/lib/admin-api';
import { reportInput, type GrantCategory } from '@/lib/grants-expenditure';

const empty = { nameEn: '', nameBn: '', active: true };

export function AdminGrantCategories() {
  const [items, setItems] = useState<GrantCategory[] | null>(null);
  const [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState<GrantCategory | 'new' | null>(null);
  const [form, setForm] = useState(empty);
  const [deleting, setDeleting] = useState<GrantCategory | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let current = true;
    setItems(null);
    adminFetch<GrantCategory[]>('/admin/grants-expenditure/categories')
      .then((data) => { if (current) setItems(data); })
      .catch((reason) => { if (current) { setError(reason instanceof Error ? reason.message : 'Could not load categories.'); setItems([]); } });
    return () => { current = false; };
  }, [revision]);

  function open(item?: GrantCategory) {
    setForm(item ? { nameEn: item.nameEn, nameBn: item.nameBn, active: item.active } : { ...empty });
    setEditing(item || 'new'); setError(''); setNotice('');
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!editing) return;
    setBusy(true); setError('');
    try {
      const isNew = editing === 'new';
      await adminFetch('/admin/grants-expenditure/categories' + (isNew ? '' : '/' + editing.id), {
        method: isNew ? 'POST' : 'PATCH', body: JSON.stringify(form),
      });
      setEditing(null); setNotice(isNew ? 'Category created.' : 'Category updated.'); setRevision((n) => n + 1);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not save category.'); }
    finally { setBusy(false); }
  }
  async function remove() {
    if (!deleting) return;
    setBusy(true); setError('');
    try {
      await adminFetch('/admin/grants-expenditure/categories/' + deleting.id, { method: 'DELETE' });
      setDeleting(null); setNotice('Category deleted.'); setRevision((n) => n + 1);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not delete category.'); }
    finally { setBusy(false); }
  }
  return <div className="space-y-5">
    <Link href="/admin/grants-expenditure" className="inline-flex items-center gap-2 text-sm font-semibold text-green-800"><ArrowLeft size={16} /> Back to Grants & Expenditure</Link>
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-2xl font-bold">Grant categories</h1><p className="mt-1 text-sm text-[var(--color-ink-soft)]">Manage the categories used in statement forms and public filters.</p></div>
      <button onClick={() => open()} className="inline-flex items-center gap-2 rounded-xl bg-green-700 px-4 py-2.5 font-bold text-white"><Plus size={18} /> Add category</button>
    </header>
    {notice && <p role="status" className="rounded-xl bg-green-50 p-3 text-green-800">{notice}</p>}
    {error && !editing && !deleting && <p role="alert" className="text-red-700">{error}</p>}
    {!items ? <p role="status">Loading categories…</p> : !items.length ? <p>No categories found.</p> :
      <div className="overflow-x-auto rounded-2xl border border-black/10 bg-white"><table className="w-full text-left text-sm">
        <thead className="bg-[var(--color-mist)]"><tr>{['English name', 'Bangla name', 'Statements', 'Status', 'Actions'].map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead>
        <tbody>{items.map((item) => <tr key={item.id} className="border-t border-black/10">
          <td className="p-3 font-semibold">{item.nameEn}</td><td className="p-3">{item.nameBn}</td><td className="p-3">{item._count?.statements ?? 0}</td>
          <td className="p-3"><span className={item.active ? 'rounded-full bg-green-50 px-2 py-1 text-green-800' : 'rounded-full bg-slate-100 px-2 py-1 text-slate-700'}>{item.active ? 'Active' : 'Disabled'}</span></td>
          <td className="p-3"><div className="flex gap-2"><button onClick={() => open(item)} className="rounded-lg border px-3 py-2">Edit</button>
            <button disabled={!!item._count?.statements} title={item._count?.statements ? 'Disable categories in use instead' : 'Delete category'}
              aria-label={'Delete ' + item.nameEn} onClick={() => { setError(''); setDeleting(item); }} className="rounded-lg border p-2 text-red-700 disabled:opacity-35"><Trash2 size={16} /></button></div></td>
        </tr>)}</tbody></table></div>}
    <p className="text-sm text-[var(--color-ink-soft)]">Disabled categories stay on existing statements. Categories used by statements cannot be deleted.</p>
    {editing && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3"><section role="dialog" aria-modal="true" aria-labelledby="category-title" className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl">
      <header className="flex items-center justify-between"><h2 id="category-title" className="text-xl font-bold">{editing === 'new' ? 'Add category' : 'Edit category'}</h2>
        <button aria-label="Close" disabled={busy} onClick={() => setEditing(null)}><X size={20} /></button></header>
      <form onSubmit={save} className="space-y-4">
        <label className="block text-sm font-semibold">Name (English)<input required minLength={2} maxLength={150} value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} className={reportInput} /></label>
        <label className="block text-sm font-semibold">নাম (বাংলা)<input required minLength={2} maxLength={150} value={form.nameBn} onChange={(e) => setForm({ ...form, nameBn: e.target.value })} className={reportInput} /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Active category</label>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <div className="flex justify-end gap-3"><button type="button" disabled={busy} onClick={() => setEditing(null)} className="rounded-lg border px-4 py-2">Cancel</button>
          <button disabled={busy} className="rounded-lg bg-green-700 px-4 py-2 font-bold text-white">{busy ? 'Saving…' : 'Save category'}</button></div>
      </form>
    </section></div>}
    {deleting && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3"><section role="dialog" aria-modal="true" aria-label="Delete category" className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6">
      <h2 className="text-xl font-bold">Delete {deleting.nameEn}?</h2><p>This removes the unused category.</p>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <div className="flex justify-end gap-3"><button disabled={busy} onClick={() => setDeleting(null)}>Cancel</button><button disabled={busy} onClick={() => void remove()} className="rounded-lg bg-red-700 px-4 py-2 text-white">Delete</button></div>
    </section></div>}
  </div>;
}
