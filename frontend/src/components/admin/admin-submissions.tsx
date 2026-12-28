'use client';
import { StyledSelect } from '@/components/ui/styled-select';

import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Loader2,
  Mail,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { adminFetch } from '@/lib/admin-api';
import { cn } from '@/lib/utils';

type Tab = 'donations' | 'applications' | 'messages' | 'subscribers' | 'partners';

interface FundOption {
  id: string;
  titleEn: string;
}

interface DonationRow {
  id: string;
  name: string | null;
  phoneOrEmail: string;
  amount: string;
  type: string;
  fundId: string | null;
  fund?: { id: string; titleEn: string } | null;
  paymentChannel?: string | null;
  paymentTrxId?: string | null;
  verificationStatus?: string | null;
  txnId: string | null;
  status: string;
  adminNote: string | null;
  createdAt: string;
}

interface ApplicationRow {
  id: string;
  type: string;
  fullName: string;
  email: string;
  phone: string | null;
  address: string | null;
  data: Record<string, unknown> | null;
  status: string;
  adminNote: string | null;
  createdAt: string;
}

interface MessageRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string | null;
  message: string;
  status: string;
  adminNote: string | null;
  createdAt: string;
}

interface SubscriberRow {
  id: string;
  email: string;
  createdAt: string;
}

interface PartnerApplicationRow {
  id: string;
  answers: Record<string, unknown>;
  status: string;
  createdAt: string;
  navigationPage: { slug: string; titleEn: string; titleBn: string | null };
}

export function AdminSubmissions() {
  const [tab, setTab] = useState<Tab>('donations');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const [funds, setFunds] = useState<FundOption[]>([]);
  const [donations, setDonations] = useState<DonationRow[]>([]);
  const [applications, setApplications] = useState<ApplicationRow[]>([]);
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [subscribers, setSubscribers] = useState<SubscriberRow[]>([]);
  const [partnerApplications, setPartnerApplications] = useState<PartnerApplicationRow[]>([]);

  const [selectedFundById, setSelectedFundById] = useState<Record<string, string>>({});
  const [detailMsg, setDetailMsg] = useState<MessageRow | null>(null);
  const [detailApp, setDetailApp] = useState<ApplicationRow | null>(null);
  const [detailPartner, setDetailPartner] = useState<PartnerApplicationRow | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    if (tab === 'partners') {
      adminFetch<PartnerApplicationRow[]>('/admin/navigation/form-submissions?slug=become-a-partner')
        .then(setPartnerApplications)
        .catch((e) => setError((e as Error).message))
        .finally(() => setLoading(false));
      return;
    }

    const q = search.trim() ? `&search=${encodeURIComponent(search.trim())}` : '';
    const model =
      tab === 'donations'
        ? 'Donation'
        : tab === 'applications'
          ? 'Application'
          : tab === 'messages'
            ? 'ContactMessage'
            : 'Subscriber';

    const requests: Promise<unknown>[] = [
      adminFetch<{ items: unknown[] }>(`/admin/${model}?pageSize=100${q}`),
    ];
    if (tab === 'donations') {
      requests.push(adminFetch<{ items: FundOption[] }>('/admin/Fund?pageSize=50'));
    }

    Promise.all(requests)
      .then(([res, fundRes]) => {
        const items = (res as { items: unknown[] }).items || [];
        if (tab === 'donations') {
          const list = items as DonationRow[];
          setDonations(list);
          if (fundRes) setFunds((fundRes as { items: FundOption[] }).items || []);
          const map: Record<string, string> = {};
          for (const d of list) {
            if (d.fundId) map[d.id] = d.fundId;
          }
          setSelectedFundById(map);
        } else if (tab === 'applications') {
          setApplications(items as ApplicationRow[]);
        } else if (tab === 'messages') {
          setMessages(items as MessageRow[]);
        } else {
          setSubscribers(items as SubscriberRow[]);
        }
      })
      .catch((e) => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, [tab, search]);

  useEffect(() => {
    load();
  }, [load]);

  const setDonationStatus = async (id: string, status: 'CONFIRMED' | 'REJECTED') => {
    setBusyId(id);
    setError('');
    setNotice('');
    try {
      const fundId = selectedFundById[id] || undefined;
      await adminFetch(`/admin/donations/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status, fundId }),
      });
      setNotice(`Donation marked ${status}.`);
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const setAppStatus = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    setBusyId(id);
    setError('');
    setNotice('');
    try {
      await adminFetch(`/admin/applications/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      setNotice(`Application marked ${status}.`);
      setDetailApp(null);
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const setMsgStatus = async (id: string, status: 'REPLIED' | 'ARCHIVED') => {
    setBusyId(id);
    setError('');
    setNotice('');
    try {
      await adminFetch(`/admin/contact-messages/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      setNotice(`Message marked ${status}.`);
      setDetailMsg(null);
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const setPartnerStatus = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    setBusyId(id);
    setError('');
    setNotice('');
    try {
      await adminFetch(`/admin/navigation/form-submissions/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      setNotice(`Partner application ${status.toLowerCase()}.`);
      setDetailPartner(null);
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const deleteRow = async (endpoint: string, label: string, id: string) => {
    if (!window.confirm(`Delete ${label}?`)) return;
    setBusyId(id);
    setError('');
    try {
      await adminFetch(endpoint, { method: 'DELETE' });
      setNotice(`${label} deleted.`);
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const exportSubscribersCsv = () => {
    const csv = ['Email,Subscribed At', ...subscribers.map((s) => `"${s.email}","${s.createdAt}"`)].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vbt-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const partnerQuery = search.trim().toLowerCase();
  const filteredPartnerApplications = partnerApplications.filter((application) =>
    !partnerQuery ||
    Object.values(application.answers).some((value) =>
      String(value ?? '').toLowerCase().includes(partnerQuery),
    ) ||
    application.status.toLowerCase().includes(partnerQuery),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Submissions &amp; Donations</h1>
          <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
            Confirm donations, review volunteer/career and partner applications, contact messages, and newsletter subscribers.
          </p>
        </div>
        {tab === 'subscribers' && subscribers.length > 0 ? (
          <button
            onClick={exportSubscribersCsv}
            className="inline-flex items-center gap-2 rounded-xl border border-black/10 bg-white px-4 py-2 text-sm font-semibold hover:bg-[var(--color-mist)]"
          >
            <Download size={15} /> Export CSV
          </button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 rounded-xl bg-white p-1 shadow-[var(--shadow-card)]">
          {[
            { key: 'donations', label: 'Donations' },
            { key: 'applications', label: 'Applications' },
            { key: 'messages', label: 'Contact Messages' },
            { key: 'subscribers', label: 'Subscribers' },
            { key: 'partners', label: 'Partners' },
          ].map((item) => (
            <button
              key={item.key}
              onClick={() => {
                setTab(item.key as Tab);
                setNotice('');
                setError('');
              }}
              className={cn(
                'rounded-lg px-4 py-2 text-sm font-semibold transition-colors',
                tab === item.key
                  ? 'bg-[var(--color-primary)] text-white'
                  : 'text-[var(--color-ink-soft)] hover:text-[var(--color-ink)]',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative w-full max-w-xs">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-ink-muted)]"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search…"
            className="w-full rounded-xl border border-black/10 bg-white py-2 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
          />
        </div>
      </div>

      {notice ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-900">
          <CheckCircle2 size={16} /> {notice}
        </div>
      ) : null}
      {error ? <p className="text-sm text-[var(--color-crimson)]">{error}</p> : null}

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-black/5 bg-white p-16 text-[var(--color-ink-soft)] shadow-[var(--shadow-card)]">
          <Loader2 size={18} className="animate-spin" /> Loading…
        </div>
      ) : tab === 'donations' ? (
        <div className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-[var(--shadow-card)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-black/5 text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
                  <th className="px-4 py-3">Txn ID</th>
                  <th className="px-4 py-3">Donor Contact</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Fund Link</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {donations.map((d) => (
                  <tr key={d.id} className="border-b border-black/5 last:border-0 hover:bg-[var(--color-mist)]/60">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-[var(--color-primary-dark)]">
                      {d.txnId || d.id.slice(0, 8)}
                      {d.paymentTrxId ? (
                        <p className="mt-0.5 text-[11px] font-bold text-[var(--color-royal)]">
                          {d.paymentChannel || 'Trx'}: {d.paymentTrxId}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{d.phoneOrEmail}</p>
                      <p className="text-xs text-[var(--color-ink-muted)]">
                        {d.type} • {new Date(d.createdAt).toLocaleString()}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-bold">৳{Number(d.amount).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <StyledSelect
                        value={selectedFundById[d.id] ?? ''}
                        onChange={(e) =>
                          setSelectedFundById((m) => ({ ...m, [d.id]: e.target.value }))
                        }
                        className="rounded-lg border border-black/10 bg-white px-2.5 py-1.5 text-xs outline-none"
                      >
                        <option value="">Unlinked</option>
                        {funds.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.titleEn}
                          </option>
                        ))}
                      </StyledSelect>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={d.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        {d.status !== 'CONFIRMED' ? (
                          <button
                            onClick={() => setDonationStatus(d.id, 'CONFIRMED')}
                            disabled={busyId === d.id}
                            className="rounded-lg bg-[var(--color-primary-light)] p-2 text-[var(--color-primary-dark)] hover:bg-[var(--color-primary)] hover:text-white"
                            title="Confirm donation"
                          >
                            <CheckCircle2 size={15} />
                          </button>
                        ) : null}
                        {d.status !== 'REJECTED' ? (
                          <button
                            onClick={() => setDonationStatus(d.id, 'REJECTED')}
                            disabled={busyId === d.id}
                            className="rounded-lg bg-[var(--color-gold-lighter)] p-2 text-[#9a6300] hover:bg-[var(--color-gold-deep)]"
                            title="Reject donation"
                          >
                            <XCircle size={15} />
                          </button>
                        ) : null}
                        <button
                          onClick={() => deleteRow(`/admin/donations/${d.id}`, 'donation', d.id)}
                          disabled={busyId === d.id}
                          className="rounded-lg bg-[var(--color-crimson-light)] p-2 text-[var(--color-crimson)] hover:bg-[var(--color-crimson)] hover:text-white"
                          title="Delete"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {donations.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-sm text-[var(--color-ink-muted)]">
                      No donations recorded yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'applications' ? (
        <div className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-[var(--shadow-card)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-black/5 text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
                  <th className="px-4 py-3">Applicant</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((a) => (
                  <tr key={a.id} className="border-b border-black/5 last:border-0 hover:bg-[var(--color-mist)]/60">
                    <td className="px-4 py-3 font-semibold">{a.fullName}</td>
                    <td className="px-4 py-3 uppercase text-xs font-bold text-[var(--color-ink-soft)]">{a.type}</td>
                    <td className="px-4 py-3 text-xs text-[var(--color-ink-soft)]">
                      {a.email}
                      {a.phone ? ` • ${a.phone}` : ''}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={a.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => setDetailApp(a)}
                          className="rounded-lg bg-[var(--color-mist)] px-2.5 py-1.5 text-xs font-semibold hover:text-[var(--color-royal)]"
                        >
                          View
                        </button>
                        {a.status !== 'APPROVED' ? (
                          <button
                            onClick={() => setAppStatus(a.id, 'APPROVED')}
                            disabled={busyId === a.id}
                            className="rounded-lg bg-[var(--color-primary-light)] p-2 text-[var(--color-primary-dark)] hover:bg-[var(--color-primary)] hover:text-white"
                            title="Approve"
                          >
                            <CheckCircle2 size={15} />
                          </button>
                        ) : null}
                        <button
                          onClick={() => deleteRow(`/admin/applications/${a.id}`, 'application', a.id)}
                          disabled={busyId === a.id}
                          className="rounded-lg bg-[var(--color-crimson-light)] p-2 text-[var(--color-crimson)] hover:bg-[var(--color-crimson)] hover:text-white"
                          title="Delete"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {applications.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-sm text-[var(--color-ink-muted)]">
                      No volunteer/career applications yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'partners' ? (
        <div className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-[var(--shadow-card)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-black/5 text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
                  <th className="px-4 py-3">Organization / Applicant</th>
                  <th className="px-4 py-3">Partner Type</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPartnerApplications.map((application) => {
                  const answers = application.answers;
                  const answer = (key: string) => String(answers[key] ?? '—');
                  return (
                    <tr key={application.id} className="border-b border-black/5 last:border-0 hover:bg-[var(--color-mist)]/60">
                      <td className="px-4 py-3">
                        <p className="font-semibold">{answer('organization_name')}</p>
                        <p className="text-xs text-[var(--color-ink-muted)]">{answer('applicant_name')}</p>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold">{answer('partner_type').replace(/_/g, ' ')}</td>
                      <td className="px-4 py-3 text-xs text-[var(--color-ink-soft)]">
                        <p>{answer('email')}</p>
                        <p>{answer('mobile')}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--color-ink-soft)]">
                        {new Date(application.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={application.status} /></td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          <button
                            onClick={() => setDetailPartner(application)}
                            className="rounded-lg bg-[var(--color-mist)] px-2.5 py-1.5 text-xs font-semibold hover:text-[var(--color-royal)]"
                          >
                            View
                          </button>
                          {application.status !== 'APPROVED' ? (
                            <button
                              onClick={() => setPartnerStatus(application.id, 'APPROVED')}
                              disabled={busyId === application.id}
                              className="rounded-lg bg-[var(--color-primary-light)] p-2 text-[var(--color-primary-dark)] hover:bg-[var(--color-primary)] hover:text-white disabled:opacity-50"
                              title="Approve partner application"
                            >
                              <CheckCircle2 size={15} />
                            </button>
                          ) : null}
                          {application.status !== 'REJECTED' ? (
                            <button
                              onClick={() => setPartnerStatus(application.id, 'REJECTED')}
                              disabled={busyId === application.id}
                              className="rounded-lg bg-[var(--color-crimson-light)] p-2 text-[var(--color-crimson)] hover:bg-[var(--color-crimson)] hover:text-white disabled:opacity-50"
                              title="Reject partner application"
                            >
                              <XCircle size={15} />
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredPartnerApplications.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-sm text-[var(--color-ink-muted)]">
                      {partnerApplications.length ? 'No partner applications match your search.' : 'No partner applications yet.'}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'messages' ? (
        <div className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-[var(--shadow-card)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-black/5 text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
                  <th className="px-4 py-3">Sender</th>
                  <th className="px-4 py-3">Subject &amp; Message</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {messages.map((m) => (
                  <tr key={m.id} className="border-b border-black/5 last:border-0 hover:bg-[var(--color-mist)]/60">
                    <td className="px-4 py-3">
                      <p className="font-semibold">{m.name}</p>
                      <p className="text-xs text-[var(--color-ink-muted)]">{m.email}</p>
                    </td>
                    <td className="max-w-md px-4 py-3">
                      <p className="font-semibold text-[var(--color-ink)]">{m.subject || 'No subject'}</p>
                      <p className="truncate text-xs text-[var(--color-ink-soft)]">{m.message}</p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={m.status || 'NEW'} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => setDetailMsg(m)}
                          className="rounded-lg bg-[var(--color-mist)] px-2.5 py-1.5 text-xs font-semibold hover:text-[var(--color-royal)]"
                        >
                          Read
                        </button>
                        <button
                          onClick={() => setMsgStatus(m.id, 'REPLIED')}
                          disabled={busyId === m.id}
                          className="rounded-lg bg-[var(--color-primary-light)] p-2 text-[var(--color-primary-dark)] hover:bg-[var(--color-primary)] hover:text-white"
                          title="Mark Replied"
                        >
                          <Mail size={15} />
                        </button>
                        <button
                          onClick={() => deleteRow(`/admin/contact-messages/${m.id}`, 'message', m.id)}
                          disabled={busyId === m.id}
                          className="rounded-lg bg-[var(--color-crimson-light)] p-2 text-[var(--color-crimson)] hover:bg-[var(--color-crimson)] hover:text-white"
                          title="Delete"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {messages.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-12 text-center text-sm text-[var(--color-ink-muted)]">
                      No contact messages yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-[var(--shadow-card)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-black/5 text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Subscribed At</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {subscribers.map((s) => (
                  <tr key={s.id} className="border-b border-black/5 last:border-0 hover:bg-[var(--color-mist)]/60">
                    <td className="px-4 py-3 font-semibold">{s.email}</td>
                    <td className="px-4 py-3 text-xs text-[var(--color-ink-soft)]">
                      {new Date(s.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => deleteRow(`/admin/subscribers/${s.id}`, 'subscriber', s.id)}
                        disabled={busyId === s.id}
                        className="rounded-lg bg-[var(--color-crimson-light)] p-2 text-[var(--color-crimson)] hover:bg-[var(--color-crimson)] hover:text-white"
                        title="Delete"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
                {subscribers.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-4 py-12 text-center text-sm text-[var(--color-ink-muted)]">
                      No subscribers yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {detailMsg ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{detailMsg.subject || 'Contact Message'}</h2>
              <button onClick={() => setDetailMsg(null)} className="rounded-lg bg-[var(--color-mist)] p-2">
                <X size={16} />
              </button>
            </div>
            <p className="mt-2 text-xs text-[var(--color-ink-soft)]">
              From: {detailMsg.name} ({detailMsg.email}
              {detailMsg.phone ? ` • ${detailMsg.phone}` : ''})
            </p>
            <div className="mt-4 whitespace-pre-wrap rounded-xl bg-[var(--color-mist)] p-4 text-sm">
              {detailMsg.message}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setMsgStatus(detailMsg.id, 'ARCHIVED')}
                className="rounded-xl border border-black/10 px-4 py-2 text-sm font-semibold"
              >
                Archive
              </button>
              <button
                onClick={() => setMsgStatus(detailMsg.id, 'REPLIED')}
                className="rounded-xl bg-[var(--color-primary)] px-4 py-2 text-sm font-bold text-white"
              >
                Mark Replied
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {detailApp ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{detailApp.fullName}</h2>
              <button onClick={() => setDetailApp(null)} className="rounded-lg bg-[var(--color-mist)] p-2">
                <X size={16} />
              </button>
            </div>
            <p className="mt-1 text-xs font-bold uppercase text-[var(--color-royal)]">
              {detailApp.type} • {detailApp.status}
            </p>
            <div className="mt-4 space-y-2 text-sm">
              <p>Email: {detailApp.email}</p>
              <p>Phone: {detailApp.phone || '—'}</p>
              <p>Address: {detailApp.address || '—'}</p>
              {detailApp.data ? (
                <pre className="max-h-48 overflow-auto rounded-xl bg-[var(--color-mist)] p-3 text-xs">
                  {JSON.stringify(detailApp.data, null, 2)}
                </pre>
              ) : null}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setAppStatus(detailApp.id, 'REJECTED')}
                className="rounded-xl bg-[var(--color-crimson-light)] px-4 py-2 text-sm font-bold text-[var(--color-crimson)]"
              >
                Reject
              </button>
              <button
                onClick={() => setAppStatus(detailApp.id, 'APPROVED')}
                className="rounded-xl bg-[var(--color-primary)] px-4 py-2 text-sm font-bold text-white"
              >
                Approve
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {detailPartner ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">{String(detailPartner.answers.organization_name ?? 'Partner application')}</h2>
                <p className="mt-1 text-xs text-[var(--color-ink-soft)]">
                  Submitted {new Date(detailPartner.createdAt).toLocaleString()}
                </p>
              </div>
              <button onClick={() => setDetailPartner(null)} className="rounded-lg bg-[var(--color-mist)] p-2" aria-label="Close partner application">
                <X size={16} />
              </button>
            </div>
            <dl className="mt-5 grid gap-3 sm:grid-cols-2">
              {Object.entries(detailPartner.answers).map(([key, value]) => (
                <div key={key} className="rounded-xl bg-[var(--color-mist)] p-3">
                  <dt className="text-xs font-semibold capitalize text-[var(--color-ink-muted)]">{key.replace(/_/g, ' ')}</dt>
                  <dd className="mt-1 whitespace-pre-wrap break-words text-sm">{String(value ?? '—')}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setPartnerStatus(detailPartner.id, 'REJECTED')}
                disabled={busyId === detailPartner.id || detailPartner.status === 'REJECTED'}
                className="rounded-xl bg-[var(--color-crimson-light)] px-4 py-2 text-sm font-bold text-[var(--color-crimson)] disabled:opacity-50"
              >
                Reject
              </button>
              <button
                onClick={() => setPartnerStatus(detailPartner.id, 'APPROVED')}
                disabled={busyId === detailPartner.id || detailPartner.status === 'APPROVED'}
                className="rounded-xl bg-[var(--color-primary)] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
              >
                Approve
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const ok = status === 'CONFIRMED' || status === 'APPROVED' || status === 'REPLIED';
  const bad = status === 'REJECTED';
  return (
    <span
      className={cn(
        'inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold',
        ok
          ? 'bg-[var(--color-primary-light)] text-[var(--color-primary-dark)]'
          : bad
            ? 'bg-[var(--color-crimson-light)] text-[var(--color-crimson)]'
            : 'bg-[var(--color-gold-lighter)] text-[#9a6300]',
      )}
    >
      {status}
    </span>
  );
}
