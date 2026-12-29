'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Archive, Pencil, Plus, Search, Trash2, Upload, User, X } from 'lucide-react';
import { adminFetch } from '@/lib/admin-api';
import { clientApi } from '@/lib/api';
import { parseStoredAddress } from '@/lib/address';

type CommitteeType = 'central' | 'district-upazila' | 'previous';

interface CommitteeMember {
  id: string;
  name: string;
  designation: string;
  designationBn?: string;
  email?: string;
  phone?: string;
  organization?: string;
  area?: string;
  tenure?: string;
  photo?: string | null;
  memberDbId?: string;
  districtId?: string;
  stationId?: string;
  displayOrder: number;
}

interface GeoStation {
  id: string;
  nameEn: string;
  nameBn?: string;
}

interface GeoDistrict {
  id: string;
  nameEn: string;
  nameBn?: string;
  stations: GeoStation[];
}

interface GeoDivision {
  id: string;
  nameEn: string;
  nameBn?: string;
  districts: GeoDistrict[];
}

interface PickerMember {
  id: string;
  memberId: string;
  fullName: string;
  email?: string | null;
  phone?: string | null;
  organization?: string | null;
  photo?: string | null;
  presentAddress?: string | null;
  status: string;
}

const TABS: Array<{ key: CommitteeType; label: string }> = [
  { key: 'central', label: 'Central Committee' },
  { key: 'district-upazila', label: 'District & Upazila' },
  { key: 'previous', label: 'Previous Committee' },
];

export function AdminCommittees() {
  const [tab, setTab] = useState<CommitteeType>('central');
  const [items, setItems] = useState<CommitteeMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CommitteeMember | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    designation: '',
    designationBn: '',
    email: '',
    phone: '',
    organization: '',
    area: '',
    tenure: '',
    photo: '' as string,
    removePhoto: false,
    displayOrder: 0,
    memberDbId: '' as string,
    districtId: '' as string,
    stationId: '' as string,
  });
  const [geo, setGeo] = useState<GeoDivision[]>([]);
  const [pickerQuery, setPickerQuery] = useState('');
  const [pickerResults, setPickerResults] = useState<PickerMember[]>([]);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [selectedMember, setSelectedMember] = useState<PickerMember | null>(null);

  const allDistricts = useMemo(
    () => geo.flatMap((d) => d.districts),
    [geo],
  );
  const selectedDistrict = allDistricts.find((d) => d.id === form.districtId) || null;

  useEffect(() => {
    clientApi<GeoDivision[]>('/public/geo')
      .then((res) => setGeo(Array.isArray(res) ? res : []))
      .catch(() => setGeo([]));
  }, []);

  useEffect(() => {
    if (!pickerQuery.trim() || selectedMember) {
      setPickerResults([]);
      return;
    }
    setPickerLoading(true);
    const t = setTimeout(() => {
      adminFetch<PickerMember[]>(`/admin/members/picker?search=${encodeURIComponent(pickerQuery.trim())}`)
        .then((res) => setPickerResults(Array.isArray(res) ? res : []))
        .catch(() => setPickerResults([]))
        .finally(() => setPickerLoading(false));
    }, 300);
    return () => clearTimeout(t);
  }, [pickerQuery, selectedMember]);

  const pickMember = (m: PickerMember) => {
    setSelectedMember(m);
    setPickerQuery('');
    setPickerResults([]);
    setForm((f) => ({
      ...f,
      memberDbId: m.id,
      name: m.fullName,
      email: m.email || '',
      phone: m.phone || '',
      organization: m.organization || '',
      photo: m.photo && m.photo.startsWith('data:image/') ? m.photo : f.photo,
    }));
    if (tab === 'district-upazila' && m.presentAddress) {
      const addr = parseStoredAddress(m.presentAddress);
      const district = allDistricts.find(
        (d) => d.nameEn === addr.district || d.nameBn === addr.district,
      );
      if (district) {
        const station = district.stations.find(
          (s) => s.nameEn === addr.policeStation || s.nameBn === addr.policeStation,
        );
        setForm((f) => ({
          ...f,
          districtId: district.id,
          stationId: station?.id || '',
          area: station
            ? `${district.nameEn} — ${station.nameEn}`
            : district.nameEn,
        }));
      }
    }
  };

  const clearMember = () => {
    setSelectedMember(null);
    setForm((f) => ({ ...f, memberDbId: '' }));
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminFetch<CommitteeMember[]>(`/admin/committees/${tab}`);
      setItems(Array.isArray(res) ? res : []);
    } catch (e) {
      setError((e as Error).message);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setError('');
    setForm({
      name: '',
      designation: '',
      designationBn: '',
      email: '',
      phone: '',
      organization: '',
      area: '',
      tenure: '',
      photo: '',
      removePhoto: false,
      displayOrder: items.length,
      memberDbId: '',
      districtId: '',
      stationId: '',
    });
    setSelectedMember(null);
    setPickerQuery('');
    setPickerResults([]);
    setModalOpen(true);
  };

  const openEdit = (m: CommitteeMember) => {
    setEditing(m);
    setError('');
    setForm({
      name: m.name,
      designation: m.designation,
      designationBn: m.designationBn || '',
      email: m.email || '',
      phone: m.phone || '',
      organization: m.organization || '',
      area: m.area || '',
      tenure: m.tenure || '',
      photo: m.photo || '',
      removePhoto: false,
      displayOrder: m.displayOrder ?? 0,
      memberDbId: m.memberDbId || '',
      districtId: m.districtId || '',
      stationId: m.stationId || '',
    });
    setSelectedMember(null);
    setPickerQuery('');
    setPickerResults([]);
    setModalOpen(true);
  };

  const handlePhoto = (file?: File) => {
    if (!file) return;
    if (!/^image\/(png|jpeg|jpg|webp)$/.test(file.type)) {
      setError('Photo must be PNG, JPEG, or WebP.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Photo must be under 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((f) => ({ ...f, photo: String(reader.result), removePhoto: false }));
      setError('');
    };
    reader.readAsDataURL(file);
  };

  const save = async () => {
    if (!form.name.trim() || !form.designation.trim()) {
      setError('Name and designation are required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        name: form.name.trim(),
        designation: form.designation.trim(),
        designationBn: form.designationBn.trim() || undefined,
        email: form.email.trim() || undefined,
        phone: form.phone.trim() || undefined,
        organization: form.organization.trim() || undefined,
        area: tab === 'district-upazila' ? form.area.trim() || undefined : undefined,
        tenure: tab === 'previous' ? form.tenure.trim() || undefined : undefined,
        displayOrder: Number(form.displayOrder) || 0,
        memberDbId: form.memberDbId || undefined,
        districtId: tab === 'district-upazila' ? form.districtId || undefined : undefined,
        stationId: tab === 'district-upazila' ? form.stationId || undefined : undefined,
        ...(form.removePhoto
          ? { removePhoto: true }
          : form.photo && form.photo.startsWith('data:image/')
            ? { photo: form.photo }
            : {}),
      };
      if (editing) {
        await adminFetch(`/admin/committees/${tab}/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await adminFetch(`/admin/committees/${tab}`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (m: CommitteeMember) => {
    if (!confirm(`Remove ${m.name} from this committee?`)) return;
    try {
      await adminFetch(`/admin/committees/${tab}/${m.id}`, { method: 'DELETE' });
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const moveTo = async (m: CommitteeMember, target: CommitteeType) => {
    const targetLabel = TABS.find((t) => t.key === target)?.label || target;
    const tenure =
      target === 'previous'
        ? window.prompt(`Tenure for ${m.name} (e.g. 2024-25):`, m.tenure || '')
        : '';
    if (target === 'previous' && tenure === null) return;
    try {
      await adminFetch(`/admin/committees/${tab}/${m.id}/move`, {
        method: 'POST',
        body: JSON.stringify({ targetType: target, tenure: tenure || undefined }),
      });
      await load();
    } catch (e) {
      setError(`Could not move to ${targetLabel}: ${(e as Error).message}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-ink)]">Committees</h1>
          <p className="text-sm text-[var(--color-ink-soft)]">
            Manage Central, District &amp; Upazila, and Previous Committees.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-sm font-bold text-white hover:bg-[var(--color-primary-dark)]"
        >
          <Plus size={16} /> Add member
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === t.key
                ? 'bg-[var(--color-primary)] text-white'
                : 'border border-black/10 bg-white text-[var(--color-ink-soft)] hover:border-[var(--color-primary)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error ? <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p> : null}

      <div className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-[var(--shadow-card)]">
        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--color-ink-muted)]">Loading…</div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--color-ink-muted)]">
            No committee members added yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-black/5 bg-[var(--color-mist)] text-xs uppercase text-[var(--color-ink-muted)]">
                <tr>
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Designation</th>
                  {tab === 'district-upazila' ? <th className="px-4 py-3">Area</th> : null}
                  {tab === 'previous' ? <th className="px-4 py-3">Tenure</th> : null}
                  <th className="px-4 py-3">Organization</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {items.map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 overflow-hidden rounded-full bg-[var(--color-primary-lighter)]">
                          {m.photo ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={m.photo} alt={m.name} className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[var(--color-primary)]">
                              <User size={16} />
                            </div>
                          )}
                        </div>
                        <span className="font-semibold text-[var(--color-ink)]">{m.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div>{m.designation}</div>
                      {m.designationBn ? (
                        <div className="text-xs text-[var(--color-ink-muted)]">{m.designationBn}</div>
                      ) : null}
                    </td>
                    {tab === 'district-upazila' ? <td className="px-4 py-3">{m.area || '—'}</td> : null}
                    {tab === 'previous' ? <td className="px-4 py-3">{m.tenure || '—'}</td> : null}
                    <td className="px-4 py-3">{m.organization || '—'}</td>
                    <td className="px-4 py-3 text-xs">
                      <div>{m.email || '—'}</div>
                      <div className="text-[var(--color-ink-muted)]">{m.phone || ''}</div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        {tab !== 'previous' ? (
                          <button
                            type="button"
                            onClick={() => void moveTo(m, 'previous')}
                            className="rounded-lg border border-black/10 p-1.5 hover:border-[var(--color-primary)]"
                            title="Move to Previous Committee"
                            aria-label="Move to Previous Committee"
                          >
                            <Archive size={14} />
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => openEdit(m)}
                          className="rounded-lg border border-black/10 p-1.5 hover:border-[var(--color-primary)]"
                          aria-label="Edit"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => void remove(m)}
                          className="rounded-lg bg-[var(--color-crimson-light)] p-1.5 text-[var(--color-crimson)] hover:bg-[var(--color-crimson)] hover:text-white"
                          aria-label="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-sm">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void save();
            }}
            className="mt-8 w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">
                {editing ? 'Edit committee member' : 'Add committee member'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Close">
                <X size={20} />
              </button>
            </div>

            <div className="mt-4 flex items-center gap-4 rounded-xl border border-black/10 bg-[var(--color-mist)]/50 p-3">
              <div className="h-14 w-14 overflow-hidden rounded-full bg-white">
                {form.photo && !form.removePhoto ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={form.photo} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[var(--color-primary)]">
                    <User size={22} />
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-black/15 bg-white px-3 py-1.5 text-xs font-semibold">
                  <Upload size={13} /> Upload photo
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={(e) => {
                      handlePhoto(e.target.files?.[0]);
                      e.currentTarget.value = '';
                    }}
                  />
                </label>
                {form.photo && !form.removePhoto ? (
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, photo: '', removePhoto: true }))}
                    className="rounded-lg bg-[var(--color-crimson-light)] px-3 py-1.5 text-xs font-semibold text-[var(--color-crimson)]"
                  >
                    Remove
                  </button>
                ) : null}
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-black/10 bg-[var(--color-mist)]/50 p-3">
              <label className="text-xs font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
                Link to member record
              </label>
              {selectedMember ? (
                <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-[var(--color-primary)]/30 bg-white px-3 py-2 text-sm">
                  <span className="font-semibold text-[var(--color-ink)]">
                    {selectedMember.fullName}{' '}
                    <span className="font-normal text-[var(--color-ink-muted)]">
                      ({selectedMember.memberId}
                      {selectedMember.status !== 'APPROVED' ? ` · ${selectedMember.status}` : ''})
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={clearMember}
                    className="text-xs font-semibold text-[var(--color-crimson)] hover:underline"
                  >
                    Unlink
                  </button>
                </div>
              ) : (
                <div className="relative mt-2">
                  <Search
                    size={14}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-ink-muted)]"
                  />
                  <input
                    value={pickerQuery}
                    onChange={(e) => setPickerQuery(e.target.value)}
                    placeholder="Search members by name, ID, email or phone…"
                    className="w-full rounded-lg border bg-white py-2 pl-9 pr-3 text-sm font-normal"
                  />
                  {pickerLoading || pickerResults.length > 0 ? (
                    <div className="absolute z-10 mt-1 max-h-56 w-full overflow-y-auto rounded-lg border border-black/10 bg-white shadow-lg">
                      {pickerLoading && pickerResults.length === 0 ? (
                        <div className="px-3 py-2 text-xs text-[var(--color-ink-muted)]">Searching…</div>
                      ) : null}
                      {pickerResults.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => pickMember(m)}
                          className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-[var(--color-mist)]"
                        >
                          <span>
                            <span className="font-semibold">{m.fullName}</span>{' '}
                            <span className="text-xs text-[var(--color-ink-muted)]">{m.memberId}</span>
                          </span>
                          <span className="truncate text-xs text-[var(--color-ink-muted)]">
                            {m.email || m.phone || ''}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              )}
              <p className="mt-1.5 text-[11px] text-[var(--color-ink-muted)]">
                Selecting a member auto-fills name, contact and photo. You can still edit them.
              </p>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-semibold sm:col-span-2">
                Full name *
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="mt-1 w-full rounded-xl border px-3 py-2 font-normal"
                />
              </label>
              <label className="text-sm font-semibold">
                Designation (English) *
                <input
                  required
                  value={form.designation}
                  onChange={(e) => setForm((f) => ({ ...f, designation: e.target.value }))}
                  className="mt-1 w-full rounded-xl border px-3 py-2 font-normal"
                />
              </label>
              <label className="text-sm font-semibold">
                পদবি (বাংলা)
                <input
                  value={form.designationBn}
                  onChange={(e) => setForm((f) => ({ ...f, designationBn: e.target.value }))}
                  className="mt-1 w-full rounded-xl border px-3 py-2 font-normal"
                />
              </label>
              {tab === 'district-upazila' ? (
                <>
                  <label className="text-sm font-semibold">
                    District
                    <select
                      value={form.districtId}
                      onChange={(e) => {
                        const d = allDistricts.find((x) => x.id === e.target.value);
                        setForm((f) => ({
                          ...f,
                          districtId: e.target.value,
                          stationId: '',
                          area: d ? d.nameEn : f.area,
                        }));
                      }}
                      className="mt-1 w-full rounded-xl border px-3 py-2 font-normal"
                    >
                      <option value="">Select district…</option>
                      {allDistricts.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.nameEn}
                          {d.nameBn ? ` — ${d.nameBn}` : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-sm font-semibold">
                    Upazila / Thana
                    <select
                      value={form.stationId}
                      disabled={!selectedDistrict}
                      onChange={(e) => {
                        const s = selectedDistrict?.stations.find((x) => x.id === e.target.value);
                        setForm((f) => ({
                          ...f,
                          stationId: e.target.value,
                          area:
                            selectedDistrict && s
                              ? `${selectedDistrict.nameEn} — ${s.nameEn}`
                              : f.area,
                        }));
                      }}
                      className="mt-1 w-full rounded-xl border px-3 py-2 font-normal disabled:opacity-50"
                    >
                      <option value="">{selectedDistrict ? 'Select upazila…' : 'Pick a district first'}</option>
                      {selectedDistrict?.stations.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.nameEn}
                          {s.nameBn ? ` — ${s.nameBn}` : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-sm font-semibold sm:col-span-2">
                    Area label (shown publicly)
                    <input
                      value={form.area}
                      onChange={(e) => setForm((f) => ({ ...f, area: e.target.value }))}
                      placeholder="e.g. Dhaka — Mirpur"
                      className="mt-1 w-full rounded-xl border px-3 py-2 font-normal"
                    />
                  </label>
                </>
              ) : null}
              {tab === 'previous' ? (
                <label className="text-sm font-semibold sm:col-span-2">
                  Tenure years
                  <input
                    value={form.tenure}
                    onChange={(e) => setForm((f) => ({ ...f, tenure: e.target.value }))}
                    placeholder="e.g. 2025-26"
                    className="mt-1 w-full rounded-xl border px-3 py-2 font-normal"
                  />
                </label>
              ) : null}
              <label className="text-sm font-semibold sm:col-span-2">
                Organization
                <input
                  value={form.organization}
                  onChange={(e) => setForm((f) => ({ ...f, organization: e.target.value }))}
                  className="mt-1 w-full rounded-xl border px-3 py-2 font-normal"
                />
              </label>
              <label className="text-sm font-semibold">
                Email
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  className="mt-1 w-full rounded-xl border px-3 py-2 font-normal"
                />
              </label>
              <label className="text-sm font-semibold">
                Phone
                <input
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  className="mt-1 w-full rounded-xl border px-3 py-2 font-normal"
                />
              </label>
              <label className="text-sm font-semibold">
                Display Order
                <input
                  type="number"
                  min={0}
                  value={form.displayOrder}
                  onChange={(e) => setForm((f) => ({ ...f, displayOrder: Number(e.target.value) || 0 }))}
                  className="mt-1 w-full rounded-xl border px-3 py-2 font-normal"
                />
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border px-4 py-2 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[var(--color-primary)] px-4 py-2 text-sm font-bold text-white disabled:opacity-60"
              >
                {saving ? 'Saving…' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
