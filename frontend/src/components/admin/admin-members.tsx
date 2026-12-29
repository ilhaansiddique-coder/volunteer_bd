'use client';
import { StyledSelect } from '@/components/ui/styled-select';

import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Loader2,
  Pencil,
  Printer,
  Plus,
  QrCode,
  Search,
  Trash2,
  Upload,
  User,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import { QrCodeBox } from '@/components/qr-code-box';
import { PasswordInput } from '@/components/password-input';
import { adminFetch } from '@/lib/admin-api';
import { clientApi } from '@/lib/api';
import { formatStoredAddress } from '@/lib/address';
import { cn } from '@/lib/utils';

interface MemberRow {
  id: string;
  memberId: string;
  category: string;
  categoryLabelEn: string | null;
  categoryLabelBn: string | null;
  fee: string | null;
  fullName: string;
  email: string;
  mobile: string;
  gender: string | null;
  bloodGroup: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
}

interface MemberDetail extends MemberRow {
  fatherName?: string | null;
  motherName?: string | null;
  nidNo?: string | null;
  dob?: string | null;
  presentAddress?: string | null;
  permanentAddress?: string | null;
  education?: string | null;
  profession?: string | null;
  institution?: string | null;
  emergencyContactName?: string | null;
  emergencyContactNumber?: string | null;
  fbLink?: string | null;
  volunteerExperience?: string | null;
  photo?: string | null;
  adminNote?: string | null;
  clubApplicationStatus?: 'PENDING' | 'APPROVED' | 'REJECTED' | null;
  clubApplicationDetails?: string | null;
  clubAppliedAt?: string | null;
  clubAdminNote?: string | null;
  approvedAt?: string | null;
  user?: { id: string; email: string; name: string } | null;
}

interface ListResponse {
  items: MemberRow[];
  total: number;
  page: number;
  pageSize: number;
}

interface RegistrationRow {
  id: string;
  slug: string;
  tag: string;
  activityId?: string | null;
  name: string;
  mobile: string;
  email: string | null;
  emergency: string | null;
  organization: string | null;
  bloodGroup: string | null;
  address: string | null;
  reference: string | null;
  fbProfile: string | null;
  photo: string | null;
  paymentType: string | null;
  tierId?: string | null;
  tierName?: string | null;
  ticketAmount?: string | number | null;
  donationAmount?: string | number | null;
  feeCovered?: boolean;
  totalAmount?: string | number | null;
  bkashTrxId: string | null;
  receipt: string | null;
  answers?: Record<string, unknown> | null;
  tributeName?: string | null;
  newsletterOptIn?: boolean;
  isWaitlisted?: boolean;
  checkInCode?: string | null;
  checkedInAt?: string | null;
  adminNote: string | null;
  approvedAt: string | null;
  status: string;
  createdAt: string;
}

interface RegistrationListResponse {
  items: RegistrationRow[];
  total: number;
  page: number;
  pageSize: number;
}

type Source = 'membership' | 'registrations';

const SOURCES: Array<{ key: Source; label: string; hint: string }> = [
  { key: 'membership', label: 'Membership', hint: 'Membership applications' },
  { key: 'registrations', label: 'Event Registrations', hint: 'Registrations from all landing page campaigns' },
];

const FILTERS: Array<{ key: string; label: string }> = [
  { key: '', label: 'All' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'REJECTED', label: 'Rejected' },
];

function categoryLabel(m: MemberRow): string {
  return m.categoryLabelEn || m.category;
}

function paymentTypeLabel(v: string | null): string {
  switch (v) {
    case 'free':
      return 'Free Registration';
    case 'full_6250':
      return 'Full — ৳6,250';
    case 'full_7250':
      return 'Full — ৳7,250 (Couple)';
    case 'advance_2000':
      return 'Advance — ৳2,000';
    default:
      return v || '—';
  }
}

export function AdminMembers() {
  const [categories, setCategories] = useState<Array<{ key: string; labelEn: string }>>([]);
  const [memberPage, setMemberPage] = useState(1);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [editing, setEditing] = useState<MemberDetail | null>(null);
  const [editError, setEditError] = useState('');
  const [editSaving, setEditSaving] = useState(false);
  const [source, setSource] = useState<Source>('membership');
  const [status, setStatus] = useState('');
  const [regTag, setRegTag] = useState('');
  const [regTags, setRegTags] = useState<Record<string, number>>({});
  const [search, setSearch] = useState('');
  const [list, setList] = useState<ListResponse>({ items: [], total: 0, page: 1, pageSize: 50 });
  const [regList, setRegList] = useState<RegistrationListResponse>({ items: [], total: 0, page: 1, pageSize: 50 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [detail, setDetail] = useState<MemberDetail | null>(null);
  const [regDetail, setRegDetail] = useState<RegistrationRow | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [checkInInput, setCheckInInput] = useState('');
  const [checkInMsg, setCheckInMsg] = useState('');
  const [creating, setCreating] = useState(false);
  const [savingNew, setSavingNew] = useState(false);
  const [newMember, setNewMember] = useState({
    category: 'general',
    fullName: '',
    mobile: '',
    email: '',
    password: '',
    status: 'APPROVED',
    presentAddress: '',
    profession: '',
    adminNote: '',
  });
  const [editPassword, setEditPassword] = useState('');
  const [trustees, setTrustees] = useState<
    Record<
      string,
      {
        memberId: string;
        designation: string;
        designationBn?: string;
        company?: string;
        email?: string;
        phone?: string;
        displayOrder: number;
      }
    >
  >({});
  const [trusteeTarget, setTrusteeTarget] = useState<MemberRow | null>(null);
  const [trusteeForm, setTrusteeForm] = useState({
    designation: 'Trustee',
    designationBn: '',
    company: '',
    email: '',
    phone: '',
    displayOrder: 0,
  });
  const [trusteeSaving, setTrusteeSaving] = useState(false);
  const [trusteeError, setTrusteeError] = useState('');

  const loadTrustees = useCallback(() => {
    adminFetch<
      Array<{
        memberId: string;
        designation: string;
        designationBn?: string;
        company?: string;
        email?: string;
        phone?: string;
        displayOrder: number;
      }>
    >('/admin/board-of-trustees')
      .then((items) => {
        const map: Record<string, (typeof items)[number]> = {};
        if (Array.isArray(items)) {
          for (const t of items) map[t.memberId] = t;
        }
        setTrustees(map);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadTrustees();
  }, [loadTrustees]);

  const openTrusteeModal = (m: MemberRow) => {
    const existing = trustees[m.id];
    setTrusteeTarget(m);
    setTrusteeError('');
    setTrusteeForm({
      designation: existing?.designation || 'Trustee',
      designationBn: existing?.designationBn || '',
      company: existing?.company || '',
      email: existing?.email || '',
      phone: existing?.phone || '',
      displayOrder: existing?.displayOrder ?? Object.keys(trustees).length,
    });
  };

  const saveTrustee = async () => {
    if (!trusteeTarget) return;
    setTrusteeSaving(true);
    setTrusteeError('');
    try {
      await adminFetch(`/admin/members/${trusteeTarget.id}/trustee`, {
        method: 'PUT',
        body: JSON.stringify({
          designation: trusteeForm.designation.trim(),
          designationBn: trusteeForm.designationBn.trim() || undefined,
          company: trusteeForm.company.trim() || undefined,
          displayOrder: Number(trusteeForm.displayOrder) || 0,
        }),
      });
      setTrusteeTarget(null);
      loadTrustees();
    } catch (e) {
      setTrusteeError((e as Error).message);
    } finally {
      setTrusteeSaving(false);
    }
  };

  const removeTrustee = async () => {
    if (!trusteeTarget) return;
    setTrusteeSaving(true);
    setTrusteeError('');
    try {
      await adminFetch(`/admin/members/${trusteeTarget.id}/trustee`, {
        method: 'DELETE',
      });
      setTrusteeTarget(null);
      loadTrustees();
    } catch (e) {
      setTrusteeError((e as Error).message);
    } finally {
      setTrusteeSaving(false);
    }
  };

  useEffect(() => {
    clientApi<Array<{ key: string; labelEn: string }>>('/public/member-categories')
      .then((items) => {
        setCategories(items);
        if (items.length) setNewMember((m) => ({
          ...m, category: items.some((c) => c.key === m.category) ? m.category : items[0].key,
        }));
      }).catch(() => setCategories([]));
  }, []);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    if (source === 'membership') {
      params.set('page', String(memberPage));
      if (categoryFilter) params.set('category', categoryFilter);
      if (status) params.set('status', status);
      if (search) params.set('search', search);
      adminFetch<ListResponse>(`/admin/members?${params.toString()}`)
        .then(setList)
        .catch((e) => setError((e as Error).message))
        .finally(() => setLoading(false));
    } else {
      if (regTag) params.set('tag', regTag);
      if (search) params.set('search', search);
      Promise.all([
        adminFetch<RegistrationListResponse>(`/admin/registrations?${params.toString()}`),
        adminFetch<{ total: number; byTag: Record<string, number> }>('/admin/registrations/stats').catch(() => null),
      ])
        .then(([listData, statsData]) => {
          setRegList(listData);
          if (statsData?.byTag) setRegTags(statsData.byTag);
        })
        .catch((e) => setError((e as Error).message))
        .finally(() => setLoading(false));
    }
  }, [source, status, regTag, search, memberPage, categoryFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const [editPhotoDirty, setEditPhotoDirty] = useState(false);

  const startEdit = async (id: string) => {
    setEditError('');
    setEditPhotoDirty(false);
    setEditPassword('');
    try {
      setEditing(await adminFetch<MemberDetail>(`/admin/members/${id}`));
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const handleEditPhotoFile = (file?: File) => {
    if (!file || !editing) return;
    if (!/^image\/(png|jpeg|jpg|webp)$/.test(file.type)) {
      setEditError('Photo must be a PNG, JPEG, or WebP image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setEditError('Photo must be under 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setEditing((prev) => (prev ? { ...prev, photo: String(reader.result) } : prev));
      setEditPhotoDirty(true);
      setEditError('');
    };
    reader.onerror = () => setEditError('Could not read the selected image.');
    reader.readAsDataURL(file);
  };

  const saveEdit = async () => {
    if (!editing || !editing.fullName.trim()) return;
    setEditSaving(true);
    setEditError('');
    try {
      const trimmedEmail = (editing.email || '').trim();
      const trimmedMobile = (editing.mobile || '').trim();
      await adminFetch(`/admin/members/${editing.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          fullName: editing.fullName.trim(),
          ...(categories.some((c) => c.key === editing.category) ? { category: editing.category } : {}),
          status: editing.status,
          ...(trimmedEmail ? { email: trimmedEmail } : {}),
          ...(trimmedMobile ? { mobile: trimmedMobile } : {}),
          profession: editing.profession || '',
          institution: editing.institution || '',
          education: editing.education || '',
          adminNote: editing.adminNote || '',
          ...(editPhotoDirty ? { photo: editing.photo || null } : {}),
        }),
      });
      setEditing(null);
      setEditPhotoDirty(false);
      setDetail(null);
      load();
    } catch (e) {
      setEditError((e as Error).message);
    } finally {
      setEditSaving(false);
    }
  };

  const setMemberStatus = async (id: string, next: 'APPROVED' | 'REJECTED') => {
    setBusyId(id);
    try {
      await adminFetch(`/admin/members/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: next }),
      });
      setDetail((d) => (d && d.id === id ? { ...d, status: next } : d));
      load();
      if (status && status !== '' && status !== next) {
        // row left the current filter; refresh screen state
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const setClubApplicationStatus = async (
    id: string,
    status: 'PENDING' | 'APPROVED' | 'REJECTED',
  ) => {
    setBusyId(id);
    setError('');
    try {
      await adminFetch(`/admin/members/${id}/club-application`, {
        method: 'PUT',
        body: JSON.stringify({ status, note: detail?.clubAdminNote || '' }),
      });
      setDetail(await adminFetch<MemberDetail>(`/admin/members/${id}`));
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const removeMember = async (id: string) => {
    if (!window.confirm('Delete this member application? This cannot be undone.')) return;
    setBusyId(id);
    try {
      await adminFetch(`/admin/members/${id}`, { method: 'DELETE' });
      if (detail?.id === id) setDetail(null);
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const removeRegistration = async (id: string) => {
    if (!window.confirm('Delete this trip registration? This cannot be undone.')) return;
    setBusyId(id);
    try {
      await adminFetch(`/admin/registrations/${id}`, { method: 'DELETE' });
      if (regDetail?.id === id) setRegDetail(null);
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const setRegistrationStatus = async (id: string, next: 'APPROVED' | 'REJECTED') => {
    setBusyId(id);
    try {
      await adminFetch(`/admin/registrations/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: next }),
      });
      setRegDetail((d) => (d && d.id === id ? { ...d, status: next } : d));
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const toggleCheckIn = async (row: RegistrationRow) => {
    setBusyId(row.id);
    setCheckInMsg('');
    try {
      const nextCheckedIn = !row.checkedInAt;
      const res = await adminFetch<{ checkedInAt: string | null }>(`/admin/registrations/${row.id}/check-in`, {
        method: 'PUT',
        body: JSON.stringify({ checkedIn: nextCheckedIn }),
      });
      setRegDetail((d) => (d && d.id === row.id ? { ...d, checkedInAt: res.checkedInAt } : d));
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const checkInByCode = async () => {
    if (!checkInInput.trim()) return;
    setCheckInMsg('');
    setError('');
    try {
      const res = await adminFetch<{ alreadyCheckedIn: boolean; registration: RegistrationRow }>(
        '/admin/registrations/check-in-code',
        {
          method: 'POST',
          body: JSON.stringify({ code: checkInInput.trim() }),
        },
      );
      setCheckInMsg(
        res.alreadyCheckedIn
          ? `${res.registration.name} (${res.registration.checkInCode}) was already checked in.`
          : `Checked in ${res.registration.name} (${res.registration.checkInCode})!`,
      );
      setCheckInInput('');
      load();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const photoSrc = detail?.photo;
  const photoHref = photoSrc && /^data:image/.test(photoSrc) ? photoSrc : undefined;

  const buildExport = (): { name: string; headers: string[]; rows: string[][] } => {
    const stamp = new Date().toISOString().slice(0, 10);
    if (source === 'membership') {
      return {
        name: `vbt-members-${stamp}`,
        headers: ['Ref', 'Name', 'Email', 'Mobile', 'Category', 'Fee (BDT)', 'Gender', 'Blood Group', 'Status', 'Applied'],
        rows: list.items.map((m) => [
          m.memberId,
          m.fullName,
          m.email,
          m.mobile,
          categoryLabel(m),
          m.fee ?? '',
          m.gender ?? '',
          m.bloodGroup ?? '',
          m.status,
          new Date(m.createdAt).toLocaleString(),
        ]),
      };
    }
    const answerKeys = Array.from(
      new Set(
        regList.items.flatMap((r) => (r.answers && typeof r.answers === 'object' ? Object.keys(r.answers) : [])),
      ),
    );
    return {
      name: `vbt-registrations-${regTag || 'all'}-${stamp}`,
      headers: [
        'Pass Code',
        'Name',
        'Email',
        'Organization',
        'Mobile',
        'Emergency',
        'Blood Group',
        'Address',
        'Ticket Tier',
        'Total (BDT)',
        'bKash TrxID',
        'Tribute',
        'Tag',
        'Status',
        'Checked In',
        'Registered',
        ...answerKeys,
      ],
      rows: regList.items.map((r) => [
        r.checkInCode || r.id.slice(0, 8),
        r.name,
        r.email ?? '',
        r.organization ?? '',
        r.mobile,
        r.emergency ?? '',
        r.bloodGroup ?? '',
        r.address ?? '',
        r.tierName ?? paymentTypeLabel(r.paymentType),
        r.totalAmount != null ? String(r.totalAmount) : '',
        r.bkashTrxId ?? '',
        r.tributeName ?? '',
        r.tag,
        r.isWaitlisted ? 'WAITLISTED' : r.status,
        r.checkedInAt ? new Date(r.checkedInAt).toLocaleString() : 'No',
        new Date(r.createdAt).toLocaleString(),
        ...answerKeys.map((k) => {
          const val = r.answers?.[k];
          if (Array.isArray(val)) return val.join('; ');
          if (typeof val === 'boolean') return val ? 'Yes' : 'No';
          return val != null ? String(val) : '';
        }),
      ]),
    };
  };

  const exportCsv = () => {
    const { name, headers, rows } = buildExport();
    const csv = `\uFEFF${[headers, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n')}`;
    downloadFile(csv, 'text/csv', `${name}.csv`);
  };

  const exportExcel = () => {
    const { name, headers, rows } = buildExport();
    const rowXml = (cells: string[]) =>
      `<Row>${cells.map((c) => `<Cell><Data ss:Type="String">${xmlEsc(c)}</Data></Cell>`).join('')}</Row>`;
    const xml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="VBT"><Table>${rowXml(headers)}${rows.map(rowXml).join('')}</Table></Worksheet></Workbook>`;
    downloadFile(xml, 'application/vnd.ms-excel', `${name}.xls`);
  };

  const exportPdf = () => window.print();

  const createMember = async () => {
    if (newMember.password.trim() && newMember.password.trim().length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setSavingNew(true);
    setError('');
    try {
      const res = await adminFetch<{ memberId: string; initialPassword?: string }>('/admin/members', {
        method: 'POST',
        body: JSON.stringify({
          ...newMember,
          password: newMember.password.trim() || undefined,
          presentAddress: newMember.presentAddress || undefined,
          profession: newMember.profession || undefined,
          adminNote: newMember.adminNote || undefined,
        }),
      });
      setCreating(false);
      setNewMember({
        category: 'general',
        fullName: '',
        mobile: '',
        email: '',
        password: '',
        status: 'APPROVED',
        presentAddress: '',
        profession: '',
        adminNote: '',
      });
      if (res.initialPassword) {
        window.alert(
          `Member ${res.memberId} created.\nTemporary login password: ${res.initialPassword}\nPlease share this with the member.`,
        );
      }
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSavingNew(false);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Members &amp; Registrations</h1>
          <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
            Review membership applications and landing page trip registrations.
          </p>
        </div>
        {source === 'membership' ? (
          <button
            onClick={() => setCreating(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--color-primary-dark)] print:hidden"
          >
            <Plus size={16} /> New member
          </button>
        ) : null}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1 rounded-xl bg-white p-1 shadow-[var(--shadow-card)]">
          {SOURCES.map((s) => (
            <button
              key={s.key}
              onClick={() => {
                setSource(s.key);
                setDetail(null);
                setRegDetail(null);
              }}
              title={s.hint}
              className={cn(
                'rounded-lg px-4 py-2 text-sm font-semibold transition-colors',
                source === s.key ? 'bg-[var(--color-primary)] text-white' : 'text-[var(--color-ink-soft)]',
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
        {source === 'membership' ? (
          <div className="flex flex-wrap gap-1 rounded-xl bg-white p-1 shadow-[var(--shadow-card)]">
            {FILTERS.map((f) => (
              <button
                key={f.key}
              onClick={() => { setStatus(f.key); setMemberPage(1); }}
                className={cn(
                  'rounded-lg px-4 py-2 text-sm font-semibold transition-colors',
                  status === f.key ? 'bg-[var(--color-primary)] text-white' : 'text-[var(--color-ink-soft)]',
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <StyledSelect
              value={regTag}
              onChange={(e) => setRegTag(e.target.value)}
              aria-label="Filter registrations by campaign tag"
              className="rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-sm font-semibold text-[var(--color-ink-soft)] shadow-[var(--shadow-card)] outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
            >
              <option value="">All Campaigns</option>
              {Object.entries(regTags).map(([tag, count]) => (
                <option key={tag} value={tag}>
                  #{tag} ({count})
                </option>
              ))}
            </StyledSelect>
            <div className="flex items-center gap-1 rounded-xl border border-black/10 bg-white p-1 shadow-[var(--shadow-card)]">
              <QrCode size={15} className="ml-2 text-[var(--color-royal)]" />
              <input
                value={checkInInput}
                onChange={(e) => setCheckInInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && checkInByCode()}
                placeholder="Check-in code (VBT-…)"
                className="w-36 bg-transparent px-2 py-1 text-xs font-mono uppercase outline-none"
              />
              <button
                type="button"
                onClick={checkInByCode}
                className="rounded-lg bg-[var(--color-primary)] px-2.5 py-1 text-xs font-bold text-white"
              >
                Check In
              </button>
            </div>
          </div>
        )}
        {source === 'membership' && (
          <StyledSelect value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setMemberPage(1); }}
            aria-label="Filter member category" className="rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm">
            <option value="">All member categories</option>
            {categories.map((c) => <option key={c.key} value={c.key}>{c.labelEn}</option>)}
          </StyledSelect>
        )}
        <div className="relative min-w-56 flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-ink-muted)]" />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setMemberPage(1); }}
            placeholder={
              source === 'membership'
                ? 'Search name, email, phone or ref…'
                : 'Search registration name, phone, email or organization…'
            }
            className="w-full rounded-xl border border-black/10 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            onClick={exportCsv}
            title="Download the table as CSV"
            className="inline-flex items-center gap-1.5 rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-sm font-semibold text-[var(--color-ink-soft)] transition hover:border-[var(--color-primary)] hover:text-[var(--color-primary-dark)]"
          >
            <Download size={15} /> CSV
          </button>
          <button
            onClick={exportExcel}
            title="Download the table as Excel (.xls)"
            className="inline-flex items-center gap-1.5 rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-sm font-semibold text-[var(--color-ink-soft)] transition hover:border-[var(--color-primary)] hover:text-[var(--color-primary-dark)]"
          >
            <FileSpreadsheet size={15} /> Excel
          </button>
          <button
            onClick={exportPdf}
            title="Print the table or save it as PDF"
            className="inline-flex items-center gap-1.5 rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-sm font-semibold text-[var(--color-ink-soft)] transition hover:border-[var(--color-primary)] hover:text-[var(--color-primary-dark)]"
          >
            <FileText size={15} /> PDF
          </button>
        </div>
      </div>

      {checkInMsg ? <p className="mt-3 text-sm font-semibold text-[var(--color-primary-dark)]">{checkInMsg}</p> : null}
      {error ? <p className="mt-3 text-sm text-[var(--color-crimson)]">{error}</p> : null}

      {loading ? (
        <div className="mt-6 flex items-center justify-center gap-2 rounded-2xl border border-black/5 bg-white p-16 text-[var(--color-ink-soft)] shadow-[var(--shadow-card)]">
          <Loader2 size={18} className="animate-spin" /> Loading…
        </div>
      ) : source === 'membership' ? (
        <div id="vbt-export-table" className="mt-6 overflow-hidden rounded-2xl border border-black/5 bg-white shadow-[var(--shadow-card)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-black/5 text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
                  <th className="px-4 py-3">Ref</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Applied</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {list.items.map((m) => (
                  <tr key={m.id} className="border-b border-black/5 last:border-0 hover:bg-[var(--color-mist)]/60">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-[var(--color-royal)]">{m.memberId}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{m.fullName}</p>
                      <p className="text-xs text-[var(--color-ink-muted)]">{m.email}</p>
                    </td>
                    <td className="px-4 py-3">{categoryLabel(m)}</td>
                    <td className="px-4 py-3 text-[var(--color-ink-soft)]">{m.mobile || '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <span
                          className={cn(
                            'inline-block rounded-full px-2.5 py-0.5 text-xs font-bold',
                            m.status === 'APPROVED' && 'bg-[var(--color-primary-light)] text-[var(--color-primary-dark)]',
                            m.status === 'REJECTED' && 'bg-[var(--color-crimson-light)] text-[var(--color-crimson)]',
                            m.status === 'PENDING' && 'bg-[var(--color-gold-lighter)] text-[var(--color-gold-deep)]',
                          )}
                        >
                          {m.status}
                        </span>
                        {trustees[m.id] ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#e8f2fc] px-2 py-0.5 text-[10px] font-bold text-[#0a5cc8]">
                            <Award size={10} /> {trustees[m.id].designation}
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--color-ink-muted)]">
                      {new Date(m.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => openTrusteeModal(m)}
                          className={cn(
                            'rounded-lg p-2 transition',
                            trustees[m.id]
                              ? 'bg-[#0a5cc8] text-white hover:bg-[#0849a1]'
                              : 'bg-[#e8f2fc] text-[#0a5cc8] hover:bg-[#0a5cc8] hover:text-white',
                          )}
                          title={trustees[m.id] ? 'Manage Board of Trustee' : 'Make Board of Trustee'}
                          aria-label={trustees[m.id] ? 'Manage Board of Trustee' : 'Make Board of Trustee'}
                        >
                          <Award size={15} />
                        </button>
                        <button
                          onClick={() =>
                            adminFetch<MemberDetail>(`/admin/members/${m.id}`).then(setDetail).catch((e) => setError((e as Error).message))
                          }
                          className="rounded-lg bg-[var(--color-mist)] p-2 text-[var(--color-ink-soft)] hover:text-[var(--color-royal)]"
                          title="View"
                        >
                          <Eye size={15} />
                        </button>
                        <button onClick={() => startEdit(m.id)} title="Edit member" aria-label="Edit member"
                          className="rounded-lg bg-[var(--color-mist)] p-2 text-[var(--color-ink-soft)] hover:text-[var(--color-royal)]">
                          <Pencil size={15} />
                        </button>
                        {m.status === 'PENDING' ? (
                          <>
                            <button
                              onClick={() => setMemberStatus(m.id, 'APPROVED')}
                              disabled={busyId === m.id}
                              className="rounded-lg bg-[var(--color-primary-light)] p-2 text-[var(--color-primary-dark)] hover:bg-[var(--color-primary)] hover:text-white"
                              title="Approve"
                            >
                              <CheckCircle2 size={15} />
                            </button>
                            <button
                              onClick={() => setMemberStatus(m.id, 'REJECTED')}
                              disabled={busyId === m.id}
                              className="rounded-lg bg-[var(--color-crimson-light)] p-2 text-[var(--color-crimson)] hover:bg-[var(--color-crimson)] hover:text-white"
                              title="Reject"
                            >
                              <XCircle size={15} />
                            </button>
                          </>
                        ) : null}
                        <button
                          onClick={() => removeMember(m.id)}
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
                {list.items.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-sm text-[var(--color-ink-muted)]">
                      No members match the current filter.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-black/5 px-4 py-3 text-xs text-[var(--color-ink-muted)]">
            <span>{list.total} total · Page {memberPage} of {Math.max(1, Math.ceil(list.total / list.pageSize))}</span>
            <div className="flex gap-2">
              <button className="rounded-lg border px-3 py-1.5 disabled:opacity-40" disabled={memberPage <= 1} onClick={() => setMemberPage((p) => p - 1)}>Previous</button>
              <button className="rounded-lg border px-3 py-1.5 disabled:opacity-40" disabled={memberPage * list.pageSize >= list.total} onClick={() => setMemberPage((p) => p + 1)}>Next</button>
            </div>
          </div>
        </div>
      ) : (
        <div id="vbt-export-table" className="mt-6 overflow-hidden rounded-2xl border border-black/5 bg-white shadow-[var(--shadow-card)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-black/5 text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
                  <th className="px-4 py-3">Photo</th>
                  <th className="px-4 py-3">Ref</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Blood</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Registered</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {regList.items.map((r) => (
                  <tr key={r.id} className="border-b border-black/5 last:border-0 hover:bg-[var(--color-mist)]/60">
                    <td className="px-4 py-3">
                      {r.photo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={r.photo} alt={r.name} className="h-10 w-10 rounded-xl border border-black/10 object-cover" />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-mist)] text-sm font-bold text-[var(--color-ink-soft)]">
                          {(r.name || '?').trim().slice(0, 2).toUpperCase()}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-bold text-[var(--color-royal)]">
                      {r.checkInCode || r.id.slice(0, 8)}
                      {r.checkedInAt ? (
                        <p className="mt-0.5 text-[10px] font-sans font-bold text-[var(--color-primary-dark)]">Checked In</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{r.name}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-[var(--color-mist)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--color-ink-soft)]">
                          #{r.tag}
                        </span>
                        {r.tierName ? (
                          <span className="rounded bg-[var(--color-primary-light)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--color-primary-dark)]">
                            {r.tierName}
                          </span>
                        ) : null}
                        {r.organization ? <span className="text-xs text-[var(--color-ink-muted)]">{r.organization}</span> : null}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {r.bloodGroup ? (
                        <span className="inline-block rounded-md bg-[var(--color-royal-light)] px-2 py-0.5 text-xs font-bold text-[var(--color-royal)]">
                          {r.bloodGroup}
                        </span>
                      ) : (
                        <span className="text-xs text-[var(--color-ink-muted)]">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs font-semibold text-[var(--color-ink)]">
                        {r.totalAmount != null ? `৳${Number(r.totalAmount).toLocaleString()}` : paymentTypeLabel(r.paymentType)}
                      </span>
                      {r.bkashTrxId ? (
                        <p className="mt-0.5 font-mono text-xs font-bold text-[var(--color-primary-dark)]">{r.bkashTrxId}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-[var(--color-ink-soft)]">{r.mobile}</td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          'inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold',
                          r.status === 'APPROVED' && 'bg-[var(--color-primary-light)] text-[var(--color-primary-dark)]',
                          r.status === 'REJECTED' && 'bg-[var(--color-crimson-light)] text-[var(--color-crimson)]',
                          (r.status === 'NEW' || r.status === 'WAITLISTED') && 'bg-[var(--color-gold-lighter)] text-[var(--color-gold-deep)]',
                        )}
                      >
                        {r.status === 'APPROVED'
                          ? 'Confirmed'
                          : r.status === 'REJECTED'
                            ? 'Declined'
                            : r.isWaitlisted || r.status === 'WAITLISTED'
                              ? 'Waitlisted'
                              : r.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--color-ink-muted)]">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => toggleCheckIn(r)}
                          disabled={busyId === r.id || r.status === 'REJECTED'}
                          className={cn(
                            'rounded-lg p-2 transition',
                            r.checkedInAt
                              ? 'bg-[var(--color-primary)] text-white'
                              : 'bg-[var(--color-mist)] text-[var(--color-ink-soft)] hover:text-[var(--color-primary)]',
                          )}
                          title={r.checkedInAt ? 'Checked in — click to undo' : 'Mark Checked In'}
                        >
                          <UserCheck size={15} />
                        </button>
                        <button
                          onClick={() => setRegDetail(r)}
                          className="rounded-lg bg-[var(--color-mist)] p-2 text-[var(--color-ink-soft)] hover:text-[var(--color-royal)]"
                          title="View"
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          onClick={() => removeRegistration(r.id)}
                          disabled={busyId === r.id}
                          className="rounded-lg bg-[var(--color-crimson-light)] p-2 text-[var(--color-crimson)] hover:bg-[var(--color-crimson)] hover:text-white"
                          title="Delete"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {regList.items.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-12 text-center text-sm text-[var(--color-ink-muted)]">
                      No event registrations match the current filter.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
          <div className="border-t border-black/5 px-4 py-3 text-xs text-[var(--color-ink-muted)]">
            {regList.total} total{regList.items.length !== regList.total ? ` • showing ${regList.items.length}` : ''}
          </div>
        </div>
      )}

      {detail ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-sm">
          <div className="mt-8 w-full max-w-4xl rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold">{detail.fullName}</h2>
                <p className="font-mono text-xs font-bold text-[var(--color-royal)]">{detail.memberId}</p>
                <span
                  className={cn(
                    'mt-2 inline-block rounded-full px-3 py-1 text-xs font-bold',
                    detail.status === 'APPROVED' && 'bg-[var(--color-primary-light)] text-[var(--color-primary-dark)]',
                    detail.status === 'REJECTED' && 'bg-[var(--color-crimson-light)] text-[var(--color-crimson)]',
                    detail.status === 'PENDING' && 'bg-[var(--color-gold-lighter)] text-[var(--color-gold-deep)]',
                  )}
                >
                  {detail.status}
                </span>
              </div>
              <button
                onClick={() => setDetail(null)}
                className="rounded-lg bg-[var(--color-mist)] px-3 py-1.5 text-sm font-semibold text-[var(--color-ink-soft)]"
              >
                Close
              </button>
            </div>

            <div className="mt-5 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <DetailRow label="Category" value={`${categoryLabel(detail)}${detail.fee ? ` • ৳${Number(detail.fee).toLocaleString()}` : ''}`} />
              <DetailRow label="Email" value={detail.email} />
              <DetailRow label="Mobile" value={detail.mobile} />
              <DetailRow label="Date of birth" value={detail.dob ? new Date(detail.dob).toLocaleDateString() : '—'} />
              <DetailRow label="Gender" value={detail.gender || '—'} />
              <DetailRow label="Blood group" value={detail.bloodGroup || '—'} />
              <DetailRow label="Father's name" value={detail.fatherName || '—'} />
              <DetailRow label="Mother's name" value={detail.motherName || '—'} />
              <DetailRow label="NID no." value={detail.nidNo || '—'} />
              <DetailRow label="Profession" value={detail.profession || '—'} />
              <DetailRow label="Institution" value={detail.institution || '—'} />
              <DetailRow label="Education" value={detail.education || '—'} />
              <DetailRow label="Present address" value={formatStoredAddress(detail.presentAddress) || '—'} />
              <DetailRow label="Permanent address" value={formatStoredAddress(detail.permanentAddress) || '—'} />
              <DetailRow label="Emergency contact" value={`${detail.emergencyContactName || ''} ${detail.emergencyContactNumber ? `(${detail.emergencyContactNumber})` : ''}`.trim() || '—'} />
              <DetailRow label="Facebook" value={detail.fbLink || '—'} />
              <DetailRow label="Volunteer experience" value={detail.volunteerExperience || '—'} />
              <DetailRow label="Linked account" value={detail.user ? `${detail.user.name} <${detail.user.email}>` : 'None'} />
              <DetailRow label="Admin note" value={detail.adminNote || '—'} />
              <DetailRow label="Applied" value={new Date(detail.createdAt).toLocaleString()} />
            </div>

            <section className="mt-6 rounded-xl border border-black/5 bg-[var(--color-mist)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold">CLUB application</h3>
                  <p className="mt-1 text-xs text-[var(--color-ink-soft)]">
                    {detail.clubApplicationStatus || 'Not applied'}
                    {detail.clubAppliedAt ? ` • ${new Date(detail.clubAppliedAt).toLocaleString()}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(['PENDING', 'APPROVED', 'REJECTED'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => void setClubApplicationStatus(detail.id, status)}
                      disabled={!detail.clubApplicationStatus || busyId === detail.id || detail.clubApplicationStatus === status}
                      className="rounded-lg border border-black/10 bg-white px-3 py-1.5 text-xs font-bold disabled:opacity-40"
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
              {detail.clubApplicationDetails ? (
                <p className="mt-3 whitespace-pre-wrap text-sm">{detail.clubApplicationDetails}</p>
              ) : null}
              {detail.clubApplicationStatus ? (
                <>
                  <label className="mt-3 block text-xs font-semibold">
                    Club application admin note
                    <textarea
                      value={detail.clubAdminNote || ''}
                      onChange={(event) => setDetail({ ...detail, clubAdminNote: event.target.value })}
                      rows={2}
                      maxLength={2000}
                      className="mt-1.5 w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm font-normal"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      if (detail.clubApplicationStatus) {
                        void setClubApplicationStatus(detail.id, detail.clubApplicationStatus);
                      }
                    }}
                    disabled={busyId === detail.id}
                    className="mt-2 rounded-lg bg-[var(--color-royal)] px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
                  >
                    Save note
                  </button>
                </>
              ) : null}
            </section>

            {photoHref ? (
              <div className="mt-5">
                <p className="text-sm font-semibold text-[var(--color-ink-soft)]">Photo</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photoHref} alt={detail.fullName} className="mt-2 h-40 w-40 rounded-xl object-cover" />
              </div>
            ) : null}

            <div className="mt-6 flex flex-wrap justify-end gap-2">
              {detail.status === 'PENDING' ? (
                <>
                  <button
                    onClick={() => setMemberStatus(detail.id, 'APPROVED')}
                    className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--color-primary-dark)]"
                  >
                    <CheckCircle2 size={16} /> Approve
                  </button>
                  <button
                    onClick={() => setMemberStatus(detail.id, 'REJECTED')}
                    className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-crimson)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--color-crimson-dark)]"
                  >
                    <XCircle size={16} /> Reject
                  </button>
                </>
              ) : null}
              <button
                onClick={() => removeMember(detail.id)}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-crimson-light)] px-5 py-2.5 text-sm font-bold text-[var(--color-crimson)] hover:bg-[var(--color-crimson)] hover:text-white"
              >
                <Trash2 size={16} /> Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {regDetail ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-sm print:static print:block print:overflow-visible print:bg-white print:p-0 print:backdrop-blur-none">
          <div
            id="reg-print-card"
            className="mt-8 w-full max-w-4xl rounded-2xl bg-white p-6 shadow-2xl sm:p-8 print:m-0 print:max-w-none print:rounded-none print:shadow-none"
          >
            <div className="flex items-start justify-between gap-5">
              <div className="min-w-0">
                <h2 className="text-2xl font-bold">{regDetail.name}</h2>
                <p className="mt-1 font-mono text-xs font-bold uppercase tracking-wide text-[var(--color-royal)]">
                  {regDetail.id.slice(0, 8)}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="inline-block rounded-full bg-[var(--color-primary-light)] px-3 py-1 text-xs font-bold text-[var(--color-primary-dark)]">
                    #{regDetail.tag}
                  </span>
                  <span className="inline-block rounded-full bg-[var(--color-gold-lighter)] px-3 py-1 text-xs font-bold text-[var(--color-gold-deep)]">
                    {regDetail.status}
                  </span>
                </div>
              </div>
              <div className="shrink-0">
                {regDetail.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={regDetail.photo}
                    alt={regDetail.name}
                    className="h-24 w-24 rounded-2xl border border-black/10 object-cover"
                  />
                ) : (
                  <div className="flex h-24 w-24 items-center justify-center rounded-2xl border border-black/10 bg-[var(--color-mist)] text-2xl font-bold text-[var(--color-ink-soft)]">
                    {(regDetail.name || '?').trim().slice(0, 2).toUpperCase()}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <DetailRow label="Status" value={regDetail.isWaitlisted ? `${regDetail.status} (Waitlist)` : regDetail.status} />
              <DetailRow label="Pass / Check-In Code" value={regDetail.checkInCode || regDetail.id.slice(0, 8)} />
              <DetailRow label="Checked In" value={regDetail.checkedInAt ? new Date(regDetail.checkedInAt).toLocaleString() : 'Not yet'} />
              <DetailRow label="Ticket Tier" value={regDetail.tierName || paymentTypeLabel(regDetail.paymentType)} />
              <DetailRow
                label="Total / Donation"
                value={
                  regDetail.totalAmount != null
                    ? `৳${Number(regDetail.totalAmount).toLocaleString()}${regDetail.donationAmount ? ` (incl. ৳${regDetail.donationAmount} gift)` : ''}${regDetail.feeCovered ? ' + fee covered' : ''}`
                    : 'Free'
                }
              />
              <DetailRow label="Mobile" value={regDetail.mobile} />
              <DetailRow label="Email" value={regDetail.email || '—'} />
              <DetailRow label="Organization" value={regDetail.organization || '—'} />
              <DetailRow label="Blood group" value={regDetail.bloodGroup || '—'} />
              <DetailRow label="Emergency contact" value={regDetail.emergency || '—'} />
              <DetailRow label="Address" value={regDetail.address || '—'} />
              <DetailRow label="Tribute Dedication" value={regDetail.tributeName || '—'} />
              <DetailRow label="bKash TrxID" value={regDetail.bkashTrxId || '—'} />
              <DetailRow label="Approved at" value={regDetail.approvedAt ? new Date(regDetail.approvedAt).toLocaleString() : '—'} />
              <DetailRow label="Admin note" value={regDetail.adminNote || '—'} />
              <DetailRow label="Registered" value={new Date(regDetail.createdAt).toLocaleString()} />
            </div>

            {regDetail.checkInCode ? (
              <div className="mt-5 flex items-center gap-4 rounded-xl border border-black/10 bg-[var(--color-mist)]/50 p-4">
                <QrCodeBox value={regDetail.checkInCode} size={88} />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
                    Attendee Door Check-In Pass
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-[var(--color-royal)]">{regDetail.checkInCode}</p>
                  <button
                    type="button"
                    onClick={() => toggleCheckIn(regDetail)}
                    disabled={busyId === regDetail.id || regDetail.status === 'REJECTED'}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-bold text-white"
                  >
                    <UserCheck size={14} /> {regDetail.checkedInAt ? 'Clear Check-In' : 'Mark Checked In Now'}
                  </button>
                </div>
              </div>
            ) : null}

            {regDetail.answers && Object.keys(regDetail.answers).length > 0 ? (
              <div className="mt-5 rounded-xl border border-black/10 p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
                  Custom Event Form Responses
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {Object.entries(regDetail.answers).map(([k, v]) => (
                    <DetailRow
                      key={k}
                      label={k}
                      value={Array.isArray(v) ? v.join(', ') : typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v ?? '—')}
                    />
                  ))}
                </div>
              </div>
            ) : null}

            {regDetail.receipt ? (
              <div className="mt-5">
                <p className="text-sm font-semibold text-[var(--color-ink-soft)]">Payment receipt</p>
                {regDetail.receipt.startsWith('data:application/pdf') ? (
                  <a
                    href={regDetail.receipt}
                    target="_blank"
                    rel="noreferrer"
                    download="receipt"
                    className="mt-2 inline-flex items-center gap-2 rounded-xl border border-black/10 bg-[var(--color-mist)] px-4 py-2.5 text-sm font-semibold text-[var(--color-crimson)] hover:border-[var(--color-crimson)]"
                  >
                    <FileText size={16} /> View PDF receipt
                  </a>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={regDetail.receipt} alt="Payment receipt" className="mt-2 max-h-72 rounded-xl border border-black/10 object-contain" />
                )}
              </div>
            ) : null}

            {regDetail.adminNote ? (
              <div className="mt-5 rounded-xl border border-[var(--color-gold-deep)] bg-[var(--color-gold-lighter)] p-4">
                <p className="text-sm font-semibold">Admin note</p>
                <p className="mt-1 text-sm">{regDetail.adminNote}</p>
              </div>
            ) : null}

            <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-black/5 pt-4 print:hidden">
              {regDetail.status === 'NEW' || regDetail.status === 'REJECTED' ? (
                <button
                  onClick={() => setRegistrationStatus(regDetail.id, 'APPROVED')}
                  disabled={busyId === regDetail.id}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--color-primary-dark)] disabled:opacity-60"
                >
                  <CheckCircle2 size={16} /> Approve
                </button>
              ) : null}
              {regDetail.status === 'NEW' || regDetail.status === 'APPROVED' ? (
                <button
                  onClick={() => setRegistrationStatus(regDetail.id, 'REJECTED')}
                  disabled={busyId === regDetail.id}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-crimson)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--color-crimson-dark)] disabled:opacity-60"
                >
                  <XCircle size={16} /> Decline
                </button>
              ) : null}
              <button
                onClick={() => setRegDetail(null)}
                className="rounded-xl bg-[var(--color-mist)] px-4 py-2.5 text-sm font-semibold text-[var(--color-ink-soft)]"
              >
                Close
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-royal)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--color-royal-dark)]"
              >
                <Printer size={16} /> Print
              </button>
              <button
                onClick={() => removeRegistration(regDetail.id)}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-crimson-light)] px-5 py-2.5 text-sm font-bold text-[var(--color-crimson)] hover:bg-[var(--color-crimson)] hover:text-white"
              >
                <Trash2 size={16} /> Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-sm">
          <form role="dialog" aria-modal="true" aria-labelledby="edit-member-title"
            onSubmit={(e) => { e.preventDefault(); void saveEdit(); }}
            className="mt-6 w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div><h2 id="edit-member-title" className="text-xl font-bold">Edit member</h2>
                <p className="text-sm text-[var(--color-ink-muted)]">{editing.memberId}</p></div>
              <button type="button" onClick={() => setEditing(null)} aria-label="Close"><X size={20} /></button>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-4 rounded-xl border border-black/10 bg-[var(--color-mist)]/50 p-4">
              {editing.photo && /^data:image\/(png|jpeg|jpg|webp);base64,|^https?:\/\/|^\//i.test(editing.photo) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={editing.photo}
                  alt={editing.fullName}
                  className="h-20 w-20 rounded-full border-2 border-white object-cover shadow-sm"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-white bg-[#e8f2fc] text-[#0a5cc8] shadow-sm">
                  <User size={30} strokeWidth={1.75} />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[var(--color-ink)]">Profile photo</p>
                <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                  Synced with the member&apos;s profile, directory, and Board of Trustees (PNG/JPG/WebP, max 2 MB).
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-black/15 bg-white px-3 py-1.5 text-xs font-semibold text-[var(--color-ink)] hover:border-[var(--color-primary)]">
                    <Upload size={13} />
                    {editing.photo ? 'Change photo' : 'Upload photo'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      onChange={(e) => {
                        handleEditPhotoFile(e.target.files?.[0]);
                        e.currentTarget.value = '';
                      }}
                    />
                  </label>
                  {editing.photo ? (
                    <button
                      type="button"
                      onClick={() => {
                        setEditing((prev) => (prev ? { ...prev, photo: null } : prev));
                        setEditPhotoDirty(true);
                      }}
                      className="rounded-lg bg-[var(--color-crimson-light)] px-3 py-1.5 text-xs font-semibold text-[var(--color-crimson)] hover:bg-[var(--color-crimson)] hover:text-white"
                    >
                      Remove
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold">Full name
                <input required maxLength={120} value={editing.fullName} onChange={(e) => setEditing({ ...editing, fullName: e.target.value })}
                  className="mt-1 w-full rounded-xl border px-3 py-2 font-normal" />
              </label>
              <label className="text-sm font-semibold">Category
                <StyledSelect value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  className="mt-1 w-full rounded-xl border px-3 py-2 font-normal">
                  {!categories.some((c) => c.key === editing.category) && <option value={editing.category}>{categoryLabel(editing)}</option>}
                  {categories.map((c) => <option key={c.key} value={c.key}>{c.labelEn}</option>)}
                </StyledSelect>
              </label>
              <label className="text-sm font-semibold">Status
                <StyledSelect value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value as MemberDetail['status'] })}
                  className="mt-1 w-full rounded-xl border px-3 py-2 font-normal">
                  {FILTERS.filter((f) => f.key).map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
                </StyledSelect>
              </label>
              <label className="text-sm font-semibold">Email
                <input type="email" maxLength={160} value={editing.email || ''} onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                  className="mt-1 w-full rounded-xl border px-3 py-2 font-normal" />
              </label>
              <label className="text-sm font-semibold">Phone
                <input maxLength={30} value={editing.mobile || ''} onChange={(e) => setEditing({ ...editing, mobile: e.target.value })}
                  className="mt-1 w-full rounded-xl border px-3 py-2 font-normal" />
              </label>
              {([
                ['profession', 'Profession', 120], ['institution', 'Institution', 160],
                ['education', 'Education', 200], ['adminNote', 'Admin note', 500],
              ] as const).map(([key, label, max]) => (
                <label key={key} className="text-sm font-semibold">{label}
                  <input maxLength={max} value={editing[key] || ''} onChange={(e) => setEditing({ ...editing, [key]: e.target.value })}
                    className="mt-1 w-full rounded-xl border px-3 py-2 font-normal" />
                </label>
              ))}
            </div>
            {editError && <p role="alert" className="mt-3 text-sm text-red-700">{editError}</p>}
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" className="rounded-xl border px-4 py-2" onClick={() => setEditing(null)}>Cancel</button>
              <button disabled={editSaving} className="rounded-xl bg-[var(--color-primary)] px-4 py-2 font-semibold text-white disabled:opacity-60">
                {editSaving ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </form>
        </div>
      )}
      {trusteeTarget && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-sm">
          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby="trustee-modal-title"
            onSubmit={(e) => {
              e.preventDefault();
              void saveTrustee();
            }}
            className="mt-10 w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 id="trustee-modal-title" className="flex items-center gap-2 text-xl font-bold text-[#0f2544]">
                  <Award size={20} className="text-[#0a5cc8]" />
                  {trustees[trusteeTarget.id] ? 'Manage Board of Trustee' : 'Make Board of Trustee'}
                </h2>
                <p className="mt-0.5 text-sm text-[var(--color-ink-muted)]">
                  {trusteeTarget.fullName} ({trusteeTarget.memberId})
                </p>
              </div>
              <button type="button" onClick={() => setTrusteeTarget(null)} aria-label="Close">
                <X size={20} />
              </button>
            </div>

            <div className="mt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-muted)]">
                Quick role select
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {(['Chairman', 'Secretary', 'Treasurer', 'Trustee'] as const).map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setTrusteeForm((f) => ({ ...f, designation: role }))}
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs font-semibold transition',
                      trusteeForm.designation === role
                        ? 'border-[#0a5cc8] bg-[#0a5cc8] text-white'
                        : 'border-black/10 bg-[var(--color-mist)] text-[var(--color-ink-soft)] hover:border-[#0a5cc8]/40',
                    )}
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold">
                Designation (English) *
                <input
                  required
                  maxLength={120}
                  value={trusteeForm.designation}
                  onChange={(e) => setTrusteeForm((f) => ({ ...f, designation: e.target.value }))}
                  placeholder="e.g. Chairman"
                  className="mt-1 w-full rounded-xl border px-3 py-2 font-normal"
                />
              </label>
              <label className="text-sm font-semibold">
                পদবি (বাংলা)
                <input
                  maxLength={120}
                  value={trusteeForm.designationBn}
                  onChange={(e) => setTrusteeForm((f) => ({ ...f, designationBn: e.target.value }))}
                  placeholder="ঐচ্ছিক"
                  className="mt-1 w-full rounded-xl border px-3 py-2 font-normal"
                />
              </label>
              <label className="text-sm font-semibold sm:col-span-2">
                Company / Organization
                <input
                  maxLength={200}
                  value={trusteeForm.company}
                  onChange={(e) => setTrusteeForm((f) => ({ ...f, company: e.target.value }))}
                  placeholder="Leave blank to use member's institution"
                  className="mt-1 w-full rounded-xl border px-3 py-2 font-normal"
                />
              </label>
              <label className="text-sm font-semibold">
                Email
                <input
                  type="email"
                  readOnly
                  disabled
                  value={trusteeTarget.email || '—'}
                  className="mt-1 w-full cursor-not-allowed rounded-xl border bg-gray-100 px-3 py-2 font-normal text-gray-600"
                />
              </label>
              <label className="text-sm font-semibold">
                Phone
                <input
                  type="text"
                  readOnly
                  disabled
                  value={trusteeTarget.mobile || '—'}
                  className="mt-1 w-full cursor-not-allowed rounded-xl border bg-gray-100 px-3 py-2 font-normal text-gray-600"
                />
              </label>
              <label className="text-sm font-semibold">
                Display Order
                <input
                  type="number"
                  min={0}
                  max={999}
                  value={trusteeForm.displayOrder}
                  onChange={(e) => setTrusteeForm((f) => ({ ...f, displayOrder: Number(e.target.value) || 0 }))}
                  className="mt-1 w-full rounded-xl border px-3 py-2 font-normal"
                />
              </label>
            </div>

            {trusteeError ? (
              <p role="alert" className="mt-3 text-sm text-red-700">{trusteeError}</p>
            ) : null}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
              {trustees[trusteeTarget.id] ? (
                <button
                  type="button"
                  disabled={trusteeSaving}
                  onClick={() => void removeTrustee()}
                  className="rounded-xl bg-[var(--color-crimson-light)] px-4 py-2 text-sm font-semibold text-[var(--color-crimson)] hover:bg-[var(--color-crimson)] hover:text-white disabled:opacity-60"
                >
                  Remove from Board
                </button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={trusteeSaving}
                  onClick={() => setTrusteeTarget(null)}
                  className="rounded-xl border px-4 py-2 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={trusteeSaving}
                  className="rounded-xl bg-[#0a5cc8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0849a1] disabled:opacity-60"
                >
                  {trusteeSaving ? 'Saving…' : trustees[trusteeTarget.id] ? 'Update Trustee' : 'Save as Trustee'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
      {creating ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-sm">
          <div className="mt-6 w-full max-w-3xl rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">New Member</h2>
              <button
                onClick={() => setCreating(false)}
                className="rounded-lg bg-[var(--color-mist)] p-2 text-[var(--color-ink-soft)]"
              >
                <X size={16} />
              </button>
            </div>
            <div className="mt-5 space-y-3.5">
              <label className="block text-sm font-semibold">
                Category
                <StyledSelect
                  value={newMember.category}
                  onChange={(e) => setNewMember((m) => ({ ...m, category: e.target.value }))}
                  className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm font-normal outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
                >
                  {categories.length === 0 && <option value="">No categories available</option>}
                  {categories.map((c) => <option key={c.key} value={c.key}>{c.labelEn}</option>)}
                </StyledSelect>
              </label>
              <label className="block text-sm font-semibold">
                Full Name
                <input
                  value={newMember.fullName}
                  onChange={(e) => setNewMember((m) => ({ ...m, fullName: e.target.value }))}
                  className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm font-normal outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
                  required
                />
              </label>
              <label className="block text-sm font-semibold">
                Mobile
                <input
                  value={newMember.mobile}
                  onChange={(e) => setNewMember((m) => ({ ...m, mobile: e.target.value }))}
                  className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm font-normal outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
                  required
                />
              </label>
              <label className="block text-sm font-semibold">
                Email
                <input
                  type="email"
                  value={newMember.email}
                  onChange={(e) => setNewMember((m) => ({ ...m, email: e.target.value }))}
                  className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm font-normal outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
                  required
                />
              </label>
              <label className="block text-sm font-semibold">
                Login Password (min 6 chars — leave blank to auto-generate)
                <PasswordInput
                  minLength={6}
                  maxLength={128}
                  autoComplete="new-password"
                  value={newMember.password}
                  onChange={(e) => setNewMember((m) => ({ ...m, password: e.target.value }))}
                  placeholder="Set password for member login"
                  className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm font-normal outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
                />
              </label>
              <label className="block text-sm font-semibold">
                Status
                <StyledSelect
                  value={newMember.status}
                  onChange={(e) => setNewMember((m) => ({ ...m, status: e.target.value }))}
                  className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm font-normal outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
                >
                  <option value="APPROVED">APPROVED</option>
                  <option value="PENDING">PENDING</option>
                  <option value="REJECTED">REJECTED</option>
                </StyledSelect>
              </label>
              <label className="block text-sm font-semibold">
                Profession (optional)
                <input
                  value={newMember.profession}
                  onChange={(e) => setNewMember((m) => ({ ...m, profession: e.target.value }))}
                  className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm font-normal outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
                />
              </label>
              <label className="block text-sm font-semibold">
                Address (optional)
                <input
                  value={newMember.presentAddress}
                  onChange={(e) => setNewMember((m) => ({ ...m, presentAddress: e.target.value }))}
                  className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm font-normal outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
                />
              </label>
              <label className="block text-sm font-semibold">
                Admin Note (optional)
                <input
                  value={newMember.adminNote}
                  onChange={(e) => setNewMember((m) => ({ ...m, adminNote: e.target.value }))}
                  className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm font-normal outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
                />
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setCreating(false)}
                className="rounded-xl border border-black/10 px-5 py-2.5 text-sm font-semibold text-[var(--color-ink-soft)]"
              >
                Cancel
              </button>
              <button
                onClick={createMember}
                disabled={savingNew || !categories.some((c) => c.key === newMember.category) || !newMember.fullName || !newMember.mobile || !newMember.email}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--color-primary-dark)] disabled:opacity-60"
              >
                {savingNew ? <Loader2 size={15} className="animate-spin" /> : null} Save Member
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">{label}</p>
      <p className="mt-0.5 break-words text-[var(--color-ink)]">{value}</p>
    </div>
  );
}

function csvCell(v: unknown): string {
  const s = v == null ? '' : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function xmlEsc(v: unknown): string {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function downloadFile(content: string, mime: string, filename: string): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
