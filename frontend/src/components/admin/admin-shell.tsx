'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Activity,
  BadgeCheck,
  CalendarDays,
  ClipboardList,
  Crown,
  FileEdit,
  FileText,
  GraduationCap,
  Handshake,
  Inbox,
  LayoutDashboard,
  LayoutTemplate,
  ListTree,
  LogOut,
  Loader2,
  MapPin,
  MessageSquare,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { adminFetch, clearAdminToken, getAdminToken } from '@/lib/admin-api';
import { cn } from '@/lib/utils';

interface AdminMe {
  id: string;
  email: string;
  name?: string | null;
  role: string;
}

const BASE_NAV = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/cms', label: 'CMS Content', icon: FileEdit },
  { href: '/admin/payments', label: 'Payments', icon: BadgeCheck },
  { href: '/admin/submissions', label: 'Submissions', icon: Inbox },
  { href: '/admin/feedback', label: 'Complaints & Suggestions', icon: MessageSquare },
  { href: '/admin/approvals', label: 'Approvals & Registration', icon: FileText },
  { href: '/admin/financial-reports', label: 'Financial Reports', icon: FileText },
  { href: '/admin/annual-reports', label: 'Annual Reports', icon: FileText },
  { href: '/admin/grants-expenditure', label: 'Grants & Expenditure', icon: FileText },
  { href: '/admin/notices', label: 'Notices', icon: FileText },
  { href: '/admin/gallery', label: 'Media Gallery', icon: FileText },
  { href: '/admin/video-gallery', label: 'Video Gallery', icon: FileText },
  { href: '/admin/media-coverage', label: 'Media & Press Coverage', icon: FileText },
  { href: '/admin/members', label: 'Members', icon: Users },
  { href: '/admin/advisory-council', label: 'Advisory Council', icon: Handshake },
  { href: '/admin/committees', label: 'Committees', icon: Users },
  { href: '/admin/publications', label: 'Publications & Brochures', icon: FileText },
  { href: '/admin/achievements', label: 'Achievements', icon: BadgeCheck },
  { href: '/admin/policies', label: 'Policies & Guidelines', icon: ShieldCheck },
  { href: '/admin/geo', label: 'Locations', icon: MapPin },
  { href: '/admin/member-chat', label: 'Member Chat', icon: MessageSquare },
  { href: '/admin/events', label: 'Events', icon: CalendarDays },
  { href: '/admin/circulars', label: 'Career Circulars', icon: FileText },
  { href: '/admin/career-applications', label: 'Career Applications', icon: ClipboardList },
  { href: '/admin/internships', label: 'Internships', icon: GraduationCap },
  { href: '/admin/internship-applications', label: 'Internship Applications', icon: ClipboardList },
  { href: '/admin/volunteer-circulars', label: 'Volunteer Circulars', icon: FileText },
  { href: '/admin/volunteer-applications', label: 'Volunteer Applications', icon: ClipboardList },
  { href: '/admin/navigation', label: 'Navigation', icon: ListTree },
  { href: '/admin/landing-pages', label: 'Landing Pages', icon: LayoutTemplate },
  { href: '/admin/users', label: 'Users', icon: ShieldCheck },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const isLogin = pathname === '/admin/login' || pathname?.endsWith('/admin/login');
  const [me, setMe] = useState<AdminMe | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (isLogin) {
      setChecked(false);
      setMe(null);
      return;
    }
    const token = getAdminToken();
    if (!token) {
      router.replace('/admin/login');
      return;
    }
    adminFetch<AdminMe>('/admin/me')
      .then((res) => {
        setMe(res);
        setChecked(true);
      })
      .catch(() => {
        clearAdminToken();
        router.replace('/admin/login');
      });
  }, [router, pathname, isLogin]);

  if (isLogin) return <>{children}</>;

  if (!checked) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center gap-2 pt-24 text-[var(--color-ink-soft)]">
        <Loader2 size={20} className="animate-spin" /> Loading dashboard…
      </div>
    );
  }

  const isSuperAdmin = me?.role === 'SUPER_ADMIN';
  const navItems = isSuperAdmin
    ? [...BASE_NAV, { href: '/admin/audit', label: 'Audit & Control', icon: Activity }]
    : BASE_NAV;

  const logout = () => {
    clearAdminToken();
    router.push('/admin/login');
    router.refresh();
  };

  return (
    <div className="min-h-[85vh] bg-[var(--color-mist)] pt-20 md:pt-24">
      <div className="container-site flex flex-col gap-6 py-8 lg:flex-row">
        <aside className="shrink-0 lg:w-60">
          <div className="space-y-1 rounded-2xl border border-black/5 bg-white p-3 shadow-[var(--shadow-card)]">
            {me ? (
              <div className="mb-2 rounded-xl bg-[var(--color-mist)] p-3">
                <div className="flex items-center gap-1.5">
                  {isSuperAdmin ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#fef3d6] px-2.5 py-0.5 text-[11px] font-bold text-[#9a6300]">
                      <Crown size={11} /> SUPER ADMIN
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-royal-light)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--color-royal)]">
                      ADMIN
                    </span>
                  )}
                </div>
                <p className="mt-1.5 truncate text-xs font-semibold text-[var(--color-ink)]">
                  {me.email}
                </p>
              </div>
            ) : null}

            {navItems.map((item) => {
              const active = pathname === item.href || pathname?.endsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors',
                    active
                      ? 'bg-[var(--color-primary)] text-white'
                      : 'text-[var(--color-ink-soft)] hover:bg-[var(--color-primary-lighter)]',
                  )}
                >
                  <Icon size={16} /> {item.label}
                </Link>
              );
            })}
            <button
              onClick={logout}
              className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[var(--color-crimson)] hover:bg-[var(--color-crimson-light)]"
            >
              <LogOut size={16} /> Sign out
            </button>
          </div>
        </aside>
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
