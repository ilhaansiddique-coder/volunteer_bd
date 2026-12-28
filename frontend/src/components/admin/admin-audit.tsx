'use client';
import { StyledSelect } from '@/components/ui/styled-select';

import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Crown,
  Database,
  History,
  Inbox,
  Loader2,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { adminFetch } from '@/lib/admin-api';
import { cn } from '@/lib/utils';

interface AuditLogRow {
  id: string;
  actorId: string | null;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string | null;
  summary: string;
  createdAt: string;
}

interface HistoricalRow {
  id: string;
  timestamp: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
}

interface AdminAccountRow {
  id: string;
  email: string;
  name: string | null;
  role: string;
  lastLoginAt: string | null;
  createdAt: string;
}

interface AuditOverview {
  logs: AuditLogRow[];
  totalLogs: number;
  historical: HistoricalRow[];
  admins: AdminAccountRow[];
  stats: {
    totalLogs: number;
    totalAdmins: number;
    totalMembers: number;
    totalDonations: number;
    totalSubscribers: number;
    totalMessages: number;
    totalApplications: number;
  };
}

type Tab = 'live' | 'historical' | 'admins' | 'submissions' | 'cms';

const SUBMISSION_MODELS = ['Donation', 'ContactMessage', 'Subscriber', 'Application'] as const;
const CMS_MODELS = ['Hero', 'AboutSection', 'LeadershipMessage', 'Activity', 'Fund', 'HomeVideo', 'GalleryImage', 'BlogPost', 'Notice', 'Faq', 'Product', 'Institution'] as const;

export function AdminAudit() {
  const [tab, setTab] = useState<Tab>('live');
  const [data, setData] = useState<AuditOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [actorFilter, setActorFilter] = useState('');

  const [subModel, setSubModel] = useState<(typeof SUBMISSION_MODELS)[number]>('Donation');
  const [cmsModel, setCmsModel] = useState<(typeof CMS_MODELS)[number]>('Activity');
  const [modelRows, setModelRows] = useState<Array<Record<string, unknown>>>([]);
  const [modelLoading, setModelLoading] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (actorFilter) params.set('actorEmail', actorFilter);
    adminFetch<AuditOverview>(`/admin/audit?${params.toString()}`)
      .then(setData)
      .catch((e) => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, [search, actorFilter]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (tab !== 'submissions' && tab !== 'cms') return;
    const model = tab === 'submissions' ? subModel : cmsModel;
    setModelLoading(true);
    adminFetch<{ items: Array<Record<string, unknown>> }>(`/admin/${model}?pageSize=50`)
      .then((res) => setModelRows(res.items || []))
      .catch((e) => setError((e as Error).message))
      .finally(() => setModelLoading(false));
  }, [tab, subModel, cmsModel]);

  if (error && !data) {
    return (
      <div className="rounded-2xl border border-red-200 bg-white p-8 text-center shadow-[var(--shadow-card)]">
        <ShieldAlert size={32} className="mx-auto text-[var(--color-crimson)]" />
        <h1 className="mt-3 text-xl font-bold">Super Admin Access Required</h1>
        <p className="mt-1 text-sm text-[var(--color-ink-soft)]">{error}</p>
      </div>
    );
  }

  const filteredHistorical = (data?.historical || []).filter((h) => {
    const q = search.trim().toLowerCase();
    const a = actorFilter.trim().toLowerCase();
    if (a && h.actorEmail.toLowerCase() !== a) return false;
    if (!q) return true;
    return [h.actorEmail, h.action, h.targetType, h.targetId, h.summary].some((s) =>
      s.toLowerCase().includes(q),
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#fef3d6] px-3 py-0.5 text-xs font-bold text-[#9a6300]">
            <Crown size={12} /> SUPER ADMIN CONTROL CENTER
          </div>
          <h1 className="mt-1.5 text-2xl font-bold">Audit Log & Complete Oversight</h1>
          <p className="mt-0.5 text-sm text-[var(--color-ink-soft)]">
            Monitor every admin action (live & historical), admin logins, donations, submissions, and CMS records.
          </p>
        </div>
        <button
          onClick={load}
          className="inline-flex items-center gap-2 rounded-xl border border-black/10 bg-white px-4 py-2 text-sm font-semibold hover:bg-[var(--color-mist)]"
        >
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard label="Audit Logs" value={data.stats.totalLogs} />
          <StatCard label="Admin Accounts" value={data.stats.totalAdmins} />
          <StatCard label="Members" value={data.stats.totalMembers} />
          <StatCard label="Donations" value={data.stats.totalDonations} />
          <StatCard label="Messages / Apps" value={data.stats.totalMessages + data.stats.totalApplications} />
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {[
          { key: 'live', label: 'Live Audit Log', icon: Activity },
          { key: 'historical', label: 'Historical & Past Admin Activity', icon: History },
          { key: 'admins', label: 'Admin Accounts', icon: ShieldCheck },
          { key: 'submissions', label: 'Donations & Submissions', icon: Inbox },
          { key: 'cms', label: 'All CMS Content', icon: Database },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              onClick={() => setTab(item.key as Tab)}
              className={cn(
                'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors',
                active
                  ? 'bg-[var(--color-primary)] text-white'
                  : 'bg-white text-[var(--color-ink-soft)] shadow-xs hover:bg-[var(--color-primary-lighter)]',
              )}
            >
              <Icon size={15} /> {item.label}
            </button>
          );
        })}
      </div>

      {(tab === 'live' || tab === 'historical') && (
        <div className="flex flex-wrap gap-3">
          <div className="relative min-w-[240px] flex-1 max-w-md">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-ink-muted)]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search actor email, target, or summary…"
              className="w-full rounded-xl border border-black/10 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
            />
          </div>
          {data?.admins?.length ? (
            <StyledSelect
              value={actorFilter}
              onChange={(e) => setActorFilter(e.target.value)}
              className="rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-sm font-medium outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
            >
              <option value="">All actors</option>
              {data.admins.map((a) => (
                <option key={a.id} value={a.email}>
                  {a.email} ({a.role})
                </option>
              ))}
            </StyledSelect>
          ) : null}
        </div>
      )}

      {error ? <p className="text-sm text-[var(--color-crimson)]">{error}</p> : null}

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-black/5 bg-white p-16 text-[var(--color-ink-soft)] shadow-[var(--shadow-card)]">
          <Loader2 size={18} className="animate-spin" /> Loading audit records…
        </div>
      ) : tab === 'live' ? (
        <div className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-[var(--shadow-card)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-black/5 text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
                  <th className="px-4 py-3">Time</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Summary</th>
                </tr>
              </thead>
              <tbody>
                {(data?.logs || []).map((log) => (
                  <tr key={log.id} className="border-b border-black/5 last:border-0 hover:bg-[var(--color-mist)]/60">
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-[var(--color-ink-muted)]">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-semibold">{log.actorEmail}</td>
                    <td className="px-4 py-3">
                      <RoleBadge role={log.actorRole} />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--color-ink-soft)]">{log.action}</td>
                    <td className="px-4 py-3 text-[var(--color-ink)]">{log.summary}</td>
                  </tr>
                ))}
                {(data?.logs || []).length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-sm text-[var(--color-ink-muted)]">
                      No live audit entries yet — check the Historical &amp; Past Admin Activity tab for earlier records.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'historical' ? (
        <div className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-[var(--shadow-card)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-black/5 text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Actor / Source</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">Details</th>
                </tr>
              </thead>
              <tbody>
                {filteredHistorical.map((h) => (
                  <tr key={h.id} className="border-b border-black/5 last:border-0 hover:bg-[var(--color-mist)]/60">
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-[var(--color-ink-muted)]">
                      {new Date(h.timestamp).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-semibold">{h.actorEmail}</td>
                    <td className="px-4 py-3">
                      <RoleBadge role={h.actorRole} />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--color-ink-soft)]">{h.action}</td>
                    <td className="px-4 py-3 text-[var(--color-ink)]">{h.summary}</td>
                  </tr>
                ))}
                {filteredHistorical.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-sm text-[var(--color-ink-muted)]">
                      No historical records match your filter.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'admins' ? (
        <div className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-[var(--shadow-card)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-black/5 text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Last Login</th>
                  <th className="px-4 py-3">Created</th>
                </tr>
              </thead>
              <tbody>
                {(data?.admins || []).map((a) => (
                  <tr key={a.id} className="border-b border-black/5 last:border-0 hover:bg-[var(--color-mist)]/60">
                    <td className="px-4 py-3 font-semibold">{a.name || '—'}</td>
                    <td className="px-4 py-3">{a.email}</td>
                    <td className="px-4 py-3">
                      <RoleBadge role={a.role} />
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--color-ink-soft)]">
                      {a.lastLoginAt ? new Date(a.lastLoginAt).toLocaleString() : 'Never'}
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--color-ink-muted)]">
                      {new Date(a.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(tab === 'submissions' ? SUBMISSION_MODELS : CMS_MODELS).map((m) => {
              const selected = (tab === 'submissions' ? subModel : cmsModel) === m;
              return (
                <button
                  key={m}
                  onClick={() => (tab === 'submissions' ? setSubModel(m as typeof subModel) : setCmsModel(m as typeof cmsModel))}
                  className={cn(
                    'rounded-lg px-3 py-1.5 text-xs font-bold transition-colors',
                    selected
                      ? 'bg-[var(--color-royal)] text-white'
                      : 'bg-white text-[var(--color-ink-soft)] hover:bg-[var(--color-mist)]',
                  )}
                >
                  {m}
                </button>
              );
            })}
          </div>
          {modelLoading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-black/5 bg-white p-12 text-[var(--color-ink-soft)]">
              <Loader2 size={18} className="animate-spin" /> Loading records…
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-black/5 bg-white p-4 shadow-[var(--shadow-card)]">
              <p className="mb-3 text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
                {tab === 'submissions' ? subModel : cmsModel} ({modelRows.length})
              </p>
              {modelRows.length === 0 ? (
                <p className="py-8 text-center text-sm text-[var(--color-ink-muted)]">No records found.</p>
              ) : (
                <div className="space-y-2">
                  {modelRows.map((row, idx) => (
                    <pre
                      key={String(row.id || idx)}
                      className="max-h-48 overflow-auto rounded-xl bg-[var(--color-mist)] p-3 text-xs text-[var(--color-ink)]"
                    >
                      {JSON.stringify(row, null, 2)}
                    </pre>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-black/5 bg-white p-4 shadow-[var(--shadow-card)]">
      <p className="text-xs font-semibold text-[var(--color-ink-soft)]">{label}</p>
      <p className="mt-1 text-2xl font-bold text-[var(--color-ink)]">{value}</p>
    </div>
  );
}

function RoleBadge({ role }: { role: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold',
        role === 'SUPER_ADMIN'
          ? 'bg-[#fef3d6] text-[#9a6300]'
          : role === 'ADMIN'
            ? 'bg-[var(--color-royal-light)] text-[var(--color-royal)]'
            : 'bg-[var(--color-primary-light)] text-[var(--color-primary-dark)]',
      )}
    >
      {role}
    </span>
  );
}
