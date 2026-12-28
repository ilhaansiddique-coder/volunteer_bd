'use client';
import { StyledSelect } from '@/components/ui/styled-select';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowUp, Eye, FilePlus2, Loader2, Plus, Save, Send, Trash2 } from 'lucide-react';
import { adminFetch } from '@/lib/admin-api';
import { clientApi } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { IconPicker } from '@/components/admin/icon-picker';
import { PageLayoutCanvas } from '@/components/page-layout-canvas';
import type {
  NavigationPage,
  AboutSection,
  PageBlock,
  PageColumn,
  PageFactKey,
  PageFormField,
  PageLayout,
  PageSiteFact,
  PageRow,
  PageSiteFacts,
  SiteBag,
} from '@/types';

const EMPTY_LAYOUT: PageLayout = { version: 1, rows: [] };
const columnSpans = [12, 6, 4, 3] as const;
const columnLayouts: Record<number, PageColumn['span'][][]> = {
  1: [[12]],
  2: [[6, 6], [8, 4], [4, 8], [9, 3], [3, 9]],
  3: [[4, 4, 4], [6, 3, 3], [3, 6, 3], [3, 3, 6]],
  4: [[3, 3, 3, 3]],
};
const blockTypes = [
  { type: 'heading', label: 'Heading' },
  { type: 'eyebrow', label: 'Small label' },
  { type: 'text', label: 'Text' },
  { type: 'feature-card', label: 'Feature card' },
  { type: 'site-facts', label: 'Organization facts' },
  { type: 'image', label: 'Image' },
  { type: 'button', label: 'Button / link' },
  { type: 'file', label: 'Attachment' },
  { type: 'video', label: 'Video' },
  { type: 'form', label: 'Form (admin submissions)' },
] as const;
const aboutFacts: Array<{ key: PageFactKey; labelEn: string; labelBn: string }> = [
  { key: 'founded', labelEn: 'Founded', labelBn: 'প্রতিষ্ঠিত' },
  { key: 'registration', labelEn: 'Registration', labelBn: 'নিবন্ধন নং' },
  { key: 'chairman', labelEn: 'Leadership', labelBn: 'সভাপতি / বোর্ড' },
];
const filePreviewTypes = [
  { value: 'application/pdf', label: 'PDF' },
  { value: 'application/msword', label: 'Word document (.doc)' },
  {
    value: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    label: 'Word document (.docx)',
  },
  {
    value: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    label: 'Spreadsheet (.xlsx)',
  },
  { value: 'image/avif', label: 'Image (AVIF)' },
  { value: 'image/gif', label: 'Image (GIF)' },
  { value: 'image/jpeg', label: 'Image (JPEG)' },
  { value: 'image/png', label: 'Image (PNG)' },
  { value: 'image/webp', label: 'Image (WebP)' },
  { value: 'video/mp4', label: 'Video (MP4)' },
  { value: 'video/ogg', label: 'Video (OGG)' },
  { value: 'video/webm', label: 'Video (WebM)' },
];

function createId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function emptyBlock(type: PageBlock['type']): PageBlock {
  const id = createId();
  switch (type) {
    case 'heading':
      return { id, type, textEn: 'Section heading', textBn: '', level: 2 };
    case 'eyebrow':
      return { id, type, textEn: '', textBn: '' };
    case 'text':
      return { id, type, bodyEn: '', bodyBn: '' };
    case 'feature-card':
      return { id, type, icon: 'heart', titleEn: '', titleBn: '', bodyEn: '', bodyBn: '' };
    case 'site-facts':
      return { id, type, facts: aboutFacts };
    case 'image':
      return { id, type, src: '', altEn: '', altBn: '', captionEn: '', captionBn: '' };
    case 'button':
      return { id, type, labelEn: 'Learn more', labelBn: 'আরও জানুন', href: '/contact' };
    case 'file':
      return {
        id,
        type,
        labelEn: 'Open attachment',
        labelBn: 'সংযুক্তি খুলুন',
        href: '',
        mimeType: 'application/pdf',
      };
    case 'video':
      return { id, type, titleEn: '', titleBn: '', src: '' };
    case 'form':
      return {
        id,
        type,
        headingEn: 'Contact us',
        headingBn: 'যোগাযোগ করুন',
        bodyEn: '',
        bodyBn: '',
        submitLabelEn: 'Submit',
        submitLabelBn: 'জমা দিন',
        actionId: 'submission.store',
        fields: [
          {
            key: 'name',
            labelEn: 'Your name',
            labelBn: 'আপনার নাম',
            type: 'text',
            required: true,
            maxLength: 200,
          },
        ],
      };
  }
}

function legacyLayout(page: NavigationPage, about?: AboutSection | null): PageLayout {
  if (page.slug === 'about-us') {
    const introBlocks: PageBlock[] = [];
    if (about?.taglineEn || about?.taglineBn) {
      introBlocks.push({
        id: 'about-tagline',
        type: 'eyebrow',
        textEn: about.taglineEn ?? '',
        textBn: about.taglineBn ?? '',
      });
    }
    introBlocks.push({
      id: 'about-title',
      type: 'heading',
      textEn: about?.titleEn || page.titleEn,
      textBn: about?.titleBn || page.titleBn || page.titleEn,
      level: 2,
    });
    if (about?.contentEn || about?.contentBn) {
      introBlocks.push({
        id: 'about-description',
        type: 'text',
        bodyEn: about.contentEn ?? '',
        bodyBn: about.contentBn ?? '',
      });
    }
    introBlocks.push({ id: 'about-site-facts', type: 'site-facts', facts: aboutFacts });

    const rows: PageRow[] = [{
      id: 'about-introduction',
      gap: 'wide',
      columns: [
        {
          id: 'about-introduction-copy',
          span: about?.image ? 6 : 12,
          blocks: introBlocks,
        },
        ...(about?.image
          ? [{
              id: 'about-introduction-image',
              span: 6 as const,
              blocks: [{
                id: 'about-image',
                type: 'image' as const,
                src: about.image,
                altEn: about.titleEn || page.titleEn,
                altBn: about.titleBn || page.titleBn || page.titleEn,
                captionEn: '',
                captionBn: '',
              }],
            }]
          : []),
      ],
    }];

    const cards = about?.items ?? [];
    for (let start = 0; start < cards.length; start += 4) {
      const cardGroup = cards.slice(start, start + 4);
      const span = ([12, 6, 4, 3] as const)[cardGroup.length - 1];
      rows.push({
        id: `about-features-${start / 4 + 1}`,
        columns: cardGroup.map((item, index) => ({
          id: `about-feature-column-${start + index + 1}`,
          span,
          blocks: [{
            id: `about-feature-${start + index + 1}`,
            type: 'feature-card',
            icon: item.icon,
            titleEn: item.titleEn,
            titleBn: item.titleBn,
            bodyEn: item.descEn,
            bodyBn: item.descBn,
          }],
        })),
      });
    }

    return {
      version: 1,
      hero: {
        variant: 'light',
        subtitleEn: about?.taglineEn ?? '',
        subtitleBn: about?.taglineBn ?? '',
      },
      rows,
    };
  }

  const bodyEn = page.bodyEn ?? '';
  const bodyBn = page.bodyBn ?? '';
  return {
    version: 1,
    rows: bodyEn || bodyBn
      ? [{
          id: 'legacy-page-content',
          columns: [{
            id: 'legacy-page-content-column',
            span: 12,
            blocks: [{ id: 'legacy-page-content-text', type: 'text', bodyEn, bodyBn }],
          }],
        }]
      : [],
  };
}

function hasSiteFacts(layout: PageLayout): boolean {
  return layout.rows.some((row) =>
    row.columns.some((column) => column.blocks.some((block) => block.type === 'site-facts')),
  );
}

function toPageSiteFacts(settings: PageSiteFacts | undefined): PageSiteFacts {
  return {
    founded: settings?.founded,
    registration: settings?.registration,
    chairman: settings?.chairman,
  };
}

function emptyRow(count: number): PageRow {
  const span = columnSpans[count - 1];
  return {
    id: createId(),
    columns: Array.from({ length: count }, () => ({
      id: createId(),
      span,
      blocks: [],
    })),
  };
}

function fieldValue(block: PageBlock, key: string): string {
  const value = Reflect.get(block, key);
  return typeof value === 'string' ? value : '';
}

function PageBlockEditor({
  block,
  onChange,
  onRemove,
}: {
  block: PageBlock;
  onChange: (patch: Partial<PageBlock>) => void;
  onRemove: () => void;
}) {
  const fields: Array<{ key: string; label: string; multiline?: boolean }> = (() => {
    switch (block.type) {
      case 'heading':
        return [
          { key: 'textEn', label: 'Heading (English)' },
          { key: 'textBn', label: 'Heading (Bangla)' },
          { key: 'level', label: 'Level (2 or 3)' },
        ];
      case 'eyebrow':
        return [
          { key: 'textEn', label: 'Small label (English)' },
          { key: 'textBn', label: 'Small label (Bangla)' },
        ];
      case 'text':
        return [
          { key: 'bodyEn', label: 'Text (English)', multiline: true },
          { key: 'bodyBn', label: 'Text (Bangla)', multiline: true },
        ];
      case 'feature-card':
        return [
          { key: 'icon', label: 'Icon name' },
          { key: 'titleEn', label: 'Card title (English)' },
          { key: 'titleBn', label: 'Card title (Bangla)' },
          { key: 'bodyEn', label: 'Card text (English)', multiline: true },
          { key: 'bodyBn', label: 'Card text (Bangla)', multiline: true },
        ];
      case 'site-facts':
        return [];
      case 'image':
        return [
          { key: 'src', label: 'Image URL or uploaded asset path' },
          { key: 'altEn', label: 'Alternative text (English)' },
          { key: 'altBn', label: 'Alternative text (Bangla)' },
          { key: 'captionEn', label: 'Caption (English)' },
          { key: 'captionBn', label: 'Caption (Bangla)' },
        ];
      case 'button':
        return [
          { key: 'labelEn', label: 'Link text (English)' },
          { key: 'labelBn', label: 'Link text (Bangla)' },
          { key: 'href', label: 'Destination URL or site path' },
        ];
      case 'file':
        return [
          { key: 'labelEn', label: 'Attachment text (English)' },
          { key: 'labelBn', label: 'Attachment text (Bangla)' },
          { key: 'href', label: 'File URL or uploaded asset path' },
          { key: 'mimeType', label: 'MIME type (for preview)' },
        ];
      case 'video':
        return [
          { key: 'titleEn', label: 'Video title (English)' },
          { key: 'titleBn', label: 'Video title (Bangla)' },
          { key: 'src', label: 'Video file URL or asset path' },
        ];
      case 'form':
        return [
          { key: 'headingEn', label: 'Form heading (English)' },
          { key: 'headingBn', label: 'Form heading (Bangla)' },
          { key: 'bodyEn', label: 'Description (English)', multiline: true },
          { key: 'bodyBn', label: 'Description (Bangla)', multiline: true },
          { key: 'submitLabelEn', label: 'Submit button (English)' },
          { key: 'submitLabelBn', label: 'Submit button (Bangla)' },
        ];
    }
  })();

  const updateFormField = (index: number, patch: Partial<PageFormField>) => {
    if (block.type !== 'form') return;
    onChange({
      fields: block.fields.map((field, fieldIndex) =>
        fieldIndex === index ? { ...field, ...patch } : field,
      ),
    });
  };

  const updateSiteFact = (
    index: number,
    patch: Partial<PageSiteFact>,
  ) => {
    if (block.type !== 'site-facts') return;
    onChange({
      facts: block.facts.map((fact, factIndex) =>
        factIndex === index ? { ...fact, ...patch } : fact,
      ),
    });
  };

  return (
    <div className="rounded-xl border border-black/10 bg-white p-3">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wide text-[var(--color-primary)]">{block.type}</span>
        <button type="button" onClick={onRemove} aria-label="Remove block" className="rounded-lg p-1.5 text-[var(--color-crimson)] hover:bg-[var(--color-crimson-light)]">
          <Trash2 size={14} />
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {fields.map((field) =>
          field.key === 'icon' ? (
            <div key={field.key} className="sm:col-span-2">
              <IconPicker
                label={field.label}
                value={fieldValue(block, field.key)}
                onChange={(icon) => onChange({ icon })}
              />
            </div>
          ) : (
            <label key={field.key} className="block text-xs font-semibold text-[var(--color-ink-soft)]">
              {field.label}
              {field.multiline ? (
                <textarea
                  value={fieldValue(block, field.key)}
                  onChange={(event) => onChange({ [field.key]: event.target.value })}
                  rows={4}
                  maxLength={20_000}
                  className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2 text-sm font-normal"
                />
              ) : field.key === 'level' ? (
                <StyledSelect
                  value={block.type === 'heading' ? block.level : 2}
                  onChange={(event) => onChange({ level: Number(event.target.value) as 2 | 3 })}
                  className="mt-1 w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm font-normal"
                >
                  <option value={2}>Heading 2</option>
                  <option value={3}>Heading 3</option>
                </StyledSelect>
              ) : field.key === 'mimeType' ? (
                <StyledSelect
                  value={fieldValue(block, field.key) || 'application/pdf'}
                  onChange={(event) => onChange({ mimeType: event.target.value })}
                  className="mt-1 w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm font-normal"
                >
                  {filePreviewTypes.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </StyledSelect>
              ) : (
                <input
                  value={fieldValue(block, field.key)}
                  onChange={(event) => onChange({ [field.key]: event.target.value })}
                  maxLength={field.key === 'href' || field.key === 'src' ? 2048 : 500}
                  className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2 text-sm font-normal"
                />
              )}
            </label>
          ),
        )}
      </div>
      {block.type === 'form' ? (
        <div className="mt-4 border-t border-black/5 pt-3">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold">Form fields</h4>
              <p className="text-xs text-[var(--color-ink-muted)]">Submissions are stored for admin review.</p>
            </div>
            <button
              type="button"
              disabled={block.fields.length >= 50}
              onClick={() => onChange({
                fields: [
                  ...block.fields,
                  {
                    key: `field_${block.fields.length + 1}`,
                    labelEn: 'New field',
                    labelBn: '',
                    type: 'text',
                    required: false,
                    maxLength: 200,
                  },
                ],
              })}
              className="inline-flex items-center gap-1 rounded-lg border border-black/10 px-2.5 py-1.5 text-xs font-semibold disabled:opacity-40"
            >
              <Plus size={13} /> Add field
            </button>
          </div>
          <div className="space-y-3">
            {block.fields.map((field, index) => (
              <div key={`${block.id}-${index}`} className="grid gap-2 rounded-lg bg-[var(--color-mist)] p-3 sm:grid-cols-2">
                <label className="text-xs font-semibold">
                  Field key
                  <input value={field.key} onChange={(event) => updateFormField(index, { key: event.target.value })} maxLength={41} className="mt-1 w-full rounded-lg border border-black/10 px-2.5 py-2 text-sm font-normal" />
                </label>
                <label className="text-xs font-semibold">
                  Field type
                  <StyledSelect
                    value={field.type}
                    onChange={(event) => {
                      const type = event.target.value as PageFormField['type'];
                      updateFormField(index, {
                        type,
                        ...(type === 'select' && !field.options?.length
                          ? {
                              options: [{
                                value: createId(),
                                labelEn: 'Option 1',
                                labelBn: 'বিকল্প ১',
                              }],
                            }
                          : {}),
                      });
                    }}
                    className="mt-1 w-full rounded-lg border border-black/10 bg-white px-2.5 py-2 text-sm font-normal"
                  >
                    <option value="text">Text</option>
                    <option value="email">Email</option>
                    <option value="tel">Phone</option>
                    <option value="textarea">Long text</option>
                    <option value="select">Dropdown</option>
                  </StyledSelect>
                </label>
                <label className="text-xs font-semibold">
                  Label (English)
                  <input value={field.labelEn} onChange={(event) => updateFormField(index, { labelEn: event.target.value })} maxLength={200} className="mt-1 w-full rounded-lg border border-black/10 px-2.5 py-2 text-sm font-normal" />
                </label>
                <label className="text-xs font-semibold">
                  Label (Bangla)
                  <input value={field.labelBn} onChange={(event) => updateFormField(index, { labelBn: event.target.value })} maxLength={200} className="mt-1 w-full rounded-lg border border-black/10 px-2.5 py-2 text-sm font-normal" />
                </label>
                {field.type === 'select' ? (
                  <div className="space-y-2 sm:col-span-2">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold">Dropdown options (English and Bangla)</p>
                      <button
                        type="button"
                        disabled={(field.options ?? []).length >= 50}
                        onClick={() => updateFormField(index, {
                          options: [
                            ...(field.options ?? []),
                            { value: createId(), labelEn: 'New option', labelBn: 'নতুন বিকল্প' },
                          ],
                        })}
                        className="rounded-lg border border-black/10 px-2 py-1 text-xs font-semibold disabled:opacity-40"
                      >
                        Add option
                      </button>
                    </div>
                    {(field.options ?? []).map((option, optionIndex) => {
                      const normalizedOption = typeof option === 'string'
                        ? { value: option, labelEn: option, labelBn: option }
                        : option;
                      return (
                        <div key={`${field.key}-${optionIndex}`} className="grid gap-2 rounded-lg border border-black/5 bg-white p-2 sm:grid-cols-[1fr_1fr_auto]">
                          <label className="text-[11px] font-semibold">
                            English
                            <input
                              value={normalizedOption.labelEn}
                              onChange={(event) => updateFormField(index, {
                                options: (field.options ?? []).map((current, currentIndex) =>
                                  currentIndex === optionIndex
                                    ? { ...normalizedOption, labelEn: event.target.value }
                                    : typeof current === 'string'
                                      ? { value: current, labelEn: current, labelBn: current }
                                      : current,
                                ),
                              })}
                              maxLength={200}
                              className="mt-1 w-full rounded-lg border border-black/10 px-2 py-1.5 text-sm font-normal"
                            />
                          </label>
                          <label className="text-[11px] font-semibold">
                            Bangla
                            <input
                              value={normalizedOption.labelBn}
                              onChange={(event) => updateFormField(index, {
                                options: (field.options ?? []).map((current, currentIndex) =>
                                  currentIndex === optionIndex
                                    ? { ...normalizedOption, labelBn: event.target.value }
                                    : typeof current === 'string'
                                      ? { value: current, labelEn: current, labelBn: current }
                                      : current,
                                ),
                              })}
                              maxLength={200}
                              className="mt-1 w-full rounded-lg border border-black/10 px-2 py-1.5 text-sm font-normal"
                            />
                          </label>
                          <button
                            type="button"
                            disabled={(field.options ?? []).length <= 1}
                            onClick={() => updateFormField(index, {
                              options: (field.options ?? []).filter((_, currentIndex) => currentIndex !== optionIndex),
                            })}
                            aria-label="Remove dropdown option"
                            className="self-end rounded-lg p-2 text-[var(--color-crimson)] disabled:opacity-30"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : null}
                <div className="flex items-center justify-between sm:col-span-2">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold">
                    <input type="checkbox" checked={field.required} onChange={(event) => updateFormField(index, { required: event.target.checked })} />
                    Required
                  </label>
                  <label className="text-xs font-semibold">
                    Max length
                    <input type="number" min={1} max={5000} value={field.maxLength} onChange={(event) => updateFormField(index, { maxLength: Number(event.target.value) || 1 })} className="ml-2 w-24 rounded-lg border border-black/10 px-2 py-1.5 font-normal" />
                  </label>
                  <button type="button" disabled={block.fields.length <= 1} onClick={() => onChange({ fields: block.fields.filter((_, fieldIndex) => fieldIndex !== index) })} aria-label="Remove form field" className="rounded-lg p-1.5 text-[var(--color-crimson)] disabled:opacity-30">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
      {block.type === 'site-facts' ? (
        <div className="mt-4 border-t border-black/5 pt-3">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold">Live organization facts</h4>
              <p className="text-xs text-[var(--color-ink-muted)]">Values stay connected to the public site settings.</p>
            </div>
            <button
              type="button"
              disabled={block.facts.length >= aboutFacts.length}
              onClick={() => {
                const nextFact = aboutFacts.find(
                  (fact) => !block.facts.some((current) => current.key === fact.key),
                );
                if (nextFact) onChange({ facts: [...block.facts, nextFact] });
              }}
              className="rounded-lg border border-black/10 px-2.5 py-1.5 text-xs font-semibold disabled:opacity-40"
            >
              Add fact
            </button>
          </div>
          <div className="space-y-2">
            {block.facts.map((fact, index) => (
              <div key={`${block.id}-${fact.key}`} className="grid items-end gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
                <label className="text-xs font-semibold">
                  Data source
                  <StyledSelect
                    value={fact.key}
                    onChange={(event) => updateSiteFact(index, { key: event.target.value as PageFactKey })}
                    className="mt-1 w-full rounded-lg border border-black/10 bg-white px-2.5 py-2 text-sm font-normal"
                  >
                    {aboutFacts
                      .filter((option) => option.key === fact.key || !block.facts.some((entry, entryIndex) => entryIndex !== index && entry.key === option.key))
                      .map((option) => <option key={option.key} value={option.key}>{option.labelEn}</option>)}
                  </StyledSelect>
                </label>
                <label className="text-xs font-semibold">
                  Label (English)
                  <input value={fact.labelEn} onChange={(event) => updateSiteFact(index, { labelEn: event.target.value })} maxLength={200} className="mt-1 w-full rounded-lg border border-black/10 px-2.5 py-2 text-sm font-normal" />
                </label>
                <label className="text-xs font-semibold">
                  Label (Bangla)
                  <input value={fact.labelBn} onChange={(event) => updateSiteFact(index, { labelBn: event.target.value })} maxLength={200} className="mt-1 w-full rounded-lg border border-black/10 px-2.5 py-2 text-sm font-normal" />
                </label>
                <button
                  type="button"
                  onClick={() => onChange({ facts: block.facts.filter((_, factIndex) => factIndex !== index) })}
                  aria-label="Remove organization fact"
                  className="rounded-lg p-2 text-[var(--color-crimson)]"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function NavigationPageBuilder({ menuId }: { menuId: string }) {
  const { lang } = useI18n();
  const [page, setPage] = useState<NavigationPage | null>(null);
  const [layout, setLayout] = useState<PageLayout>(EMPTY_LAYOUT);
  const [siteFacts, setSiteFacts] = useState<PageSiteFacts>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await adminFetch<NavigationPage>(`/admin/navigation/${menuId}/page`);
      setPage(result);
      setSiteFacts(undefined);
      const savedLayout = result.draftLayout ?? result.publishedLayout;
      setPreview(false);
      if (savedLayout) {
        setLayout(savedLayout);
        if (hasSiteFacts(savedLayout)) {
          const siteBag = await clientApi<SiteBag>('/public/site');
          setSiteFacts(toPageSiteFacts(siteBag.settings?.site));
        }
      } else if (result.slug === 'about-us') {
        try {
          const siteBag = await clientApi<SiteBag>('/public/site');
          setSiteFacts(toPageSiteFacts(siteBag.settings?.site));
          setLayout(legacyLayout(result, siteBag.about));
        } catch (reason) {
          setLayout(legacyLayout(result));
          const detail = reason instanceof Error ? ` ${reason.message}` : '';
          setError(`Could not load the existing About Us content.${detail}`);
        }
      } else {
        setLayout(legacyLayout(result));
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load the page builder.');
    } finally {
      setLoading(false);
    }
  }, [menuId]);

  useEffect(() => {
    void load();
  }, [load]);

  const updateRow = (rowId: string, update: (row: PageRow) => PageRow) => {
    setLayout((current) => ({
      ...current,
      rows: current.rows.map((row) => (row.id === rowId ? update(row) : row)),
    }));
  };

  const updateBlock = (
    rowId: string,
    columnId: string,
    blockId: string,
    patch: Partial<PageBlock>,
  ) => {
    updateRow(rowId, (row) => ({
      ...row,
      columns: row.columns.map((column) =>
        column.id === columnId
          ? {
              ...column,
              blocks: column.blocks.map((block) =>
                block.id === blockId ? ({ ...block, ...patch } as PageBlock) : block,
              ),
            }
          : column,
      ),
    }));
  };

  const updateHero = (patch: Partial<NonNullable<PageLayout['hero']>>) => {
    setLayout((current) => ({
      ...current,
      hero: {
        variant: current.hero?.variant ?? 'brand',
        subtitleEn: current.hero?.subtitleEn ?? '',
        subtitleBn: current.hero?.subtitleBn ?? '',
        ...current.hero,
        ...patch,
      },
    }));
  };

  const addBlock = (rowId: string, columnId: string, type: PageBlock['type']) => {
    updateRow(rowId, (row) => ({
      ...row,
      columns: row.columns.map((column) =>
        column.id === columnId
          ? { ...column, blocks: [...column.blocks, emptyBlock(type)] }
          : column,
      ),
    }));
  };

  const resizeRow = (rowId: string, count: number) => {
    updateRow(rowId, (row) => {
      if (count < 1 || count > 4) return row;
      const columns: PageColumn[] = Array.from({ length: count }, (_, index) => ({
        ...(row.columns[index] ?? { id: createId(), blocks: [] }),
        span: columnSpans[count - 1],
      }));
      return { ...row, columns };
    });
  };

  const addColumn = (row: PageRow) => {
    if (row.columns.length < 4) resizeRow(row.id, row.columns.length + 1);
  };

  const removeColumn = (row: PageRow, columnId: string) => {
    if (row.columns.length <= 1) return;
    const column = row.columns.find((item) => item.id === columnId);
    if (column?.blocks.length && !window.confirm('Delete this column and all its content?')) return;
    updateRow(row.id, (current) => {
      const columns = current.columns.filter((item) => item.id !== columnId);
      return { ...current, columns: columns.map((item) => ({ ...item, span: columnSpans[columns.length - 1] })) };
    });
  };

  const moveColumn = (rowId: string, columnId: string, direction: number) => {
    updateRow(rowId, (row) => {
      const columns = [...row.columns];
      const index = columns.findIndex((column) => column.id === columnId);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= columns.length) return row;
      [columns[index], columns[target]] = [columns[target], columns[index]];
      return { ...row, columns };
    });
  };

  const setColumnWidths = (rowId: string, widths: PageColumn['span'][]) => {
    updateRow(rowId, (row) => row.columns.length !== widths.length ? row : ({
      ...row,
      columns: row.columns.map((column, index) => ({ ...column, span: widths[index] })),
    }));
  };

  const moveRow = (rowId: string, direction: number) => {
    setLayout((current) => {
      const index = current.rows.findIndex((row) => row.id === rowId);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.rows.length) return current;
      const rows = [...current.rows];
      [rows[index], rows[target]] = [rows[target], rows[index]];
      return { ...current, rows };
    });
  };

  const duplicateRow = (row: PageRow) => {
    setLayout((current) => {
      if (current.rows.length >= 40) return current;
      const rows = [...current.rows];
      const copy: PageRow = {
        ...row,
        id: createId(),
        columns: row.columns.map((column) => ({
          ...column,
          id: createId(),
          blocks: column.blocks.map((block) => ({ ...structuredClone(block), id: createId() })),
        })),
      };
      rows.splice(rows.findIndex((item) => item.id === row.id) + 1, 0, copy);
      return { ...current, rows };
    });
  };

  const moveBlock = (rowId: string, columnId: string, blockId: string, direction: number) => {
    updateRow(rowId, (row) => ({
      ...row,
      columns: row.columns.map((column) => {
        if (column.id !== columnId) return column;
        const blocks = [...column.blocks];
        const index = blocks.findIndex((block) => block.id === blockId);
        const target = index + direction;
        if (index >= 0 && target >= 0 && target < blocks.length) {
          [blocks[index], blocks[target]] = [blocks[target], blocks[index]];
        }
        return { ...column, blocks };
      }),
    }));
  };

  const transferBlock = (rowId: string, fromId: string, toRowId: string, toId: string, blockId: string) => {
    setLayout((current) => {
      const source = current.rows.find((row) => row.id === rowId)?.columns.find((column) => column.id === fromId);
      const target = current.rows.find((row) => row.id === toRowId)?.columns.find((column) => column.id === toId);
      const block = source?.blocks.find((item) => item.id === blockId);
      if (!block || !target || target.blocks.length >= 20 || (rowId === toRowId && fromId === toId)) return current;
      return {
        ...current,
        rows: current.rows.map((row) => ({
          ...row,
          columns: row.columns.map((column) => row.id === rowId && column.id === fromId
            ? { ...column, blocks: column.blocks.filter((item) => item.id !== blockId) }
            : row.id === toRowId && column.id === toId ? { ...column, blocks: [...column.blocks, block] } : column),
        })),
      };
    });
  };

  const duplicateBlock = (rowId: string, columnId: string, blockId: string) => {
    updateRow(rowId, (row) => ({
      ...row,
      columns: row.columns.map((column) => {
        if (column.id !== columnId || column.blocks.length >= 20) return column;
        const index = column.blocks.findIndex((block) => block.id === blockId);
        if (index < 0) return column;
        const blocks = [...column.blocks];
        blocks.splice(index + 1, 0, { ...structuredClone(blocks[index]), id: createId() });
        return { ...column, blocks };
      }),
    }));
  };

  const saveDraft = async () => {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const saved = await adminFetch<NavigationPage>(
        `/admin/navigation/${menuId}/page/layout`,
        { method: 'PUT', body: JSON.stringify({ layout }) },
      );
      setPage((current) => (current ? { ...current, ...saved } : saved));
      setNotice('Draft saved. Publish it when you are ready.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save this page draft.');
    } finally {
      setSaving(false);
    }
  };

  const publish = async () => {
    setPublishing(true);
    setError('');
    setNotice('');
    try {
      await adminFetch(`/admin/navigation/${menuId}/page/layout`, {
        method: 'PUT',
        body: JSON.stringify({ layout }),
      });
      const updated = await adminFetch<NavigationPage>(
        `/admin/navigation/${menuId}/page/publish`,
        { method: 'POST' },
      );
      setPage((current) => (current ? { ...current, ...updated } : updated));
      setNotice('Page published successfully.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not publish this page.');
    } finally {
      setPublishing(false);
    }
  };

  const publishedUrl = useMemo(() => `/pages/${page?.slug ?? ''}`, [page?.slug]);

  if (loading) {
    return <div className="flex items-center gap-2 p-8 text-sm"><Loader2 size={16} className="animate-spin" /> Loading page builder…</div>;
  }
  if (!page) {
    return (
      <div className="rounded-2xl border border-[var(--color-crimson)]/20 bg-white p-6 text-sm text-[var(--color-crimson)]">
        {error || 'Page not found.'}
        <div className="mt-4"><Link href="/admin/navigation" className="font-semibold underline">Back to navigation</Link></div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href="/admin/navigation" className="text-xs font-semibold text-[var(--color-primary)]">← Navigation menus</Link>
          <h1 className="mt-2 text-2xl font-bold">Page Builder: {page.titleEn}</h1>
          <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
            Build with rows and 12-column responsive grids. Columns stack on mobile.
          </p>
          <p className="mt-1 font-mono text-xs text-[var(--color-ink-muted)]">{publishedUrl}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/navigation/submissions" className="inline-flex items-center gap-2 rounded-xl border border-black/10 px-4 py-2.5 text-sm font-semibold">
            Form submissions
          </Link>
          <button type="button" onClick={() => setPreview((value) => !value)} className="inline-flex items-center gap-2 rounded-xl border border-black/10 px-4 py-2.5 text-sm font-semibold">
            <Eye size={15} /> {preview ? 'Edit layout' : 'Preview'}
          </button>
          <button type="button" onClick={saveDraft} disabled={saving || publishing} className="inline-flex items-center gap-2 rounded-xl border border-black/10 px-4 py-2.5 text-sm font-semibold disabled:opacity-50">
            {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} Save draft
          </button>
          <button type="button" onClick={publish} disabled={saving || publishing} className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">
            {publishing ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />} Publish
          </button>
        </div>
      </header>

      {notice ? <p role="status" className="rounded-xl bg-[var(--color-mist)] p-3 text-sm font-semibold text-[var(--color-primary-dark)]">{notice}</p> : null}
      {error ? <p role="alert" className="rounded-xl bg-[var(--color-crimson-light)] p-3 text-sm text-[var(--color-crimson)]">{error}</p> : null}

      {preview ? (
        <div className="overflow-hidden rounded-2xl border border-black/10 bg-white shadow-[var(--shadow-card)]">
          <PageLayoutCanvas
            layout={layout}
            title={lang === 'bn' ? page.titleBn || page.titleEn : page.titleEn}
            lang={lang}
            siteFacts={siteFacts}
          />
        </div>
      ) : (
        <>
          <section className="rounded-2xl border border-black/5 bg-white p-4 shadow-[var(--shadow-card)]">
            <h2 className="font-bold">Page header</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-semibold">
                Page title (English)
                <input value={layout.hero?.titleEn ?? ''} placeholder={page.titleEn} onChange={(event) => updateHero({ titleEn: event.target.value })} maxLength={500} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2 text-sm font-normal" />
              </label>
              <label className="text-xs font-semibold">
                Page title (Bangla)
                <input value={layout.hero?.titleBn ?? ''} placeholder={page.titleBn || page.titleEn} onChange={(event) => updateHero({ titleBn: event.target.value })} maxLength={500} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2 text-sm font-normal" />
              </label>
              <label className="text-xs font-semibold">
                Header style
                <StyledSelect
                  value={layout.hero?.variant ?? 'brand'}
                  onChange={(event) => updateHero({ variant: event.target.value as 'brand' | 'light' })}
                  className="mt-1 w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm font-normal"
                >
                  <option value="brand">Brand background</option>
                  <option value="light">Light gradient</option>
                </StyledSelect>
              </label>
              <label className="text-xs font-semibold">
                Subtitle (English)
                <input value={layout.hero?.subtitleEn ?? ''} onChange={(event) => updateHero({ subtitleEn: event.target.value })} maxLength={500} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2 text-sm font-normal" />
              </label>
              <label className="text-xs font-semibold sm:col-span-2">
                Subtitle (Bangla)
                <input value={layout.hero?.subtitleBn ?? ''} onChange={(event) => updateHero({ subtitleBn: event.target.value })} maxLength={500} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2 text-sm font-normal" />
              </label>
            </div>
          </section>

          <div className="rounded-2xl border border-black/5 bg-white p-4 shadow-[var(--shadow-card)]">
            <h2 className="font-bold">Add a row</h2>
            <p className="mt-1 text-xs text-[var(--color-ink-muted)]">Choose the number of columns. Each row uses a 12-unit grid and adapts to mobile.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {[1, 2, 3, 4].map((count) => (
                <button
                  key={count}
                  type="button"
                  disabled={layout.rows.length >= 40}
                  onClick={() => setLayout((current) => ({ ...current, rows: [...current.rows, emptyRow(count)] }))}
                  className="inline-flex items-center gap-2 rounded-lg border border-black/10 px-3 py-2 text-sm font-semibold hover:bg-[var(--color-mist)] disabled:opacity-30"
                >
                  <Plus size={14} /> Add row with {count} {count === 1 ? 'column' : 'columns'}
                </button>
              ))}
            </div>
          </div>

          {layout.rows.map((row, rowIndex) => (
            <section key={row.id} className="rounded-2xl border border-black/5 bg-[var(--color-mist)]/60 p-4 shadow-[var(--shadow-card)]">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-bold">Row {rowIndex + 1}</h2>
                  <p className="text-xs text-[var(--color-ink-muted)]">{row.columns.length} responsive {row.columns.length === 1 ? 'column' : 'columns'}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" disabled={rowIndex === 0} onClick={() => moveRow(row.id, -1)} aria-label="Move row up" className="rounded-lg border border-black/10 p-2 disabled:opacity-30"><ArrowUp size={15} /></button>
                  <button type="button" disabled={rowIndex === layout.rows.length - 1} onClick={() => moveRow(row.id, 1)} aria-label="Move row down" className="rounded-lg border border-black/10 p-2 disabled:opacity-30"><ArrowDown size={15} /></button>
                  <button type="button" disabled={layout.rows.length >= 40} onClick={() => duplicateRow(row)} className="rounded-lg border border-black/10 px-3 py-2 text-xs font-semibold disabled:opacity-30">Duplicate row</button>
                  <label className="text-xs font-semibold">
                    Spacing
                    <StyledSelect
                      value={row.gap ?? 'normal'}
                      onChange={(event) => updateRow(row.id, (currentRow) => ({
                        ...currentRow,
                        gap: event.target.value as PageRow['gap'],
                      }))}
                      className="ml-2 rounded-lg border border-black/10 bg-white px-2 py-1.5"
                    >
                      <option value="normal">Normal</option>
                      <option value="wide">Wide</option>
                    </StyledSelect>
                  </label>
                  <label className="text-xs font-semibold">
                    Widths
                    <StyledSelect
                      value={row.columns.map((column) => column.span).join(',')}
                      onChange={(event) => setColumnWidths(row.id, event.target.value.split(',').map(Number) as PageColumn['span'][])}
                      className="ml-2 rounded-lg border border-black/10 bg-white px-2 py-1.5"
                    >
                      {columnLayouts[row.columns.length].map((widths) => (
                        <option key={widths.join(',')} value={widths.join(',')}>{widths.join(' / ')}</option>
                      ))}
                    </StyledSelect>
                  </label>
                  <button type="button" disabled={row.columns.length >= 4} onClick={() => addColumn(row)} className="rounded-lg bg-[var(--color-primary)] px-3 py-2 text-xs font-bold text-white disabled:opacity-30">
                    + Add column
                  </button>
                  <button type="button" onClick={() => {
                    if (row.columns.some((column) => column.blocks.length) && !window.confirm('Delete this row and all its content?')) return;
                    setLayout((current) => ({ ...current, rows: current.rows.filter((item) => item.id !== row.id) }));
                  }} aria-label="Delete row" className="rounded-lg p-2 text-[var(--color-crimson)] hover:bg-[var(--color-crimson-light)]">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
              <div className="grid gap-4 xl:grid-cols-2">
                {row.columns.map((column, columnIndex) => (
                  <div key={column.id} className="min-w-0 rounded-xl border border-black/10 bg-white p-3">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold">Column {columnIndex + 1} <span className="font-normal text-[var(--color-ink-muted)]">({column.span}/12)</span></h3>
                      <div className="flex items-center gap-1">
                        <button type="button" disabled={columnIndex === 0} onClick={() => moveColumn(row.id, column.id, -1)} aria-label="Move column left" className="rounded px-2 py-1 text-xs disabled:opacity-30">←</button>
                        <button type="button" disabled={columnIndex === row.columns.length - 1} onClick={() => moveColumn(row.id, column.id, 1)} aria-label="Move column right" className="rounded px-2 py-1 text-xs disabled:opacity-30">→</button>
                        <button type="button" disabled={row.columns.length === 1} onClick={() => removeColumn(row, column.id)} className="rounded-lg px-2 py-1 text-xs font-semibold text-[var(--color-crimson)] disabled:opacity-30">Delete column</button>
                      </div>
                    </div>
                    <div className="space-y-3">
                      {column.blocks.map((block, blockIndex) => (
                        <div key={block.id} className="rounded-xl border border-black/10 p-2">
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                          <button type="button" disabled={blockIndex === 0} onClick={() => moveBlock(row.id, column.id, block.id, -1)} aria-label="Move block up" className="rounded p-1 disabled:opacity-30"><ArrowUp size={14} /></button>
                          <button type="button" disabled={blockIndex === column.blocks.length - 1} onClick={() => moveBlock(row.id, column.id, block.id, 1)} aria-label="Move block down" className="rounded p-1 disabled:opacity-30"><ArrowDown size={14} /></button>
                          <button type="button" disabled={column.blocks.length >= 20} onClick={() => duplicateBlock(row.id, column.id, block.id)} className="rounded px-2 py-1 text-xs font-semibold disabled:opacity-30">Duplicate</button>
                          {layout.rows.length > 1 || row.columns.length > 1 ? (
                            <StyledSelect aria-label="Move block to row and column" value="" onChange={(event) => {
                              const [targetRow, targetColumn] = JSON.parse(event.target.value) as [string, string];
                              transferBlock(row.id, column.id, targetRow, targetColumn, block.id);
                            }} className="rounded border border-black/10 bg-white px-2 py-1 text-xs">
                              <option value="" disabled>Move to column</option>
                              {layout.rows.map((targetRow, ri) => targetRow.columns.map((target, ci) =>
                                (targetRow.id !== row.id || target.id !== column.id) && (
                                  <option key={JSON.stringify([targetRow.id, target.id])} value={JSON.stringify([targetRow.id, target.id])} disabled={target.blocks.length >= 20}>Row {ri + 1}, column {ci + 1}</option>
                                ),
                              ))}
                            </StyledSelect>
                          ) : null}
                        </div>
                        <PageBlockEditor
                          block={block}
                          onChange={(patch) => updateBlock(row.id, column.id, block.id, patch)}
                          onRemove={() => {
                            if (!window.confirm('Delete this content block?')) return;
                            updateRow(row.id, (currentRow) => ({
                            ...currentRow,
                            columns: currentRow.columns.map((currentColumn) => currentColumn.id === column.id
                              ? { ...currentColumn, blocks: currentColumn.blocks.filter((item) => item.id !== block.id) }
                              : currentColumn),
                            }));
                          }}
                        />
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <FilePlus2 size={15} className="text-[var(--color-ink-muted)]" />
                      {blockTypes.map(({ type, label }) => (
                        <button key={type} type="button" disabled={column.blocks.length >= 20} onClick={() => addBlock(row.id, column.id, type)} className="rounded-lg border border-black/10 px-2.5 py-1.5 text-xs font-semibold hover:bg-[var(--color-mist)] disabled:opacity-30">
                          + {label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}

          {layout.rows.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-black/20 bg-white p-12 text-center text-sm text-[var(--color-ink-muted)]">
              No rows yet. Add a row, choose its columns, then add content blocks to each column.
            </div>
          ) : null}

          <button
            type="button"
            disabled={layout.rows.length >= 40}
            onClick={() => setLayout((current) => ({ ...current, rows: [...current.rows, emptyRow(1)] }))}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--color-primary)] px-4 py-4 text-sm font-bold text-[var(--color-primary)] disabled:opacity-30"
          >
            <Plus size={16} /> Add row
          </button>
        </>
      )}
    </div>
  );
}
