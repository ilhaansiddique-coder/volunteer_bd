'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, FileText, Loader2, Send, Upload } from 'lucide-react';
import { PageHero } from '@/components/page-hero';
import { clientApi } from '@/lib/api';
import { circularApi, circularDate, opportunitySlug, type CircularKind } from '@/lib/circulars';

interface ApplicationFormInfo {
  id: string; titleEn: string; titleBn: string; deadline: string; open: boolean;
}

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
    reader.onerror = () => reject(new Error('Could not read CV.'));
    reader.readAsDataURL(file);
  });
}

export function CareerApplicationForm({ id, lang, kind = 'career' }: { id: string; lang: 'en' | 'bn'; kind?: CircularKind }) {
  const internship = kind === 'internship';
  const volunteer = kind === 'volunteer';
  const api = circularApi(kind);
  const backPath = '/pages/' + opportunitySlug(kind);
  const t = (en: string, bn: string) => lang === 'bn' ? bn : en;
  const [info, setInfo] = useState<ApplicationFormInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reference, setReference] = useState('');
  const [cv, setCv] = useState<File | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({
    fullName: '', email: '', phone: '', education: '', experience: '', coverLetter: '', consent: false,
  });

  useEffect(() => {
    let current = true;
    setLoading(true);
    setInfo(null);
    setReference('');
    setError('');
    clientApi<ApplicationFormInfo>(api + '/' + encodeURIComponent(id) + '/application-form')
      .then((data) => { if (current) setInfo(data); })
      .catch(() => { if (current) setError('Application form could not be found.'); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [id, api]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    if (!cv || cv.size > 5 * 1024 * 1024 || !cv.name.toLowerCase().endsWith('.pdf')) {
      setError(t('Choose a PDF CV up to 5 MB.', '৫ এমবির মধ্যে একটি PDF সিভি নির্বাচন করুন।')); return;
    }
    if (!form.consent) return;
    setBusy(true);
    try {
      const result = await clientApi<{ reference: string }>(api + '/' + encodeURIComponent(id) + '/applications', {
        method: 'POST', body: JSON.stringify({ ...form, cvName: cv.name, cvData: await readFile(cv) }),
      });
      setReference(result.reference);
      setCv(null);
      setForm({ fullName: '', email: '', phone: '', education: '', experience: '', coverLetter: '', consent: false });
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : '';
      const translated: Record<string, string> = {
        'An application with this email has already been submitted for this circular.': 'এই বিজ্ঞপ্তিতে এই ইমেইল দিয়ে ইতিমধ্যে আবেদন করা হয়েছে।',
        'Applications for this circular are closed.': 'এই বিজ্ঞপ্তির আবেদন বন্ধ হয়েছে।',
        'Upload a PDF CV no larger than 5 MB.': '৫ এমবির মধ্যে একটি PDF সিভি আপলোড করুন।',
      };
      setError(lang === 'bn' && translated[message] ? translated[message] : message || t('Could not submit application.', 'আবেদন জমা দেওয়া যায়নি।'));
    }
    finally { setBusy(false); }
  }

  const field = (key: 'fullName' | 'email' | 'phone' | 'education', label: string, type: string, max: number) => (
    <label className="block text-sm font-semibold">{label}
      <input type={type} required maxLength={max} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })}
        className="mt-1.5 block w-full rounded-xl border border-black/15 bg-white px-3 py-3 font-normal focus:outline-2 focus:outline-[var(--color-primary)]" />
    </label>
  );
  const text = (key: 'experience' | 'coverLetter', label: string) => (
    <label className="block text-sm font-semibold">{label}
      <textarea rows={4} maxLength={4000} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })}
        className="mt-1.5 block w-full rounded-xl border border-black/15 bg-white px-3 py-3 font-normal focus:outline-2 focus:outline-[var(--color-primary)]" />
    </label>
  );

  return <>
    <PageHero title={volunteer ? t('Volunteer application', 'স্বেচ্ছাসেবক আবেদন') : internship ? t('Internship application', 'ইন্টার্নশিপ আবেদন') : t('Career application', 'চাকরির আবেদন')} subtitle={t('Volunteer Bangladesh Trust recruitment', 'ভলান্টিয়ার বাংলাদেশ ট্রাস্ট নিয়োগ')} />
    <section className="section-pad">
      <div className="container-site max-w-3xl">
        <Link href={backPath} className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-primary)]"><ArrowLeft size={16} /> {volunteer ? t('Back to volunteer circulars', 'স্বেচ্ছাসেবক বিজ্ঞপ্তিতে ফিরুন') : internship ? t('Back to internships', 'ইন্টার্নশিপে ফিরুন') : t('Back to opportunities', 'চাকরির সুযোগে ফিরুন')}</Link>
        {loading ? <p role="status">{t('Loading application…', 'আবেদন লোড হচ্ছে…')}</p>
        : reference ? <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-emerald-900">
          <CheckCircle2 size={34} /><h2 className="mt-3 text-xl font-bold">{t('Application submitted', 'আবেদন জমা হয়েছে')}</h2>
          <p className="mt-2">{t('Keep this reference for your records', 'রেফারেন্সটি সংরক্ষণ করুন')}</p>
          <p className="mt-2 break-all rounded-lg bg-white p-3 font-mono">{reference}</p>
          <Link href={backPath} className="mt-5 inline-block rounded-xl bg-[var(--color-primary)] px-4 py-2 font-bold text-white">{volunteer ? t('View volunteer circulars', 'স্বেচ্ছাসেবক বিজ্ঞপ্তি দেখুন') : internship ? t('View internships', 'ইন্টার্নশিপ দেখুন') : t('View opportunities', 'চাকরির সুযোগ দেখুন')}</Link>
        </div>
        : !info ? <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">{t('Application form could not be found.', 'আবেদন ফর্ম পাওয়া যায়নি।')}</p>
        : !info.open ? <p role="status" className="rounded-xl bg-amber-50 p-5 text-amber-900">{t('Applications for this circular are currently closed.', 'এই বিজ্ঞপ্তির আবেদন বর্তমানে বন্ধ।')}</p>
        : <div className="overflow-hidden rounded-2xl border border-black/10 bg-white shadow-[var(--shadow-card)]">
          <header className="border-b border-black/10 bg-[var(--color-mist)] p-5 sm:p-7">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">{t('Applying for', 'আবেদনের পদ')}</p>
            <h2 className="mt-1 text-xl font-bold sm:text-2xl">{lang === 'bn' ? info.titleBn : info.titleEn}</h2>
            <p className="mt-2 text-sm text-[var(--color-ink-soft)]">{t('Deadline', 'শেষ তারিখ')} · {circularDate(info.deadline, lang)}</p>
          </header>
          <form onSubmit={submit} className="space-y-7 p-5 sm:p-7">
            <fieldset className="space-y-4">
              <legend className="mb-3 text-lg font-bold">{t('Personal details', 'ব্যক্তিগত তথ্য')}</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                {field('fullName', t('Full name', 'পূর্ণ নাম'), 'text', 150)}
                {field('email', t('Email address', 'ইমেইল'), 'email', 254)}
                {field('phone', t('Phone number', 'ফোন নম্বর'), 'tel', 40)}
              </div>
            </fieldset>
            <fieldset className="space-y-4 border-t border-black/10 pt-5">
              <legend className="px-1 text-lg font-bold">{t('Qualifications', 'যোগ্যতা')}</legend>
              {field('education', t('Educational qualification', 'শিক্ষাগত যোগ্যতা'), 'text', 500)}
              {text('experience', t('Work experience (optional)', 'কাজের অভিজ্ঞতা (ঐচ্ছিক)'))}
              {text('coverLetter', t('Cover letter (optional)', 'কভার লেটার (ঐচ্ছিক)'))}
            </fieldset>
            <fieldset className="space-y-3 border-t border-black/10 pt-5">
              <legend className="px-1 text-lg font-bold">{t('CV and consent', 'সিভি ও সম্মতি')}</legend>
              <label className="inline-flex cursor-pointer">
                <input ref={fileInput} type="file" accept=".pdf,application/pdf" className="peer sr-only" onChange={(event) => setCv(event.target.files?.[0] ?? null)} />
                <span className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2.5 font-bold text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2">
                  <Upload size={17} /> {t('Choose CV PDF', 'PDF সিভি নির্বাচন')}
                </span>
              </label>
              <p className="flex items-center gap-2 break-all text-sm text-[var(--color-ink-soft)]"><FileText size={16} /> {cv?.name || t('PDF only, up to 5 MB', 'শুধু PDF, সর্বোচ্চ ৫ এমবি')}</p>
              <label className="flex cursor-pointer items-start gap-3 text-sm">
                <input type="checkbox" required checked={form.consent} onChange={(event) => setForm({ ...form, consent: event.target.checked })} className="mt-1" />
                <span>{t('I agree to share my details and CV with Volunteer Bangladesh Trust for recruitment review.', 'নিয়োগ মূল্যায়নের জন্য আমার তথ্য ও সিভি ভলান্টিয়ার বাংলাদেশ ট্রাস্টের সঙ্গে শেয়ার করতে সম্মত।')}</span>
              </label>
            </fieldset>
            {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
            <button disabled={busy} className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-3 font-bold text-white disabled:opacity-50">
              {busy ? <Loader2 size={17} className="animate-spin" /> : <Send size={17} />} {t('Submit application', 'আবেদন জমা দিন')}
            </button>
          </form>
        </div>}
        {!info && error && <span className="sr-only">{error}</span>}
      </div>
    </section>
  </>;
}
