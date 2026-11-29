'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Globe,
  HeartHandshake,
  Loader2,
  MapPin,
  Share2,
  Ticket,
  Users,
} from 'lucide-react';
import { QrCodeBox } from '@/components/qr-code-box';
import {
  ManualPaymentBox,
  type ManualPaymentProof,
} from '@/components/payments/manual-payment-box';
import { BASE_PATH, clientApi } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import type { Activity, EventFormField, EventTicketTier } from '@/types';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const DEFAULT_BKASH = '01970534363';
const DONATION_PRESETS = [500, 1000, 2500, 5000];

function inputCls(extra = '') {
  return cn(
    'mt-1.5 w-full rounded-xl border border-black/10 bg-white px-4 py-2.5 text-sm font-normal text-[var(--color-ink)] outline-none transition focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-light)]',
    extra,
  );
}

function downloadIcs(activity: Activity, title: string, locationText: string) {
  if (!activity.startDate) return;
  const start = new Date(activity.startDate);
  const end = activity.endDate ? new Date(activity.endDate) : new Date(start.getTime() + 2 * 3600_000);
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Volunteer Bangladesh Trust//Event CMS//EN',
    'BEGIN:VEVENT',
    `UID:${activity.id}@vbt.world`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${title.replace(/[\r\n]/g, ' ')}`,
    locationText ? `LOCATION:${locationText.replace(/[\r\n]/g, ' ')}` : '',
    `DESCRIPTION:${(activity.excerptEn || '').replace(/[\r\n]/g, ' ')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ]
    .filter(Boolean)
    .join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${activity.slug}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function EventInteractivePanel({
  activity,
  accentStyle,
}: {
  activity: Activity;
  accentStyle?: React.CSSProperties;
}) {
  const { lang } = useI18n();
  const bn = lang === 'bn';
  const t = (en: string, bnText: string) => (bn ? bnText : en);

  const showReg = Boolean(activity.registrationEnabled);
  const showDonate = activity.allowDonationOnly ?? true;
  const [mode, setMode] = useState<'register' | 'donate'>(showReg ? 'register' : 'donate');

  const tiers: EventTicketTier[] = Array.isArray(activity.ticketTiers) ? activity.ticketTiers : [];
  const [selectedTierId, setSelectedTierId] = useState<string>(tiers[0]?.id || '');
  const selectedTier = tiers.find((ti) => ti.id === selectedTierId);

  const schema = activity.formSchema;
  const fields: EventFormField[] = schema?.fields || [];

  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [emergency, setEmergency] = useState('');
  const [address, setAddress] = useState('');
  const [tributeName, setTributeName] = useState('');
  const [newsletterOptIn, setNewsletterOptIn] = useState(false);
  const [extraDonation, setExtraDonation] = useState('');
  const [feeCovered, setFeeCovered] = useState(false);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});

  const [photo, setPhoto] = useState('');
  const photoRef = useRef<HTMLInputElement>(null);
  const [regProof, setRegProof] = useState<ManualPaymentProof>({
    paymentCategory: 'MOBILE_BANKING',
    paymentChannel: 'bKash',
    accountPaidTo: '',
    senderAccount: '',
    trxId: '',
    receipt: '',
    receiptName: '',
  });
  const [donProof, setDonProof] = useState<ManualPaymentProof>({
    paymentCategory: 'MOBILE_BANKING',
    paymentChannel: 'bKash',
    accountPaidTo: '',
    senderAccount: '',
    trxId: '',
    receipt: '',
    receiptName: '',
  });

  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [regResult, setRegResult] = useState<{
    checkInCode: string;
    isWaitlisted: boolean;
    message: string;
    totalAmount: number;
  } | null>(null);

  // Direct Donation State
  const [donAmount, setDonAmount] = useState('1000');
  const [donName, setDonName] = useState('');
  const [donContact, setDonContact] = useState('');
  const [donFeeCover, setDonFeeCover] = useState(false);
  const [donSending, setDonSending] = useState(false);
  const [donResult, setDonResult] = useState<{ txnId: string; amount: number; message: string } | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const registeredCount = activity.stats?.registeredCount || 0;
  const tierCounts = activity.stats?.tierCounts || {};
  const globalFull = Boolean(activity.capacity && registeredCount >= activity.capacity);
  const tierFull = Boolean(selectedTier?.capacity && (tierCounts[selectedTier.id] || 0) >= selectedTier.capacity);
  const willWaitlist = Boolean((globalFull || tierFull) && activity.waitlistEnabled);
  const regClosedByCapacity = Boolean((globalFull || tierFull) && !activity.waitlistEnabled);
  const deadlinePassed = Boolean(activity.registrationDeadline && Date.now() > new Date(activity.registrationDeadline).getTime());

  const ticketPrice = Number(selectedTier?.price || 0);
  const giftPrice = Math.max(0, Number(extraDonation) || 0);
  const baseTotal = ticketPrice + giftPrice;
  const feePct = Number(activity.feePercent || 1.85);
  const feeAmount =
    feeCovered && activity.feeCoverageEnabled && baseTotal > 0
      ? Math.round(baseTotal * (feePct / 100) * 100) / 100
      : 0;
  const finalTotal = Math.round((baseTotal + feeAmount) * 100) / 100;
  const needsPayment = finalTotal > 0 && !willWaitlist;

  const bkashNumber = activity.bkashNumber?.trim() || DEFAULT_BKASH;
  const pageTitle = bn && activity.titleBn ? activity.titleBn : activity.titleEn;
  const locationLabel = [activity.venueName, activity.venueAddress, activity.virtualLink].filter(Boolean).join(', ');

  const [shareUrl, setShareUrl] = useState(`${BASE_PATH}/activities/${activity.slug}`);

  useEffect(() => {
    setShareUrl(`${window.location.origin}${BASE_PATH}/activities/${activity.slug}`);
  }, [activity.slug]);

  const goal = Number(activity.goalAmount || 0);
  const raised = activity.stats?.totalRaised ?? Number(activity.raisedAmount || 0);
  const progressPct = goal > 0 ? Math.min(100, Math.round((raised / goal) * 100)) : 0;

  const visibleFields = fields.filter((f) => {
    if (f.tierIds && f.tierIds.length > 0 && selectedTierId && !f.tierIds.includes(selectedTierId)) {
      return false;
    }
    if (f.condition?.fieldId) {
      const current = String(answers[f.condition.fieldId] ?? '');
      return f.condition.operator === 'not_equals'
        ? current !== f.condition.value
        : current === f.condition.value;
    }
    return true;
  });

  const handleFile = (
    file: File | undefined,
    acceptPdf: boolean,
    onDone: (dataUrl: string, name: string) => void,
  ) => {
    if (!file) return;
    const regex = acceptPdf ? /^(image\/(png|jpe?g|webp)|application\/pdf)$/i : /^image\/(png|jpe?g|webp)$/i;
    if (!regex.test(file.type)) {
      setError(t('Unsupported file type.', 'অসমর্থিত ফাইল ফরম্যাট।'));
      return;
    }
    if (file.size > (acceptPdf ? 5 : 2) * 1024 * 1024) {
      setError(t('File exceeds size limit.', 'ফাইলটির আকার সীমার চেয়ে বড়।'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => onDone(String(reader.result || ''), file.name);
    reader.readAsDataURL(file);
  };

  const submitRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError('');
    try {
      const res = await clientApi<{
        success: boolean;
        checkInCode: string;
        isWaitlisted: boolean;
        totalAmount: number;
        message: string;
      }>('/public/registrations', {
        method: 'POST',
        body: JSON.stringify({
          slug: activity.slug,
          tag: activity.slug,
          activityId: activity.id,
          name,
          mobile,
          email: email || undefined,
          organization: organization || undefined,
          bloodGroup: bloodGroup || undefined,
          emergency: emergency || undefined,
          address: address || undefined,
          photo: photo || undefined,
          tierId: selectedTier?.id || undefined,
          tierName: selectedTier?.nameEn || undefined,
          ticketAmount: ticketPrice,
          donationAmount: giftPrice,
          feeCovered,
          paymentType: selectedTier?.id || (finalTotal > 0 ? regProof.paymentChannel : 'free'),
          ...(needsPayment
            ? {
                paymentCategory: regProof.paymentCategory,
                paymentChannel: regProof.paymentChannel,
                accountPaidTo: regProof.accountPaidTo,
                senderAccount: regProof.senderAccount.trim() || undefined,
                bkashTrxId: regProof.trxId.trim(),
                receipt: regProof.receipt,
              }
            : {}),
          tributeName: tributeName || undefined,
          newsletterOptIn,
          answers,
          consent: true,
        }),
      });
      setRegResult({
        checkInCode: res.checkInCode,
        isWaitlisted: res.isWaitlisted,
        totalAmount: res.totalAmount,
        message: res.message,
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  const submitDirectDonation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!donProof.trxId.trim() || !donProof.receipt) {
      setError(t('Please enter Transaction ID / Bank Ref and upload receipt proof.', 'অনুগ্রহ করে ট্রানজেকশন আইডি এবং রসিদ আপলোড করুন।'));
      return;
    }
    setDonSending(true);
    setError('');
    const num = Math.max(0, Number(donAmount) || 0);
    const fee =
      donFeeCover && activity.feeCoverageEnabled && num > 0
        ? Math.round(num * (feePct / 100) * 100) / 100
        : 0;
    const total = Math.round((num + fee) * 100) / 100;
    try {
      const res = await clientApi<{ txnId: string; message: string }>('/public/donations', {
        method: 'POST',
        body: JSON.stringify({
          name: donName || undefined,
          phoneOrEmail: donContact,
          amount: String(total),
          type: 'REGULAR',
          activityId: activity.id,
          feeCovered: donFeeCover,
          paymentCategory: donProof.paymentCategory,
          paymentChannel: donProof.paymentChannel,
          accountNumberPaidTo: donProof.accountPaidTo,
          senderAccount: donProof.senderAccount.trim() || undefined,
          paymentTrxId: donProof.trxId.trim(),
          receipt: donProof.receipt,
        }),
      });
      setDonResult({ txnId: res.txnId, amount: total, message: res.message });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setDonSending(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Schedule & Venue Summary Card */}
      {(activity.startDate || activity.venueName || activity.virtualLink || activity.capacity) ? (
        <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-[var(--shadow-card)]">
          <div className="space-y-3 text-sm">
            {activity.startDate ? (
              <div className="flex items-start gap-3">
                <Calendar size={18} className="mt-0.5 shrink-0 text-[var(--color-primary)]" />
                <div>
                  <p className="font-bold text-[var(--color-ink)]">
                    {new Date(activity.startDate).toLocaleString('en-US', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                      timeZone: activity.timezone || 'Asia/Dhaka',
                    })}
                    {activity.endDate
                      ? ` – ${new Date(activity.endDate).toLocaleString('en-US', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                          timeZone: activity.timezone || 'Asia/Dhaka',
                        })}`
                      : ''}
                  </p>
                  <p className="text-xs text-[var(--color-ink-muted)]">{activity.timezone || 'Asia/Dhaka'}</p>
                  <button
                    type="button"
                    onClick={() => downloadIcs(activity, pageTitle, locationLabel)}
                    className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-[var(--color-primary-light)] px-2.5 py-1 text-xs font-bold text-[var(--color-primary-dark)] hover:opacity-85"
                  >
                    + {t('Add to Calendar (.ics)', 'ক্যালেন্ডারে যুক্ত করুন (.ics)')}
                  </button>
                </div>
              </div>
            ) : null}

            {(activity.venueName || activity.venueAddress) ? (
              <div className="flex items-start gap-3">
                <MapPin size={18} className="mt-0.5 shrink-0 text-[var(--color-crimson)]" />
                <div>
                  {activity.venueName ? <p className="font-bold text-[var(--color-ink)]">{activity.venueName}</p> : null}
                  {activity.venueAddress ? <p className="text-xs text-[var(--color-ink-soft)]">{activity.venueAddress}</p> : null}
                  {activity.mapUrl ? (
                    <a
                      href={activity.mapUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-block text-xs font-bold text-[var(--color-royal)] underline"
                    >
                      {t('Open in Google Maps →', 'ম্যাপে দেখুন →')}
                    </a>
                  ) : null}
                </div>
              </div>
            ) : null}

            {activity.virtualLink ? (
              <div className="flex items-start gap-3">
                <Globe size={18} className="mt-0.5 shrink-0 text-[var(--color-royal)]" />
                <div>
                  <p className="font-bold text-[var(--color-ink)]">{t('Online Event Link', 'অনলাইন লিংক')}</p>
                  <a
                    href={activity.virtualLink}
                    target="_blank"
                    rel="noreferrer"
                    className="break-all text-xs font-semibold text-[var(--color-royal)] underline"
                  >
                    {activity.virtualLink}
                  </a>
                </div>
              </div>
            ) : null}

            {activity.capacity ? (
              <div className="flex items-center gap-3 text-xs font-semibold text-[var(--color-ink-soft)]">
                <Users size={16} className="text-[var(--color-primary)]" />
                {t(
                  `${Math.max(0, activity.capacity - registeredCount)} seats remaining (${registeredCount}/${activity.capacity} registered)`,
                  `${Math.max(0, activity.capacity - registeredCount)}টি আসন বাকি (${registeredCount}/${activity.capacity})`,
                )}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Live Fundraising Progress Thermometer */}
      {activity.fundraisingEnabled && goal > 0 ? (
        <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-bold uppercase tracking-wide text-[var(--color-gold-deep)]">
              {t('Fundraising Progress', 'তহবিল সংগ্রহ অগ্রগতি')}
            </span>
            <span className="text-xs font-bold text-[var(--color-ink-muted)]">{progressPct}%</span>
          </div>
          <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-[var(--color-mist)]">
            <div
              className="h-full rounded-full bg-[var(--color-primary)] transition-all duration-500"
              style={{ width: `${progressPct}%`, ...accentStyle }}
            />
          </div>
          <div className="mt-2.5 flex items-baseline justify-between text-sm">
            <span className="font-bold text-[var(--color-ink)]">৳{raised.toLocaleString()}</span>
            <span className="text-xs text-[var(--color-ink-muted)]">
              {t('Goal', 'লক্ষ্য')}: ৳{goal.toLocaleString()}
            </span>
          </div>
        </div>
      ) : null}

      {/* Registration / Direct Donation Widget */}
      {(showReg || showDonate) ? (
        <div className="rounded-2xl border border-black/5 bg-white p-6 shadow-[var(--shadow-card)]">
          {showReg && showDonate ? (
            <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl bg-[var(--color-mist)] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={cn(
                  'inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition',
                  mode === 'register' ? 'bg-[var(--color-primary)] text-white shadow-sm' : 'text-[var(--color-ink-soft)]',
                )}
              >
                <Ticket size={14} /> {t('Register / Tickets', 'নিবন্ধন ও টিকিট')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('donate');
                  setError('');
                }}
                className={cn(
                  'inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition',
                  mode === 'donate' ? 'bg-[var(--color-gold-deep)] text-white shadow-sm' : 'text-[var(--color-ink-soft)]',
                )}
              >
                <HeartHandshake size={14} /> {t('Donate Directly', 'সরাসরি অনুদান')}
              </button>
            </div>
          ) : null}

          {mode === 'register' && showReg ? (
            regResult ? (
              <div className="space-y-4 text-center">
                <CheckCircle2 size={44} className="mx-auto text-[var(--color-primary)]" />
                <h3 className="text-lg font-bold">
                  {regResult.isWaitlisted
                    ? t('Added to Priority Waitlist', 'অপেক্ষমান তালিকায় যুক্ত হয়েছেন')
                    : t('Registration Recorded!', 'নিবন্ধন সম্পন্ন হয়েছে!')}
                </h3>
                <p className="text-sm text-[var(--color-ink-soft)]">{regResult.message}</p>
                {regResult.checkInCode ? (
                  <div className="flex flex-col items-center rounded-2xl border border-black/10 bg-[var(--color-mist)]/60 p-4">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
                      {t('Digital Door Check-In Pass', 'প্রবেশ পাস ও কিউআর কোড')}
                    </p>
                    <div className="my-2">
                      <QrCodeBox value={regResult.checkInCode} size={120} />
                    </div>
                    <p className="font-mono text-base font-bold text-[var(--color-royal)]">{regResult.checkInCode}</p>
                  </div>
                ) : null}
                {activity.startDate ? (
                  <button
                    type="button"
                    onClick={() => downloadIcs(activity, pageTitle, locationLabel)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-primary-light)] px-4 py-2 text-xs font-bold text-[var(--color-primary-dark)]"
                  >
                    <Calendar size={14} /> {t('Save to Calendar (.ics)', 'ক্যালেন্ডারে সংরক্ষণ করুন')}
                  </button>
                ) : null}
              </div>
            ) : deadlinePassed ? (
              <p className="rounded-xl bg-[var(--color-mist)] p-4 text-center text-sm font-semibold text-[var(--color-ink-soft)]">
                {t('Registration for this event has closed.', 'এই ইভেন্টের নিবন্ধন সময় শেষ হয়েছে।')}
              </p>
            ) : (
              <form onSubmit={submitRegistration} className="space-y-4">
                <h3 className="text-lg font-bold">{t('Register for This Event', 'ইভেন্টে নিবন্ধন করুন')}</h3>

                {/* Ticket Tiers */}
                {tiers.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
                      {t('Select Ticket Tier', 'টিকিটের ধরন নির্বাচন করুন')}
                    </p>
                    {tiers.map((tier) => {
                      const used = tierCounts[tier.id] || 0;
                      const isSold = Boolean(tier.capacity && used >= tier.capacity);
                      return (
                        <label
                          key={tier.id}
                          className={cn(
                            'flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 text-sm transition',
                            selectedTierId === tier.id
                              ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)]/40'
                              : 'border-black/10 hover:border-black/25',
                          )}
                        >
                          <div className="flex items-center gap-2.5">
                            <input
                              type="radio"
                              name="tier"
                              checked={selectedTierId === tier.id}
                              onChange={() => setSelectedTierId(tier.id)}
                              className="accent-[var(--color-primary)]"
                            />
                            <div>
                              <p className="font-bold text-[var(--color-ink)]">
                                {bn && tier.nameBn ? tier.nameBn : tier.nameEn}
                              </p>
                              {tier.capacity ? (
                                <p className="text-[11px] text-[var(--color-ink-muted)]">
                                  {isSold
                                    ? activity.waitlistEnabled
                                      ? t('Full — Waitlist open', 'পূর্ণ — ওয়েটলিস্ট চালু')
                                      : t('Sold out', 'আসন পূর্ণ')
                                    : `${tier.capacity - used} left`}
                                </p>
                              ) : null}
                            </div>
                          </div>
                          <span className="font-bold text-[var(--color-primary-dark)]">
                            {Number(tier.price) > 0 ? `৳${Number(tier.price).toLocaleString()}` : t('Free', 'ফ্রি')}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                ) : null}

                {/* Locked System Fields */}
                <label className="block text-xs font-semibold">
                  {t('Full Name *', 'পূর্ণ নাম *')}
                  <input required value={name} onChange={(e) => setName(e.target.value)} className={inputCls()} />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-semibold">
                    {t('Mobile Number *', 'মোবাইল নম্বর *')}
                    <input required value={mobile} onChange={(e) => setMobile(e.target.value)} className={inputCls()} />
                  </label>
                  <label className="block text-xs font-semibold">
                    {t('Email', 'ইমেইল')}
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls()} />
                  </label>
                </div>

                {/* Configurable Core Profile Fields */}
                <div className="grid gap-3 sm:grid-cols-2">
                  {schema?.requireOrganization ? (
                    <label className="block text-xs font-semibold">
                      {t('Organization / Institution', 'প্রতিষ্ঠান')}
                      <input value={organization} onChange={(e) => setOrganization(e.target.value)} className={inputCls()} />
                    </label>
                  ) : null}
                  {schema?.requireBloodGroup ? (
                    <label className="block text-xs font-semibold">
                      {t('Blood Group', 'রক্তের গ্রুপ')}
                      <select value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)} className={inputCls()}>
                        <option value="">Select…</option>
                        {BLOOD_GROUPS.map((bg) => (
                          <option key={bg} value={bg}>
                            {bg}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : null}
                  {schema?.requireEmergency ? (
                    <label className="block text-xs font-semibold sm:col-span-2">
                      {t('Emergency Contact', 'জরুরি যোগাযোগ')}
                      <input value={emergency} onChange={(e) => setEmergency(e.target.value)} className={inputCls()} />
                    </label>
                  ) : null}
                  {schema?.requireAddress ? (
                    <label className="block text-xs font-semibold sm:col-span-2">
                      {t('Present Address', 'বর্তমান ঠিকানা')}
                      <input value={address} onChange={(e) => setAddress(e.target.value)} className={inputCls()} />
                    </label>
                  ) : null}
                </div>

                {schema?.requirePhoto ? (
                  <div>
                    <p className="text-xs font-semibold">{t('Participant Photo', 'অংশগ্রহণকারীর ছবি')}</p>
                    <input
                      ref={photoRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => handleFile(e.target.files?.[0], false, (d) => setPhoto(d))}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => photoRef.current?.click()}
                      className="mt-1.5 inline-flex items-center gap-2 rounded-xl border border-black/10 px-3.5 py-2 text-xs font-semibold"
                    >
                      <Camera size={14} /> {photo ? t('Change photo', 'ছবি পরিবর্তন করুন') : t('Upload photo', 'ছবি আপলোড করুন')}
                    </button>
                  </div>
                ) : null}

                {/* Dynamic Custom Form Builder Fields */}
                {visibleFields.map((f) => {
                  const lbl = bn && f.labelBn ? f.labelBn : f.labelEn;
                  return (
                    <div key={f.id} className="text-xs font-semibold">
                      {f.type === 'checkbox' || f.type === 'waiver' ? (
                        <label
                          className={cn(
                            'flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 font-normal',
                            f.type === 'waiver' ? 'border-[var(--color-gold-deep)]/40 bg-[var(--color-gold-lighter)]/40' : 'border-black/10',
                          )}
                        >
                          <input
                            type="checkbox"
                            required={Boolean(f.required)}
                            checked={Boolean(answers[f.id])}
                            onChange={(e) => setAnswers((a) => ({ ...a, [f.id]: e.target.checked }))}
                            className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-primary)]"
                          />
                          <span className="leading-relaxed text-[var(--color-ink)]">
                            {lbl} {f.required ? <span className="text-[var(--color-crimson)]">*</span> : null}
                          </span>
                        </label>
                      ) : f.type === 'checkboxes' ? (
                        <div>
                          <span>
                            {lbl} {f.required ? <span className="text-[var(--color-crimson)]">*</span> : null}
                          </span>
                          <div className="mt-1.5 flex flex-wrap gap-2.5">
                            {(f.options || []).map((opt) => {
                              const arr = Array.isArray(answers[f.id]) ? (answers[f.id] as string[]) : [];
                              const checked = arr.includes(opt);
                              return (
                                <label key={opt} className="inline-flex items-center gap-1.5 rounded-lg border border-black/10 px-2.5 py-1.5 font-normal">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={(e) => {
                                      const next = e.target.checked ? [...arr, opt] : arr.filter((x) => x !== opt);
                                      setAnswers((a) => ({ ...a, [f.id]: next }));
                                    }}
                                  />
                                  {opt}
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      ) : f.type === 'select' ? (
                        <label className="block">
                          {lbl} {f.required ? <span className="text-[var(--color-crimson)]">*</span> : null}
                          <select
                            required={Boolean(f.required)}
                            value={String(answers[f.id] ?? '')}
                            onChange={(e) => setAnswers((a) => ({ ...a, [f.id]: e.target.value }))}
                            className={inputCls()}
                          >
                            <option value="">Select…</option>
                            {(f.options || []).map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </label>
                      ) : f.type === 'textarea' ? (
                        <label className="block">
                          {lbl} {f.required ? <span className="text-[var(--color-crimson)]">*</span> : null}
                          <textarea
                            rows={2}
                            required={Boolean(f.required)}
                            placeholder={f.placeholder}
                            value={String(answers[f.id] ?? '')}
                            onChange={(e) => setAnswers((a) => ({ ...a, [f.id]: e.target.value }))}
                            className={inputCls()}
                          />
                        </label>
                      ) : (
                        <label className="block">
                          {lbl} {f.required ? <span className="text-[var(--color-crimson)]">*</span> : null}
                          <input
                            type={f.type === 'date' ? 'date' : 'text'}
                            required={Boolean(f.required)}
                            placeholder={f.placeholder}
                            value={String(answers[f.id] ?? '')}
                            onChange={(e) => setAnswers((a) => ({ ...a, [f.id]: e.target.value }))}
                            className={inputCls()}
                          />
                        </label>
                      )}
                    </div>
                  );
                })}

                {/* Optional Tribute & Extra Gift */}
                {schema?.tributeEnabled ? (
                  <label className="block text-xs font-semibold">
                    {t('In Honor / In Memory Of (Optional Tribute)', 'সম্মাননা বা স্মরণে (ঐচ্ছিক)')}
                    <input
                      value={tributeName}
                      onChange={(e) => setTributeName(e.target.value)}
                      placeholder={t('Dedicate your participation to someone', 'কারো নামে উৎসর্গ করুন')}
                      className={inputCls()}
                    />
                  </label>
                ) : null}

                {activity.fundraisingEnabled ? (
                  <label className="block text-xs font-semibold">
                    {t('Add Optional Extra Donation (BDT)', 'অতিরিক্ত অনুদান যুক্ত করুন (টাকা, ঐচ্ছিক)')}
                    <input
                      type="number"
                      min={0}
                      value={extraDonation}
                      onChange={(e) => setExtraDonation(e.target.value)}
                      placeholder="0"
                      className={inputCls()}
                    />
                  </label>
                ) : null}

                {activity.feeCoverageEnabled && baseTotal > 0 ? (
                  <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-[var(--color-mist)]/70 p-3 text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={feeCovered}
                      onChange={(e) => setFeeCovered(e.target.checked)}
                      className="h-4 w-4 accent-[var(--color-primary)]"
                    />
                    <span>
                      {t(
                        `Cover ${feePct}% processing fee (+৳${Math.round(baseTotal * (feePct / 100))}) so 100% supports the mission`,
                        `${feePct}% প্রসেসিং ফি বহন করুন (+৳${Math.round(baseTotal * (feePct / 100))})`,
                      )}
                    </span>
                  </label>
                ) : null}

                {needsPayment ? (
                  <ManualPaymentBox
                    amountLabel={`৳${finalTotal.toLocaleString()}`}
                    overrideBkashNumber={activity.bkashNumber}
                    value={regProof}
                    required={true}
                    onChange={setRegProof}
                    onError={setError}
                  />
                ) : null}

                {schema?.declarationEn || schema?.declarationBn ? (
                  <p className="rounded-xl bg-[var(--color-mist)]/60 p-3 text-[11px] leading-relaxed text-[var(--color-ink-soft)]">
                    {bn && schema.declarationBn ? schema.declarationBn : schema.declarationEn}
                  </p>
                ) : null}

                {schema?.newsletterEnabled ? (
                  <label className="flex items-center gap-2 text-xs text-[var(--color-ink-soft)]">
                    <input
                      type="checkbox"
                      checked={newsletterOptIn}
                      onChange={(e) => setNewsletterOptIn(e.target.checked)}
                      className="h-3.5 w-3.5 accent-[var(--color-primary)]"
                    />
                    {schema.newsletterLabelEn || t('Send me updates on upcoming Volunteer Bangladesh Trust events', 'আসন্ন ইভেন্ট ও কার্যক্রমের আপডেট পাঠান')}
                  </label>
                ) : null}

                {error ? <p className="text-xs font-semibold text-[var(--color-crimson)]">{error}</p> : null}

                <button
                  type="submit"
                  disabled={sending || regClosedByCapacity}
                  style={accentStyle}
                  className="w-full rounded-xl bg-[var(--color-primary)] py-3 text-sm font-bold text-white transition hover:bg-[var(--color-primary-dark)] disabled:opacity-50"
                >
                  {sending ? (
                    <Loader2 size={16} className="mx-auto animate-spin" />
                  ) : regClosedByCapacity ? (
                    t('Registration Full', 'আসন পূর্ণ')
                  ) : willWaitlist ? (
                    t('Join Priority Waitlist', 'অপেক্ষমান তালিকায় যুক্ত হোন')
                  ) : finalTotal > 0 ? (
                    t(`Complete Registration (৳${finalTotal.toLocaleString()})`, `নিবন্ধন সম্পন্ন করুন (৳${finalTotal.toLocaleString()})`)
                  ) : (
                    t('Confirm Free Registration', 'ফ্রি নিবন্ধন নিশ্চিত করুন')
                  )}
                </button>
              </form>
            )
          ) : null}

          {/* Direct Event Donation Tab */}
          {mode === 'donate' && showDonate ? (
            donResult ? (
              <div className="space-y-3 text-center">
                <CheckCircle2 size={40} className="mx-auto text-[var(--color-gold-deep)]" />
                <h3 className="text-lg font-bold">{t('Donation Reference Ready', 'অনুদান রেফারেন্স তৈরি হয়েছে')}</h3>
                <p className="font-mono text-sm font-bold text-[var(--color-royal)]">{donResult.txnId}</p>
                <p className="text-xs text-[var(--color-ink-soft)]">
                  Send ৳{donResult.amount.toLocaleString()} to bKash/Nagad <strong>{bkashNumber}</strong> with reference{' '}
                  <strong>{donResult.txnId}</strong>. {donResult.message}
                </p>
              </div>
            ) : (
              <form onSubmit={submitDirectDonation} className="space-y-4">
                <h3 className="text-lg font-bold">{t('Support This Event', 'এই ইভেন্টে সহায়তা করুন')}</h3>
                <div className="grid grid-cols-4 gap-2">
                  {DONATION_PRESETS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setDonAmount(String(amt))}
                      className={cn(
                        'rounded-lg py-2 text-xs font-bold ring-1 transition',
                        Number(donAmount) === amt
                          ? 'bg-[var(--color-primary)] text-white ring-[var(--color-primary)]'
                          : 'bg-white text-[var(--color-ink-soft)] ring-black/10',
                      )}
                    >
                      ৳{amt.toLocaleString()}
                    </button>
                  ))}
                </div>
                <label className="block text-xs font-semibold">
                  {t('Amount (BDT) *', 'পরিমাণ (টাকা) *')}
                  <input
                    required
                    type="number"
                    min={10}
                    value={donAmount}
                    onChange={(e) => setDonAmount(e.target.value)}
                    className={inputCls()}
                  />
                </label>
                {activity.feeCoverageEnabled && Number(donAmount) > 0 ? (
                  <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-[var(--color-mist)]/70 p-3 text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={donFeeCover}
                      onChange={(e) => setDonFeeCover(e.target.checked)}
                      className="h-4 w-4 accent-[var(--color-primary)]"
                    />
                    <span>
                      {t(
                        `Cover ${feePct}% processing fee (+৳${Math.round(Number(donAmount) * (feePct / 100))})`,
                        `${feePct}% প্রসেসিং ফি বহন করুন`,
                      )}
                    </span>
                  </label>
                ) : null}
                <input
                  value={donName}
                  onChange={(e) => setDonName(e.target.value)}
                  placeholder={t('Your Name (Optional)', 'আপনার নাম (ঐচ্ছিক)')}
                  className={inputCls('mt-0')}
                />
                <input
                  required
                  value={donContact}
                  onChange={(e) => setDonContact(e.target.value)}
                  placeholder={t('Phone or Email *', 'মোবাইল বা ইমেইল *')}
                  className={inputCls('mt-0')}
                />
                <ManualPaymentBox
                  amountLabel={`৳${(Number(donAmount || 0) + (donFeeCover && activity.feeCoverageEnabled ? Math.round(Number(donAmount || 0) * (feePct / 100)) : 0)).toLocaleString()}`}
                  overrideBkashNumber={activity.bkashNumber}
                  value={donProof}
                  required={true}
                  onChange={setDonProof}
                  onError={setError}
                />
                {error ? <p className="text-xs font-semibold text-[var(--color-crimson)]">{error}</p> : null}
                <button
                  type="submit"
                  disabled={donSending}
                  style={accentStyle}
                  className="w-full rounded-xl bg-[var(--color-primary)] py-3 text-sm font-bold text-white transition hover:bg-[var(--color-primary-dark)] disabled:opacity-50"
                >
                  {donSending ? <Loader2 size={16} className="mx-auto animate-spin" /> : t('Donate Now', 'দান করুন')}
                </button>
              </form>
            )
          ) : null}
        </div>
      ) : null}

      {/* Share & On-Site Scannable QR Card */}
      <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
              <Share2 size={13} /> {t('Share & Scan QR', 'শেয়ার ও কিউআর কোড')}
            </p>
            <p className="mt-1 text-xs text-[var(--color-ink-soft)]">
              {t('Share this event link or scan QR for instant mobile access.', 'সহজে শেয়ার বা স্ক্যান করতে কিউআর কোড ব্যবহার করুন।')}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(shareUrl).catch(() => {});
                  setCopiedUrl(true);
                  setTimeout(() => setCopiedUrl(false), 1800);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-mist)] px-3 py-1.5 text-xs font-bold text-[var(--color-ink)]"
              >
                {copiedUrl ? <Check size={13} className="text-[var(--color-primary)]" /> : <Copy size={13} />} Copy Link
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${pageTitle} — ${shareUrl}`)}`}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-[#25D366]/15 px-3 py-1.5 text-xs font-bold text-[#128C7E]"
              >
                WhatsApp
              </a>
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-[#1877F2]/15 px-3 py-1.5 text-xs font-bold text-[#1877F2]"
              >
                Facebook
              </a>
            </div>
          </div>
          <QrCodeBox value={shareUrl} size={96} className="shrink-0" />
        </div>
      </div>
    </div>
  );
}
