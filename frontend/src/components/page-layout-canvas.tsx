'use client';

import { useState, type ChangeEvent, type FormEvent } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/icon';
import { PageHero } from '@/components/page-hero';
import { TransparencyHeader, TransparencyTable } from '@/components/transparency-layout';
import { Download, ExternalLink, FileText } from 'lucide-react';
import { CustomSelect } from '@/components/ui/custom-select';
import { assetUrl, BASE_PATH } from '@/lib/api';
import type { PageBlock, PageFactKey, PageLayout, PageSiteFacts } from '@/types';

const columnSpanClasses: Record<number, string> = {
  3: 'md:col-span-3',
  4: 'md:col-span-4',
  6: 'md:col-span-6',
  8: 'md:col-span-8',
  9: 'md:col-span-9',
  12: 'md:col-span-12',
};

function localized(en: string, bn: string, lang: 'en' | 'bn') {
  return lang === 'bn' ? bn || en : en;
}

function PageFormRenderer({
  block,
  lang,
  pageSlug,
}: {
  block: Extract<PageBlock, { type: 'form' }>;
  lang: 'en' | 'bn';
  pageSlug?: string;
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!pageSlug) {
      setFailed(true);
      setMessage(lang === 'bn' ? 'প্রিভিউ থেকে ফর্ম জমা দেওয়া যাবে না।' : 'Forms cannot be submitted from preview.');
      return;
    }
    const missingField = block.fields.find(
      (field) => field.required && !answers[field.key]?.trim(),
    );
    if (missingField) {
      setFailed(true);
      setMessage(
        lang === 'bn'
          ? `${localized(missingField.labelEn, missingField.labelBn, lang)} পূরণ করুন।`
          : `${missingField.labelEn} is required.`,
      );
      return;
    }
    setBusy(true);
    setMessage('');
    setFailed(false);
    try {
      const response = await fetch(
        `${BASE_PATH}/api/v1/public/navigation/pages/${encodeURIComponent(pageSlug)}/forms/${encodeURIComponent(block.id)}/submissions`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ answers }),
        },
      );
      if (!response.ok) {
        let errorMessage = lang === 'bn' ? 'ফর্ম জমা দেওয়া যায়নি।' : 'The form could not be submitted.';
        try {
          const errorBody = (await response.json()) as { message?: string | string[] };
          if (errorBody.message) {
            errorMessage = Array.isArray(errorBody.message)
              ? errorBody.message.join(', ')
              : errorBody.message;
          }
        } catch {
          // Keep the user-facing request error if the response is not JSON.
        }
        throw new Error(errorMessage);
      }
      setAnswers({});
      setMessage(lang === 'bn' ? 'আপনার তথ্য জমা হয়েছে।' : 'Your response has been submitted.');
    } catch (error) {
      setFailed(true);
      setMessage(error instanceof Error ? error.message : lang === 'bn' ? 'ফর্ম জমা দেওয়া যায়নি।' : 'The form could not be submitted.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-black/5 bg-white p-6 shadow-[var(--shadow-card)]">
      <h2 className="text-xl font-bold">{localized(block.headingEn, block.headingBn, lang)}</h2>
      {block.bodyEn || block.bodyBn ? (
        <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-soft)]">
          {localized(block.bodyEn, block.bodyBn, lang)}
        </p>
      ) : null}
      <form onSubmit={submit} className="mt-5 space-y-4">
        {block.fields.map((field) => {
          const label = localized(field.labelEn, field.labelBn, lang);
          const common = {
            required: field.required,
            disabled: busy || !pageSlug,
            value: answers[field.key] ?? '',
            onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
              setAnswers((current) => ({ ...current, [field.key]: event.target.value })),
            className: 'mt-1.5 w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm disabled:bg-[var(--color-mist)]',
          };
          return (
            <label key={field.key} className="block text-sm font-semibold">
              {label}{field.required ? ' *' : ''}
              {field.type === 'textarea' ? (
                <textarea {...common} maxLength={field.maxLength} rows={4} />
              ) : field.type === 'select' ? (
                <CustomSelect
                  id={`${block.id}-${field.key}`}
                  value={answers[field.key] ?? ''}
                  onChange={(value) =>
                    setAnswers((current) => ({ ...current, [field.key]: value }))
                  }
                  disabled={busy || !pageSlug}
                  placeholder={lang === 'bn' ? 'নির্বাচন করুন' : 'Select an option'}
                  options={(field.options ?? []).map((option) =>
                    typeof option === 'string'
                      ? { value: option, label: option }
                      : {
                          value: option.value,
                          label: lang === 'bn' ? option.labelBn : option.labelEn,
                        },
                  )}
                  className="mt-1.5"
                />
              ) : (
                <input {...common} maxLength={field.maxLength} type={field.type === 'email' ? 'email' : field.type === 'tel' ? 'tel' : 'text'} />
              )}
            </label>
          );
        })}
        <button
          type="submit"
          disabled={busy || !pageSlug}
          className="rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50"
        >
          {busy ? (lang === 'bn' ? 'জমা হচ্ছে…' : 'Submitting…') : localized(block.submitLabelEn, block.submitLabelBn, lang)}
        </button>
        {message ? (
          <p role={failed ? 'alert' : 'status'} className={`text-sm ${failed ? 'text-[var(--color-crimson)]' : 'text-[var(--color-primary-dark)]'}`}>
            {message}
          </p>
        ) : null}
      </form>
    </div>
  );
}

function renderBlock(
  block: PageBlock,
  lang: 'en' | 'bn',
  pageSlug?: string,
  siteFacts?: PageSiteFacts,
) {
  switch (block.type) {
    case 'heading': {
      const text = localized(block.textEn, block.textBn, lang);
      return block.level === 2 ? (
        <h2 className="text-2xl font-bold tracking-tight text-[var(--color-ink)]">{text}</h2>
      ) : (
        <h3 className="text-xl font-bold tracking-tight text-[var(--color-ink)]">{text}</h3>
      );
    }
    case 'eyebrow':
      return (
        <p className="text-sm font-bold uppercase tracking-widest text-[var(--color-primary)]">
          {localized(block.textEn, block.textBn, lang)}
        </p>
      );
    case 'text':
      return (
        <p className="whitespace-pre-line text-base leading-relaxed text-[var(--color-ink-soft)]">
          {localized(block.bodyEn, block.bodyBn, lang)}
        </p>
      );
    case 'feature-card':
      return (
        <div className="h-full rounded-2xl border border-black/5 bg-white p-7 shadow-[var(--shadow-card)]">
          <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--color-gold)] text-[#4a3008]">
            <Icon name={block.icon} size={26} />
          </div>
          <h3 className="text-lg font-bold">{localized(block.titleEn, block.titleBn, lang)}</h3>
          <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-soft)]">
            {localized(block.bodyEn, block.bodyBn, lang)}
          </p>
        </div>
      );
    case 'site-facts': {
      const values: Record<PageFactKey, string> = {
        founded: String(siteFacts?.founded || 2017),
        registration: siteFacts?.registration || 'S-13111/2019',
        chairman: siteFacts?.chairman || 'Board of Trustees, VBT',
      };
      return (
        <div className="grid gap-4 sm:grid-cols-3">
          {block.facts.map((fact) => (
            <div key={fact.key} className="rounded-2xl bg-[var(--color-mist)] p-5 text-center">
              <div className="text-2xl font-bold text-[var(--color-primary)]">{values[fact.key]}</div>
              <div className="mt-1 text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">
                {localized(fact.labelEn, fact.labelBn, lang)}
              </div>
            </div>
          ))}
        </div>
      );
    }
    case 'image': {
      const alt = localized(block.altEn, block.altBn, lang);
      const caption = localized(block.captionEn, block.captionBn, lang);
      return (
        <figure>
          <img src={assetUrl(block.src)} alt={alt} className="max-h-[34rem] w-full rounded-2xl object-cover shadow-[var(--shadow-card)]" />
          {caption ? (
            <figcaption className="mt-2 text-sm text-[var(--color-ink-muted)]">{caption}</figcaption>
          ) : null}
        </figure>
      );
    }
    case 'button':
      return (
        <Link
          href={block.href}
          className="inline-flex rounded-xl bg-[var(--color-primary)] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[var(--color-primary-dark)]"
        >
          {localized(block.labelEn, block.labelBn, lang)}
        </Link>
      );
    case 'file': {
      const label = localized(block.labelEn, block.labelBn, lang);
      if (block.mimeType.startsWith('image/')) {
        return (
          <a href={block.href} target="_blank" rel="noreferrer" className="block">
            <img src={assetUrl(block.href)} alt={label} className="max-h-[34rem] w-full rounded-2xl object-contain" />
            <span className="mt-2 inline-block text-sm font-semibold text-[var(--color-primary)]">{label}</span>
          </a>
        );
      }
      if (block.mimeType === 'application/pdf') {
        return (
          <div>
            <iframe
              src={assetUrl(block.href)}
              title={label}
              className="h-[32rem] w-full rounded-xl border border-black/10"
            />
            <a href={block.href} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-semibold text-[var(--color-primary)]">
              {label}
            </a>
          </div>
        );
      }
      if (block.mimeType.startsWith('video/')) {
        return <video src={assetUrl(block.href)} controls className="w-full rounded-2xl" aria-label={label} />;
      }
      return (
        <a
          href={block.href}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-xl border border-black/10 px-4 py-3 text-sm font-semibold text-[var(--color-primary)] hover:bg-[var(--color-mist)]"
        >
          {label}
        </a>
      );
    }
    case 'video':
      return (
        <video
          src={assetUrl(block.src)}
          controls
          className="w-full rounded-2xl bg-black"
          aria-label={localized(block.titleEn, block.titleBn, lang)}
        />
      );
    case 'form':
      return <PageFormRenderer block={block} lang={lang} pageSlug={pageSlug} />;
    default:
      return null;
  }
}

export function PageLayoutCanvas({
  layout,
  title,
  lang,
  pageSlug,
  siteFacts,
  compact = false,
}: {
  layout: PageLayout;
  title: string;
  lang: 'en' | 'bn';
  pageSlug?: string;
  siteFacts?: PageSiteFacts;
  compact?: boolean;
}) {
  const displayTitle = (lang === 'bn' ? layout.hero?.titleBn : layout.hero?.titleEn) || title;
  if (compact) {
    return <>
      <TransparencyHeader title={displayTitle} eyebrow={lang === 'bn' ? 'স্বচ্ছতা ও জবাবদিহিতা' : 'Transparency & Accountability'}
        subtitle={layout.hero ? localized(layout.hero.subtitleEn, layout.hero.subtitleBn, lang) : undefined} />
      <div className="transparency-shell transparency-content transparency-cms">
        {layout.rows.map((row) => {
          const blocks = row.columns.flatMap((column) => column.blocks);
          const files = blocks.filter((block): block is Extract<PageBlock, { type: 'file' }> => block.type === 'file');
          const content = blocks.filter((block) => block.type !== 'file');
          const headings = lang === 'bn' ? ['ডকুমেন্ট', 'ধরন', 'প্রিভিউ', 'পদক্ষেপ'] : ['Document', 'Type', 'Preview', 'Actions'];
          return <section key={row.id} className="transparency-cms-row">
            {content.length > 0 && <div className="transparency-cms-copy">
              {content.map((block) => <div key={block.id}>{renderBlock(block, lang, pageSlug, siteFacts)}</div>)}
            </div>}
            {files.length > 0 && <TransparencyTable headings={headings} rows={files.map((block) => {
              const href = assetUrl(block.href);
              const image = block.mimeType.startsWith('image/');
              const label = localized(block.labelEn, block.labelBn, lang);
              return { id: block.id, cells: [
                <span key="label" className="font-bold">{label}</span>,
                <span key="type" className="text-sm text-[var(--color-ink-soft)]">{image ? (lang === 'bn' ? 'ছবি' : 'Image') : block.mimeType === 'application/pdf' ? 'PDF' : (lang === 'bn' ? 'ফাইল' : 'File')}</span>,
                image ? <img key="image" src={href} alt="" className="h-14 w-20 rounded-lg border border-black/10 object-contain" /> : <FileText key="file" size={24} className="text-green-700" />,
                <div key="actions" className="transparency-actions">
                  <a href={href} target="_blank" rel="noreferrer" className="border border-green-700 text-green-800 hover:bg-green-50"><ExternalLink size={15} /> {lang === 'bn' ? 'দেখুন' : 'View'}</a>
                  <a href={href} download className="bg-green-700 text-white hover:bg-green-800"><Download size={15} /> {lang === 'bn' ? 'ডাউনলোড' : 'Download'}</a>
                </div>,
              ] };
            })} />}
          </section>;
        })}
      </div>
    </>;
  }
  return (
    <>
      {layout.hero?.variant === 'light' ? (
        <PageHero
          title={displayTitle}
          subtitle={localized(layout.hero.subtitleEn, layout.hero.subtitleBn, lang) || undefined}
        />
      ) : (
        <section className="page-hero-section border-b border-black/5 bg-[var(--color-primary-darker)] text-white">
          <div className="container-site px-6 pb-10 pt-28 text-center sm:pb-14 sm:pt-36">
            <h1 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">{displayTitle}</h1>
            {layout.hero?.subtitleEn || layout.hero?.subtitleBn ? (
              <p className="mx-auto mt-3 max-w-2xl text-base text-white/80 sm:text-lg">
                {localized(layout.hero.subtitleEn, layout.hero.subtitleBn, lang)}
              </p>
            ) : null}
          </div>
        </section>
      )}
      {layout.rows.length ? (
        <div className="divide-y divide-black/5">
          {layout.rows.map((row) => (
            <section key={row.id} className={row.gap === 'wide' ? 'section-pad' : 'section-pad-sm'}>
              <div className={`container-site grid grid-cols-1 md:grid-cols-12 ${row.gap === 'wide' ? 'gap-12' : 'gap-6'}`}>
                {row.columns.map((column) => (
                  <div
                    key={column.id}
                    className={`col-span-1 flex min-w-0 flex-col gap-5 ${columnSpanClasses[column.span]}`}
                  >
                    {column.blocks.map((block) => (
                      <div key={block.id}>{renderBlock(block, lang, pageSlug, siteFacts)}</div>
                    ))}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : null}
    </>
  );
}
