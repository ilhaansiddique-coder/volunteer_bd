import { Clock, Landmark, Mail, MapPin, Phone, Smartphone } from 'lucide-react';
import { PageHero } from '@/components/page-hero';
import { ContactForm } from '@/components/contact-form';
import { getSiteBag } from '@/lib/get-site';
import { getServerLang } from '@/lib/server-lang';
import type { PaymentAccountConfig, SiteSettings } from '@/types';

export default async function ContactPage() {
  const lang = await getServerLang();
  const bn = lang === 'bn';
  const bag = await getSiteBag();
  const settings = (bag.settings?.site as SiteSettings | undefined) ?? {};
  const contact = (bag.settings?.contact as { officeHours?: string; hotline?: string; paymentNote?: string } | undefined) ?? {};
  const paymentAccounts = Array.isArray(bag.settings?.paymentAccounts)
    ? (bag.settings.paymentAccounts as PaymentAccountConfig[]).filter((a) => a.enabled !== false)
    : [];

  const fullAddress = [settings.addressLine1, settings.addressLine2].filter(Boolean).join(', ');

  return (
    <>
      <PageHero
        title={bn ? 'যোগাযোগ' : 'Contact Us'}
        subtitle={
          bn
            ? 'প্রশ্ন, অংশীদারিত্ব, স্বেচ্ছাসেবা বা দানের রসিদ সংক্রান্ত সহায়তার জন্য আমাদের লিখুন।'
            : 'Questions, partnerships, volunteering, or donation receipt enquiries — write to us and we will reply.'
        }
      />
      <section className="section-pad">
        <div className="container-site grid gap-10 lg:grid-cols-[0.95fr_1.05fr]">
          <div className="space-y-6">
            <div className="space-y-4 rounded-2xl bg-[var(--color-mist)] p-7">
              <h2 className="text-xl font-bold">{bn ? 'প্রধান কার্যালয়' : 'Head Office'}</h2>
              <p className="flex items-start gap-3 text-sm text-[var(--color-ink-soft)]">
                <Mail size={16} className="mt-0.5 shrink-0 text-[var(--color-primary)]" />
                <a href={`mailto:${settings.email || 'info@volunteerbdtrust.org'}`} className="font-semibold hover:underline">
                  {settings.email || 'info@volunteerbdtrust.org'}
                </a>
              </p>
              <p className="flex items-start gap-3 text-sm text-[var(--color-ink-soft)]">
                <Phone size={16} className="mt-0.5 shrink-0 text-[var(--color-primary)]" />
                <span>{contact.hotline || settings.phone || '01970534363'}</span>
              </p>
              <p className="flex items-start gap-3 text-sm text-[var(--color-ink-soft)]">
                <Clock size={16} className="mt-0.5 shrink-0 text-[var(--color-primary)]" />
                <span>{contact.officeHours || 'Sat – Thu, 9:00 AM – 5:00 PM'}</span>
              </p>
              <div className="flex items-start gap-3 text-sm text-[var(--color-ink-soft)]">
                <MapPin size={16} className="mt-0.5 shrink-0 text-[var(--color-primary)]" />
                <div>
                  <p>
                    {settings.addressLine1}
                    {settings.addressLine2 ? (
                      <>
                        <br />
                        {settings.addressLine2}
                      </>
                    ) : null}
                  </p>
                  {fullAddress ? (
                    <a
                      href={`https://maps.google.com/?q=${encodeURIComponent(fullAddress)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1.5 inline-block text-xs font-bold text-[var(--color-royal)] underline"
                    >
                      {bn ? 'গুগল ম্যাপে অবস্থান দেখুন →' : 'View on Google Maps →'}
                    </a>
                  ) : null}
                </div>
              </div>
            </div>

            {paymentAccounts.length > 0 ? (
              <div className="rounded-2xl border border-black/5 bg-white p-6 shadow-[var(--shadow-card)]">
                <h3 className="text-base font-bold">
                  {bn ? 'সরাসরি মোবাইল ও ব্যাংক পেমেন্ট মাধ্যম' : 'Direct Mobile Banking & Bank Accounts'}
                </h3>
                <div className="mt-3 space-y-2.5 text-xs">
                  {paymentAccounts.slice(0, 5).map((acc) => (
                    <div key={acc.id} className="flex items-start justify-between gap-2 rounded-xl bg-[var(--color-mist)]/60 p-3">
                      <div className="flex items-start gap-2">
                        {acc.category === 'BANK_TRANSFER' ? (
                          <Landmark size={14} className="mt-0.5 shrink-0 text-[var(--color-royal)]" />
                        ) : (
                          <Smartphone size={14} className="mt-0.5 shrink-0 text-[var(--color-primary)]" />
                        )}
                        <div>
                          <p className="font-bold text-[var(--color-ink)]">{acc.provider}</p>
                          <p className="text-[11px] text-[var(--color-ink-muted)]">
                            {acc.transferRails || acc.accountType || acc.accountTitle}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono font-bold text-[var(--color-royal)]">{acc.accountNumber}</span>
                    </div>
                  ))}
                </div>
                {contact.paymentNote ? (
                  <p className="mt-3 text-[11px] text-[var(--color-ink-muted)]">{contact.paymentNote}</p>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className="rounded-2xl border border-black/5 bg-white p-7 shadow-[var(--shadow-card)]">
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  );
}
