'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  FileEdit,
  HeartHandshake,
  Inbox,
  Loader2,
  Settings,
  Users,
} from 'lucide-react';
import { adminFetch } from '@/lib/admin-api';

interface Stats {
  total: number;
  byStatus: Record<string, number>;
  byCategory: Record<string, number>;
}

interface DashboardOverview {
  membersTotal: number;
  membersPending: number;
  donationsTotal: number;
  donationsConfirmed: number;
  donationsConfirmedAmount: number;
  activitiesCount: number;
  fundsCount: number;
  blogsCount: number;
  messagesUnread: number;
  applicationsPending: number;
  subscribersCount: number;
}

const CATEGORY_LABELS: Record<string, string> = {
  general: 'General',
  donor: 'Donor',
  lifetime: 'Lifetime',
  volunteer: 'Volunteer',
};

export function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [overview, setOverview] = useState<DashboardOverview | null>(null);

  useEffect(() => {
    Promise.all([
      adminFetch<Stats>('/admin/members/stats'),
      adminFetch<DashboardOverview>('/admin/dashboard'),
    ])
      .then(([mStats, dash]) => {
        setStats(mStats);
        setOverview(dash);
      })
      .catch(() => {});
  }, []);

  if (!stats || !overview) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-2xl border border-black/5 bg-white p-16 text-[var(--color-ink-soft)] shadow-[var(--shadow-card)]">
        <Loader2 size={18} className="animate-spin" /> Loading…
      </div>
    );
  }

  const statusCards = [
    { key: 'PENDING', label: 'Pending members', cls: 'bg-[var(--color-gold-lighter)] text-[#9a6300]' },
    { key: 'APPROVED', label: 'Approved members', cls: 'bg-[var(--color-primary-light)] text-[var(--color-primary-dark)]' },
    { key: 'REJECTED', label: 'Rejected members', cls: 'bg-[var(--color-crimson-light)] text-[var(--color-crimson)]' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <div className="flex flex-wrap gap-3 text-sm font-semibold">
          <Link href="/admin/cms" className="text-[var(--color-primary-dark)] hover:underline">
            Manage CMS →
          </Link>
          <Link href="/admin/submissions" className="text-[var(--color-royal)] hover:underline">
            Review donations &amp; messages →
          </Link>
        </div>
      </div>

      {/* CMS & Operations Overview */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/admin/submissions"
          className="rounded-2xl border border-black/5 bg-white p-5 shadow-[var(--shadow-card)] transition hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[var(--color-ink-soft)]">Confirmed Donations</span>
            <HeartHandshake size={18} className="text-[var(--color-primary)]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--color-ink)]">
            ৳{overview.donationsConfirmedAmount.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
            {overview.donationsConfirmed} confirmed / {overview.donationsTotal} total
          </p>
        </Link>

        <Link
          href="/admin/submissions"
          className="rounded-2xl border border-black/5 bg-white p-5 shadow-[var(--shadow-card)] transition hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[var(--color-ink-soft)]">Inbox &amp; Apps</span>
            <Inbox size={18} className="text-[var(--color-royal)]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--color-ink)]">
            {overview.messagesUnread + overview.applicationsPending}
          </p>
          <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
            {overview.messagesUnread} unread msgs • {overview.applicationsPending} pending apps
          </p>
        </Link>

        <Link
          href="/admin/cms"
          className="rounded-2xl border border-black/5 bg-white p-5 shadow-[var(--shadow-card)] transition hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[var(--color-ink-soft)]">CMS Content</span>
            <FileEdit size={18} className="text-[var(--color-primary)]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--color-ink)]">
            {overview.activitiesCount + overview.fundsCount + overview.blogsCount}
          </p>
          <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
            {overview.activitiesCount} activities • {overview.fundsCount} funds • {overview.blogsCount} blogs
          </p>
        </Link>

        <Link
          href="/admin/settings"
          className="rounded-2xl border border-black/5 bg-white p-5 shadow-[var(--shadow-card)] transition hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[var(--color-ink-soft)]">Subscribers</span>
            <Settings size={18} className="text-[var(--color-gold-deep)]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--color-ink)]">
            {overview.subscribersCount}
          </p>
          <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
            Newsletter &amp; site settings
          </p>
        </Link>
      </div>

      {/* Membership Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[var(--color-ink-soft)]">Total members</span>
            <Users size={18} className="text-[var(--color-primary)]" />
          </div>
          <p className="mt-2 text-3xl font-bold">{stats.total}</p>
        </div>
        {statusCards.map((c) => (
          <div key={c.key} className="rounded-2xl border border-black/5 bg-white p-5 shadow-[var(--shadow-card)]">
            <span className="text-sm font-semibold text-[var(--color-ink-soft)]">{c.label}</span>
            <p className={`mt-2 inline-block rounded-full px-3 py-0.5 text-2xl font-bold ${c.cls}`}>
              {stats.byStatus[c.key] ?? 0}
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-black/5 bg-white p-6 shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Members by category</h2>
          <Link href="/admin/members" className="text-sm font-semibold text-[var(--color-royal)] hover:underline">
            Review members →
          </Link>
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          {Object.entries(stats.byCategory).map(([key, count]) => (
            <div key={key} className="flex items-center gap-2 rounded-xl bg-[var(--color-mist)] px-4 py-2.5">
              <span className="text-sm font-semibold text-[var(--color-ink-soft)]">
                {CATEGORY_LABELS[key] ?? key}
              </span>
              <span className="text-lg font-bold text-[var(--color-primary-dark)]">{count}</span>
            </div>
          ))}
          {Object.keys(stats.byCategory).length === 0 ? (
            <p className="text-sm text-[var(--color-ink-muted)]">No members yet.</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
