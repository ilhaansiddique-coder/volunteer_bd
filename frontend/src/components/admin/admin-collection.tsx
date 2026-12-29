'use client';

import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, FileText, Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import { adminFetch } from '@/lib/admin-api';

export type CollectionType = 'publications' | 'achievements' | 'policies';

interface CollectionItem {
  id: string;
  titleEn: string;
  titleBn?: string;
  descriptionEn?: string;
  descriptionBn?: string;
  category?: string;
  publishedDate?: string;
  fileData?: string | null;
  fileName?: string | null;
  fileMime?: string | null;
  displayOrder: number;
}

const META: Record<
  CollectionType,
  { heading: string; subtitle: string; categoryPlaceholder: string; categories?: string[] }
> = {
  publications: {
    heading: 'Publications & Brochures',
    subtitle: 'Upload booklets, brochures, and printable publications (PDF or Image).',
    categoryPlaceholder: 'e.g. Brochure, Booklet',
  },
  achievements: {
    heading: 'Achievements & Success Stories',
    subtitle: 'Upload certificates, awards, and success story images (PDF or Image).',
    categoryPlaceholder: 'e.g. Certificate, Award, Story',
    categories: ['Certificate', 'Award', 'Success Story', 'Recognition'],
  },
  policies: {
    heading: 'Policies & Guidelines',
    subtitle: 'Manage constitution, governance, financial, and volunteer guidelines with publication dates.',
    categoryPlaceholder: 'e.g. Constitution, Governance, Financial, Volunteer',
    categories: ['Constitution', 'Governance', 'Financial', 'Volunteer'],
  },
};

export function AdminCollection({ type }: { type: CollectionType }) {
  const meta = META[type];
  const [items, setItems] = useState<CollectionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CollectionItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    titleEn: '',
    titleBn: '',
    descriptionEn: '',
    descriptionBn: '',
    category: '',
    publishedDate: '',
    fileData: '',
    fileName: '',
    fileMime: '',
    removeFile: false,
    displayOrder: 0,
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminFetch<CollectionItem[]>(`/admin/collections/${type}`);
      setItems(Array.isArray(res) ? res : []);
    } catch (e) {
      setError((e as Error).message);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [type]);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setError('');
    setForm({
      titleEn: '',
      titleBn: '',
      descriptionEn: '',
      descriptionBn: '',
      category: '',
      publishedDate: new Date().toISOString().slice(0, 10),
      fileData: '',
      fileName: '',
      fileMime: '',
      removeFile: false,
      displayOrder: items.length,
    });
    setModalOpen(true);
  };

  const openEdit = (item: CollectionItem) => {
    setEditing(item);
    setError('');
    setForm({
      titleEn: item.titleEn,
      titleBn: item.titleBn || '',
      descriptionEn: item.descriptionEn || '',
      descriptionBn: item.descriptionBn || '',
      category: item.category || '',
      publishedDate: item.publishedDate || '',
      fileData: item.fileData || '',
      fileName: item.fileName || '',
      fileMime: item.fileMime || '',
      removeFile: false,
      displayOrder: item.displayOrder ?? 0,
    });
    setModalOpen(true);
  };

  const handleFile = (file?: File) => {
    if (!file) return;
    if (!/^(image\/(png|jpeg|jpg|webp)|application\/pdf)$/.test(file.type)) {
      setError('File must be a PDF, PNG, JPEG, or WebP.');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError('File must be under 8 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((f) => ({
        ...f,
        fileData: String(reader.result),
        fileName: file.name,
        fileMime: file.type,
        removeFile: false,
      }));
      setError('');
    };
    reader.readAsDataURL(file);
  };

  const save = async () => {
    if (!form.titleEn.trim()) {
      setError('Title (English) is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        titleEn: form.titleEn.trim(),
        titleBn: form.titleBn.trim() || undefined,
        descriptionEn: form.descriptionEn.trim() || undefined,
        descriptionBn: form.descriptionBn.trim() || undefined,
        category: form.category.trim() || undefined,
        publishedDate: form.publishedDate.trim() || undefined,
        displayOrder: Number(form.displayOrder) || 0,
        ...(form.removeFile
          ? { removeFile: true }
          : form.fileData
            ? {
                fileData: form.fileData,
                fileName: form.fileName || undefined,
                fileMime: form.fileMime || undefined,
              }
            : {}),
      };
      if (editing) {
        await adminFetch(`/admin/collections/${type}/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await adminFetch(`/admin/collections/${type}`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item: CollectionItem) => {
    if (!confirm(`Delete "${item.titleEn}"?`)) return;
    try {
      await adminFetch(`/admin/collections/${type}/${item.id}`, { method: 'DELETE' });
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-ink)]">{meta.heading}</h1>
          <p className="text-sm text-[var(--color-ink-soft)]">{meta.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-sm font-bold text-white hover:bg-[var(--color-primary-dark)]"
        >
          <Plus size={16} /> Add new
        </button>
      </div>

      {error ? <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p> : null}

      <div className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-[var(--shadow-card)]">
        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--color-ink-muted)]">Loading…</div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--color-ink-muted)]">No items added yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-black/5 bg-[var(--color-mist)] text-xs uppercase text-[var(--color-ink-muted)]">
                <tr>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Published</th>
                  <th className="px-4 py-3">File</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[var(--color-ink)]">{item.titleEn}</div>
                      {item.titleBn ? (
                        <div className="text-xs text-[var(--color-ink-muted)]">{item.titleBn}</div>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">{item.category || '—'}</td>
                    <td className="px-4 py-3">{item.publishedDate || '—'}</td>
                    <td className="px-4 py-3">
                      {item.fileData ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)]">
                          <FileText size={13} /> {item.fileName || 'Attached'}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        {item.fileData ? (
                          <a
                            href={item.fileData}
                            download={item.fileName || 'document'}
                            className="rounded-lg border border-black/10 p-1.5 hover:border-[var(--color-primary)]"
                            aria-label="Download"
                          >
                            <ExternalLink size={14} />
                          </a>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="rounded-lg border border-black/10 p-1.5 hover:border-[var(--color-primary)]"
                          aria-label="Edit"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => void remove(item)}
                          className="rounded-lg bg-[var(--color-crimson-light)] p-1.5 text-[var(--color-crimson)] hover:bg-[var(--color-crimson)] hover:text-white"
                          aria-label="Delete"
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
      </div>

      {modalOpen ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-sm">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void save();
            }}
            className="mt-8 w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{editing ? 'Edit item' : 'Add item'}</h2>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Close">
                <X size={20} />
              </button>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-semibold sm:col-span-2">
                Title (English) *
                <input
                  required
                  value={form.titleEn}
                  onChange={(e) => setForm((f) => ({ ...f, titleEn: e.target.value }))}
                  className="mt-1 w-full rounded-xl border px-3 py-2 font-normal"
                />
              </label>
              <label className="text-sm font-semibold sm:col-span-2">
                শিরোনাম (বাংলা)
                <input
                  value={form.titleBn}
                  onChange={(e) => setForm((f) => ({ ...f, titleBn: e.target.value }))}
                  className="mt-1 w-full rounded-xl border px-3 py-2 font-normal"
                />
              </label>
              <label className="text-sm font-semibold">
                Category
                <input
                  list={meta.categories ? `${type}-cats` : undefined}
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  placeholder={meta.categoryPlaceholder}
                  className="mt-1 w-full rounded-xl border px-3 py-2 font-normal"
                />
                {meta.categories ? (
                  <datalist id={`${type}-cats`}>
                    {meta.categories.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                ) : null}
              </label>
              <label className="text-sm font-semibold">
                Publication Date
                <input
                  type="date"
                  value={form.publishedDate}
                  onChange={(e) => setForm((f) => ({ ...f, publishedDate: e.target.value }))}
                  className="mt-1 w-full rounded-xl border px-3 py-2 font-normal"
                />
              </label>
              <label className="text-sm font-semibold sm:col-span-2">
                Description (English)
                <textarea
                  rows={2}
                  value={form.descriptionEn}
                  onChange={(e) => setForm((f) => ({ ...f, descriptionEn: e.target.value }))}
                  className="mt-1 w-full rounded-xl border px-3 py-2 font-normal"
                />
              </label>
              <label className="text-sm font-semibold sm:col-span-2">
                বিবরণ (বাংলা)
                <textarea
                  rows={2}
                  value={form.descriptionBn}
                  onChange={(e) => setForm((f) => ({ ...f, descriptionBn: e.target.value }))}
                  className="mt-1 w-full rounded-xl border px-3 py-2 font-normal"
                />
              </label>
              <div className="sm:col-span-2">
                <span className="text-sm font-semibold">File (PDF or Image, max 8 MB)</span>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-black/15 bg-white px-3 py-2 text-xs font-semibold">
                    <Upload size={14} /> Upload file
                    <input
                      type="file"
                      accept="application/pdf,image/png,image/jpeg,image/webp"
                      className="sr-only"
                      onChange={(e) => {
                        handleFile(e.target.files?.[0]);
                        e.currentTarget.value = '';
                      }}
                    />
                  </label>
                  {form.fileName && !form.removeFile ? (
                    <span className="text-xs text-[var(--color-ink-soft)]">{form.fileName}</span>
                  ) : null}
                  {form.fileData && !form.removeFile ? (
                    <button
                      type="button"
                      onClick={() =>
                        setForm((f) => ({ ...f, fileData: '', fileName: '', fileMime: '', removeFile: true }))
                      }
                      className="rounded-lg bg-[var(--color-crimson-light)] px-3 py-1.5 text-xs font-semibold text-[var(--color-crimson)]"
                    >
                      Remove
                    </button>
                  ) : null}
                </div>
              </div>
              <label className="text-sm font-semibold">
                Display Order
                <input
                  type="number"
                  min={0}
                  value={form.displayOrder}
                  onChange={(e) => setForm((f) => ({ ...f, displayOrder: Number(e.target.value) || 0 }))}
                  className="mt-1 w-full rounded-xl border px-3 py-2 font-normal"
                />
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border px-4 py-2 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[var(--color-primary)] px-4 py-2 text-sm font-bold text-white disabled:opacity-60"
              >
                {saving ? 'Saving…' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
