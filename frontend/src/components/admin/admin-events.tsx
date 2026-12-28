'use client';
import { StyledSelect } from '@/components/ui/styled-select';

import { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  Check,
  Copy,
  ExternalLink,
  Files,
  HeartHandshake,
  Loader2,
  MapPin,
  Palette,
  Pencil,
  Plus,
  QrCode,
  RotateCcw,
  Search,
  Ticket,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { EventFormBuilder } from '@/components/admin/event-form-builder';
import { QrCodeBox } from '@/components/qr-code-box';
import { adminFetch } from '@/lib/admin-api';
import { assetUrl, BASE_PATH } from '@/lib/api';
import { BODY_SIZE_OPTIONS, FONT_OPTIONS, TITLE_SIZE_OPTIONS } from '@/lib/cms-style';
import { cn } from '@/lib/utils';
import type { CmsTextStyle, EventFormSchema, EventTicketTier } from '@/types';

interface ActivityRow {
  id: string;
  slug: string;
  titleEn: string;
  titleBn: string | null;
  tagEn: string | null;
  tagBn: string | null;
  excerptEn: string | null;
  excerptBn: string | null;
  contentEn: string | null;
  contentBn: string | null;
  image: string | null;
  startDate?: string | null;
  endDate?: string | null;
  timezone?: string;
  locationType?: string;
  venueName?: string | null;
  venueAddress?: string | null;
  mapUrl?: string | null;
  virtualLink?: string | null;
  registrationEnabled?: boolean;
  registrationDeadline?: string | null;
  capacity?: number | null;
  waitlistEnabled?: boolean;
  ticketTiers?: EventTicketTier[] | null;
  bkashNumber?: string | null;
  formSchema?: EventFormSchema | null;
  fundraisingEnabled?: boolean;
  goalAmount?: string | number | null;
  raisedAmount?: string | number | null;
  allowDonationOnly?: boolean;
  feeCoverageEnabled?: boolean;
  feePercent?: number | null;
  order: number;
  featured: boolean;
  published: boolean;
  style?: CmsTextStyle | null;
  createdAt: string;
}

interface ListResponse {
  items: ActivityRow[];
  total: number;
  page: number;
  pageSize: number;
}

interface ActivityForm {
  slug: string;
  titleEn: string;
  titleBn: string;
  tagEn: string;
  tagBn: string;
  excerptEn: string;
  excerptBn: string;
  contentEn: string;
  contentBn: string;
  image: string;
  startDate: string;
  endDate: string;
  timezone: string;
  locationType: 'PHYSICAL' | 'VIRTUAL' | 'HYBRID';
  venueName: string;
  venueAddress: string;
  mapUrl: string;
  virtualLink: string;
  registrationEnabled: boolean;
  registrationDeadline: string;
  capacity: string;
  waitlistEnabled: boolean;
  ticketTiers: EventTicketTier[];
  bkashNumber: string;
  formSchema: EventFormSchema;
  fundraisingEnabled: boolean;
  goalAmount: string;
  raisedAmount: string;
  allowDonationOnly: boolean;
  feeCoverageEnabled: boolean;
  feePercent: string;
  order: number;
  featured: boolean;
  published: boolean;
  style: CmsTextStyle;
}

const DEFAULT_FORM_SCHEMA: EventFormSchema = {
  requirePhoto: false,
  requireBloodGroup: true,
  requireEmergency: true,
  requireAddress: false,
  requireOrganization: true,
  tributeEnabled: false,
  newsletterEnabled: true,
  fields: [],
};

const EMPTY: ActivityForm = {
  slug: '',
  titleEn: '',
  titleBn: '',
  tagEn: '',
  tagBn: '',
  excerptEn: '',
  excerptBn: '',
  contentEn: '',
  contentBn: '',
  image: '',
  startDate: '',
  endDate: '',
  timezone: 'Asia/Dhaka',
  locationType: 'PHYSICAL',
  venueName: '',
  venueAddress: '',
  mapUrl: '',
  virtualLink: '',
  registrationEnabled: true,
  registrationDeadline: '',
  capacity: '',
  waitlistEnabled: false,
  ticketTiers: [{ id: 'free-rsvp', nameEn: 'Free RSVP', nameBn: 'ফ্রি নিবন্ধন', price: 0, capacity: null }],
  bkashNumber: '',
  formSchema: DEFAULT_FORM_SCHEMA,
  fundraisingEnabled: false,
  goalAmount: '',
  raisedAmount: '',
  allowDonationOnly: true,
  feeCoverageEnabled: true,
  feePercent: '1.85',
  order: 0,
  featured: false,
  published: true,
  style: {},
};

const WIZARD_STEPS = [
  { key: 1, title: '1. Identity & Story' },
  { key: 2, title: '2. Date & Location' },
  { key: 3, title: '3. Tickets & Fundraising' },
  { key: 4, title: '4. Registration Form' },
] as const;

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

function toDatetimeLocal(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function AdminEvents() {
  const [search, setSearch] = useState('');
  const [list, setList] = useState<ListResponse>({ items: [], total: 0, page: 1, pageSize: 50 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState<ActivityForm | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [qrTarget, setQrTarget] = useState<ActivityRow | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    adminFetch<ListResponse>('/admin/Activity?pageSize=100')
      .then((res) => setList(res))
      .catch((e) => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = search
    ? list.items.filter((a) =>
        [a.titleEn, a.titleBn || '', a.slug, a.tagEn || '', a.venueName || ''].some((s) =>
          s.toLowerCase().includes(search.toLowerCase()),
        ),
      )
    : list.items;

  const startEdit = (row?: ActivityRow) => {
    setError('');
    setNotice('');
    setStep(1);
    if (!row) {
      setEditing(EMPTY);
      setEditId(null);
      return;
    }
    setEditId(row.id);
    setEditing({
      slug: row.slug,
      titleEn: row.titleEn,
      titleBn: row.titleBn || '',
      tagEn: row.tagEn || '',
      tagBn: row.tagBn || '',
      excerptEn: row.excerptEn || '',
      excerptBn: row.excerptBn || '',
      contentEn: row.contentEn || '',
      contentBn: row.contentBn || '',
      image: row.image || '',
      startDate: toDatetimeLocal(row.startDate),
      endDate: toDatetimeLocal(row.endDate),
      timezone: row.timezone || 'Asia/Dhaka',
      locationType: (row.locationType as ActivityForm['locationType']) || 'PHYSICAL',
      venueName: row.venueName || '',
      venueAddress: row.venueAddress || '',
      mapUrl: row.mapUrl || '',
      virtualLink: row.virtualLink || '',
      registrationEnabled: Boolean(row.registrationEnabled),
      registrationDeadline: toDatetimeLocal(row.registrationDeadline),
      capacity: row.capacity != null ? String(row.capacity) : '',
      waitlistEnabled: Boolean(row.waitlistEnabled),
      ticketTiers: Array.isArray(row.ticketTiers) && row.ticketTiers.length > 0 ? row.ticketTiers : [],
      bkashNumber: row.bkashNumber || '',
      formSchema:
        row.formSchema && typeof row.formSchema === 'object'
          ? { ...DEFAULT_FORM_SCHEMA, ...row.formSchema, fields: row.formSchema.fields || [] }
          : DEFAULT_FORM_SCHEMA,
      fundraisingEnabled: Boolean(row.fundraisingEnabled),
      goalAmount: row.goalAmount != null ? String(row.goalAmount) : '',
      raisedAmount: row.raisedAmount != null ? String(row.raisedAmount) : '',
      allowDonationOnly: row.allowDonationOnly ?? true,
      feeCoverageEnabled: Boolean(row.feeCoverageEnabled),
      feePercent: row.feePercent != null ? String(row.feePercent) : '1.85',
      order: row.order,
      featured: row.featured,
      published: row.published,
      style: row.style && typeof row.style === 'object' ? { ...row.style } : {},
    });
  };

  const duplicate = async (row: ActivityRow) => {
    setBusyId(row.id);
    setError('');
    setNotice('');
    const baseSlug = `${row.slug}-copy-${Date.now().toString(36).slice(-4)}`;
    try {
      await adminFetch('/admin/Activity', {
        method: 'POST',
        body: JSON.stringify({
          slug: baseSlug,
          titleEn: `${row.titleEn} (Copy)`,
          titleBn: row.titleBn ? `${row.titleBn} (কপি)` : '',
          tagEn: row.tagEn || '',
          tagBn: row.tagBn || '',
          excerptEn: row.excerptEn || '',
          excerptBn: row.excerptBn || '',
          contentEn: row.contentEn || '',
          contentBn: row.contentBn || '',
          image: row.image || '',
          startDate: row.startDate || null,
          endDate: row.endDate || null,
          timezone: row.timezone || 'Asia/Dhaka',
          locationType: row.locationType || 'PHYSICAL',
          venueName: row.venueName || '',
          venueAddress: row.venueAddress || '',
          mapUrl: row.mapUrl || '',
          virtualLink: row.virtualLink || '',
          registrationEnabled: Boolean(row.registrationEnabled),
          registrationDeadline: row.registrationDeadline || null,
          capacity: row.capacity ?? null,
          waitlistEnabled: Boolean(row.waitlistEnabled),
          ticketTiers: row.ticketTiers ?? null,
          bkashNumber: row.bkashNumber || '',
          formSchema: row.formSchema ?? null,
          fundraisingEnabled: Boolean(row.fundraisingEnabled),
          goalAmount: row.goalAmount ?? null,
          raisedAmount: null,
          allowDonationOnly: row.allowDonationOnly ?? true,
          feeCoverageEnabled: Boolean(row.feeCoverageEnabled),
          feePercent: row.feePercent ?? 1.85,
          order: (row.order ?? 0) + 1,
          featured: false,
          published: false,
          style: row.style ?? null,
        }),
      });
      setNotice(`Cloned "${row.titleEn}" as draft "${baseSlug}". Click Edit to customize.`);
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const save = async () => {
    if (!editing) return;
    setSaving(true);
    setError('');
    setNotice('');
    const payload = {
      slug: slugify(editing.slug || editing.titleEn),
      titleEn: editing.titleEn,
      titleBn: editing.titleBn,
      tagEn: editing.tagEn,
      tagBn: editing.tagBn,
      excerptEn: editing.excerptEn,
      excerptBn: editing.excerptBn,
      contentEn: editing.contentEn,
      contentBn: editing.contentBn,
      image: editing.image,
      startDate: editing.startDate ? new Date(editing.startDate).toISOString() : null,
      endDate: editing.endDate ? new Date(editing.endDate).toISOString() : null,
      timezone: editing.timezone || 'Asia/Dhaka',
      locationType: editing.locationType,
      venueName: editing.venueName,
      venueAddress: editing.venueAddress,
      mapUrl: editing.mapUrl,
      virtualLink: editing.virtualLink,
      registrationEnabled: editing.registrationEnabled,
      registrationDeadline: editing.registrationDeadline ? new Date(editing.registrationDeadline).toISOString() : null,
      capacity: editing.capacity ? Number(editing.capacity) : null,
      waitlistEnabled: editing.waitlistEnabled,
      ticketTiers: editing.ticketTiers,
      bkashNumber: editing.bkashNumber,
      formSchema: editing.formSchema,
      fundraisingEnabled: editing.fundraisingEnabled,
      goalAmount: editing.goalAmount ? Number(editing.goalAmount) : null,
      raisedAmount: editing.raisedAmount ? Number(editing.raisedAmount) : null,
      allowDonationOnly: editing.allowDonationOnly,
      feeCoverageEnabled: editing.feeCoverageEnabled,
      feePercent: editing.feePercent ? Number(editing.feePercent) : 1.85,
      order: Number(editing.order) || 0,
      featured: editing.featured,
      published: editing.published,
      style: editing.style,
    };
    try {
      if (editId) {
        await adminFetch(`/admin/Activity/${editId}`, { method: 'PUT', body: JSON.stringify(payload) });
        setNotice(`Event "${payload.titleEn}" updated.`);
      } else {
        await adminFetch('/admin/Activity', { method: 'POST', body: JSON.stringify(payload) });
        setNotice(`Event "${payload.titleEn}" created.`);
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

  const remove = async (row: ActivityRow) => {
    if (!window.confirm(`Delete event "${row.titleEn}"?`)) return;
    setBusyId(row.id);
    try {
      await adminFetch(`/admin/Activity/${row.id}`, { method: 'DELETE' });
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const copyUrl = (slug: string) => {
    const url = `${window.location.origin}${BASE_PATH}/activities/${slug}`;
    navigator.clipboard.writeText(url).catch(() => {});
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(null), 1800);
  };

  const onImageFile = (file: File | undefined) => {
    if (!file || !editing) return;
    if (file.size > 3_000_000) {
      setError('Image must be under ~2.2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setEditing({ ...editing, image: String(reader.result) });
    reader.readAsDataURL(file);
  };

  const set = <K extends keyof ActivityForm>(key: K, value: ActivityForm[K]) =>
    setEditing((e) => (e ? { ...e, [key]: value } : e));

  const setStyleKey = (k: keyof CmsTextStyle, v: string) => {
    if (!editing) return;
    const next = { ...editing.style };
    if (!v) delete next[k];
    else next[k] = v;
    set('style', next);
  };

  const addTier = () => {
    if (!editing) return;
    const id = `tier_${Date.now().toString(36)}`;
    set('ticketTiers', [
      ...editing.ticketTiers,
      { id, nameEn: 'General Admission', nameBn: 'সাধারণ', price: 0, capacity: null, descriptionEn: '' },
    ]);
  };

  const updateTier = (idx: number, patch: Partial<EventTicketTier>) => {
    if (!editing) return;
    const next = [...editing.ticketTiers];
    next[idx] = { ...next[idx], ...patch };
    set('ticketTiers', next);
  };

  const removeTier = (idx: number) => {
    if (!editing) return;
    set('ticketTiers', editing.ticketTiers.filter((_, i) => i !== idx));
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Charitable Events &amp; Programmes CMS</h1>
          <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
            Create full event pages with schedules, venues, ticket tiers, fundraising thermometers &amp; custom registration forms at{' '}
            <a href={`${BASE_PATH}/activities`} target="_blank" rel="noreferrer" className="font-semibold text-[var(--color-royal)] underline">
              {BASE_PATH}/activities
            </a>
            .
          </p>
        </div>
        <button
          onClick={() => startEdit()}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--color-primary-dark)]"
        >
          <Plus size={16} /> New charitable event
        </button>
      </div>

      <div className="relative mt-6 max-w-sm">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-ink-muted)]" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search events, slugs, venues…"
          className="w-full rounded-xl border border-black/10 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
        />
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
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">Schedule &amp; Venue</th>
                  <th className="px-4 py-3">Features</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((a) => (
                  <tr key={a.id} className="border-b border-black/5 last:border-0 hover:bg-[var(--color-mist)]/60">
                    <td className="px-4 py-3">
                      <p className="font-semibold">{a.titleEn}</p>
                      <p className="font-mono text-xs text-[var(--color-ink-muted)]">/activities/{a.slug}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--color-ink-soft)]">
                      {a.startDate ? (
                        <p className="inline-flex items-center gap-1 font-medium text-[var(--color-ink)]">
                          <Calendar size={12} /> {new Date(a.startDate).toLocaleDateString()}
                        </p>
                      ) : (
                        <span className="text-[var(--color-ink-muted)]">Ongoing / Date TBA</span>
                      )}
                      {a.venueName ? (
                        <p className="mt-0.5 flex items-center gap-1 text-[var(--color-ink-muted)]">
                          <MapPin size={11} /> {a.venueName}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {a.registrationEnabled ? (
                          <span className="rounded bg-[var(--color-primary-light)] px-2 py-0.5 text-[11px] font-bold text-[var(--color-primary-dark)]">
                            Registration {Array.isArray(a.ticketTiers) && a.ticketTiers.length > 0 ? `(${a.ticketTiers.length} tiers)` : ''}
                          </span>
                        ) : null}
                        {a.fundraisingEnabled ? (
                          <span className="rounded bg-[var(--color-gold-lighter)] px-2 py-0.5 text-[11px] font-bold text-[var(--color-gold-deep)]">
                            Goal ৳{Number(a.goalAmount || 0).toLocaleString()}
                          </span>
                        ) : null}
                        {!a.registrationEnabled && !a.fundraisingEnabled ? (
                          <span className="text-xs text-[var(--color-ink-muted)]">{a.tagEn || 'Story / Info'}</span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          'rounded-full px-2.5 py-0.5 text-xs font-bold',
                          a.published
                            ? 'bg-[var(--color-primary-light)] text-[var(--color-primary-dark)]'
                            : 'bg-[var(--color-mist)] text-[var(--color-ink-muted)]',
                        )}
                      >
                        {a.published ? (a.featured ? 'Featured' : 'Published') : 'Draft'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => setQrTarget(a)}
                          className="rounded-lg bg-[var(--color-mist)] p-2 text-[var(--color-ink-soft)] hover:text-[var(--color-royal)]"
                          title="QR Code & Share"
                        >
                          <QrCode size={15} />
                        </button>
                        <button
                          onClick={() => copyUrl(a.slug)}
                          className="rounded-lg bg-[var(--color-mist)] p-2 text-[var(--color-ink-soft)] hover:text-[var(--color-primary)]"
                          title="Copy live URL"
                        >
                          {copiedSlug === a.slug ? <Check size={15} className="text-[var(--color-primary)]" /> : <Copy size={15} />}
                        </button>
                        {a.published ? (
                          <a
                            href={`${BASE_PATH}/activities/${a.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-lg bg-[var(--color-mist)] p-2 text-[var(--color-ink-soft)] hover:text-[var(--color-royal)]"
                            title="View live"
                          >
                            <ExternalLink size={15} />
                          </a>
                        ) : null}
                        <button
                          onClick={() => duplicate(a)}
                          disabled={busyId === a.id}
                          className="rounded-lg bg-[var(--color-mist)] p-2 text-[var(--color-ink-soft)] hover:text-[var(--color-primary)]"
                          title="Duplicate / Reuse"
                        >
                          <Files size={15} />
                        </button>
                        <button
                          onClick={() => startEdit(a)}
                          className="rounded-lg bg-[var(--color-mist)] p-2 text-[var(--color-ink-soft)] hover:text-[var(--color-royal)]"
                          title="Edit"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => remove(a)}
                          disabled={busyId === a.id}
                          className="rounded-lg bg-[var(--color-crimson-light)] p-2 text-[var(--color-crimson)] hover:bg-[var(--color-crimson)] hover:text-white"
                          title="Delete"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-sm text-[var(--color-ink-muted)]">
                      No events found.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
          <div className="border-t border-black/5 px-4 py-3 text-xs text-[var(--color-ink-muted)]">{list.total} total</div>
        </div>
      )}

      {/* QR Code & Share Modal */}
      {qrTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">Share &amp; Event QR Code</h3>
              <button onClick={() => setQrTarget(null)} className="rounded-lg bg-[var(--color-mist)] p-2">
                <X size={16} />
              </button>
            </div>
            <p className="mt-1 text-sm text-[var(--color-ink-soft)]">{qrTarget.titleEn}</p>
            <div className="mt-5 flex flex-col items-center">
              <QrCodeBox
                value={`${typeof window !== 'undefined' ? window.location.origin : ''}${BASE_PATH}/activities/${qrTarget.slug}`}
                size={192}
              />
              <p className="mt-3 break-all rounded-lg bg-[var(--color-mist)] px-3 py-2 font-mono text-xs text-[var(--color-ink-soft)]">
                {`${typeof window !== 'undefined' ? window.location.origin : ''}${BASE_PATH}/activities/${qrTarget.slug}`}
              </p>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => copyUrl(qrTarget.slug)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-4 py-2 text-xs font-bold text-white"
              >
                <Copy size={14} /> Copy URL
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* 4-Step Event Creation Wizard */}
      {editing ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-sm">
          <div className="my-6 w-full max-w-5xl rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">{editId ? 'Edit Charitable Event' : 'Create Charitable Event'}</h2>
                <p className="text-xs text-[var(--color-ink-muted)]">
                  Step through Identity, Schedule &amp; Venue, Ticketing &amp; Fundraising, and Custom Registration Form
                </p>
              </div>
              <button onClick={() => setEditing(null)} className="rounded-lg bg-[var(--color-mist)] p-2 text-[var(--color-ink-soft)]">
                <X size={16} />
              </button>
            </div>

            {/* Wizard Tabs */}
            <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-[var(--color-mist)] p-1.5 sm:grid-cols-4">
              {WIZARD_STEPS.map((ws) => (
                <button
                  key={ws.key}
                  type="button"
                  onClick={() => setStep(ws.key)}
                  className={cn(
                    'rounded-lg px-3 py-2 text-xs font-bold transition',
                    step === ws.key
                      ? 'bg-[var(--color-primary)] text-white shadow-sm'
                      : 'text-[var(--color-ink-soft)] hover:bg-white/70',
                  )}
                >
                  {ws.title}
                </button>
              ))}
            </div>

            <div className="mt-5 max-h-[65vh] space-y-4 overflow-y-auto pr-1">
              {step === 1 ? (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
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
                    <Field
                      label="URL Slug"
                      value={editing.slug}
                      onChange={(v) => set('slug', sanitizeSlugTyping(v))}
                      placeholder="e.g. winter-relief-2026"
                    />
                    <Field label="Sort Order" value={String(editing.order)} onChange={(v) => set('order', Number(v) || 0)} />
                    <Field label="Category / Tag (EN)" value={editing.tagEn} onChange={(v) => set('tagEn', v)} placeholder="e.g. Relief, Fundraiser, Camp" />
                    <Field label="Category / Tag (BN)" value={editing.tagBn} onChange={(v) => set('tagBn', v)} />
                  </div>

                  <div className="grid gap-4 rounded-xl border border-black/10 p-4 sm:grid-cols-2">
                    <div>
                      <Field
                        label="Banner Image URL or Upload"
                        value={editing.image}
                        onChange={(v) => set('image', v)}
                        placeholder="/images/activities/... or https://..."
                      />
                      <div className="mt-2 flex items-center gap-2">
                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[var(--color-mist)] px-3 py-1.5 text-xs font-semibold hover:bg-black/5">
                          <Upload size={14} /> Upload Image
                          <input type="file" accept="image/*" onChange={(e) => onImageFile(e.target.files?.[0])} className="hidden" />
                        </label>
                        {editing.image ? (
                          <button type="button" onClick={() => set('image', '')} className="text-xs font-semibold text-[var(--color-crimson)]">
                            Remove
                          </button>
                        ) : null}
                      </div>
                    </div>
                    <div className="flex flex-col justify-between gap-3">
                      {editing.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={assetUrl(editing.image)} alt="Preview" className="h-24 w-full rounded-lg border border-black/10 object-cover" />
                      ) : (
                        <div className="flex h-24 items-center justify-center rounded-lg bg-[var(--color-mist)] text-xs text-[var(--color-ink-muted)]">
                          No image attached
                        </div>
                      )}
                      <div className="flex items-center gap-5">
                        <label className="flex items-center gap-2 text-sm font-semibold">
                          <input
                            type="checkbox"
                            checked={editing.published}
                            onChange={(e) => set('published', e.target.checked)}
                            className="h-4 w-4 accent-[var(--color-primary)]"
                          />
                          Published
                        </label>
                        <label className="flex items-center gap-2 text-sm font-semibold">
                          <input
                            type="checkbox"
                            checked={editing.featured}
                            onChange={(e) => set('featured', e.target.checked)}
                            className="h-4 w-4 accent-[var(--color-gold-deep)]"
                          />
                          Featured on Home
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-sm font-semibold">
                      Short Impact Summary (EN)
                      <textarea
                        value={editing.excerptEn}
                        onChange={(e) => set('excerptEn', e.target.value)}
                        rows={3}
                        className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2 text-sm font-normal outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
                      />
                    </label>
                    <label className="block text-sm font-semibold">
                      Short Impact Summary (BN)
                      <textarea
                        value={editing.excerptBn}
                        onChange={(e) => set('excerptBn', e.target.value)}
                        rows={3}
                        className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2 text-sm font-normal outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
                      />
                    </label>
                    <label className="block text-sm font-semibold">
                      Mission &amp; Storytelling Narrative (EN)
                      <textarea
                        value={editing.contentEn}
                        onChange={(e) => set('contentEn', e.target.value)}
                        rows={4}
                        className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2 text-sm font-normal outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
                      />
                    </label>
                    <label className="block text-sm font-semibold">
                      Mission &amp; Storytelling Narrative (BN)
                      <textarea
                        value={editing.contentBn}
                        onChange={(e) => set('contentBn', e.target.value)}
                        rows={4}
                        className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2 text-sm font-normal outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
                      />
                    </label>
                  </div>

                  {/* Typography & Colors */}
                  <div className="space-y-3 rounded-xl border border-black/10 bg-[var(--color-mist)]/60 p-4">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 text-sm font-bold">
                        <Palette size={15} className="text-[var(--color-primary)]" /> Typography &amp; Colors
                      </span>
                      <button
                        type="button"
                        onClick={() => set('style', {})}
                        className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-[var(--color-ink-soft)]"
                      >
                        <RotateCcw size={12} /> Reset Style
                      </button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="text-xs font-semibold">
                        <span>Font Family</span>
                        <StyledSelect
                          value={editing.style.fontFamily || ''}
                          onChange={(e) => setStyleKey('fontFamily', e.target.value)}
                          className="mt-1 w-full rounded-lg border border-black/10 bg-white px-2.5 py-2 text-xs font-normal"
                        >
                          {FONT_OPTIONS.map((o) => (
                            <option key={o.label} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </StyledSelect>
                      </div>
                      <div className="text-xs font-semibold">
                        <span>Title Size</span>
                        <StyledSelect
                          value={editing.style.titleSize || ''}
                          onChange={(e) => setStyleKey('titleSize', e.target.value)}
                          className="mt-1 w-full rounded-lg border border-black/10 bg-white px-2.5 py-2 text-xs font-normal"
                        >
                          {TITLE_SIZE_OPTIONS.map((s) => (
                            <option key={s || 'default'} value={s}>
                              {s || 'Default'}
                            </option>
                          ))}
                        </StyledSelect>
                      </div>
                      <div className="text-xs font-semibold">
                        <span>Body Size</span>
                        <StyledSelect
                          value={editing.style.bodySize || ''}
                          onChange={(e) => setStyleKey('bodySize', e.target.value)}
                          className="mt-1 w-full rounded-lg border border-black/10 bg-white px-2.5 py-2 text-xs font-normal"
                        >
                          {BODY_SIZE_OPTIONS.map((s) => (
                            <option key={s || 'default'} value={s}>
                              {s || 'Default'}
                            </option>
                          ))}
                        </StyledSelect>
                      </div>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-4">
                      <EventColor label="Title Color" value={editing.style.titleColor || ''} fallback="#1c252e" onChange={(v) => setStyleKey('titleColor', v)} />
                      <EventColor label="Body Color" value={editing.style.bodyColor || ''} fallback="#637381" onChange={(v) => setStyleKey('bodyColor', v)} />
                      <EventColor label="Accent / Button" value={editing.style.accentColor || ''} fallback="#e07b24" onChange={(v) => setStyleKey('accentColor', v)} />
                      <EventColor label="Card / Page BG" value={editing.style.bgColor || ''} fallback="#ffffff" onChange={(v) => setStyleKey('bgColor', v)} />
                    </div>
                  </div>
                </>
              ) : null}

              {step === 2 ? (
                <div className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-3">
                    <label className="block text-sm font-semibold">
                      Start Date &amp; Time
                      <input
                        type="datetime-local"
                        value={editing.startDate}
                        onChange={(e) => set('startDate', e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm font-normal"
                      />
                    </label>
                    <label className="block text-sm font-semibold">
                      End Date &amp; Time
                      <input
                        type="datetime-local"
                        value={editing.endDate}
                        onChange={(e) => set('endDate', e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm font-normal"
                      />
                    </label>
                    <label className="block text-sm font-semibold">
                      Timezone
                      <StyledSelect
                        value={editing.timezone}
                        onChange={(e) => set('timezone', e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm font-normal"
                      >
                        <option value="Asia/Dhaka">Asia/Dhaka (BST, UTC+6)</option>
                        <option value="UTC">UTC</option>
                        <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                        <option value="Europe/London">Europe/London</option>
                        <option value="America/New_York">America/New_York</option>
                      </StyledSelect>
                    </label>
                  </div>

                  <div className="rounded-xl border border-black/10 p-4">
                    <p className="text-sm font-bold">Event Format &amp; Location</p>
                    <div className="mt-2.5 flex flex-wrap gap-3">
                      {(['PHYSICAL', 'VIRTUAL', 'HYBRID'] as const).map((lt) => (
                        <label
                          key={lt}
                          className={cn(
                            'cursor-pointer rounded-xl border px-4 py-2 text-xs font-bold transition',
                            editing.locationType === lt
                              ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)] text-[var(--color-primary-dark)]'
                              : 'border-black/10 bg-white text-[var(--color-ink-soft)]',
                          )}
                        >
                          <input
                            type="radio"
                            name="locationType"
                            value={lt}
                            checked={editing.locationType === lt}
                            onChange={() => set('locationType', lt)}
                            className="hidden"
                          />
                          {lt === 'PHYSICAL' ? 'In-Person Venue' : lt === 'VIRTUAL' ? 'Online / Virtual' : 'Hybrid (In-Person + Online)'}
                        </label>
                      ))}
                    </div>

                    {editing.locationType !== 'VIRTUAL' ? (
                      <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        <Field
                          label="Venue Name"
                          value={editing.venueName}
                          onChange={(v) => set('venueName', v)}
                          placeholder="e.g. VBT Community Center, Sylhet"
                        />
                        <Field
                          label="Google Maps Link (optional)"
                          value={editing.mapUrl}
                          onChange={(v) => set('mapUrl', v)}
                          placeholder="https://maps.google.com/?q=..."
                        />
                        <div className="sm:col-span-2">
                          <Field
                            label="Street / Full Venue Address"
                            value={editing.venueAddress}
                            onChange={(v) => set('venueAddress', v)}
                            placeholder="House, Road, Area, City"
                          />
                        </div>
                      </div>
                    ) : null}

                    {editing.locationType !== 'PHYSICAL' ? (
                      <div className="mt-4">
                        <Field
                          label="Virtual Meeting / Live Stream URL"
                          value={editing.virtualLink}
                          onChange={(v) => set('virtualLink', v)}
                          placeholder="https://meet.google.com/... or Zoom/YouTube Live link"
                        />
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {step === 3 ? (
                <div className="space-y-5">
                  {/* Registration & Capacity Controls */}
                  <div className="rounded-xl border border-black/10 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-sm font-bold">
                        <Ticket size={16} className="text-[var(--color-primary)]" /> Registration, Tiers &amp; Capacity
                      </span>
                      <label className="flex items-center gap-2 text-sm font-semibold">
                        <input
                          type="checkbox"
                          checked={editing.registrationEnabled}
                          onChange={(e) => set('registrationEnabled', e.target.checked)}
                          className="h-4 w-4 accent-[var(--color-primary)]"
                        />
                        Enable Attendee Registration on Event Page
                      </label>
                    </div>

                    {editing.registrationEnabled ? (
                      <div className="mt-4 space-y-4">
                        <div className="grid gap-4 sm:grid-cols-3">
                          <label className="block text-sm font-semibold">
                            Registration Deadline
                            <input
                              type="datetime-local"
                              value={editing.registrationDeadline}
                              onChange={(e) => set('registrationDeadline', e.target.value)}
                              className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2 text-sm font-normal"
                            />
                          </label>
                          <Field
                            label="Total Event Capacity (blank = unlimited)"
                            value={editing.capacity}
                            onChange={(v) => set('capacity', v.replace(/\D/g, ''))}
                            placeholder="e.g. 150"
                          />
                          <Field
                            label="bKash / Nagad Number (for paid tiers)"
                            value={editing.bkashNumber}
                            onChange={(v) => set('bkashNumber', v)}
                            placeholder="Default: 01970534363"
                          />
                        </div>

                        <label className="inline-flex items-center gap-2 text-xs font-semibold">
                          <input
                            type="checkbox"
                            checked={editing.waitlistEnabled}
                            onChange={(e) => set('waitlistEnabled', e.target.checked)}
                            className="h-4 w-4 accent-[var(--color-gold-deep)]"
                          />
                          Enable Automatic Priority Waitlist when total capacity or tier limit is reached
                        </label>

                        {/* Ticket Tiers */}
                        <div className="rounded-xl border border-black/10 bg-[var(--color-mist)]/50 p-4">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
                                Ticket &amp; Registration Tiers
                              </p>
                              <p className="text-[11px] text-[var(--color-ink-muted)]">
                                Set price = 0 for Free RSVP tiers, or add General, VIP, Couple, or Sponsor tiers.
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={addTier}
                              className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[var(--color-primary-dark)] ring-1 ring-black/10"
                            >
                              <Plus size={13} /> Add Tier
                            </button>
                          </div>

                          <div className="mt-3 space-y-2.5">
                            {editing.ticketTiers.map((tier, idx) => (
                              <div key={tier.id} className="grid gap-2.5 rounded-xl bg-white p-3 ring-1 ring-black/5 sm:grid-cols-[1.3fr_1fr_0.7fr_0.7fr_auto]">
                                <input
                                  value={tier.nameEn}
                                  onChange={(e) => updateTier(idx, { nameEn: e.target.value })}
                                  placeholder="Tier name (EN)"
                                  className="rounded-lg border border-black/10 px-2.5 py-1.5 text-xs"
                                />
                                <input
                                  value={tier.nameBn || ''}
                                  onChange={(e) => updateTier(idx, { nameBn: e.target.value })}
                                  placeholder="নাম (BN)"
                                  className="rounded-lg border border-black/10 px-2.5 py-1.5 text-xs"
                                />
                                <input
                                  type="number"
                                  min={0}
                                  value={String(tier.price ?? 0)}
                                  onChange={(e) => updateTier(idx, { price: Math.max(0, Number(e.target.value) || 0) })}
                                  placeholder="Price ৳"
                                  className="rounded-lg border border-black/10 px-2.5 py-1.5 text-xs"
                                />
                                <input
                                  type="number"
                                  min={1}
                                  value={tier.capacity != null ? String(tier.capacity) : ''}
                                  onChange={(e) =>
                                    updateTier(idx, {
                                      capacity: e.target.value ? Math.max(1, Number(e.target.value)) : null,
                                    })
                                  }
                                  placeholder="Seats cap"
                                  className="rounded-lg border border-black/10 px-2.5 py-1.5 text-xs"
                                />
                                <button
                                  type="button"
                                  onClick={() => removeTier(idx)}
                                  className="rounded-lg bg-[var(--color-crimson-light)] px-2.5 py-1.5 text-[var(--color-crimson)]"
                                  title="Remove tier"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            ))}
                            {editing.ticketTiers.length === 0 ? (
                              <p className="text-xs text-[var(--color-ink-muted)]">
                                No tiers defined — attendees can register free of charge.
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    ) : null}
                  </div>

                  {/* Fundraising Goal & Donation Mechanics */}
                  <div className="rounded-xl border border-black/10 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-sm font-bold">
                        <HeartHandshake size={16} className="text-[var(--color-gold-deep)]" /> Fundraising Thermometer &amp; Direct Donations
                      </span>
                      <label className="flex items-center gap-2 text-sm font-semibold">
                        <input
                          type="checkbox"
                          checked={editing.fundraisingEnabled}
                          onChange={(e) => set('fundraisingEnabled', e.target.checked)}
                          className="h-4 w-4 accent-[var(--color-gold-deep)]"
                        />
                        Show Fundraising Goal Progress Bar
                      </label>
                    </div>

                    <div className="mt-4 grid gap-4 sm:grid-cols-3">
                      <Field
                        label="Fundraising Goal Amount (BDT)"
                        value={editing.goalAmount}
                        onChange={(v) => set('goalAmount', v.replace(/[^\d.]/g, ''))}
                        placeholder="e.g. 250000"
                      />
                      <Field
                        label="Seed / Offline Raised Amount (BDT)"
                        value={editing.raisedAmount}
                        onChange={(v) => set('raisedAmount', v.replace(/[^\d.]/g, ''))}
                        placeholder="0 (confirmed online gifts add automatically)"
                      />
                      <Field
                        label="Gateway Fee Coverage (%)"
                        value={editing.feePercent}
                        onChange={(v) => set('feePercent', v.replace(/[^\d.]/g, ''))}
                        placeholder="1.85"
                      />
                    </div>

                    <div className="mt-3 flex flex-wrap gap-5">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold">
                        <input
                          type="checkbox"
                          checked={editing.allowDonationOnly}
                          onChange={(e) => set('allowDonationOnly', e.target.checked)}
                          className="h-4 w-4 accent-[var(--color-primary)]"
                        />
                        Allow Direct Event Donations (without buying a ticket)
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-semibold">
                        <input
                          type="checkbox"
                          checked={editing.feeCoverageEnabled}
                          onChange={(e) => set('feeCoverageEnabled', e.target.checked)}
                          className="h-4 w-4 accent-[var(--color-primary)]"
                        />
                        Offer &ldquo;Cover {editing.feePercent || '1.85'}% Gateway Fee&rdquo; toggle at checkout
                      </label>
                    </div>
                  </div>
                </div>
              ) : null}

              {step === 4 ? (
                <EventFormBuilder
                  schema={editing.formSchema}
                  tiers={editing.ticketTiers}
                  onChange={(formSchema) => set('formSchema', formSchema)}
                />
              ) : null}
            </div>

            {error ? <p className="mt-3 text-sm text-[var(--color-crimson)]">{error}</p> : null}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-black/5 pt-4">
              <div className="flex gap-2">
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}
                    className="rounded-xl border border-black/10 px-4 py-2 text-sm font-semibold text-[var(--color-ink-soft)]"
                  >
                    Back
                  </button>
                ) : null}
                {step < 4 ? (
                  <button
                    type="button"
                    onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3 | 4)}
                    className="rounded-xl bg-[var(--color-royal-light)] px-4 py-2 text-sm font-bold text-[var(--color-royal)]"
                  >
                    Next Step →
                  </button>
                ) : null}
              </div>
              <div className="flex gap-2">
                <button onClick={() => setEditing(null)} className="rounded-xl border border-black/10 px-5 py-2.5 text-sm font-semibold text-[var(--color-ink-soft)]">
                  Cancel
                </button>
                <button
                  onClick={save}
                  disabled={saving || !editing.titleEn}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--color-primary-dark)] disabled:opacity-60"
                >
                  {saving ? <Loader2 size={15} className="animate-spin" /> : null} Save Event
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function EventColor({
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
    <div className="text-xs font-semibold">
      <div className="flex items-center justify-between">
        <span className="whitespace-nowrap">{label}</span>
        {value ? (
          <button type="button" onClick={() => onChange('')} className="text-[10px] text-[var(--color-ink-muted)] hover:text-[var(--color-crimson)]">
            Reset
          </button>
        ) : null}
      </div>
      <div className="mt-1 flex items-center gap-1.5">
        <input
          type="color"
          value={pickerVal}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 w-9 shrink-0 cursor-pointer rounded border border-black/10 bg-white p-0.5"
        />
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Default"
          className="min-w-0 flex-1 rounded-lg border border-black/10 bg-white px-2 py-1.5 font-mono text-xs font-normal"
        />
      </div>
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
