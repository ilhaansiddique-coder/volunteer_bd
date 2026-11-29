'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Code2,
  Copy,
  ExternalLink,
  Files,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { adminFetch } from '@/lib/admin-api';
import { assetUrl, BASE_PATH } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { LandingSection } from '@/types';

interface LandingRow {
  id: string;
  slug: string;
  titleEn: string;
  titleBn: string | null;
  published: boolean;
  order: number;
  updatedAt: string;
}

const SECTION_TYPES: Array<{ type: LandingSection['type']; label: string }> = [
  { type: 'text', label: 'Text Block' },
  { type: 'split', label: 'Key-Value Grid (Split)' },
  { type: 'cards', label: 'Feature Cards' },
  { type: 'cta', label: 'Call to Action Banner' },
  { type: 'gallery', label: 'Image Banner / Gallery' },
  { type: 'form', label: 'Registration Form' },
];

const VALID_TYPES = ['hero', 'text', 'split', 'cards', 'cta', 'gallery', 'form'];

interface LandingForm {
  slug: string;
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
  coverPhoto: string;
  published: boolean;
  order: number;
  sectionsList: LandingSection[];
  sectionsJson: string;
}

const EMPTY: LandingForm = {
  slug: '',
  titleEn: '',
  titleBn: '',
  subtitleEn: '',
  subtitleBn: '',
  coverPhoto: '',
  published: true,
  order: 0,
  sectionsList: [],
  sectionsJson: '[]',
};

function slugify(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function sanitizeSlugTyping(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/--+/g, '-');
}

function emptySection(type: LandingSection['type']): LandingSection {
  if (type === 'split') {
    return {
      type,
      headingEn: 'Highlights',
      headingBn: '',
      items: [{ labelEn: 'Date', labelBn: '', value: 'TBA' }],
    };
  }
  if (type === 'cards') {
    return {
      type,
      headingEn: 'Details',
      headingBn: '',
      items: [{ titleEn: 'Card Title', titleBn: '', bodyEn: 'Description', bodyBn: '' }],
    };
  }
  if (type === 'cta') {
    return {
      type,
      headingEn: 'Join This Campaign',
      headingBn: '',
      bodyEn: '',
      bodyBn: '',
      buttonLabelEn: 'Contact Us',
      buttonLabelBn: '',
      link: '/contact',
    };
  }
  if (type === 'gallery') {
    return { type, headingEn: 'Photo Highlight', headingBn: '', bodyEn: '', image: '' };
  }
  if (type === 'form') {
    return {
      type,
      headingEn: 'Register Now',
      headingBn: 'নিবন্ধন করুন',
      bodyEn: 'Fill in the form below to confirm your registration.',
      bodyBn: '',
    };
  }
  return { type: 'text', headingEn: 'Section Heading', headingBn: '', bodyEn: '', bodyBn: '' };
}

export function AdminLandingPages() {
  const [list, setList] = useState<LandingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState<LandingForm | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [jsonMode, setJsonMode] = useState(false);
  const [sectionsError, setSectionsError] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    adminFetch<LandingRow[]>('/admin/landing-pages')
      .then(setList)
      .catch((e) => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const startEdit = async (row?: LandingRow) => {
    setError('');
    setNotice('');
    setJsonMode(false);
    setSectionsError('');
    if (!row) {
      setEditing(EMPTY);
      setEditId(null);
      return;
    }
    setLoading(true);
    try {
      const page = await adminFetch<{
        id: string;
        slug: string;
        titleEn: string;
        titleBn?: string | null;
        subtitleEn?: string | null;
        subtitleBn?: string | null;
        coverPhoto?: string | null;
        published: boolean;
        order: number;
        sections?: LandingSection[] | null;
      }>(`/admin/landing-pages/${row.id}`);
      const sectionsList = Array.isArray(page.sections) ? page.sections : [];
      setEditId(row.id);
      setEditing({
        slug: page.slug,
        titleEn: page.titleEn,
        titleBn: page.titleBn || '',
        subtitleEn: page.subtitleEn || '',
        subtitleBn: page.subtitleBn || '',
        coverPhoto: page.coverPhoto || '',
        published: page.published,
        order: page.order ?? 0,
        sectionsList,
        sectionsJson: JSON.stringify(sectionsList, null, 2),
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const validateSectionsJson = (text: string): LandingSection[] | null => {
    if (!text.trim()) return [];
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      setSectionsError('Sections is not valid JSON.');
      return null;
    }
    if (!Array.isArray(parsed)) {
      setSectionsError('Sections must be a JSON array.');
      return null;
    }
    for (const s of parsed) {
      if (!s || typeof s !== 'object') {
        setSectionsError('Each section must be an object.');
        return null;
      }
      const sec = s as { type?: unknown };
      if (!sec.type || !VALID_TYPES.includes(String(sec.type))) {
        setSectionsError(`Each section needs a valid "type": ${VALID_TYPES.join(', ')}.`);
        return null;
      }
    }
    setSectionsError('');
    return parsed as LandingSection[];
  };

  const toggleMode = () => {
    if (!editing) return;
    if (jsonMode) {
      const parsed = validateSectionsJson(editing.sectionsJson);
      if (parsed === null) return;
      setEditing({ ...editing, sectionsList: parsed });
      setJsonMode(false);
    } else {
      setEditing({ ...editing, sectionsJson: JSON.stringify(editing.sectionsList, null, 2) });
      setSectionsError('');
      setJsonMode(true);
    }
  };

  const save = async () => {
    if (!editing) return;
    let sections = editing.sectionsList;
    if (jsonMode) {
      const parsed = validateSectionsJson(editing.sectionsJson);
      if (parsed === null) return;
      sections = parsed;
    }
    setSaving(true);
    setError('');
    setNotice('');
    const payload = {
      slug: editing.slug,
      titleEn: editing.titleEn,
      titleBn: editing.titleBn || undefined,
      subtitleEn: editing.subtitleEn || undefined,
      subtitleBn: editing.subtitleBn || undefined,
      coverPhoto: editing.coverPhoto || undefined,
      published: editing.published,
      order: Number(editing.order) || 0,
      sections,
    };
    try {
      if (editId) {
        await adminFetch(`/admin/landing-pages/${editId}`, { method: 'PUT', body: JSON.stringify(payload) });
        setNotice(`Landing page "/l/${editing.slug}" updated.`);
      } else {
        await adminFetch('/admin/landing-pages', { method: 'POST', body: JSON.stringify(payload) });
        setNotice(`Landing page "/l/${editing.slug}" created.`);
      }
      setEditing(null);
      setEditId(null);
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const duplicate = async (row: LandingRow) => {
    setBusyId(row.id);
    setError('');
    setNotice('');
    try {
      const res = await adminFetch<{ slug: string }>(`/admin/landing-pages/${row.id}/duplicate`, {
        method: 'POST',
      });
      setNotice(`Cloned "${row.titleEn}" as draft "/l/${res.slug}". Click Edit to customize.`);
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (row: LandingRow) => {
    if (!window.confirm(`Delete landing page "${row.titleEn}"?`)) return;
    setBusyId(row.id);
    try {
      await adminFetch(`/admin/landing-pages/${row.id}`, { method: 'DELETE' });
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const copyUrl = (slug: string) => {
    const url = `${window.location.origin}${BASE_PATH}/l/${slug}`;
    navigator.clipboard.writeText(url).catch(() => {});
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(null), 1800);
  };

  const onCoverFile = (file: File | undefined) => {
    if (!file || !editing) return;
    if (file.size > 3_000_000) {
      setError('Cover image must be under ~2.2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setEditing({ ...editing, coverPhoto: String(reader.result) });
    reader.readAsDataURL(file);
  };

  const set = <K extends keyof LandingForm>(key: K, value: LandingForm[K]) =>
    setEditing((e) => (e ? { ...e, [key]: value } : e));

  const updateSection = (idx: number, patch: Partial<LandingSection>) => {
    if (!editing) return;
    const next = editing.sectionsList.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    setEditing({ ...editing, sectionsList: next });
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    if (!editing) return;
    const target = idx + dir;
    if (target < 0 || target >= editing.sectionsList.length) return;
    const next = [...editing.sectionsList];
    [next[idx], next[target]] = [next[target], next[idx]];
    setEditing({ ...editing, sectionsList: next });
  };

  const removeSection = (idx: number) => {
    if (!editing) return;
    setEditing({
      ...editing,
      sectionsList: editing.sectionsList.filter((_, i) => i !== idx),
    });
  };

  const addSection = (type: LandingSection['type']) => {
    if (!editing) return;
    setEditing({
      ...editing,
      sectionsList: [...editing.sectionsList, emptySection(type)],
    });
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Landing Pages</h1>
          <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
            Build, edit, and clone reusable campaign pages with visual sections. Published pages live at{' '}
            <a href={`${BASE_PATH}/l`} target="_blank" rel="noreferrer" className="font-semibold text-[var(--color-royal)] underline">
              {BASE_PATH}/l
            </a>
            .
          </p>
        </div>
        <button
          onClick={() => startEdit()}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--color-primary-dark)]"
        >
          <Plus size={16} /> New page
        </button>
      </div>

      {notice ? <p className="mt-3 text-sm font-semibold text-[var(--color-primary-dark)]">{notice}</p> : null}
      {error ? <p className="mt-3 text-sm text-[var(--color-crimson)]">{error}</p> : null}

      {loading ? (
        <div className="mt-6 flex items-center justify-center gap-2 rounded-2xl border border-black/5 bg-white p-16 text-[var(--color-ink-soft)] shadow-[var(--shadow-card)]">
          <Loader2 size={18} className="animate-spin" /> Loading…
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-2xl border border-black/5 bg-white shadow-[var(--shadow-card)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-black/5 text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">URL</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Updated</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {[...list]
                  .sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug))
                  .map((p) => (
                    <tr key={p.id} className="border-b border-black/5 last:border-0 hover:bg-[var(--color-mist)]/60">
                      <td className="px-4 py-3">
                        <p className="font-semibold">{p.titleEn}</p>
                        {p.titleBn ? <p className="text-xs text-[var(--color-ink-muted)]">{p.titleBn}</p> : null}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[var(--color-royal)]">/l/{p.slug}</td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            'rounded-full px-2.5 py-0.5 text-xs font-bold',
                            p.published
                              ? 'bg-[var(--color-primary-light)] text-[var(--color-primary-dark)]'
                              : 'bg-[var(--color-mist)] text-[var(--color-ink-muted)]',
                          )}
                        >
                          {p.published ? 'Published' : 'Draft'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[var(--color-ink-soft)]">{p.order}</td>
                      <td className="px-4 py-3 text-xs text-[var(--color-ink-muted)]">
                        {new Date(p.updatedAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          <button
                            onClick={() => copyUrl(p.slug)}
                            className="rounded-lg bg-[var(--color-mist)] p-2 text-[var(--color-ink-soft)] hover:text-[var(--color-primary)]"
                            title="Copy live URL"
                          >
                            {copiedSlug === p.slug ? <Check size={15} className="text-[var(--color-primary)]" /> : <Copy size={15} />}
                          </button>
                          {p.published ? (
                            <a
                              href={`${BASE_PATH}/l/${p.slug}`}
                              target="_blank"
                              rel="noreferrer"
                              className="rounded-lg bg-[var(--color-mist)] p-2 text-[var(--color-ink-soft)] hover:text-[var(--color-royal)]"
                              title="View live"
                            >
                              <ExternalLink size={15} />
                            </a>
                          ) : null}
                          <button
                            onClick={() => duplicate(p)}
                            disabled={busyId === p.id}
                            className="rounded-lg bg-[var(--color-mist)] p-2 text-[var(--color-ink-soft)] hover:text-[var(--color-primary)]"
                            title="Duplicate / Reuse as template"
                          >
                            <Files size={15} />
                          </button>
                          <button
                            onClick={() => startEdit(p)}
                            className="rounded-lg bg-[var(--color-mist)] p-2 text-[var(--color-ink-soft)] hover:text-[var(--color-royal)]"
                            title="Edit"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => remove(p)}
                            disabled={busyId === p.id}
                            className="rounded-lg bg-[var(--color-crimson-light)] p-2 text-[var(--color-crimson)] hover:bg-[var(--color-crimson)] hover:text-white"
                            title="Delete"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                {list.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-sm text-[var(--color-ink-muted)]">
                      No landing pages yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {editing ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-sm">
          <div className="my-6 w-full max-w-5xl rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">{editId ? 'Edit Landing Page' : 'New Landing Page'}</h2>
              <button onClick={() => setEditing(null)} className="rounded-lg bg-[var(--color-mist)] p-2 text-[var(--color-ink-soft)]">
                <X size={16} />
              </button>
            </div>

            <div className="mt-5 max-h-[75vh] space-y-5 overflow-y-auto pr-1">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Slug" value={editing.slug} onChange={(v) => set('slug', sanitizeSlugTyping(v))} placeholder="saint-martin-trip-2026" required />
                <Field label="Order" value={String(editing.order)} onChange={(v) => set('order', Number(v) || 0)} />
                <Field
                  label="Title (EN)"
                  value={editing.titleEn}
                  onChange={(v) => {
                    if (!editId && !editing.slug) {
                      setEditing((prev) => (prev ? { ...prev, titleEn: v, slug: slugify(v) } : prev));
                    } else {
                      set('titleEn', v);
                    }
                  }}
                  required
                />
                <Field label="Title (BN)" value={editing.titleBn} onChange={(v) => set('titleBn', v)} />
                <Field label="Subtitle (EN)" value={editing.subtitleEn} onChange={(v) => set('subtitleEn', v)} />
                <Field label="Subtitle (BN)" value={editing.subtitleBn} onChange={(v) => set('subtitleBn', v)} />
              </div>

              <div className="grid gap-4 rounded-xl border border-black/10 p-4 sm:grid-cols-2">
                <div>
                  <Field
                    label="Cover Photo URL or Upload"
                    value={editing.coverPhoto}
                    onChange={(v) => set('coverPhoto', v)}
                    placeholder="/images/landing/... or https://..."
                  />
                  <label className="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[var(--color-mist)] px-3 py-1.5 text-xs font-semibold hover:bg-black/5">
                    <Upload size={14} /> Upload Cover Image
                    <input type="file" accept="image/*" onChange={(e) => onCoverFile(e.target.files?.[0])} className="hidden" />
                  </label>
                </div>
                <div className="flex flex-col justify-between gap-3">
                  {editing.coverPhoto ? (
                    <img
                      src={assetUrl(editing.coverPhoto)}
                      alt="Cover preview"
                      className="h-24 w-full rounded-lg border border-black/10 object-cover"
                    />
                  ) : (
                    <div className="flex h-24 items-center justify-center rounded-lg bg-[var(--color-mist)] text-xs text-[var(--color-ink-muted)]">
                      No cover photo selected
                    </div>
                  )}
                  <label className="flex items-center gap-2 text-sm font-semibold">
                    <input
                      type="checkbox"
                      checked={editing.published}
                      onChange={(e) => set('published', e.target.checked)}
                      className="h-4 w-4 accent-[var(--color-primary)]"
                    />
                    Published (visible at {BASE_PATH}/l/{editing.slug || 'slug'})
                  </label>
                </div>
              </div>

              {/* Sections Visual Builder / JSON Switch */}
              <div className="space-y-3 rounded-xl border border-black/10 bg-[var(--color-mist)]/50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Layers size={16} className="text-[var(--color-primary)]" />
                    <h3 className="text-sm font-bold">Page Sections ({jsonMode ? 'Raw JSON' : editing.sectionsList.length})</h3>
                  </div>
                  <button
                    type="button"
                    onClick={toggleMode}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[var(--color-ink-soft)] shadow-xs hover:text-[var(--color-royal)]"
                  >
                    <Code2 size={14} /> {jsonMode ? 'Switch to Visual Builder' : 'Edit Raw JSON'}
                  </button>
                </div>

                {jsonMode ? (
                  <div>
                    <textarea
                      value={editing.sectionsJson}
                      onChange={(e) => set('sectionsJson', e.target.value)}
                      rows={12}
                      spellCheck={false}
                      className="w-full rounded-xl border border-black/10 bg-white px-3 py-2 font-mono text-xs outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
                    />
                    {sectionsError ? <p className="mt-1 text-sm text-[var(--color-crimson)]">{sectionsError}</p> : null}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {editing.sectionsList.map((sec, idx) => (
                      <div key={idx} className="space-y-3 rounded-xl border border-black/10 bg-white p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="rounded-full bg-[var(--color-royal-light)] px-2.5 py-0.5 text-xs font-bold uppercase text-[var(--color-royal)]">
                            #{idx + 1} • {sec.type}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => moveSection(idx, -1)}
                              disabled={idx === 0}
                              className="rounded-lg bg-[var(--color-mist)] p-1.5 disabled:opacity-40"
                              title="Move up"
                            >
                              <ArrowUp size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveSection(idx, 1)}
                              disabled={idx === editing.sectionsList.length - 1}
                              className="rounded-lg bg-[var(--color-mist)] p-1.5 disabled:opacity-40"
                              title="Move down"
                            >
                              <ArrowDown size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeSection(idx)}
                              className="rounded-lg bg-[var(--color-crimson-light)] p-1.5 text-[var(--color-crimson)]"
                              title="Remove section"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                          <input
                            value={sec.headingEn || ''}
                            onChange={(e) => updateSection(idx, { headingEn: e.target.value })}
                            placeholder="Heading (EN)"
                            className="rounded-lg border border-black/10 px-3 py-2 text-xs outline-none"
                          />
                          <input
                            value={sec.headingBn || ''}
                            onChange={(e) => updateSection(idx, { headingBn: e.target.value })}
                            placeholder="Heading (BN)"
                            className="rounded-lg border border-black/10 px-3 py-2 text-xs outline-none"
                          />
                          <textarea
                            rows={2}
                            value={sec.bodyEn || ''}
                            onChange={(e) => updateSection(idx, { bodyEn: e.target.value })}
                            placeholder="Body text (EN)"
                            className="rounded-lg border border-black/10 px-3 py-2 text-xs outline-none"
                          />
                          <textarea
                            rows={2}
                            value={sec.bodyBn || ''}
                            onChange={(e) => updateSection(idx, { bodyBn: e.target.value })}
                            placeholder="Body text (BN)"
                            className="rounded-lg border border-black/10 px-3 py-2 text-xs outline-none"
                          />
                        </div>

                        {sec.type === 'cta' ? (
                          <div className="grid gap-3 sm:grid-cols-3">
                            <input
                              value={sec.buttonLabelEn || ''}
                              onChange={(e) => updateSection(idx, { buttonLabelEn: e.target.value })}
                              placeholder="Button Label (EN)"
                              className="rounded-lg border border-black/10 px-3 py-2 text-xs"
                            />
                            <input
                              value={sec.buttonLabelBn || ''}
                              onChange={(e) => updateSection(idx, { buttonLabelBn: e.target.value })}
                              placeholder="Button Label (BN)"
                              className="rounded-lg border border-black/10 px-3 py-2 text-xs"
                            />
                            <input
                              value={sec.link || ''}
                              onChange={(e) => updateSection(idx, { link: e.target.value })}
                              placeholder="Link (e.g. /donate)"
                              className="rounded-lg border border-black/10 px-3 py-2 text-xs"
                            />
                          </div>
                        ) : null}

                        {sec.type === 'gallery' ? (
                          <input
                            value={sec.image || ''}
                            onChange={(e) => updateSection(idx, { image: e.target.value })}
                            placeholder="Image URL (/images/... or https://...)"
                            className="w-full rounded-lg border border-black/10 px-3 py-2 text-xs"
                          />
                        ) : null}

                        {sec.type === 'form' ? (
                          <div className="space-y-3 rounded-lg bg-[var(--color-mist)]/60 p-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <label className="flex items-center gap-2 text-xs font-bold">
                                <input
                                  type="checkbox"
                                  checked={sec.requirePayment ?? editing.slug === 'saint-martin-trip-2026'}
                                  onChange={(e) => updateSection(idx, { requirePayment: e.target.checked })}
                                  className="h-4 w-4 accent-[var(--color-primary)]"
                                />
                                Require bKash Payment &amp; Receipt
                              </label>
                              <input
                                value={sec.googleFormResponseUrl || ''}
                                onChange={(e) => updateSection(idx, { googleFormResponseUrl: e.target.value })}
                                placeholder="Optional Google Form Fallback URL"
                                className="min-w-[220px] flex-1 rounded border border-black/10 bg-white px-2.5 py-1.5 text-xs"
                              />
                            </div>
                            <div className="grid gap-2 sm:grid-cols-2">
                              <input
                                value={sec.declarationEn || ''}
                                onChange={(e) => updateSection(idx, { declarationEn: e.target.value })}
                                placeholder="Custom Declaration Text (EN, optional)"
                                className="rounded border border-black/10 bg-white px-2.5 py-1.5 text-xs"
                              />
                              <input
                                value={sec.declarationBn || ''}
                                onChange={(e) => updateSection(idx, { declarationBn: e.target.value })}
                                placeholder="Custom Declaration Text (BN, optional)"
                                className="rounded border border-black/10 bg-white px-2.5 py-1.5 text-xs"
                              />
                            </div>
                          </div>
                        ) : null}

                        {(sec.type === 'split' || sec.type === 'cards') && (
                          <div className="space-y-2 rounded-lg bg-[var(--color-mist)]/60 p-3">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold">Items ({(sec.items || []).length})</span>
                              <button
                                type="button"
                                onClick={() => {
                                  const nextItems = [
                                    ...(sec.items || []),
                                    sec.type === 'split'
                                      ? { labelEn: '', labelBn: '', value: '' }
                                      : { titleEn: '', titleBn: '', bodyEn: '', bodyBn: '' },
                                  ];
                                  updateSection(idx, { items: nextItems });
                                }}
                                className="rounded-md bg-white px-2.5 py-1 text-xs font-bold text-[var(--color-primary-dark)] shadow-xs"
                              >
                                + Add Item
                              </button>
                            </div>
                            {(sec.items || []).map((item, itemIdx) => (
                              <div key={itemIdx} className="grid gap-2 rounded-lg bg-white p-2.5 sm:grid-cols-3">
                                {sec.type === 'split' ? (
                                  <>
                                    <input
                                      value={String(item.labelEn || '')}
                                      onChange={(e) => {
                                        const nextItems = (sec.items || []).map((it, j) =>
                                          j === itemIdx ? { ...it, labelEn: e.target.value } : it,
                                        );
                                        updateSection(idx, { items: nextItems });
                                      }}
                                      placeholder="Label (EN)"
                                      className="rounded border border-black/10 px-2 py-1.5 text-xs"
                                    />
                                    <input
                                      value={String(item.labelBn || '')}
                                      onChange={(e) => {
                                        const nextItems = (sec.items || []).map((it, j) =>
                                          j === itemIdx ? { ...it, labelBn: e.target.value } : it,
                                        );
                                        updateSection(idx, { items: nextItems });
                                      }}
                                      placeholder="Label (BN)"
                                      className="rounded border border-black/10 px-2 py-1.5 text-xs"
                                    />
                                    <div className="flex gap-1.5">
                                      <input
                                        value={String(item.value || '')}
                                        onChange={(e) => {
                                          const nextItems = (sec.items || []).map((it, j) =>
                                            j === itemIdx ? { ...it, value: e.target.value } : it,
                                          );
                                          updateSection(idx, { items: nextItems });
                                        }}
                                        placeholder="Value"
                                        className="flex-1 rounded border border-black/10 px-2 py-1.5 text-xs"
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateSection(idx, {
                                            items: (sec.items || []).filter((_, j) => j !== itemIdx),
                                          })
                                        }
                                        className="px-2 text-xs font-bold text-[var(--color-crimson)]"
                                      >
                                        ✕
                                      </button>
                                    </div>
                                  </>
                                ) : (
                                  <>
                                    <input
                                      value={String(item.titleEn || '')}
                                      onChange={(e) => {
                                        const nextItems = (sec.items || []).map((it, j) =>
                                          j === itemIdx ? { ...it, titleEn: e.target.value } : it,
                                        );
                                        updateSection(idx, { items: nextItems });
                                      }}
                                      placeholder="Card Title (EN)"
                                      className="rounded border border-black/10 px-2 py-1.5 text-xs"
                                    />
                                    <input
                                      value={String(item.bodyEn || '')}
                                      onChange={(e) => {
                                        const nextItems = (sec.items || []).map((it, j) =>
                                          j === itemIdx ? { ...it, bodyEn: e.target.value } : it,
                                        );
                                        updateSection(idx, { items: nextItems });
                                      }}
                                      placeholder="Card Body (EN)"
                                      className="rounded border border-black/10 px-2 py-1.5 text-xs"
                                    />
                                    <div className="flex gap-1.5">
                                      <input
                                        value={String(item.bodyBn || '')}
                                        onChange={(e) => {
                                          const nextItems = (sec.items || []).map((it, j) =>
                                            j === itemIdx ? { ...it, bodyBn: e.target.value } : it,
                                          );
                                          updateSection(idx, { items: nextItems });
                                        }}
                                        placeholder="Card Body (BN)"
                                        className="flex-1 rounded border border-black/10 px-2 py-1.5 text-xs"
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateSection(idx, {
                                            items: (sec.items || []).filter((_, j) => j !== itemIdx),
                                          })
                                        }
                                        className="px-2 text-xs font-bold text-[var(--color-crimson)]"
                                      >
                                        ✕
                                      </button>
                                    </div>
                                  </>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="text-xs font-bold text-[var(--color-ink-soft)]">Add Section:</span>
                      {SECTION_TYPES.map((st) => (
                        <button
                          key={st.type}
                          type="button"
                          onClick={() => addSection(st.type)}
                          className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[var(--color-primary-dark)] shadow-xs hover:bg-[var(--color-primary-lighter)]"
                        >
                          <Plus size={12} /> {st.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {error ? <p className="mt-3 text-sm text-[var(--color-crimson)]">{error}</p> : null}

            <div className="mt-6 flex justify-end gap-2">
              <button onClick={() => setEditing(null)} className="rounded-xl border border-black/10 px-5 py-2.5 text-sm font-semibold text-[var(--color-ink-soft)]">
                Cancel
              </button>
              <button
                onClick={save}
                disabled={saving || !editing.slug || !editing.titleEn}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--color-primary-dark)] disabled:opacity-60"
              >
                {saving ? <Loader2 size={15} className="animate-spin" /> : null} Save Page
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      <input
        value={value}
        required={required}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm font-normal outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
      />
    </label>
  );
}
