export type PageBlock =
  | {
      id: string;
      type: 'heading';
      textEn: string;
      textBn: string;
      level: 2 | 3;
    }
  | {
      id: string;
      type: 'eyebrow';
      textEn: string;
      textBn: string;
    }
  | {
      id: string;
      type: 'text';
      bodyEn: string;
      bodyBn: string;
    }
  | {
      id: string;
      type: 'feature-card';
      icon: string;
      titleEn: string;
      titleBn: string;
      bodyEn: string;
      bodyBn: string;
    }
  | {
      id: string;
      type: 'site-facts';
      facts: PageSiteFact[];
    }
  | {
      id: string;
      type: 'image';
      src: string;
      altEn: string;
      altBn: string;
      captionEn: string;
      captionBn: string;
    }
  | {
      id: string;
      type: 'button';
      labelEn: string;
      labelBn: string;
      href: string;
    }
  | {
      id: string;
      type: 'file';
      labelEn: string;
      labelBn: string;
      href: string;
      mimeType: string;
    }
  | {
      id: string;
      type: 'video';
      titleEn: string;
      titleBn: string;
      src: string;
    }
  | {
      id: string;
      type: 'form';
      headingEn: string;
      headingBn: string;
      bodyEn: string;
      bodyBn: string;
      submitLabelEn: string;
      submitLabelBn: string;
      actionId: 'submission.store';
      fields: PageFormField[];
    };

export interface PageFormField {
  key: string;
  labelEn: string;
  labelBn: string;
  type: 'text' | 'email' | 'tel' | 'textarea' | 'select';
  required: boolean;
  maxLength: number;
  options?: Array<string | PageFormOption>;
}

export interface PageFormOption {
  value: string;
  labelEn: string;
  labelBn: string;
}

export type PageFactKey = 'founded' | 'registration' | 'chairman';

export interface PageSiteFact {
  key: PageFactKey;
  labelEn: string;
  labelBn: string;
}

export interface PageFormBlock {
  id: string;
  type: 'form';
  headingEn: string;
  headingBn: string;
  bodyEn: string;
  bodyBn: string;
  submitLabelEn: string;
  submitLabelBn: string;
  actionId: 'submission.store';
  fields: PageFormField[];
}

export interface PageColumn {
  id: string;
  span: 3 | 4 | 6 | 8 | 9 | 12;
  blocks: PageBlock[];
}

export interface PageRow {
  id: string;
  columns: PageColumn[];
  gap?: 'normal' | 'wide';
}

export interface PageLayout {
  version: 1;
  rows: PageRow[];
  hero?: {
    variant: 'brand' | 'light';
    titleEn?: string;
    titleBn?: string;
    subtitleEn: string;
    subtitleBn: string;
  };
}

export function findPageFormBlock(layout: PageLayout, blockId: string): PageFormBlock | null {
  for (const row of layout.rows) {
    for (const column of row.columns) {
      const block = column.blocks.find((candidate) => candidate.id === blockId);
      if (block?.type === 'form') return block;
    }
  }
  return null;
}

const MAX_ROWS = 40;
const MAX_COLUMNS = 4;
const MAX_BLOCKS_PER_COLUMN = 20;
const MAX_TEXT_LENGTH = 20_000;
const ALLOWED_SPANS = new Set([3, 4, 6, 8, 9, 12]);
const BLOCK_TYPES = new Set([
  'heading',
  'eyebrow',
  'text',
  'feature-card',
  'site-facts',
  'image',
  'button',
  'file',
  'video',
  'form',
]);
const PAGE_FACT_KEYS = new Set(['founded', 'registration', 'chairman']);
const FORM_FIELD_TYPES = new Set(['text', 'email', 'tel', 'textarea', 'select']);
const ALLOWED_FILE_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'image/avif',
  'image/gif',
  'image/jpeg',
  'image/png',
  'image/webp',
  'video/mp4',
  'video/ogg',
  'video/webm',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isSafeLink(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value.length <= 2048 &&
    ((value.startsWith('/') && !value.startsWith('//')) || /^https:\/\//i.test(value))
  );
}

function requireId(value: unknown, path: string): asserts value is string {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(value)) {
    throw new Error(`${path} must be a short alphanumeric identifier`);
  }
}

function requireText(value: unknown, path: string, maxLength = MAX_TEXT_LENGTH): asserts value is string {
  if (typeof value !== 'string' || value.length > maxLength) {
    throw new Error(`${path} must be a string no longer than ${maxLength} characters`);
  }
}

function validateBlock(value: unknown, path: string): asserts value is PageBlock {
  if (!isRecord(value) || !BLOCK_TYPES.has(String(value.type))) {
    throw new Error(`${path} must have an id and a supported block type`);
  }
  requireId(value.id, `${path}.id`);

  switch (value.type) {
    case 'heading':
      requireText(value.textEn, `${path}.textEn`, 500);
      requireText(value.textBn, `${path}.textBn`, 500);
      if (value.level !== 2 && value.level !== 3) throw new Error(`${path}.level must be 2 or 3`);
      break;
    case 'eyebrow':
      requireText(value.textEn, `${path}.textEn`, 500);
      requireText(value.textBn, `${path}.textBn`, 500);
      break;
    case 'text':
      requireText(value.bodyEn, `${path}.bodyEn`);
      requireText(value.bodyBn, `${path}.bodyBn`);
      break;
    case 'feature-card':
      requireText(value.icon, `${path}.icon`, 80);
      if (!/^[a-z0-9-]+$/.test(value.icon)) throw new Error(`${path}.icon must be a safe icon name`);
      requireText(value.titleEn, `${path}.titleEn`, 500);
      requireText(value.titleBn, `${path}.titleBn`, 500);
      requireText(value.bodyEn, `${path}.bodyEn`, 4000);
      requireText(value.bodyBn, `${path}.bodyBn`, 4000);
      break;
    case 'site-facts': {
      if (!Array.isArray(value.facts) || value.facts.length > PAGE_FACT_KEYS.size) {
        throw new Error(`${path}.facts must contain no more than ${PAGE_FACT_KEYS.size} facts`);
      }
      const factKeys = new Set<string>();
      value.facts.forEach((fact, index) => {
        const factPath = `${path}.facts[${index}]`;
        if (
          !isRecord(fact) ||
          typeof fact.key !== 'string' ||
          !PAGE_FACT_KEYS.has(fact.key) ||
          factKeys.has(fact.key)
        ) {
          throw new Error(`${factPath}.key must be a unique supported site fact`);
        }
        factKeys.add(fact.key);
        requireText(fact.labelEn, `${factPath}.labelEn`, 200);
        requireText(fact.labelBn, `${factPath}.labelBn`, 200);
      });
      break;
    }
    case 'image':
      if (!isSafeLink(value.src)) throw new Error(`${path}.src must be a safe URL or site path`);
      requireText(value.altEn, `${path}.altEn`, 500);
      requireText(value.altBn, `${path}.altBn`, 500);
      requireText(value.captionEn, `${path}.captionEn`, 1000);
      requireText(value.captionBn, `${path}.captionBn`, 1000);
      break;
    case 'button':
      requireText(value.labelEn, `${path}.labelEn`, 200);
      requireText(value.labelBn, `${path}.labelBn`, 200);
      if (!isSafeLink(value.href)) throw new Error(`${path}.href must be a safe URL or site path`);
      break;
    case 'file':
      requireText(value.labelEn, `${path}.labelEn`, 200);
      requireText(value.labelBn, `${path}.labelBn`, 200);
      if (!isSafeLink(value.href)) throw new Error(`${path}.href must be a safe URL or site path`);
      requireText(value.mimeType, `${path}.mimeType`, 120);
      if (!ALLOWED_FILE_TYPES.has(value.mimeType)) {
        throw new Error(`${path}.mimeType is not a supported preview type`);
      }
      break;
    case 'video':
      requireText(value.titleEn, `${path}.titleEn`, 500);
      requireText(value.titleBn, `${path}.titleBn`, 500);
      if (!isSafeLink(value.src)) throw new Error(`${path}.src must be a safe URL or site path`);
      break;
    case 'form': {
      requireText(value.headingEn, `${path}.headingEn`, 500);
      requireText(value.headingBn, `${path}.headingBn`, 500);
      requireText(value.bodyEn, `${path}.bodyEn`, 2000);
      requireText(value.bodyBn, `${path}.bodyBn`, 2000);
      requireText(value.submitLabelEn, `${path}.submitLabelEn`, 120);
      requireText(value.submitLabelBn, `${path}.submitLabelBn`, 120);
      if (value.actionId !== 'submission.store') {
        throw new Error(`${path}.actionId must be an approved page action`);
      }
      if (!Array.isArray(value.fields) || value.fields.length < 1 || value.fields.length > 50) {
        throw new Error(`${path}.fields must contain between 1 and 50 fields`);
      }
      const fieldKeys = new Set<string>();
      value.fields.forEach((field, index) => {
        const fieldPath = `${path}.fields[${index}]`;
        if (
          !isRecord(field) ||
          typeof field.key !== 'string' ||
          !/^[a-z][a-z0-9_]{0,40}$/.test(field.key) ||
          fieldKeys.has(field.key)
        ) {
          throw new Error(`${fieldPath}.key must be unique and use lowercase letters, numbers, or underscores`);
        }
        fieldKeys.add(field.key);
        requireText(field.labelEn, `${fieldPath}.labelEn`, 200);
        requireText(field.labelBn, `${fieldPath}.labelBn`, 200);
        if (typeof field.type !== 'string' || !FORM_FIELD_TYPES.has(field.type)) {
          throw new Error(`${fieldPath}.type is not supported`);
        }
        if (typeof field.required !== 'boolean') {
          throw new Error(`${fieldPath}.required must be a boolean`);
        }
        if (
          typeof field.maxLength !== 'number' ||
          !Number.isInteger(field.maxLength) ||
          field.maxLength < 1 ||
          field.maxLength > 5000
        ) {
          throw new Error(`${fieldPath}.maxLength must be between 1 and 5000`);
        }
        if (field.type === 'select') {
          if (!Array.isArray(field.options) || field.options.length < 1 || field.options.length > 50) {
            throw new Error(`${fieldPath}.options must contain 1 to 50 unique, non-empty options`);
          }
          const optionValues = field.options.map((option, optionIndex) => {
            const optionPath = `${fieldPath}.options[${optionIndex}]`;
            if (typeof option === 'string') {
              if (!option.trim() || option.length > 200) {
                throw new Error(`${optionPath} must be a non-empty option no longer than 200 characters`);
              }
              return option;
            }
            if (!isRecord(option)) {
              throw new Error(`${optionPath} must be a text option or bilingual option`);
            }
            requireText(option.value, `${optionPath}.value`, 200);
            requireText(option.labelEn, `${optionPath}.labelEn`, 200);
            requireText(option.labelBn, `${optionPath}.labelBn`, 200);
            if (!option.value.trim() || !option.labelEn.trim() || !option.labelBn.trim()) {
              throw new Error(`${optionPath} must contain a value and both language labels`);
            }
            return option.value;
          });
          if (new Set(optionValues).size !== optionValues.length) {
            throw new Error(`${fieldPath}.options must contain unique values`);
          }
        }
      });
      break;
    }
    default:
      throw new Error(`${path}.type is not supported`);
  }
}

export function validatePageLayout(value: unknown): asserts value is PageLayout {
  if (
    !isRecord(value) ||
    value.version !== 1 ||
    !Array.isArray(value.rows) ||
    value.rows.length > MAX_ROWS
  ) {
    throw new Error(`Layout must use version 1 and contain no more than ${MAX_ROWS} rows`);
  }
  if (value.hero !== undefined) {
    if (!isRecord(value.hero) || !['brand', 'light'].includes(String(value.hero.variant))) {
      throw new Error('hero.variant must be "brand" or "light"');
    }
    requireText(value.hero.subtitleEn, 'hero.subtitleEn', 500);
    requireText(value.hero.subtitleBn, 'hero.subtitleBn', 500);
    if (value.hero.titleEn !== undefined) requireText(value.hero.titleEn, 'hero.titleEn', 500);
    if (value.hero.titleBn !== undefined) requireText(value.hero.titleBn, 'hero.titleBn', 500);
  }

  value.rows.forEach((row, rowIndex) => {
    const rowPath = `rows[${rowIndex}]`;
    if (
      !isRecord(row) ||
      !Array.isArray(row.columns) ||
      row.columns.length < 1 ||
      row.columns.length > MAX_COLUMNS
    ) {
      throw new Error(`${rowPath} must have an id and between 1 and ${MAX_COLUMNS} columns`);
    }
    requireId(row.id, `${rowPath}.id`);
    if (row.gap !== undefined && row.gap !== 'normal' && row.gap !== 'wide') {
      throw new Error(`${rowPath}.gap must be "normal" or "wide"`);
    }

    let spanTotal = 0;
    row.columns.forEach((column, columnIndex) => {
      const columnPath = `${rowPath}.columns[${columnIndex}]`;
      if (
        !isRecord(column) ||
        typeof column.span !== 'number' ||
        !ALLOWED_SPANS.has(column.span) ||
        !Array.isArray(column.blocks) ||
        column.blocks.length > MAX_BLOCKS_PER_COLUMN
      ) {
        throw new Error(`${columnPath} must have a valid grid width and block list`);
      }
      requireId(column.id, `${columnPath}.id`);
      spanTotal += column.span;
      column.blocks.forEach((block, blockIndex) =>
        validateBlock(block, `${columnPath}.blocks[${blockIndex}]`),
      );
    });

    if (spanTotal !== 12) throw new Error(`${rowPath} column widths must add up to 12`);
  });
}
