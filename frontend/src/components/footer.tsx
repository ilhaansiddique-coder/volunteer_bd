import Link from 'next/link';
import { Facebook, Linkedin, Mail, MapPin, Phone, Youtube } from 'lucide-react';
import { getSiteBag } from '@/lib/get-site';
import { getServerLang } from '@/lib/server-lang';
import { assetUrl } from '@/lib/api';
import { PartnerCarousel } from '@/components/partner-carousel';

export async function Footer() {
  const [bag, lang] = await Promise.all([getSiteBag(), getServerLang()]);
  const settings = bag.settings?.site ?? {};
  const bn = lang === 'bn';

  const siteName = bn
    ? settings.nameBn || 'ভলান্টিয়ার বাংলাদেশ ট্রাস্ট'
    : settings.name || 'Volunteer Bangladesh Trust';

  const menu = [
    { href: '/about', label: bn ? 'আমাদের সম্পর্কে' : 'About Us' },
    { href: '/activities', label: bn ? 'ইভেন্ট ও প্রোগ্রাম' : 'Event & Program' },
    { href: '/l', label: bn ? 'ক্যাম্পেইনসমূহ' : 'Campaigns' },
    { href: '/pages/blog-articles', label: bn ? 'ব্লগ' : 'Blog' },
    { href: '/gallery', label: bn ? 'গ্যালারি' : 'Gallery' },
  ];
  const connect = [
    { href: '/donate', label: bn ? 'নিয়মিত দাতা' : 'Monthly Donor' },
    { href: '/membership', label: bn ? 'আজীবন ও দাতা সদস্য' : 'Lifetime & Donor Member' },
    { href: '/get-involved?active=volunteer', label: bn ? 'স্বেচ্ছাসেবক' : 'Volunteer' },
    { href: '/get-involved?active=career', label: bn ? 'চাকরি' : 'Career' },
    { href: '/zakat-calculator', label: bn ? 'যাকাত ক্যালকুলেটর' : 'Zakat Calculator' },
  ];
  const others = [
    { href: '/contact', label: bn ? 'যোগাযোগ' : 'Contact' },
    { href: '/terms-and-conditions', label: bn ? 'শর্তাবলি' : 'Terms & Conditions' },
    { href: '/privacy-policy', label: bn ? 'গোপনীয়তা নীতি' : 'Privacy Policy' },
    { href: '/tax-notice', label: bn ? 'কর নোটিশ' : 'Tax Notice' },
  ];

  return (
    <>
      <PartnerCarousel partners={bag.institutions} lang={lang} />
      <footer className="relative overflow-hidden bg-[#062b1a] text-white">
      {/* Subtle architectural silhouette along bottom edge */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 160"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-32 w-full text-white/[0.04]"
        fill="currentColor"
      >
        <path d="M0,160 L0,120 L80,120 L80,85 Q110,45 140,85 L140,120 L220,120 L220,70 L235,50 L250,70 L250,120 L360,120 L360,92 Q410,35 460,92 L460,120 L580,120 L580,82 L595,55 L610,82 L610,120 L700,120 L700,75 Q760,18 820,75 L820,120 L930,120 L930,88 L945,62 L960,88 L960,120 L1080,120 L1080,85 Q1135,38 1190,85 L1190,120 L1310,120 L1310,75 L1325,48 L1340,75 L1340,120 L1440,120 L1440,160 Z" />
      </svg>

      <div className="container-site relative z-10 grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-3">
            <img
              src={assetUrl('/images/brand/logo.png')}
              alt={siteName}
              className="h-11 w-11 rounded-xl bg-white object-cover p-0.5"
            />
            <span className="text-lg font-bold leading-tight">{siteName}</span>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-white/70">
            {bn
              ? 'শিক্ষা, দুর্যোগ মোকাবিলা, স্বেচ্ছাসেবা ও মানবকল্যাণে নিবেদিত একটি নিবন্ধিত, অরাজনৈতিক, অলাভজনক সেবামূলক প্রতিষ্ঠান।'
              : settings.footer?.about ||
                'A registered non-profit Bangladeshi trust dedicated to youth volunteering, education, disaster relief, and community welfare.'}
          </p>
          <div className="mt-5 flex items-center gap-2.5">
            {settings.socials?.facebook && settings.socials.facebook !== '#' ? (
              <a
                href={settings.socials.facebook}
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/80 transition-colors hover:bg-[#008e48] hover:text-white"
              >
                <Facebook size={15} />
              </a>
            ) : null}
            {settings.socials?.youtube && settings.socials.youtube !== '#' ? (
              <a
                href={settings.socials.youtube}
                target="_blank"
                rel="noreferrer"
                aria-label="YouTube"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/80 transition-colors hover:bg-[#008e48] hover:text-white"
              >
                <Youtube size={15} />
              </a>
            ) : null}
            {settings.socials?.linkedin && settings.socials.linkedin !== '#' ? (
              <a
                href={settings.socials.linkedin}
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/80 transition-colors hover:bg-[#008e48] hover:text-white"
              >
                <Linkedin size={15} />
              </a>
            ) : null}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--color-gold-deep)]">
            {bn ? 'মেনু' : 'Menu'}
          </h3>
          <ul className="mt-4 space-y-2.5">
            {menu.map((m) => (
              <li key={m.href}>
                <Link href={m.href} className="text-sm text-white/75 transition-colors hover:text-white">
                  {m.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--color-gold-deep)]">
            {bn ? 'সংযুক্ত হোন' : 'Connect'}
          </h3>
          <ul className="mt-4 space-y-2.5">
            {connect.map((m) => (
              <li key={m.href}>
                <Link href={m.href} className="text-sm text-white/75 transition-colors hover:text-white">
                  {m.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--color-gold-deep)]">
            {bn ? 'অন্যান্য ও যোগাযোগ' : 'Others & Contact'}
          </h3>
          <ul className="mt-4 space-y-2.5">
            {others.map((m) => (
              <li key={m.href}>
                <Link href={m.href} className="text-sm text-white/75 transition-colors hover:text-white">
                  {m.label}
                </Link>
              </li>
            ))}
          </ul>
          <ul className="mt-5 space-y-2 text-xs text-white/70">
            <li className="flex items-center gap-2">
              <Mail size={14} className="shrink-0 text-white/50" />
              <a
                href={`mailto:${settings.email || 'info@volunteerbdtrust.org'}`}
                className="transition-colors hover:text-white"
              >
                {settings.email || 'info@volunteerbdtrust.org'}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Phone size={14} className="shrink-0 text-white/50" />
              <span>{settings.phone || '01970534363'}</span>
            </li>
            {settings.addressLine1 ? (
              <li className="flex items-start gap-2">
                <MapPin size={14} className="mt-0.5 shrink-0 text-white/50" />
                <span>
                  {settings.addressLine1}
                  {settings.addressLine2 ? `, ${settings.addressLine2}` : ''}
                </span>
              </li>
            ) : null}
          </ul>
        </div>
      </div>

      <div className="relative z-10 border-t border-white/10">
        <div className="container-site flex flex-col items-center justify-between gap-2 py-5 text-xs text-white/60 sm:flex-row">
          <span>
            © {new Date().getFullYear()} {siteName}. {bn ? 'সর্বস্বত্ব সংরক্ষিত।' : 'All rights reserved.'}
          </span>
          <div className="flex items-center gap-4">
            <span>
              {bn ? 'নিবন্ধন নং' : 'Registration'}: {settings.registration || 'S-13111/2019'}
            </span>
            <span>•</span>
            <Link href="/admin" className="transition-colors hover:text-white">
              {bn ? 'অ্যাডমিন' : 'Admin'}
            </Link>
          </div>
        </div>
      </div>
      </footer>
    </>
  );
}
