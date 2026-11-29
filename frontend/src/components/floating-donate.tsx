'use client';

import { usePathname } from 'next/navigation';
import { Heart } from 'lucide-react';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n';

export function FloatingDonate() {
  const pathname = usePathname() ?? '';
  const { lang } = useI18n();

  if (pathname.startsWith('/admin')) return null;

  return (
    <Link
      href="/donate"
      aria-label={lang === 'bn' ? 'দান করুন' : 'Donate'}
      title={lang === 'bn' ? 'দান করুন' : 'Donate'}
      className="fixed bottom-6 right-5 z-40 hidden h-12 w-12 items-center justify-center rounded-full bg-[#009444] text-white shadow-[0_8px_24px_rgba(0,148,68,0.4)] transition-transform hover:scale-105 hover:bg-[#007a3e] md:inline-flex"
    >
      <Heart size={20} fill="currentColor" />
    </Link>
  );
}
