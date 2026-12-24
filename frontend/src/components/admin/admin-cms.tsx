'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Palette,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { adminFetch } from '@/lib/admin-api';
import { assetUrl } from '@/lib/api';
import { BODY_SIZE_OPTIONS, FONT_OPTIONS, TITLE_SIZE_OPTIONS } from '@/lib/cms-style';
import { cn } from '@/lib/utils';
import type { CmsTextStyle } from '@/types';
import { IconPicker } from './icon-picker';
import { AdminCmsNavigation } from './admin-cms-navigation';

type FieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'boolean'
  | 'image'
  | 'date'
  | 'select'
  | 'pillars';

interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: string[];
  placeholder?: string;
}

interface ModelConfig {
  model: string;
  label: string;
  description: string;
  titleKey: string;
  subtitleKey?: string;
  statusKey?: 'enabled' | 'published';
  fields: FieldDef[];
}

const MODELS: ModelConfig[] = [
  {
    model: 'Hero',
    label: 'Hero',
    description: 'Homepage main hero banner, headline, CTAs, and background image.',
    titleKey: 'titleEn',
    subtitleKey: 'titleBn',
    statusKey: 'enabled',
    fields: [
      { key: 'titleEn', label: 'Title (EN)', type: 'text', required: true },
      { key: 'titleBn', label: 'Title (BN)', type: 'text' },
      { key: 'descriptionEn', label: 'Description (EN)', type: 'textarea', required: true },
      { key: 'descriptionBn', label: 'Description (BN)', type: 'textarea' },
      { key: 'ctaPrimaryText', label: 'Primary Button Text', type: 'text' },
      { key: 'ctaPrimaryLink', label: 'Primary Button Link', type: 'text' },
      { key: 'ctaSecondaryText', label: 'Secondary Button Text', type: 'text' },
      { key: 'ctaSecondaryLink', label: 'Secondary Button Link', type: 'text' },
      { key: 'backgroundImage', label: 'Background Image', type: 'image' },
      { key: 'enabled', label: 'Enabled', type: 'boolean' },
    ],
  },
  {
    model: 'HomeSlider',
    label: 'Home Slider',
    description: 'Responsive image slider carousel shown above the About section on the homepage.',
    titleKey: 'titleEn',
    subtitleKey: 'link',
    statusKey: 'enabled',
    fields: [
      { key: 'titleEn', label: 'Caption (EN)', type: 'text' },
      { key: 'titleBn', label: 'Caption (BN)', type: 'text' },
      { key: 'image', label: 'Image', type: 'image', required: true },
      { key: 'link', label: 'Link URL (optional)', type: 'text', placeholder: '/activities/...' },
      { key: 'order', label: 'Display Order', type: 'number' },
      { key: 'enabled', label: 'Enabled', type: 'boolean' },
    ],
  },
  {
    model: 'AboutSection',
    label: 'About & Pillars',
    description: 'Homepage about heading, bilingual text, and editable pillar cards.',
    titleKey: 'taglineEn',
    subtitleKey: 'titleEn',
    statusKey: 'enabled',
    fields: [
      { key: 'taglineEn', label: 'Heading (EN)', type: 'text' },
      { key: 'taglineBn', label: 'Heading (BN)', type: 'text' },
      { key: 'titleEn', label: 'Subheading (EN)', type: 'text' },
      { key: 'titleBn', label: 'Subheading (BN)', type: 'text' },
      { key: 'contentEn', label: 'Description (EN)', type: 'textarea' },
      { key: 'contentBn', label: 'Description (BN)', type: 'textarea' },
      { key: 'image', label: 'Team Image (About Page)', type: 'image' },
      { key: 'items', label: 'Pillars (bilingual cards)', type: 'pillars' },
      { key: 'enabled', label: 'Enabled', type: 'boolean' },
    ],
  },
  {
    model: 'LeadershipMessage',
    label: 'Leadership Messages',
    description: 'Bilingual Chairman and Secretary messages with portraits.',
    titleKey: 'nameEn',
    subtitleKey: 'role',
    statusKey: 'enabled',
    fields: [
      {
        key: 'role',
        label: 'Message type',
        type: 'select',
        options: ['CHAIRMAN', 'SECRETARY'],
        required: true,
      },
      { key: 'nameEn', label: 'Name (EN)', type: 'text', required: true },
      { key: 'nameBn', label: 'Name (BN)', type: 'text' },
      { key: 'messageEn', label: 'Message (EN)', type: 'textarea', required: true },
      { key: 'messageBn', label: 'Message (BN)', type: 'textarea' },
      { key: 'image', label: 'Portrait Image', type: 'image', required: true },
      { key: 'order', label: 'Display Order', type: 'number' },
      { key: 'enabled', label: 'Show on Homepage', type: 'boolean' },
    ],
  },
  {
    model: 'Activity',
    label: 'Activities',
    description: 'Ongoing projects and humanitarian programmes.',
    titleKey: 'titleEn',
    subtitleKey: 'tagEn',
    statusKey: 'published',
    fields: [
      { key: 'titleEn', label: 'Title (EN)', type: 'text', required: true },
      { key: 'titleBn', label: 'Title (BN)', type: 'text' },
      { key: 'slug', label: 'Slug (URL path)', type: 'text', required: true },
      { key: 'tagEn', label: 'Tag (EN)', type: 'text' },
      { key: 'tagBn', label: 'Tag (BN)', type: 'text' },
      { key: 'excerptEn', label: 'Excerpt (EN)', type: 'textarea' },
      { key: 'excerptBn', label: 'Excerpt (BN)', type: 'textarea' },
      { key: 'contentEn', label: 'Full Content (EN)', type: 'textarea' },
      { key: 'contentBn', label: 'Full Content (BN)', type: 'textarea' },
      { key: 'image', label: 'Cover Image', type: 'image' },
      { key: 'order', label: 'Display Order', type: 'number' },
      { key: 'featured', label: 'Featured on Home', type: 'boolean' },
      { key: 'published', label: 'Published', type: 'boolean' },
    ],
  },
  {
    model: 'Fund',
    label: 'Donation Funds',
    description: 'Donation causes with target/raised totals and countdowns.',
    titleKey: 'titleEn',
    subtitleKey: 'titleBn',
    statusKey: 'enabled',
    fields: [
      { key: 'titleEn', label: 'Fund Title (EN)', type: 'text', required: true },
      { key: 'titleBn', label: 'Fund Title (BN)', type: 'text' },
      { key: 'descriptionEn', label: 'Description (EN)', type: 'textarea' },
      { key: 'descriptionBn', label: 'Description (BN)', type: 'textarea' },
      { key: 'target', label: 'Target Amount (BDT)', type: 'number' },
      { key: 'raised', label: 'Raised Amount (BDT)', type: 'number' },
      { key: 'image', label: 'Fund Image', type: 'image' },
      { key: 'order', label: 'Display Order', type: 'number' },
      { key: 'countdownEnabled', label: 'Countdown Enabled', type: 'boolean' },
      { key: 'endAt', label: 'End Date', type: 'date' },
      { key: 'enabled', label: 'Enabled', type: 'boolean' },
    ],
  },
  {
    model: 'BlogPost',
    label: 'Blog Posts',
    description: 'Articles, reports, and field updates.',
    titleKey: 'titleEn',
    subtitleKey: 'author',
    statusKey: 'published',
    fields: [
      { key: 'titleEn', label: 'Title (EN)', type: 'text', required: true },
      { key: 'titleBn', label: 'Title (BN)', type: 'text' },
      { key: 'slug', label: 'Slug', type: 'text', required: true },
      { key: 'author', label: 'Author', type: 'text' },
      { key: 'excerptEn', label: 'Excerpt (EN)', type: 'textarea' },
      { key: 'excerptBn', label: 'Excerpt (BN)', type: 'textarea' },
      { key: 'contentEn', label: 'Content (EN)', type: 'textarea' },
      { key: 'contentBn', label: 'Content (BN)', type: 'textarea' },
      { key: 'image', label: 'Cover Image', type: 'image' },
      { key: 'publishedAt', label: 'Published Date', type: 'date' },
      { key: 'published', label: 'Published', type: 'boolean' },
    ],
  },
  {
    model: 'GalleryImage',
    label: 'Gallery',
    description: 'Photos displayed in the Gallery section and page.',
    titleKey: 'titleEn',
    subtitleKey: 'category',
    statusKey: 'published',
    fields: [
      { key: 'titleEn', label: 'Caption (EN)', type: 'text' },
      { key: 'titleBn', label: 'Caption (BN)', type: 'text' },
      { key: 'category', label: 'Category', type: 'text', required: true },
      { key: 'image', label: 'Image', type: 'image', required: true },
      { key: 'order', label: 'Display Order', type: 'number' },
      { key: 'published', label: 'Published', type: 'boolean' },
    ],
  },
  {
    model: 'HomeVideo',
    label: 'Videos',
    description: 'Featured YouTube video embedded on the homepage.',
    titleKey: 'titleEn',
    subtitleKey: 'youtubeUrl',
    statusKey: 'enabled',
    fields: [
      { key: 'badgeEn', label: 'Badge (EN)', type: 'text' },
      { key: 'badgeBn', label: 'Badge (BN)', type: 'text' },
      { key: 'titleEn', label: 'Title (EN)', type: 'text' },
      { key: 'titleBn', label: 'Title (BN)', type: 'text' },
      { key: 'youtubeUrl', label: 'YouTube URL', type: 'text', required: true },
      { key: 'order', label: 'Display Order', type: 'number' },
      { key: 'enabled', label: 'Enabled', type: 'boolean' },
    ],
  },
  {
    model: 'Notice',
    label: 'Notices',
    description: 'Official announcements and public notices.',
    titleKey: 'titleEn',
    subtitleKey: 'titleBn',
    statusKey: 'published',
    fields: [
      { key: 'titleEn', label: 'Title (EN)', type: 'text', required: true },
      { key: 'titleBn', label: 'Title (BN)', type: 'text' },
      { key: 'contentEn', label: 'Content (EN)', type: 'textarea' },
      { key: 'contentBn', label: 'Content (BN)', type: 'textarea' },
      { key: 'publishedAt', label: 'Published Date', type: 'date' },
      { key: 'published', label: 'Published', type: 'boolean' },
    ],
  },
  {
    model: 'Faq',
    label: 'FAQs',
    description: 'Frequently asked questions and answers.',
    titleKey: 'questionEn',
    subtitleKey: 'questionBn',
    statusKey: 'published',
    fields: [
      { key: 'questionEn', label: 'Question (EN)', type: 'text', required: true },
      { key: 'questionBn', label: 'Question (BN)', type: 'text' },
      { key: 'answerEn', label: 'Answer (EN)', type: 'textarea', required: true },
      { key: 'answerBn', label: 'Answer (BN)', type: 'textarea' },
      { key: 'order', label: 'Display Order', type: 'number' },
      { key: 'published', label: 'Published', type: 'boolean' },
    ],
  },
  {
    model: 'Product',
    label: 'Donation Causes',
    description: 'Dropdown options in the donation form and donate page.',
    titleKey: 'titleEn',
    subtitleKey: 'type',
    statusKey: 'published',
    fields: [
      {
        key: 'type',
        label: 'Donation Type',
        type: 'select',
        options: ['REGULAR', 'ZAKAT', 'QURBANI', 'MEMBERSHIP'],
        required: true,
      },
      { key: 'titleEn', label: 'Title (EN)', type: 'text', required: true },
      { key: 'titleBn', label: 'Title (BN)', type: 'text' },
      { key: 'descriptionEn', label: 'Description (EN)', type: 'textarea' },
      { key: 'descriptionBn', label: 'Description (BN)', type: 'textarea' },
      { key: 'price', label: 'Suggested Amount (BDT)', type: 'number' },
      { key: 'order', label: 'Display Order', type: 'number' },
      { key: 'published', label: 'Published', type: 'boolean' },
    ],
  },
  {
    model: 'Institution',
    label: 'Partners',
    description: 'Partner logos shown in the carousel above the website footer.',
    titleKey: 'name',
    subtitleKey: 'website',
    statusKey: 'enabled',
    fields: [
      { key: 'name', label: 'Partner Name', type: 'text', required: true },
      { key: 'website', label: 'Website URL', type: 'text', required: true },
      { key: 'description', label: 'Description', type: 'textarea' },
      { key: 'logo', label: 'Logo', type: 'image' },
      { key: 'order', label: 'Display Order', type: 'number' },
      { key: 'enabled', label: 'Enabled', type: 'boolean' },
    ],
  },
];

interface PillarItem {
  icon: string;
  titleEn: string;
  titleBn: string;
  descEn: string;
  descBn: string;
}

function defaultFormFor(cfg: ModelConfig): Record<string, unknown> {
  const obj: Record<string, unknown> = { style: {} as CmsTextStyle };
  for (const f of cfg.fields) {
    if (f.type === 'boolean') obj[f.key] = f.key === 'featured' || f.key === 'countdownEnabled' ? false : true;
    else if (f.type === 'number') obj[f.key] = 0;
    else if (f.type === 'select') obj[f.key] = f.options?.[0] ?? '';
    else if (f.type === 'pillars') obj[f.key] = [];
    else obj[f.key] = '';
  }
  return obj;
}

function slugify(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function AdminCms() {
  const [activeModel, setActiveModel] = useState(MODELS[0].model);
  const [rows, setRows] = useState<Array<Record<string, unknown>>>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const isNavigationPages = activeModel === 'NavigationPages';
  const cfg = MODELS.find((m) => m.model === activeModel) || MODELS[0];

  const load = useCallback(() => {
    if (activeModel === 'NavigationPages') return;
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ pageSize: '100' });
    if (search.trim()) params.set('search', search.trim());
    adminFetch<{ items: Array<Record<string, unknown>> }>(
      `/admin/${activeModel}?${params.toString()}`,
    )
      .then((res) => setRows(res.items || []))
      .catch((e) => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, [activeModel, search]);

  useEffect(() => {
    load();
  }, [load]);

  const startCreate = () => {
    setEditing(defaultFormFor(cfg));
    setEditId(null);
    setError('');
  };

  const startEdit = (row: Record<string, unknown>) => {
    const form: Record<string, unknown> = {
      style:
        row.style && typeof row.style === 'object' && !Array.isArray(row.style)
          ? { ...(row.style as CmsTextStyle) }
          : {},
    };
    for (const f of cfg.fields) {
      const val = row[f.key];
      if (f.type === 'date') {
        form[f.key] = val ? String(val).slice(0, 10) : '';
      } else if (f.type === 'boolean') {
        form[f.key] = Boolean(val);
      } else if (f.type === 'number') {
        form[f.key] = val === null || val === undefined ? '' : String(val);
      } else if (f.type === 'pillars') {
        form[f.key] = Array.isArray(val) ? val : [];
      } else {
        form[f.key] = val ?? '';
      }
    }
    setEditing(form);
    setEditId(String(row.id));
    setError('');
  };

  const save = async () => {
    if (!editing) return;
    setError('');
    setNotice('');
    const payload: Record<string, unknown> = { ...editing };
    if ('slug' in payload && !payload.slug && typeof payload.titleEn === 'string') {
      payload.slug = slugify(payload.titleEn);
    }
    const missingField = cfg.fields.find((field) => {
      if (!field.required) return false;
      const value = payload[field.key];
      return (
        value === null ||
        value === undefined ||
        (typeof value === 'string' && !value.trim())
      );
    });
    if (missingField) {
      setError(`${missingField.label} is required.`);
      return;
    }
    for (const f of cfg.fields) {
      if (f.type === 'number') {
        if (payload[f.key] === '' || payload[f.key] === null) {
          payload[f.key] = f.key === 'order' ? 0 : null;
        } else {
          payload[f.key] = Number(payload[f.key]);
        }
      }
    }
    setSaving(true);
    try {
      if (editId) {
        await adminFetch(`/admin/${activeModel}/${editId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setNotice(`${cfg.label} updated.`);
      } else {
        await adminFetch(`/admin/${activeModel}`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setNotice(`${cfg.label} created.`);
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

  const remove = async (id: string, title: string) => {
    if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) return;
    setBusyId(id);
    setError('');
    try {
      await adminFetch(`/admin/${activeModel}/${id}`, { method: 'DELETE' });
      setNotice(`${cfg.label} deleted.`);
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const onImageFile = (fieldKey: string, file?: File) => {
    if (!file) return;
    if (file.size > 3_500_000) {
      setError('Image must be smaller than 3.5MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setEditing((prev) => (prev ? { ...prev, [fieldKey]: reader.result } : prev));
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">CMS Content Manager</h1>
          <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
            Create, edit, publish, and organize all website content across every section.
          </p>
        </div>
        {!isNavigationPages ? (
          <button
            onClick={startCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--color-primary-dark)]"
          >
            <Plus size={16} /> New {cfg.label}
          </button>
        ) : null}
      </div>

      {/* Model switcher tabs */}
      <div className="flex flex-wrap gap-2">
        {MODELS.map((m) => (
          <button
            key={m.model}
            onClick={() => {
              setActiveModel(m.model);
              setSearch('');
              setNotice('');
              setError('');
            }}
            className={cn(
              'rounded-xl px-3.5 py-2 text-xs font-bold transition-colors sm:text-sm',
              activeModel === m.model
                ? 'bg-[var(--color-primary)] text-white shadow-xs'
                : 'bg-white text-[var(--color-ink-soft)] hover:bg-[var(--color-primary-lighter)]',
            )}
          >
            {m.label}
          </button>
        ))}
        <button
          onClick={() => {
            setActiveModel('NavigationPages');
            setNotice('');
            setError('');
          }}
          className={cn(
            'rounded-xl px-3.5 py-2 text-xs font-bold transition-colors sm:text-sm',
            isNavigationPages
              ? 'bg-[var(--color-primary)] text-white shadow-xs'
              : 'bg-white text-[var(--color-ink-soft)] hover:bg-[var(--color-primary-lighter)]',
          )}
        >
          Navigation pages
        </button>
      </div>

      {isNavigationPages ? (
        <AdminCmsNavigation />
      ) : (
        <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--color-ink-soft)]">{cfg.description}</p>
        <div className="relative w-full max-w-xs">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-ink-muted)]"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${cfg.label.toLowerCase()}…`}
            className="w-full rounded-xl border border-black/10 bg-white py-2 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
          />
        </div>
      </div>

      {notice ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-900">
          <CheckCircle2 size={16} /> {notice}
        </div>
      ) : null}
      {error ? <p className="text-sm font-medium text-[var(--color-crimson)]">{error}</p> : null}

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-black/5 bg-white p-16 text-[var(--color-ink-soft)] shadow-[var(--shadow-card)]">
          <Loader2 size={18} className="animate-spin" /> Loading {cfg.label}…
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-[var(--shadow-card)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-black/5 text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
                  <th className="px-4 py-3">Title / Item</th>
                  <th className="px-4 py-3">Details</th>
                  {cfg.statusKey ? <th className="px-4 py-3">Status</th> : null}
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const id = String(row.id);
                  const title = String(row[cfg.titleKey] || row.id);
                  const sub = cfg.subtitleKey ? String(row[cfg.subtitleKey] || '') : '';
                  const imgVal = (row.image || row.backgroundImage || row.logo) as string | undefined;
                  const active = cfg.statusKey ? Boolean(row[cfg.statusKey]) : true;

                  return (
                    <tr
                      key={id}
                      className="border-b border-black/5 last:border-0 hover:bg-[var(--color-mist)]/60"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {imgVal ? (
                            <img
                              src={assetUrl(imgVal)}
                              alt={title}
                              className="h-10 w-14 shrink-0 rounded-lg border border-black/5 bg-[var(--color-mist)] object-cover"
                            />
                          ) : null}
                          <span className="font-semibold text-[var(--color-ink)]">{title}</span>
                          {row.style && Object.keys(row.style as object).length > 0 ? (
                            <span
                              title="Custom typography / colors applied"
                              className="inline-flex items-center gap-1 rounded-full bg-[#fef3d6] px-2 py-0.5 text-[10px] font-bold text-[#9a6300]"
                            >
                              <Palette size={10} /> Styled
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="max-w-xs truncate px-4 py-3 text-[var(--color-ink-soft)]">
                        {sub || '—'}
                        {row.order !== undefined ? ` • Order: ${String(row.order)}` : ''}
                      </td>
                      {cfg.statusKey ? (
                        <td className="px-4 py-3">
                          <span
                            className={cn(
                              'rounded-full px-2.5 py-0.5 text-xs font-bold',
                              active
                                ? 'bg-[var(--color-primary-light)] text-[var(--color-primary-dark)]'
                                : 'bg-black/5 text-[var(--color-ink-muted)]',
                            )}
                          >
                            {active ? 'Active' : 'Hidden'}
                          </span>
                        </td>
                      ) : null}
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          <button
                            onClick={() => startEdit(row)}
                            className="rounded-lg bg-[var(--color-mist)] p-2 text-[var(--color-ink-soft)] hover:text-[var(--color-royal)]"
                            title="Edit"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => remove(id, title)}
                            disabled={busyId === id}
                            className="rounded-lg bg-[var(--color-crimson-light)] p-2 text-[var(--color-crimson)] hover:bg-[var(--color-crimson)] hover:text-white"
                            title="Delete"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={cfg.statusKey ? 4 : 3}
                      className="px-4 py-12 text-center text-sm text-[var(--color-ink-muted)]"
                    >
                      No {cfg.label.toLowerCase()} records yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {editing ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-sm">
          <div className="my-6 w-full max-w-5xl rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">
                {editId ? `Edit ${cfg.label}` : `New ${cfg.label}`}
              </h2>
              <button
                onClick={() => setEditing(null)}
                className="rounded-lg bg-[var(--color-mist)] p-2 text-[var(--color-ink-soft)]"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-5 grid max-h-[76vh] grid-cols-1 gap-4 overflow-y-auto pr-1 sm:grid-cols-2">
              {cfg.fields.map((f) => {
                const val = editing[f.key];
                if (f.type === 'boolean') {
                  return (
                    <label
                      key={f.key}
                      className="flex items-center gap-2.5 text-sm font-semibold text-[var(--color-ink)] sm:col-span-2"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(val)}
                        onChange={(e) =>
                          setEditing((prev) =>
                            prev ? { ...prev, [f.key]: e.target.checked } : prev,
                          )
                        }
                        className="h-4 w-4 accent-[var(--color-primary)]"
                      />
                      {f.label}
                    </label>
                  );
                }

                if (f.type === 'select') {
                  return (
                    <label key={f.key} className="block text-sm font-semibold">
                      {f.label}
                      <select
                        value={String(val || '')}
                        onChange={(e) =>
                          setEditing((prev) =>
                            prev ? { ...prev, [f.key]: e.target.value } : prev,
                          )
                        }
                        className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm font-normal outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
                      >
                        {(f.options || []).map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </label>
                  );
                }

                if (f.type === 'textarea') {
                  return (
                    <label key={f.key} className="block text-sm font-semibold sm:col-span-2">
                      {f.label}
                      <textarea
                        rows={3}
                        value={String(val ?? '')}
                        onChange={(e) =>
                          setEditing((prev) =>
                            prev ? { ...prev, [f.key]: e.target.value } : prev,
                          )
                        }
                        className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm font-normal outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
                      />
                    </label>
                  );
                }

                if (f.type === 'image') {
                  const strVal = String(val ?? '');
                  return (
                    <div key={f.key} className="space-y-2 sm:col-span-2">
                      <label className="block text-sm font-semibold">
                        {f.label}
                        <input
                          value={strVal}
                          onChange={(e) =>
                            setEditing((prev) =>
                              prev ? { ...prev, [f.key]: e.target.value } : prev,
                            )
                          }
                          placeholder="/images/... or https://... or upload below"
                          className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm font-normal outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
                        />
                      </label>
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-black/10 bg-[var(--color-mist)] px-3 py-1.5 text-xs font-semibold hover:bg-black/5">
                          <Upload size={14} /> Upload Image
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/svg+xml"
                            className="hidden"
                            onChange={(e) => onImageFile(f.key, e.target.files?.[0])}
                          />
                        </label>
                        {strVal ? (
                          <img
                            src={assetUrl(strVal)}
                            alt={f.label}
                            className="h-12 w-20 rounded-lg border border-black/10 object-cover"
                          />
                        ) : null}
                      </div>
                    </div>
                  );
                }

                if (f.type === 'pillars') {
                  const items = (Array.isArray(val) ? val : []) as PillarItem[];
                  const updatePillar = (idx: number, patch: Partial<PillarItem>) => {
                    const next = items.map((it, i) => (i === idx ? { ...it, ...patch } : it));
                    setEditing((prev) => (prev ? { ...prev, [f.key]: next } : prev));
                  };
                  const addPillar = () => {
                    setEditing((prev) =>
                      prev
                        ? {
                          ...prev,
                          [f.key]: [
                            ...items,
                            { icon: 'heart', titleEn: '', titleBn: '', descEn: '', descBn: '' },
                          ],
                        }
                        : prev,
                    );
                  };
                  const removePillar = (idx: number) => {
                    setEditing((prev) =>
                      prev
                        ? { ...prev, [f.key]: items.filter((_, i) => i !== idx) }
                        : prev,
                    );
                  };
                  return (
                    <div key={f.key} className="space-y-3 rounded-xl border border-black/10 p-3.5 sm:col-span-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold">{f.label}</span>
                        <button
                          type="button"
                          onClick={addPillar}
                          className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-primary-lighter)] px-3 py-1 text-xs font-bold text-[var(--color-primary-dark)]"
                        >
                          <Plus size={12} /> Add Pillar
                        </button>
                      </div>
                      {items.map((p, idx) => (
                        <div key={idx} className="space-y-2 rounded-lg bg-[var(--color-mist)] p-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold">Pillar #{idx + 1}</span>
                            <button
                              type="button"
                              onClick={() => removePillar(idx)}
                              className="text-xs font-semibold text-[var(--color-crimson)]"
                            >
                              Remove
                            </button>
                          </div>
                          <div className="grid gap-2 sm:grid-cols-3">
                            <div className="sm:col-span-3">
                              <IconPicker
                                label="Pillar icon"
                                value={p.icon}
                                onChange={(icon) => updatePillar(idx, { icon })}
                              />
                            </div>
                            <input
                              value={p.titleEn}
                              onChange={(e) => updatePillar(idx, { titleEn: e.target.value })}
                              placeholder="Title (EN)"
                              className="rounded-lg border border-black/10 bg-white px-2.5 py-1.5 text-xs"
                            />
                            <input
                              value={p.titleBn}
                              onChange={(e) => updatePillar(idx, { titleBn: e.target.value })}
                              placeholder="Title (BN)"
                              className="rounded-lg border border-black/10 bg-white px-2.5 py-1.5 text-xs"
                            />
                          </div>
                          <div className="grid gap-2 sm:grid-cols-2">
                            <textarea
                              rows={2}
                              value={p.descEn}
                              onChange={(e) => updatePillar(idx, { descEn: e.target.value })}
                              placeholder="Description (EN)"
                              className="rounded-lg border border-black/10 bg-white px-2.5 py-1.5 text-xs"
                            />
                            <textarea
                              rows={2}
                              value={p.descBn}
                              onChange={(e) => updatePillar(idx, { descBn: e.target.value })}
                              placeholder="Description (BN)"
                              className="rounded-lg border border-black/10 bg-white px-2.5 py-1.5 text-xs"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                }

                return (
                  <label key={f.key} className="block text-sm font-semibold">
                    {f.label}
                    <input
                      type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'}
                      value={String(val ?? '')}
                      onChange={(e) => {
                        const nextVal = e.target.value;
                        setEditing((prev) => {
                          if (!prev) return prev;
                          const next = { ...prev, [f.key]: nextVal };
                          if (f.key === 'titleEn' && !editId && 'slug' in next && !prev.slug) {
                            next.slug = slugify(nextVal);
                          }
                          return next;
                        });
                      }}
                      required={f.required}
                      className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm font-normal outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
                    />
                  </label>
                );
              })}

              <div className="sm:col-span-2">
                <StyleEditor
                  style={(editing.style as CmsTextStyle | undefined) ?? {}}
                  onChange={(nextStyle) =>
                    setEditing((prev) => (prev ? { ...prev, style: nextStyle } : prev))
                  }
                  previewTitle={String(editing[cfg.titleKey] || `${cfg.label} Sample Title`)}
                  previewBody="Sample body text showing selected font, text size, and colors."
                  showHeroButtons={activeModel === 'Hero'}
                  primaryBtnLabel={String(editing.ctaPrimaryText || 'Primary Button')}
                  secondaryBtnLabel={String(editing.ctaSecondaryText || 'Secondary Button')}
                />
              </div>
            </div>

            {error ? <p className="mt-3 text-sm text-[var(--color-crimson)]">{error}</p> : null}

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setEditing(null)}
                className="rounded-xl border border-black/10 px-5 py-2.5 text-sm font-semibold text-[var(--color-ink-soft)]"
              >
                Cancel
              </button>
              <button
                onClick={save}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--color-primary-dark)] disabled:opacity-60"
              >
                {saving ? <Loader2 size={15} className="animate-spin" /> : null} Save
              </button>
            </div>
          </div>
        </div>
      ) : null}
        </>
      )}
    </div>
  );
}

function StyleEditor({
  style,
  onChange,
  previewTitle,
  previewBody,
  showHeroButtons,
  primaryBtnLabel,
  secondaryBtnLabel,
}: {
  style: CmsTextStyle;
  onChange: (next: CmsTextStyle) => void;
  previewTitle: string;
  previewBody: string;
  showHeroButtons?: boolean;
  primaryBtnLabel?: string;
  secondaryBtnLabel?: string;
}) {
  const setKey = (k: keyof CmsTextStyle, v: string) => {
    const next = { ...style };
    if (!v) delete next[k];
    else next[k] = v;
    onChange(next);
  };

  return (
    <div className="space-y-4 rounded-xl border border-black/10 bg-[var(--color-mist)]/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Palette size={16} className="text-[var(--color-primary)]" />
          <span className="text-sm font-bold text-[var(--color-ink)]">
            Typography &amp; Colors (Font, Size, Color)
          </span>
        </div>
        <button
          type="button"
          onClick={() => onChange({})}
          className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-[var(--color-ink-soft)] shadow-xs hover:text-[var(--color-crimson)]"
        >
          <RotateCcw size={12} /> Reset Style
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block text-xs font-semibold">
          Font Family
          <select
            value={style.fontFamily || ''}
            onChange={(e) => setKey('fontFamily', e.target.value)}
            className="mt-1 w-full rounded-lg border border-black/10 bg-white px-2.5 py-2 text-xs font-normal outline-none"
          >
            {FONT_OPTIONS.map((opt) => (
              <option key={opt.label} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <div className="block text-xs font-semibold">
          <span>Title Text Size</span>
          <div className="mt-1 flex gap-1.5">
            <select
              value={TITLE_SIZE_OPTIONS.includes(style.titleSize || '') ? style.titleSize || '' : '__custom'}
              onChange={(e) => {
                if (e.target.value !== '__custom') setKey('titleSize', e.target.value);
              }}
              className="w-1/2 rounded-lg border border-black/10 bg-white px-2 py-2 text-xs font-normal outline-none"
            >
              {TITLE_SIZE_OPTIONS.map((s) => (
                <option key={s || 'default'} value={s}>
                  {s || 'Default'}
                </option>
              ))}
              {!TITLE_SIZE_OPTIONS.includes(style.titleSize || '') ? (
                <option value="__custom">Custom</option>
              ) : null}
            </select>
            <input
              value={style.titleSize || ''}
              onChange={(e) => setKey('titleSize', e.target.value)}
              placeholder="e.g. 32px"
              className="w-1/2 rounded-lg border border-black/10 bg-white px-2 py-2 text-xs font-normal outline-none"
            />
          </div>
        </div>

        <div className="block text-xs font-semibold">
          <span>Body Text Size</span>
          <div className="mt-1 flex gap-1.5">
            <select
              value={BODY_SIZE_OPTIONS.includes(style.bodySize || '') ? style.bodySize || '' : '__custom'}
              onChange={(e) => {
                if (e.target.value !== '__custom') setKey('bodySize', e.target.value);
              }}
              className="w-1/2 rounded-lg border border-black/10 bg-white px-2 py-2 text-xs font-normal outline-none"
            >
              {BODY_SIZE_OPTIONS.map((s) => (
                <option key={s || 'default'} value={s}>
                  {s || 'Default'}
                </option>
              ))}
              {!BODY_SIZE_OPTIONS.includes(style.bodySize || '') ? (
                <option value="__custom">Custom</option>
              ) : null}
            </select>
            <input
              value={style.bodySize || ''}
              onChange={(e) => setKey('bodySize', e.target.value)}
              placeholder="e.g. 16px"
              className="w-1/2 rounded-lg border border-black/10 bg-white px-2 py-2 text-xs font-normal outline-none"
            />
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <ColorPickerField
          label="Title Color"
          value={style.titleColor || ''}
          fallback="#1c252e"
          onChange={(v) => setKey('titleColor', v)}
        />
        <ColorPickerField
          label="Text / Body Color"
          value={style.bodyColor || ''}
          fallback="#637381"
          onChange={(v) => setKey('bodyColor', v)}
        />
        <ColorPickerField
          label="Accent / Button Color"
          value={style.accentColor || ''}
          fallback="#008e48"
          onChange={(v) => setKey('accentColor', v)}
        />
        <ColorPickerField
          label="Background Color"
          value={style.bgColor || ''}
          fallback="#ffffff"
          onChange={(v) => setKey('bgColor', v)}
        />
      </div>

      {showHeroButtons ? (
        <div className="grid gap-3 border-t border-black/10 pt-3 sm:grid-cols-2 lg:grid-cols-4">
          <ColorPickerField
            label="Primary Button BG"
            value={style.primaryBtnBg || ''}
            fallback="#008e48"
            onChange={(v) => setKey('primaryBtnBg', v)}
          />
          <ColorPickerField
            label="Primary Button Text"
            value={style.primaryBtnText || ''}
            fallback="#ffffff"
            onChange={(v) => setKey('primaryBtnText', v)}
          />
          <ColorPickerField
            label="Secondary Button BG"
            value={style.secondaryBtnBg || ''}
            fallback="#111827"
            onChange={(v) => setKey('secondaryBtnBg', v)}
          />
          <ColorPickerField
            label="Secondary Button Text"
            value={style.secondaryBtnText || ''}
            fallback="#ffffff"
            onChange={(v) => setKey('secondaryBtnText', v)}
          />
        </div>
      ) : null}

      {/* Live Preview */}
      <div
        className="rounded-xl border border-black/10 p-4 transition-colors"
        style={{
          fontFamily: style.fontFamily || undefined,
          backgroundColor: style.bgColor || (showHeroButtons ? '#0c1c14' : '#ffffff'),
        }}
      >
        <span
          className="inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white"
          style={{ backgroundColor: style.accentColor || '#008e48' }}
        >
          Live Preview
        </span>
        <p
          className="mt-2 font-bold leading-snug"
          style={{
            fontSize: style.titleSize || '20px',
            color: style.titleColor || (showHeroButtons ? '#ffffff' : '#1c252e'),
          }}
        >
          {previewTitle}
        </p>
        <p
          className="mt-1 leading-relaxed"
          style={{
            fontSize: style.bodySize || '14px',
            color: style.bodyColor || (showHeroButtons ? '#e5e7eb' : '#637381'),
          }}
        >
          {previewBody}
        </p>
        {showHeroButtons ? (
          <div className="mt-3 flex flex-wrap gap-2">
            <span
              className="inline-flex items-center rounded-lg px-4 py-1.5 text-xs font-bold"
              style={{
                backgroundColor: style.primaryBtnBg || style.accentColor || '#008e48',
                color: style.primaryBtnText || '#ffffff',
              }}
            >
              {primaryBtnLabel || 'Primary Button'}
            </span>
            <span
              className="inline-flex items-center rounded-lg border border-white/25 px-4 py-1.5 text-xs font-semibold"
              style={{
                backgroundColor: style.secondaryBtnBg || 'rgba(0,0,0,0.45)',
                color: style.secondaryBtnText || '#ffffff',
              }}
            >
              {secondaryBtnLabel || 'Secondary Button'}
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function ColorPickerField({
  label,
  value,
  fallback,
  onChange,
}: {
  label: string;
  value: string;
  fallback: string;
  onChange: (v: string) => void;
}) {
  const pickerVal = /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
  return (
    <div className="block text-xs font-semibold">
      <div className="flex items-center justify-between gap-1">
        <span className="whitespace-nowrap">{label}</span>
        {value ? (
          <button
            type="button"
            onClick={() => onChange('')}
            className="rounded px-1 text-[10px] font-bold text-[var(--color-ink-muted)] hover:text-[var(--color-crimson)]"
            title="Reset to default"
          >
            Reset
          </button>
        ) : null}
      </div>
      <div className="mt-1 flex items-center gap-1.5">
        <input
          type="color"
          aria-label={`${label} color picker`}
          value={pickerVal}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 w-9 shrink-0 cursor-pointer rounded border border-black/10 bg-white p-0.5"
        />
        <input
          type="text"
          aria-label={`${label} hex value`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Default"
          className="min-w-0 flex-1 rounded-lg border border-black/10 bg-white px-2 py-1.5 font-mono text-xs font-normal outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
        />
      </div>
    </div>
  );
}
