'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Loader2, Plus, Trash2, Upload, X } from 'lucide-react';
import { adminFetch } from '@/lib/admin-api';
import { BASE_PATH } from '@/lib/api';
import { cn } from '@/lib/utils';

interface AdvisoryMember {
  id: string;
  nameEn: string;
  nameBn: string;
  designationEn: string;
  designationBn: string;
  organizationEn: string;
  organizationBn: string;
  email: string | null;
  emailPublic: boolean;
  photo?: string | null;
  photoMime?: string | null;
  displayOrder: number;
  status: string;
  createdAt: string;
  updatedAt: string;
}

const emptyForm = {
  nameEn: '',
  nameBn: '',
  designationEn: '',
  designationBn: '',
  organizationEn: '',
  organizationBn: '',
  email: '',
  emailPublic: false,
  displayOrder: 0,
  status: 'ACTIVE',
};

const inputClass =
  'mt-1.5 w-full rounded-xl border border-black/10 bg-white px-4 py-2.5 text-sm font-normal text-[var(--color-ink)] outline-none transition focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-light)]';

export function AdminAdvisoryCouncil() {
  const [items, setItems] = useState<AdvisoryMember[] | null>(null);
  const [editing, setEditing] = useState<AdvisoryMember | 'new' | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoDirty, setPhotoDirty] = useState(false);
  const [deleting, setDeleting] = useState<AdvisoryMember | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const data = await adminFetch<AdvisoryMember[] | { items: AdvisoryMember[] }>('/admin/advisory-council?pageSize=50');
    setItems(Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : []);
  }, []);

  useEffect(() => {
    load().catch((reason) =>
      setError(reason instanceof Error ? reason.message : 'Could not load advisory council.'),
    );
  }, [load]);

  function open(item?: AdvisoryMember) {
    setForm(
      item
        ? {
            nameEn: item.nameEn,
            nameBn: item.nameBn,
            designationEn: item.designationEn,
            designationBn: item.designationBn,
            organizationEn: item.organizationEn,
            organizationBn: item.organizationBn,
            email: item.email ?? '',
            emailPublic: item.emailPublic,
            displayOrder: item.displayOrder,
            status: item.status,
          }
        : { ...emptyForm },
    );
    setPhoto(
      item?.photo
        ? item.photo
        : item?.photoMime && item.status === 'ACTIVE'
          ? `${BASE_PATH}/api/v1/advisory-council/${item.id}/photo`
          : null,
    );
    setPhotoDirty(false);
    setEditing(item || 'new');
    setError('');
    setNotice('');
  }

  function onPhotoFile(file?: File) {
    if (!file) return;
    if (!/^image\/(png|jpeg|jpg|webp)$/.test(file.type)) {
      setError('Photo must be a PNG/JPEG/WebP image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Photo must be under 2MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPhoto(String(reader.result));
      setPhotoDirty(true);
      setError('');
    };
    reader.readAsDataURL(file);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!editing) return;
    setBusy(true);
    setError('');
    try {
      const isNew = editing === 'new';
      const body: Record<string, unknown> = {
        nameEn: form.nameEn.trim(),
        nameBn: form.nameBn.trim(),
        designationEn: form.designationEn.trim(),
        designationBn: form.designationBn.trim(),
        organizationEn: form.organizationEn.trim(),
        organizationBn: form.organizationBn.trim(),
        email: form.email.trim() || undefined,
        emailPublic: form.emailPublic,
        displayOrder: form.displayOrder,
        status: form.status,
      };
      if (photoDirty) {
        if (!photo) {
          body.removePhoto = true;
        } else {
          const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,(.+)$/.exec(photo);
          if (match) {
            body.photoMime = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
            body.photoData = match[2];
          }
        }
      }
      const id = isNew ? '' : `/${(editing as AdvisoryMember).id}`;
      await adminFetch('/admin/advisory-council' + id, {
        method: isNew ? 'POST' : 'PUT',
        body: JSON.stringify(body),
      });
      setEditing(null);
      setNotice(isNew ? 'Member created.' : 'Member updated.');
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save member.');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!deleting) return;
    setBusy(true);
    setError('');
    try {
      await adminFetch(`/admin/advisory-council/${deleting.id}`, { method: 'DELETE' });
      setDeleting(null);
      setNotice('Member deleted.');
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not delete member.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Advisory Council</h1>
          <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
            Manage advisory council members shown on the Advisory Council page.
          </p>
        </div>
        <button
          onClick={() => open()}
          className="inline-flex items-center gap-2 rounded-xl bg-green-700 px-4 py-2.5 font-bold text-white"
        >
          <Plus size={18} /> Add member
        </button>
      </header>

      {notice ? <p role="status" className="rounded-xl bg-green-50 p-3 text-green-800">{notice}</p> : null}
      {error && !editing && !deleting ? <p role="alert" className="text-red-700">{error}</p> : null}

      {!items ? (
        <p role="status" className="flex items-center gap-2 text-[var(--color-ink-soft)]">
          <Loader2 size={16} className="animate-spin" /> Loading…
        </p>
      ) : !items.length ? (
        <p className="text-sm text-[var(--color-ink-soft)]">No advisory members found.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-black/10 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-[var(--color-mist)]">
              <tr>
                {['Order', 'Photo', 'Name (EN / BN)', 'Designation', 'Organization', 'Email', 'Status', 'Actions'].map((h) => (
                  <th key={h} className="p-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((m) => (
                <tr key={m.id} className="border-t border-black/10 align-top">
                  <td className="p-3 font-semibold">{m.displayOrder}</td>
                  <td className="p-3">
                    {m.photo || (m.photoMime && m.status === 'ACTIVE') ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={m.photo || `${BASE_PATH}/api/v1/advisory-council/${m.id}/photo`}
                        alt={m.nameEn}
                        className="h-12 w-12 rounded-xl object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--color-mist)] text-xs text-[var(--color-ink-muted)]">
                        —
                      </div>
                    )}
                  </td>
                  <td className="p-3">
                    <p className="font-semibold">{m.nameEn}</p>
                    <p className="text-xs text-[var(--color-ink-soft)]">{m.nameBn}</p>
                  </td>
                  <td className="p-3">
                    <p>{m.designationEn}</p>
                    <p className="text-xs text-[var(--color-ink-soft)]">{m.designationBn}</p>
                  </td>
                  <td className="p-3">
                    <p>{m.organizationEn}</p>
                    <p className="text-xs text-[var(--color-ink-soft)]">{m.organizationBn}</p>
                  </td>
                  <td className="p-3">
                    {m.email ? (
                      <>
                        <p>{m.email}</p>
                        <p className="text-xs text-[var(--color-ink-soft)]">
                          {m.emailPublic ? 'Public' : 'Hidden'}
                        </p>
                      </>
                    ) : '—'}
                  </td>
                  <td className="p-3">
                    <span
                      className={cn(
                        'rounded-full px-2 py-1 text-xs font-bold',
                        m.status === 'ACTIVE'
                          ? 'bg-green-50 text-green-800'
                          : 'bg-slate-100 text-slate-600',
                      )}
                    >
                      {m.status}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex gap-2">
                      <button onClick={() => open(m)} className="rounded-lg border px-3 py-1.5 text-xs font-semibold">Edit</button>
                      <button
                        aria-label={`Delete ${m.nameEn}`}
                        onClick={() => { setError(''); setDeleting(m); }}
                        className="rounded-lg border p-1.5 text-red-700"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3">
          <section role="dialog" aria-modal="true" className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <header className="flex items-center justify-between">
              <h2 className="text-xl font-bold">{editing === 'new' ? 'Add member' : 'Edit member'}</h2>
              <button aria-label="Close" disabled={busy} onClick={() => setEditing(null)}><X size={20} /></button>
            </header>
            <form onSubmit={save} className="space-y-4">
              <div className="flex items-start gap-4">
                <div className="shrink-0">
                  {photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photo} alt="Preview" className="h-24 w-24 rounded-2xl object-cover" />
                  ) : (
                    <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-[var(--color-mist)] text-xs text-[var(--color-ink-muted)]">
                      No photo
                    </div>
                  )}
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={(e) => onPhotoFile(e.target.files?.[0])}
                  />
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold"
                    >
                      <Upload size={12} /> {photo ? 'Change' : 'Upload'}
                    </button>
                    {photo ? (
                      <button
                        type="button"
                        onClick={() => { setPhoto(null); setPhotoDirty(true); }}
                        className="rounded-lg border px-2 py-1 text-xs font-semibold text-red-700"
                      >
                        Remove
                      </button>
                    ) : null}
                  </div>
                </div>
                <div className="grid flex-1 gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-semibold">
                    Name (English) *
                    <input required maxLength={120} value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} className={inputClass} />
                  </label>
                  <label className="block text-sm font-semibold">
                    নাম (বাংলা) *
                    <input required maxLength={120} value={form.nameBn} onChange={(e) => setForm({ ...form, nameBn: e.target.value })} className={inputClass} />
                  </label>
                  <label className="block text-sm font-semibold">
                    Designation (English) *
                    <input required maxLength={120} value={form.designationEn} onChange={(e) => setForm({ ...form, designationEn: e.target.value })} className={inputClass} />
                  </label>
                  <label className="block text-sm font-semibold">
                    পদবি (বাংলা) *
                    <input required maxLength={120} value={form.designationBn} onChange={(e) => setForm({ ...form, designationBn: e.target.value })} className={inputClass} />
                  </label>
                  <label className="block text-sm font-semibold">
                    Organization (English) *
                    <input required maxLength={160} value={form.organizationEn} onChange={(e) => setForm({ ...form, organizationEn: e.target.value })} className={inputClass} />
                  </label>
                  <label className="block text-sm font-semibold">
                    সংস্থা (বাংলা) *
                    <input required maxLength={160} value={form.organizationBn} onChange={(e) => setForm({ ...form, organizationBn: e.target.value })} className={inputClass} />
                  </label>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block text-sm font-semibold sm:col-span-2">
                  Email
                  <input type="email" maxLength={254} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClass} />
                </label>
                <label className="block text-sm font-semibold">
                  Sort order
                  <input type="number" min={0} max={9999} value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) || 0 })} className={inputClass} />
                </label>
                <label className="block text-sm font-semibold">
                  Status
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputClass}>
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                  </select>
                </label>
                <label className="flex items-center gap-2 self-end pb-2 text-sm font-semibold">
                  <input type="checkbox" checked={form.emailPublic} onChange={(e) => setForm({ ...form, emailPublic: e.target.checked })} className="h-4 w-4 accent-[var(--color-primary)]" />
                  Show email publicly
                </label>
              </div>
              {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
              <div className="flex justify-end gap-3">
                <button type="button" disabled={busy} onClick={() => setEditing(null)} className="rounded-lg border px-4 py-2">Cancel</button>
                <button disabled={busy} className="rounded-lg bg-green-700 px-4 py-2 font-bold text-white">
                  {busy ? 'Saving…' : 'Save member'}
                </button>
              </div>
            </form>
          </section>
        </div>
      ) : null}

      {deleting ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3">
          <section role="dialog" aria-modal="true" aria-label="Delete member" className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6">
            <h2 className="text-xl font-bold">Delete {deleting.nameEn}?</h2>
            <p className="text-sm text-[var(--color-ink-soft)]">This permanently removes the advisory member.</p>
            {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
            <div className="flex justify-end gap-3">
              <button disabled={busy} onClick={() => setDeleting(null)} className="rounded-lg border px-4 py-2">Cancel</button>
              <button disabled={busy} onClick={() => void remove()} className="rounded-lg bg-red-700 px-4 py-2 text-white">Delete</button>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
