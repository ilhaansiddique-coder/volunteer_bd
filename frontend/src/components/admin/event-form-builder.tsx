'use client';
import { StyledSelect } from '@/components/ui/styled-select';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  Eye,
  HeartHandshake,
  Lock,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { adminFetch } from '@/lib/admin-api';
import { cn } from '@/lib/utils';
import type {
  EventFieldType,
  EventFormField,
  EventFormSchema,
  EventFormTemplate,
  EventTicketTier,
} from '@/types';

const FIELD_TYPES: Array<{ type: EventFieldType; label: string }> = [
  { type: 'text', label: 'Short Text' },
  { type: 'textarea', label: 'Long Paragraph' },
  { type: 'select', label: 'Dropdown Select' },
  { type: 'checkbox', label: 'Single Checkbox' },
  { type: 'checkboxes', label: 'Multi Checkboxes' },
  { type: 'date', label: 'Date Picker' },
  { type: 'waiver', label: 'Liability Waiver' },
];

const BUILTIN_PRESETS: Array<{ label: string; schema: EventFormSchema }> = [
  {
    label: '5K Charity Run / Trek',
    schema: {
      requirePhoto: true,
      requireBloodGroup: true,
      requireEmergency: true,
      requireAddress: true,
      requireOrganization: true,
      tributeEnabled: true,
      newsletterEnabled: true,
      newsletterLabelEn: 'Keep me updated on upcoming Volunteer Bangladesh Trust drives',
      declarationEn: 'I confirm I am medically fit to participate and agree to follow organizer safety instructions.',
      fields: [
        {
          id: 'q_tshirt',
          type: 'select',
          labelEn: 'T-Shirt Size',
          labelBn: 'টি-শার্ট সাইজ',
          required: true,
          options: ['S', 'M', 'L', 'XL', 'XXL'],
        },
        {
          id: 'q_guest',
          type: 'select',
          labelEn: 'Are you bringing a guest?',
          options: ['No', 'Yes'],
        },
        {
          id: 'q_guest_name',
          type: 'text',
          labelEn: 'Guest Full Name',
          placeholder: 'Full name of companion',
          required: true,
          condition: { fieldId: 'q_guest', operator: 'equals', value: 'Yes' },
        },
      ],
    },
  },
  {
    label: 'Charity Dinner / Gala',
    schema: {
      requirePhoto: false,
      requireBloodGroup: false,
      requireEmergency: true,
      requireAddress: false,
      requireOrganization: true,
      tributeEnabled: true,
      newsletterEnabled: true,
      fields: [
        {
          id: 'q_meal',
          type: 'select',
          labelEn: 'Meal Preference',
          required: true,
          options: ['Standard', 'Vegetarian', 'Special Dietary Need'],
        },
        {
          id: 'q_allergies',
          type: 'textarea',
          labelEn: 'Dietary Restrictions / Allergies',
          placeholder: 'Please specify any allergies',
          condition: { fieldId: 'q_meal', operator: 'equals', value: 'Special Dietary Need' },
        },
      ],
    },
  },
  {
    label: 'Field Relief Volunteer',
    schema: {
      requirePhoto: true,
      requireBloodGroup: true,
      requireEmergency: true,
      requireAddress: true,
      requireOrganization: true,
      tributeEnabled: false,
      newsletterEnabled: true,
      fields: [
        {
          id: 'q_skills',
          type: 'checkboxes',
          labelEn: 'Areas you can assist with',
          options: ['Logistics & Packing', 'Medical Support', 'Media & Photography', 'Distribution'],
        },
        {
          id: 'q_waiver_relief',
          type: 'waiver',
          labelEn: 'I agree to Volunteer Bangladesh Trust field code of conduct and safety policy.',
          required: true,
        },
      ],
    },
  },
];

function makeField(type: EventFieldType): EventFormField {
  const id = `q_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
  if (type === 'select' || type === 'checkboxes') {
    return { id, type, labelEn: 'Choose an option', options: ['Option 1', 'Option 2'], required: false };
  }
  if (type === 'waiver') {
    return {
      id,
      type,
      labelEn: 'I agree to the event terms and liability waiver.',
      required: true,
    };
  }
  return { id, type, labelEn: 'Custom Question', required: false };
}

export function EventFormBuilder({
  schema,
  tiers,
  onChange,
}: {
  schema: EventFormSchema;
  tiers: EventTicketTier[];
  onChange: (next: EventFormSchema) => void;
}) {
  const [templates, setTemplates] = useState<EventFormTemplate[]>([]);
  const [tplName, setTplName] = useState('');
  const [tplBusy, setTplBusy] = useState(false);
  const [tplMsg, setTplMsg] = useState('');
  const [previewMode, setPreviewMode] = useState(false);
  const [previewAnswers, setPreviewAnswers] = useState<Record<string, unknown>>({});

  const loadTemplates = useCallback(() => {
    adminFetch<{ items: EventFormTemplate[] }>('/admin/EventFormTemplate?pageSize=50')
      .then((res) => setTemplates(res.items || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  const fields = schema.fields || [];

  const updateSchema = (patch: Partial<EventFormSchema>) => onChange({ ...schema, ...patch });

  const addField = (type: EventFieldType) => {
    updateSchema({ fields: [...fields, makeField(type)] });
  };

  const updateField = (idx: number, patch: Partial<EventFormField>) => {
    const next = [...fields];
    next[idx] = { ...next[idx], ...patch };
    updateSchema({ fields: next });
  };

  const moveField = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= fields.length) return;
    const next = [...fields];
    [next[idx], next[target]] = [next[target], next[idx]];
    updateSchema({ fields: next });
  };

  const removeField = (idx: number) => {
    updateSchema({ fields: fields.filter((_, i) => i !== idx) });
  };

  const saveAsTemplate = async () => {
    const name = tplName.trim();
    if (!name) return;
    setTplBusy(true);
    setTplMsg('');
    try {
      await adminFetch('/admin/EventFormTemplate', {
        method: 'POST',
        body: JSON.stringify({ name, schema }),
      });
      setTplName('');
      setTplMsg(`Saved template "${name}".`);
      loadTemplates();
    } catch (e) {
      setTplMsg((e as Error).message);
    } finally {
      setTplBusy(false);
    }
  };

  const deleteTemplate = async (id: string) => {
    try {
      await adminFetch(`/admin/EventFormTemplate/${id}`, { method: 'DELETE' });
      loadTemplates();
    } catch {
      /* ignore */
    }
  };

  const isFieldVisibleInPreview = (field: EventFormField): boolean => {
    if (!field.condition?.fieldId) return true;
    const current = String(previewAnswers[field.condition.fieldId] ?? '');
    return field.condition.operator === 'not_equals'
      ? current !== field.condition.value
      : current === field.condition.value;
  };

  return (
    <div className="space-y-5">
      {/* Top Bar: Presets, Reusable DB Templates & Preview Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-black/10 bg-[var(--color-mist)]/70 p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--color-ink)]">
            <Sparkles size={14} className="text-[var(--color-primary)]" /> Presets:
          </span>
          {BUILTIN_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => onChange({ ...p.schema, fields: p.schema.fields.map((f) => ({ ...f })) })}
              className="rounded-lg border border-black/10 bg-white px-2.5 py-1 text-xs font-semibold text-[var(--color-ink-soft)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary-dark)]"
            >
              {p.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setPreviewMode((v) => !v)}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition',
            previewMode
              ? 'bg-[var(--color-primary)] text-white'
              : 'border border-black/10 bg-white text-[var(--color-ink-soft)]',
          )}
        >
          <Eye size={14} /> {previewMode ? 'Back to Builder' : 'Interactive Preview'}
        </button>
      </div>

      {/* Saved Reusable Templates */}
      <div className="rounded-xl border border-black/10 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
              Saved Reusable Form Templates
            </p>
            {tplMsg ? <p className="mt-0.5 text-xs font-semibold text-[var(--color-primary-dark)]">{tplMsg}</p> : null}
          </div>
          <div className="flex items-center gap-2">
            <input
              value={tplName}
              onChange={(e) => setTplName(e.target.value)}
              placeholder="New template name…"
              className="rounded-lg border border-black/10 px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
            />
            <button
              type="button"
              disabled={!tplName.trim() || tplBusy}
              onClick={saveAsTemplate}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-ink)] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              <BookmarkPlus size={13} /> Save Current
            </button>
          </div>
        </div>
        {templates.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {templates.map((tpl) => (
              <div
                key={tpl.id}
                className="inline-flex items-center gap-1.5 rounded-lg border border-black/10 bg-[var(--color-mist)]/60 px-2.5 py-1 text-xs"
              >
                <button
                  type="button"
                  onClick={() => onChange(tpl.schema)}
                  className="font-semibold text-[var(--color-royal)] hover:underline"
                  title="Apply this template"
                >
                  {tpl.name}
                </button>
                <button
                  type="button"
                  onClick={() => deleteTemplate(tpl.id)}
                  className="text-[var(--color-ink-muted)] hover:text-[var(--color-crimson)]"
                  title="Delete template"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-xs text-[var(--color-ink-muted)]">
            Save any custom form above to reuse it across future events.
          </p>
        )}
      </div>

      {previewMode ? (
        <div className="rounded-2xl border border-black/10 bg-[var(--color-mist)]/40 p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-[var(--color-primary-dark)]">
            Live Attendee Form Preview (Conditional Rules Active)
          </p>
          <div className="mt-4 space-y-3 rounded-xl bg-white p-5 shadow-[var(--shadow-card)]">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-black/10 bg-[var(--color-mist)]/50 px-3 py-2 text-xs text-[var(--color-ink-soft)]">
                Full Name * <span className="text-[10px]">(Locked)</span>
              </div>
              <div className="rounded-lg border border-black/10 bg-[var(--color-mist)]/50 px-3 py-2 text-xs text-[var(--color-ink-soft)]">
                Mobile * <span className="text-[10px]">(Locked)</span>
              </div>
              <div className="rounded-lg border border-black/10 bg-[var(--color-mist)]/50 px-3 py-2 text-xs text-[var(--color-ink-soft)]">
                Email <span className="text-[10px]">(Locked)</span>
              </div>
            </div>

            {fields.filter(isFieldVisibleInPreview).map((f) => (
              <div key={f.id} className="text-sm">
                <label className="block font-semibold text-[var(--color-ink)]">
                  {f.labelEn} {f.required ? <span className="text-[var(--color-crimson)]">*</span> : null}
                </label>
                {f.type === 'select' ? (
                  <StyledSelect
                    value={String(previewAnswers[f.id] ?? '')}
                    onChange={(e) => setPreviewAnswers((p) => ({ ...p, [f.id]: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2 text-xs"
                  >
                    <option value="">Select…</option>
                    {(f.options || []).map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </StyledSelect>
                ) : f.type === 'textarea' ? (
                  <textarea
                    rows={2}
                    placeholder={f.placeholder}
                    value={String(previewAnswers[f.id] ?? '')}
                    onChange={(e) => setPreviewAnswers((p) => ({ ...p, [f.id]: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2 text-xs"
                  />
                ) : f.type === 'checkbox' || f.type === 'waiver' ? (
                  <label className="mt-1 flex items-center gap-2 text-xs font-normal text-[var(--color-ink-soft)]">
                    <input
                      type="checkbox"
                      checked={Boolean(previewAnswers[f.id])}
                      onChange={(e) => setPreviewAnswers((p) => ({ ...p, [f.id]: e.target.checked }))}
                    />
                    I confirm / agree
                  </label>
                ) : f.type === 'checkboxes' ? (
                  <div className="mt-1 flex flex-wrap gap-3">
                    {(f.options || []).map((o) => {
                      const arr = Array.isArray(previewAnswers[f.id]) ? (previewAnswers[f.id] as string[]) : [];
                      const checked = arr.includes(o);
                      return (
                        <label key={o} className="inline-flex items-center gap-1.5 text-xs font-normal">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              const next = e.target.checked ? [...arr, o] : arr.filter((x) => x !== o);
                              setPreviewAnswers((p) => ({ ...p, [f.id]: next }));
                            }}
                          />
                          {o}
                        </label>
                      );
                    })}
                  </div>
                ) : (
                  <input
                    type={f.type === 'date' ? 'date' : 'text'}
                    placeholder={f.placeholder}
                    value={String(previewAnswers[f.id] ?? '')}
                    onChange={(e) => setPreviewAnswers((p) => ({ ...p, [f.id]: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2 text-xs"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* Pre-Locked & Core Profile Fields */}
          <div className="rounded-xl border border-black/10 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
                <Lock size={13} /> Pre-Locked System Fields &amp; Built-in Toggles
              </span>
              <span className="text-[11px] text-[var(--color-ink-muted)]">
                Full Name, Mobile &amp; Email are always included for Check-In passes
              </span>
            </div>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
              {[
                { key: 'requirePhoto', label: 'Attendee Photo Upload' },
                { key: 'requireBloodGroup', label: 'Blood Group' },
                { key: 'requireEmergency', label: 'Emergency Contact' },
                { key: 'requireAddress', label: 'Present Address' },
                { key: 'requireOrganization', label: 'Organization / Institution' },
                { key: 'tributeEnabled', label: 'In Honor / Memory Tribute' },
                { key: 'newsletterEnabled', label: 'Newsletter Opt-In Checkbox' },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex cursor-pointer items-center gap-2 rounded-lg border border-black/5 bg-[var(--color-mist)]/50 px-3 py-2 text-xs font-semibold"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(schema[item.key as keyof EventFormSchema])}
                    onChange={(e) => updateSchema({ [item.key]: e.target.checked })}
                    className="h-3.5 w-3.5 accent-[var(--color-primary)]"
                  />
                  {item.label}
                </label>
              ))}
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold">
                Consent / Liability Declaration (EN)
                <input
                  value={schema.declarationEn || ''}
                  onChange={(e) => updateSchema({ declarationEn: e.target.value })}
                  placeholder="Optional custom waiver/declaration…"
                  className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2 text-xs font-normal"
                />
              </label>
              <label className="block text-xs font-semibold">
                Consent / Liability Declaration (BN)
                <input
                  value={schema.declarationBn || ''}
                  onChange={(e) => updateSchema({ declarationBn: e.target.value })}
                  placeholder="ঐচ্ছিক ঘোষণা…"
                  className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2 text-xs font-normal"
                />
              </label>
            </div>
          </div>

          {/* Field Palette */}
          <div className="rounded-xl border border-dashed border-[var(--color-primary)]/40 bg-[var(--color-primary-light)]/20 p-4">
            <p className="text-xs font-bold text-[var(--color-primary-dark)]">
              Add Custom Registration Field ({fields.length} configured)
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {FIELD_TYPES.map((ft) => (
                <button
                  key={ft.type}
                  type="button"
                  onClick={() => addField(ft.type)}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[var(--color-ink)] shadow-sm ring-1 ring-black/10 hover:bg-[var(--color-primary)] hover:text-white"
                >
                  <Plus size={13} /> {ft.label}
                </button>
              ))}
            </div>
          </div>

          {/* Custom Field List */}
          <div className="space-y-3">
            {fields.map((field, idx) => {
              const otherFields = fields.filter((_, i) => i < idx);
              return (
                <div key={field.id} className="rounded-xl border border-black/10 bg-white p-4 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/5 pb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-[var(--color-royal-light)] px-2 py-0.5 text-[11px] font-bold uppercase text-[var(--color-royal)]">
                        {field.type}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--color-ink-muted)]">{field.id}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <label className="mr-2 flex items-center gap-1.5 text-xs font-semibold">
                        <input
                          type="checkbox"
                          checked={Boolean(field.required)}
                          onChange={(e) => updateField(idx, { required: e.target.checked })}
                          className="h-3.5 w-3.5 accent-[var(--color-crimson)]"
                        />
                        Required
                      </label>
                      <button
                        type="button"
                        onClick={() => moveField(idx, -1)}
                        disabled={idx === 0}
                        className="rounded bg-[var(--color-mist)] p-1 text-[var(--color-ink-soft)] disabled:opacity-40"
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveField(idx, 1)}
                        disabled={idx === fields.length - 1}
                        className="rounded bg-[var(--color-mist)] p-1 text-[var(--color-ink-soft)] disabled:opacity-40"
                      >
                        <ArrowDown size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeField(idx)}
                        className="rounded bg-[var(--color-crimson-light)] p-1 text-[var(--color-crimson)]"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <label className="block text-xs font-semibold">
                      Label (EN)
                      <input
                        value={field.labelEn}
                        onChange={(e) => updateField(idx, { labelEn: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-black/10 px-2.5 py-1.5 text-xs font-normal"
                      />
                    </label>
                    <label className="block text-xs font-semibold">
                      Label (BN)
                      <input
                        value={field.labelBn || ''}
                        onChange={(e) => updateField(idx, { labelBn: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-black/10 px-2.5 py-1.5 text-xs font-normal"
                      />
                    </label>
                    {field.type === 'select' || field.type === 'checkboxes' ? (
                      <label className="block text-xs font-semibold">
                        Options (comma separated)
                        <CommaOptionsInput
                          value={field.options || []}
                          onChange={(options) => updateField(idx, { options })}
                        />
                      </label>
                    ) : (
                      <label className="block text-xs font-semibold">
                        Placeholder
                        <input
                          value={field.placeholder || ''}
                          onChange={(e) => updateField(idx, { placeholder: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-black/10 px-2.5 py-1.5 text-xs font-normal"
                        />
                      </label>
                    )}
                  </div>

                  {/* Ticket Tier Mapping & Conditional Visibility */}
                  <div className="mt-3 grid gap-3 rounded-lg bg-[var(--color-mist)]/50 p-3 sm:grid-cols-2">
                    <div>
                      <p className="text-[11px] font-bold text-[var(--color-ink-soft)]">
                        Ticket Tier Visibility (none checked = all tiers)
                      </p>
                      {tiers.length > 0 ? (
                        <div className="mt-1.5 flex flex-wrap gap-2">
                          {tiers.map((t) => {
                            const selected = (field.tierIds || []).includes(t.id);
                            return (
                              <label key={t.id} className="inline-flex items-center gap-1 text-[11px]">
                                <input
                                  type="checkbox"
                                  checked={selected}
                                  onChange={(e) => {
                                    const cur = field.tierIds || [];
                                    const next = e.target.checked ? [...cur, t.id] : cur.filter((x) => x !== t.id);
                                    updateField(idx, { tierIds: next.length ? next : undefined });
                                  }}
                                />
                                {t.nameEn}
                              </label>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="mt-1 text-[11px] text-[var(--color-ink-muted)]">
                          No ticket tiers added in Step 3 yet.
                        </p>
                      )}
                    </div>

                    <div>
                      <p className="text-[11px] font-bold text-[var(--color-ink-soft)]">Conditional Logic (Show only when)</p>
                      {otherFields.length > 0 ? (
                        <div className="mt-1 flex items-center gap-1.5">
                          <StyledSelect
                            value={field.condition?.fieldId || ''}
                            onChange={(e) =>
                              updateField(idx, {
                                condition: e.target.value
                                  ? {
                                      fieldId: e.target.value,
                                      operator: field.condition?.operator || 'equals',
                                      value: field.condition?.value || '',
                                    }
                                  : undefined,
                              })
                            }
                            className="min-w-0 flex-1 rounded border border-black/10 bg-white px-2 py-1 text-[11px]"
                          >
                            <option value="">Always visible</option>
                            {otherFields.map((of) => (
                              <option key={of.id} value={of.id}>
                                {of.labelEn}
                              </option>
                            ))}
                          </StyledSelect>
                          {field.condition?.fieldId ? (
                            <>
                              <StyledSelect
                                value={field.condition.operator || 'equals'}
                                onChange={(e) =>
                                  updateField(idx, {
                                    condition: {
                                      ...field.condition!,
                                      operator: e.target.value as 'equals' | 'not_equals',
                                    },
                                  })
                                }
                                className="rounded border border-black/10 bg-white px-1.5 py-1 text-[11px]"
                              >
                                <option value="equals">=</option>
                                <option value="not_equals">!=</option>
                              </StyledSelect>
                              <input
                                value={field.condition.value}
                                onChange={(e) =>
                                  updateField(idx, {
                                    condition: { ...field.condition!, value: e.target.value },
                                  })
                                }
                                placeholder="Target value"
                                className="w-24 rounded border border-black/10 bg-white px-2 py-1 text-[11px]"
                              />
                            </>
                          ) : null}
                        </div>
                      ) : (
                        <p className="mt-1 text-[11px] text-[var(--color-ink-muted)]">
                          Add another field above this one to bind a rule.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            {fields.length === 0 ? (
              <div className="rounded-xl border border-black/5 bg-[var(--color-mist)]/40 p-6 text-center text-xs text-[var(--color-ink-muted)]">
                <HeartHandshake size={18} className="mx-auto mb-1 text-[var(--color-primary)]" />
                Only locked system fields &amp; checked toggles are active. Click a field type above to add custom questions.
              </div>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}

function CommaOptionsInput({
  value,
  onChange,
}: {
  value: string[];
  onChange: (next: string[]) => void;
}) {
  const [raw, setRaw] = useState(() => value.join(', '));
  const lastEmittedRef = useRef<string>(JSON.stringify(value));

  useEffect(() => {
    const incoming = JSON.stringify(value);
    if (incoming !== lastEmittedRef.current) {
      lastEmittedRef.current = incoming;
      setRaw(value.join(', '));
    }
  }, [value]);

  const parse = (text: string) =>
    text
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

  return (
    <input
      type="text"
      value={raw}
      onChange={(e) => {
        const text = e.target.value;
        setRaw(text);
        const parsed = parse(text);
        lastEmittedRef.current = JSON.stringify(parsed);
        onChange(parsed);
      }}
      onBlur={() => {
        const parsed = parse(raw);
        lastEmittedRef.current = JSON.stringify(parsed);
        setRaw(parsed.join(', '));
        onChange(parsed);
      }}
      placeholder="e.g. S, M, L, XL"
      className="mt-1 w-full rounded-lg border border-black/10 px-2.5 py-1.5 text-xs font-normal"
    />
  );
}
