import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { PageHero } from '@/components/page-hero';
import { ContactForm } from '@/components/contact-form';
import { getSiteBag } from '@/lib/get-site';
import { getServerLang } from '@/lib/server-lang';
import type { SiteSettings } from '@/types';

export default async function ContactPage() {
  const lang = await getServerLang();
  const bn = lang === 'bn';
  const bag = await getSiteBag();
  const settings = (bag.settings?.site as SiteSettings | undefined) ?? {};
  const contact = (bag.settings?.contact as { officeHours?: string; hotline?: string } | undefined) ?? {};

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
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-[var(--shadow-card)]">
              <h2 className="px-6 pt-5 text-base font-bold">
                {bn ? 'আমাদের অবস্থান' : 'Our Location'}
              </h2>
              <iframe
                title={bn ? 'গুগল ম্যাপে আমাদের অবস্থান' : 'Our location on Google Maps'}
                src="https://www.google.com/maps?q=23.8647461%2C90.3993149&z=17&output=embed"
                className="mt-4 h-56 w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
              <div className="px-6 py-4">
                <a
                  href="https://www.google.com/maps/search/H+M+Plaza+air+cloud/@23.8647461,90.3993149,17z?hl=en&entry=ttu&g_ep=EgoyMDI2MTIxNC4wIKXMDSoASAFQAw%3D%3D"
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-bold text-[var(--color-royal)] underline"
                >
                  {bn ? 'গুগল ম্যাপে খুলুন →' : 'Open in Google Maps →'}
                </a>
              </div>
            </div>

          </div>

          <div className="rounded-2xl border border-black/5 bg-white p-7 shadow-[var(--shadow-card)]">
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  );
}
