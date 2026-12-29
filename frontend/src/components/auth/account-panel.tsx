'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Loader2, LogOut, Upload, UserRound } from 'lucide-react';
import { clientApi } from '@/lib/api';
import { CustomSelect } from '@/components/ui/custom-select';
import { MemberChatbox } from '@/components/auth/member-chatbox';
import { AddressFields } from '@/components/auth/address-fields';
import {
  EMPTY_ADDRESS,
  isAddressComplete,
  parseStoredAddress,
  serializeAddress,
  type AddressParts,
} from '@/lib/address';
import { authHeaders, clearSession, getToken, setSession, type SessionUser } from '@/lib/session';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';

interface MembershipRow {
  donations?: { id: string; txnId: string | null; amount: string | number; type: string;
    paymentChannel: string | null; verifiedAt: string | null; createdAt: string }[];
  memberId: string;
  category: string;
  categoryLabelEn?: string;
  categoryLabelBn?: string;
  fee?: string | number | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  clubApplicationStatus: 'PENDING' | 'APPROVED' | 'REJECTED' | null;
  clubApplicationDetails: string | null;
  clubAppliedAt: string | null;
  clubAdminNote: string | null;
  createdAt: string;
  updatedAt: string;
}

const STATUS_TEXT: Record<MembershipRow['status'], { en: string; bn: string; cls: string }> = {
  APPROVED: { en: 'Approved', bn: 'অনুমোদিত', cls: 'bg-[var(--color-primary-light)] text-[var(--color-primary-dark)]' },
  REJECTED: { en: 'Rejected', bn: 'বাতিল', cls: 'bg-[var(--color-crimson-light)] text-[var(--color-crimson)]' },
  PENDING: { en: 'Pending review', bn: 'বিবেচনাধীন', cls: 'bg-[var(--color-gold-lighter)] text-[var(--color-gold-deep)]' },
};

const GENDERS = ['Male', 'Female', 'Other'];
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

function profileInputClass() {
  return 'mt-1.5 w-full rounded-xl border border-black/10 bg-white px-4 py-2.5 text-sm font-normal text-[var(--color-ink)] outline-none transition focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-light)]';
}

function ClubMemberActions({
  member,
  bn,
  onUpdated,
}: {
  member: MembershipRow;
  bn: boolean;
  onUpdated: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [details, setDetails] = useState(member.clubApplicationDetails ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const statusText = member.clubApplicationStatus === 'APPROVED'
    ? bn ? 'অনুমোদিত ক্লাব সদস্য' : 'Approved club member'
    : member.clubApplicationStatus === 'REJECTED'
      ? bn ? 'আবেদন গৃহীত হয়নি' : 'Application declined'
      : member.clubApplicationStatus === 'PENDING'
        ? bn ? 'আবেদন পর্যালোচনাধীন' : 'Application under review'
        : '';

  const apply = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await clientApi(`/members/${encodeURIComponent(member.memberId)}/club-application`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ details }),
      });
      setNotice(bn ? 'ক্লাব আবেদন জমা হয়েছে।' : 'Club application submitted.');
      try {
        await onUpdated();
      } catch {
        setError(bn
          ? 'আবেদন জমা হয়েছে, তবে প্রোফাইল রিফ্রেশ করা যায়নি।'
          : 'Application submitted, but the profile could not be refreshed.');
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : bn ? 'আবেদন জমা দেওয়া যায়নি।' : 'Could not submit application.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-3 border-t border-black/5 pt-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          className="rounded-lg border border-[var(--color-royal)] px-3 py-1.5 text-xs font-bold text-[var(--color-royal)] hover:bg-[var(--color-royal-light)]"
        >
          CLUB
        </button>
        {statusText ? <span className="text-xs font-semibold text-[var(--color-ink-soft)]">{statusText}</span> : null}
        {member.clubApplicationStatus === 'APPROVED' ? (
          <Link
            href={`/donate?memberId=${encodeURIComponent(member.memberId)}`}
            className="rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-bold text-white hover:bg-[var(--color-primary-dark)]"
          >
            {bn ? 'এই সদস্যকে দান করুন' : 'Donate to this member'}
          </Link>
        ) : null}
      </div>
      {open ? (
        <form onSubmit={apply} className="mt-3 rounded-xl bg-white p-3">
          <p className="text-xs text-[var(--color-ink-soft)]">
            {bn
              ? 'ক্লাব সদস্যপদের জন্য আবেদন জমা দিন। অনুমোদিত সদস্যরা আবেদন করতে পারবেন; অ্যাডমিন পর্যালোচনা করবেন।'
              : 'Submit your application to join the club. Only approved members may apply; an admin will review it.'}
          </p>
          {member.clubApplicationStatus === 'APPROVED' ? (
            <p className="mt-2 text-sm font-semibold text-[var(--color-primary-dark)]">
              {bn ? 'আপনি ইতিমধ্যে ক্লাব সদস্য।' : 'You are already an approved club member.'}
            </p>
          ) : member.clubApplicationStatus === 'PENDING' ? (
            <p className="mt-2 text-sm font-semibold text-[#9a6300]">
              {bn ? 'আপনার আবেদন পর্যালোচনাধীন।' : 'Your application is awaiting review.'}
            </p>
          ) : (
            <>
              <textarea
                value={details}
                onChange={(event) => setDetails(event.target.value)}
                required
                maxLength={2000}
                rows={3}
                disabled={member.status !== 'APPROVED'}
                placeholder={bn ? 'কেন ক্লাব সদস্য হতে চান তা লিখুন' : 'Tell us why you would like to join the club'}
                className="mt-2 w-full rounded-xl border border-black/10 px-3 py-2 text-sm disabled:bg-[var(--color-mist)]"
              />
              {member.status !== 'APPROVED' ? (
                <p className="mt-1 text-xs text-[var(--color-gold-deep)]">
                  {bn ? 'ক্লাব আবেদন করতে আগে আপনার সদস্যপদ অনুমোদিত হতে হবে।' : 'Your membership must be approved before you can apply.'}
                </p>
              ) : (
                <button type="submit" disabled={busy} className="mt-2 rounded-lg bg-[var(--color-royal)] px-4 py-2 text-xs font-bold text-white disabled:opacity-50">
                  {busy ? (bn ? 'জমা হচ্ছে…' : 'Submitting…') : (bn ? 'ক্লাব আবেদন জমা দিন' : 'Submit CLUB application')}
                </button>
              )}
            </>
          )}
          {member.clubAdminNote ? <p className="mt-2 text-xs text-[var(--color-ink-muted)]">{bn ? 'অ্যাডমিন নোট:' : 'Admin note:'} {member.clubAdminNote}</p> : null}
          {error ? <p role="alert" className="mt-2 text-xs text-[var(--color-crimson)]">{error}</p> : null}
          {notice ? <p role="status" className="mt-2 text-xs text-[var(--color-primary-dark)]">{notice}</p> : null}
        </form>
      ) : null}
    </div>
  );
}

export function AccountPanel() {
  const { lang } = useI18n();
  const bn = lang === 'bn';
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [members, setMembers] = useState<MembershipRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [authed, setAuthed] = useState(Boolean(getToken()));
  const [photo, setPhoto] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'done' | 'error'>('idle');
  const [saveMessage, setSaveMessage] = useState('');
  const [presentAddr, setPresentAddr] = useState<AddressParts>({ ...EMPTY_ADDRESS });
  const [permanentAddr, setPermanentAddr] = useState<AddressParts>({ ...EMPTY_ADDRESS });
  const [sameAddress, setSameAddress] = useState(false);

  useEffect(() => {
    if (!authed) {
      setLoading(false);
      return;
    }
    Promise.allSettled([
      clientApi<SessionUser>('/auth/me', { headers: authHeaders() }),
      clientApi<MembershipRow[]>('/public/members/my', { headers: authHeaders() }),
    ]).then(([u, m]) => {
      if (u.status === 'fulfilled') {
        setUser(u.value);
        setPhoto(u.value.photo || '');
        setPresentAddr(parseStoredAddress(u.value.presentAddress));
        setPermanentAddr(parseStoredAddress(u.value.permanentAddress));
        setSameAddress(
          Boolean(u.value.permanentAddress) &&
            u.value.permanentAddress === u.value.presentAddress,
        );
      }
      if (m.status === 'fulfilled') setMembers(m.value);
      setLoading(false);
    });
  }, [authed]);

  const onPhoto = (file?: File) => {
    if (!file) return;
    if (!/^image\/(png|jpeg|jpg|webp)$/.test(file.type)) {
      setSaveMessage(bn ? 'ছবি অবশ্যই PNG/JPEG হতে হবে।' : 'Photo must be a PNG/JPEG/WebP image.');
      setSaveState('error');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setSaveMessage(bn ? 'ছবির আকার ২ MB-এর মধ্যে রাখুন।' : 'Photo must be under 2MB.');
      setSaveState('error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPhoto(String(reader.result));
      setSaveState('idle');
      setSaveMessage('');
    };
    reader.readAsDataURL(file);
  };

  const saveProfile = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isAddressComplete(presentAddr) || (!sameAddress && !isAddressComplete(permanentAddr))) {
      setSaveState('error');
      setSaveMessage(
        bn
          ? 'বর্তমান এবং স্থায়ী ঠিকানায় পুলিশ স্টেশন, জেলা ও বিভাগ নির্বাচন করুন।'
          : 'Please select police station, district and division for the present and permanent addresses.',
      );
      return;
    }

    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    setSaving(true);
    setSaveState('idle');
    setSaveMessage('');
    try {
      const presentSerialized = serializeAddress(presentAddr);
      const payload = {
        name: String(data.name || '').trim() || undefined,
        email: String(data.email || '').trim() || undefined,
        phone: String(data.phone || '').trim() || undefined,
        birthDate: String(data.birthDate || '').trim() || undefined,
        fatherName: String(data.fatherName || '').trim() || undefined,
        motherName: String(data.motherName || '').trim() || undefined,
        nidNo: String(data.nidNo || '').trim() || undefined,
        gender: String(data.gender || '') || undefined,
        bloodGroup: String(data.bloodGroup || '') || undefined,
        photo: photo || undefined,
        presentAddress: presentSerialized,
        permanentAddress: sameAddress ? presentSerialized : serializeAddress(permanentAddr),
        education: String(data.education || '').trim() || undefined,
        profession: String(data.profession || '').trim() || undefined,
        institution: String(data.institution || '').trim() || undefined,
        emergencyContact: String(data.emergencyContact || '').trim() || undefined,
        emergencyMobile: String(data.emergencyMobile || '').trim() || undefined,
        volunteerExperience: String(data.volunteerExperience || '').trim() || undefined,
        reference: String(data.reference || '').trim() || undefined,
        fbLink: String(data.fbLink || '').trim() || undefined,
      };
      const updated = await clientApi<SessionUser>('/auth/profile', {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      setUser(updated);
      const token = getToken();
      if (token) setSession(token, updated);
      setSaveState('done');
      setSaveMessage(bn ? 'প্রোফাইল সফলভাবে আপডেট হয়েছে।' : 'Profile updated successfully.');
    } catch (err) {
      setSaveState('error');
      setSaveMessage((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const refreshMemberships = async () => {
    const updated = await clientApi<MembershipRow[]>('/public/members/my', {
      headers: authHeaders(),
    });
    setMembers(updated);
  };

  const logout = () => {
    clearSession();
    setAuthed(false);
    setUser(null);
    setMembers([]);
    router.push('/login');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-2xl border border-black/5 bg-white p-16 text-[var(--color-ink-soft)] shadow-[var(--shadow-card)]">
        <Loader2 size={18} className="animate-spin" /> {bn ? 'লোড হচ্ছে…' : 'Loading…'}
      </div>
    );
  }

  if (!authed || !user) {
    return (
      <div className="rounded-2xl border border-black/5 bg-white p-10 text-center shadow-[var(--shadow-card)]">
        <UserRound size={44} className="mx-auto text-[var(--color-primary)]" />
        <h1 className="mt-4 text-2xl font-bold">{bn ? 'সাইন ইন প্রয়োজন' : 'Sign in required'}</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-[var(--color-ink-soft)]">
          {bn
            ? 'আপনার আবেদনের স্থিতি ও প্রোফাইল দেখতে সাইন ইন করুন।'
            : 'Sign in to view your profile and application status.'}
        </p>
        <Link
          href="/login"
          className="mt-6 inline-block rounded-xl bg-[var(--color-primary)] px-6 py-3 text-sm font-bold text-white hover:bg-[var(--color-primary-dark)]"
        >
          {bn ? 'সাইন ইন করুন' : 'Sign in'}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-black/5 bg-white p-6 shadow-[var(--shadow-card)]">
        <div className="flex items-center gap-4">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt={user.name} className="h-14 w-14 rounded-2xl object-cover" />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--color-primary-lighter)]">
              <span className="text-xl font-bold text-[var(--color-primary)]">
                {user.name.charAt(0).toUpperCase()}
              </span>
            </div>
          )}
          <div>
            <h1 className="text-xl font-bold">{user.name}</h1>
            <p className="text-sm text-[var(--color-ink-soft)]">
              {[user.email, user.phone].filter(Boolean).join(' • ')}
            </p>
            <span className="mt-1 inline-block rounded-full bg-[var(--color-royal-light)] px-3 py-0.5 text-xs font-bold text-[var(--color-royal)]">
              {user.role}
            </span>
            {(user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') && (
              <Link
                href="/admin"
                className="mt-1 ml-2 inline-block rounded-full bg-[var(--color-royal)] px-3 py-0.5 text-xs font-bold text-white hover:bg-[var(--color-royal-dark)]"
              >
                {bn ? 'অ্যাডমিন ড্যাশবোর্ড →' : 'Admin Dashboard →'}
              </Link>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-2 rounded-xl border border-black/10 px-4 py-2.5 text-sm font-semibold text-[var(--color-ink-soft)] hover:bg-[var(--color-mist)]"
        >
          <LogOut size={16} /> {bn ? 'সাইন আউট' : 'Sign out'}
        </button>
      </div>

      <form
        key={user.id}
        onSubmit={saveProfile}
        className="rounded-2xl border border-black/5 bg-white p-6 shadow-[var(--shadow-card)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold">
              {bn ? 'আমার প্রোফাইল তথ্য' : 'My Profile'}
            </h2>
            <p className="text-xs text-[var(--color-ink-soft)]">
              {bn
                ? 'আপনার ব্যক্তিগত, ঠিকানা, শিক্ষা, পেশা এবং জরুরি যোগাযোগের তথ্য হালনাগাদ করুন।'
                : 'Complete and update your personal details, address, education, profession, and emergency contact.'}
            </p>
          </div>
        </div>

        <h3 className="mt-5 mb-3 border-l-4 border-[var(--color-primary)] pl-3 text-sm font-bold text-[var(--color-ink)]">
          {bn ? 'ব্যক্তিগত তথ্য' : 'Additional personal details'}
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold text-[var(--color-ink-soft)]">
            {bn ? 'পূর্ণ নাম *' : 'Full name *'}
            <input name="name" required defaultValue={user.name} className={profileInputClass()} />
          </label>
          <label className="block text-sm font-semibold text-[var(--color-ink-soft)]">
            {bn ? 'ইমেইল' : 'Email'}
            <input name="email" type="email" defaultValue={user.email ?? ''} className={profileInputClass()} />
          </label>
          <label className="block text-sm font-semibold text-[var(--color-ink-soft)]">
            {bn ? 'মোবাইল নম্বর' : 'Mobile number'}
            <input
              name="phone"
              type="tel"
              maxLength={30}
              defaultValue={user.phone ?? ''}
              placeholder={bn ? '01XXXXXXXXX' : '01XXXXXXXXX'}
              className={profileInputClass()}
            />
          </label>
          <label className="block text-sm font-semibold text-[var(--color-ink-soft)]">
            {bn ? 'জন্ম তারিখ' : 'Date of birth'}
            <input name="birthDate" type="date" defaultValue={user.birthDate ?? ''} className={profileInputClass()} />
          </label>
          <label className="block text-sm font-semibold text-[var(--color-ink-soft)]">
            {bn ? 'পিতার নাম' : "Father's name"}
            <input name="fatherName" defaultValue={user.fatherName ?? ''} className={profileInputClass()} />
          </label>
          <label className="block text-sm font-semibold text-[var(--color-ink-soft)]">
            {bn ? 'মাতার নাম' : "Mother's name"}
            <input name="motherName" defaultValue={user.motherName ?? ''} className={profileInputClass()} />
          </label>
          <label className="block text-sm font-semibold text-[var(--color-ink-soft)]">
            {bn ? 'জাতীয় পরিচয়পত্র নম্বর' : 'NID number'}
            <input name="nidNo" defaultValue={user.nidNo ?? ''} className={profileInputClass()} />
          </label>
          <div className="block text-sm font-semibold text-[var(--color-ink-soft)]">
            {bn ? 'লিঙ্গ' : 'Gender'}
            <CustomSelect
              name="gender"
              defaultValue={user.gender ?? ''}
              placeholder={bn ? 'নির্বাচন করুন' : 'Select'}
              options={GENDERS}
            />
          </div>
          <div className="block text-sm font-semibold text-[var(--color-ink-soft)]">
            {bn ? 'রক্তের গ্রুপ' : 'Blood group'}
            <CustomSelect
              name="bloodGroup"
              defaultValue={user.bloodGroup ?? ''}
              placeholder={bn ? 'নির্বাচন করুন' : 'Select'}
              options={BLOOD_GROUPS}
            />
          </div>
          <label className="block text-sm font-semibold text-[var(--color-ink-soft)] sm:col-span-2">
            {bn ? 'ছবি' : 'Photo'}
            <span className="mt-1.5 flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-black/15 bg-[var(--color-mist)] px-4 py-3 text-sm font-normal text-[var(--color-ink-soft)] hover:border-[var(--color-primary)]">
              <Upload size={16} />
              <span className="flex-1 truncate">
                {photo
                  ? bn ? 'ছবি যুক্ত হয়েছে (পরিবর্তন করতে ক্লিক করুন)' : 'Photo attached (click to change)'
                  : bn ? 'ছবি আপলোড করুন (PNG/JPEG, ২ MB)' : 'Upload photo (PNG/JPEG, 2MB)'}
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(e) => onPhoto(e.target.files?.[0])}
              />
            </span>
          </label>
        </div>

        <h3 className="mt-6 mb-3 border-l-4 border-[var(--color-primary)] pl-3 text-sm font-bold text-[var(--color-ink)]">
          {bn ? 'ঠিকানা' : 'Address'}
        </h3>
        <p className="mb-3 text-xs font-semibold text-[var(--color-ink-soft)]">
          {bn ? 'বর্তমান ঠিকানা' : 'Present address'}
        </p>
        <AddressFields value={presentAddr} onChange={setPresentAddr} bn={bn} />
        <label className="mt-4 flex items-center gap-2 text-sm font-semibold text-[var(--color-ink-soft)]">
          <input
            type="checkbox"
            checked={sameAddress}
            onChange={(e) => {
              const checked = e.target.checked;
              setSameAddress(checked);
              if (checked) setPermanentAddr({ ...presentAddr });
            }}
            className="h-4 w-4 accent-[var(--color-primary)]"
          />
          {bn
            ? 'বর্তমান এবং স্থায়ী ঠিকানা একই হলে চিহ্নিত করুন'
            : 'If present and permanent address are same'}
        </label>
        {!sameAddress ? (
          <>
            <p className="mb-3 mt-6 text-xs font-semibold text-[var(--color-ink-soft)]">
              {bn ? 'স্থায়ী ঠিকানা' : 'Permanent address'}
            </p>
            <AddressFields value={permanentAddr} onChange={setPermanentAddr} bn={bn} />
          </>
        ) : null}

        <h3 className="mt-6 mb-3 border-l-4 border-[var(--color-primary)] pl-3 text-sm font-bold text-[var(--color-ink)]">
          {bn ? 'শিক্ষা ও পেশা' : 'Education & profession'}
        </h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block text-sm font-semibold text-[var(--color-ink-soft)]">
            {bn ? 'শিক্ষাগত যোগ্যতা' : 'Education'}
            <input name="education" defaultValue={user.education ?? ''} className={profileInputClass()} />
          </label>
          <label className="block text-sm font-semibold text-[var(--color-ink-soft)]">
            {bn ? 'পেশা' : 'Profession'}
            <input name="profession" defaultValue={user.profession ?? ''} className={profileInputClass()} />
          </label>
          <label className="block text-sm font-semibold text-[var(--color-ink-soft)]">
            {bn ? 'প্রতিষ্ঠান' : 'Institution'}
            <input name="institution" defaultValue={user.institution ?? ''} className={profileInputClass()} />
          </label>
        </div>

        <h3 className="mt-6 mb-3 border-l-4 border-[var(--color-primary)] pl-3 text-sm font-bold text-[var(--color-ink)]">
          {bn ? 'জরুরি যোগাযোগ ও রেফারেন্স' : 'Emergency contact & reference'}
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold text-[var(--color-ink-soft)]">
            {bn ? 'জরুরি যোগাযোগের নাম' : 'Emergency contact name'}
            <input name="emergencyContact" defaultValue={user.emergencyContact ?? ''} className={profileInputClass()} />
          </label>
          <label className="block text-sm font-semibold text-[var(--color-ink-soft)]">
            {bn ? 'জরুরি যোগাযোগের মোবাইল' : 'Emergency contact mobile'}
            <input name="emergencyMobile" defaultValue={user.emergencyMobile ?? ''} className={profileInputClass()} />
          </label>
          <label className="block text-sm font-semibold text-[var(--color-ink-soft)]">
            {bn ? 'স্বেচ্ছাসেবী অভিজ্ঞতা (বছর)' : 'Volunteer experience (years)'}
            <input name="volunteerExperience" defaultValue={user.volunteerExperience ?? ''} className={profileInputClass()} />
          </label>
          <label className="block text-sm font-semibold text-[var(--color-ink-soft)]">
            {bn ? 'রেফারেন্স' : 'Name of reference'}
            <input name="reference" defaultValue={user.reference ?? ''} className={profileInputClass()} />
          </label>
          <label className="block text-sm font-semibold text-[var(--color-ink-soft)] sm:col-span-2">
            {bn ? 'ফেসবুক প্রোফাইল লিংক' : 'FB profile link'}
            <input
              name="fbLink"
              type="url"
              placeholder="https://facebook.com/..."
              defaultValue={user.fbLink ?? ''}
              className={profileInputClass()}
            />
          </label>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-6 py-2.5 text-sm font-bold text-white transition hover:bg-[var(--color-primary-dark)] disabled:opacity-70"
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : null}
            {saving ? (bn ? 'সংরক্ষণ হচ্ছে…' : 'Saving…') : (bn ? 'প্রোফাইল সংরক্ষণ করুন' : 'Save profile')}
          </button>
          {saveMessage ? (
            <p
              role="alert"
              className={cn(
                'flex items-center gap-1.5 text-sm',
                saveState === 'done' ? 'text-[var(--color-primary-dark)]' : 'text-[var(--color-crimson)]',
              )}
            >
              {saveState === 'done' ? <CheckCircle2 size={16} /> : null}
              {saveMessage}
            </p>
          ) : null}
        </div>
      </form>

      <div className="rounded-2xl border border-black/5 bg-white p-6 shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">{bn ? 'আমার সদস্যপদ' : 'My memberships'}</h2>
          <Link href="/membership" className="text-sm font-semibold text-[var(--color-royal)] hover:underline">
            {bn ? '+ নতুন আবেদন' : '+ New application'}
          </Link>
        </div>
        {members.length === 0 ? (
          <p className="mt-4 text-sm text-[var(--color-ink-soft)]">
            {bn ? 'কোনো আবেদন পাওয়া যায়নি।' : 'No applications yet.'}
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {members.map((m) => {
              const s = STATUS_TEXT[m.status];
              return (
                <div key={m.memberId} className="rounded-xl border border-black/5 bg-[var(--color-mist)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-mono text-base font-bold text-[var(--color-royal)]">{m.memberId}</p>
                      <p className="text-sm text-[var(--color-ink-soft)]">
                        {bn ? m.categoryLabelBn || m.category : m.categoryLabelEn || m.category}
                        {typeof m.fee === 'number' || typeof m.fee === 'string' ? ` • ৳${Number(m.fee).toLocaleString()}` : ''}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                        {new Date(m.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <span className={cn('rounded-full px-3 py-1 text-xs font-bold', s.cls)}>
                      {bn ? s.bn : s.en}
                    </span>
                  </div>
                  <ClubMemberActions member={m} bn={bn} onUpdated={refreshMemberships} />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {user ? <MemberChatbox userId={user.id} /> : null}

      <section className="rounded-2xl border border-black/5 bg-white p-6 shadow-[var(--shadow-card)]">
        <h2 className="text-lg font-bold">{bn ? 'সদস্যপদে যুক্ত যাচাইকৃত দান' : 'Verified member donations'}</h2>
        <p className="mt-2 text-sm text-[var(--color-ink-soft)]">
          {bn ? 'অ্যাডমিন পেমেন্ট ও সদস্য আইডি নিশ্চিত করার পর অতিথি হিসেবে করা দান এখানে দেখাবে।'
            : 'Guest donations appear here after an admin verifies the payment and confirms your membership.'}
        </p>
        <ul className="mt-4 space-y-3">
          {members.flatMap((m) => (m.donations || []).map((donation) => (
            <li key={donation.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-black/5 bg-[var(--color-mist)] p-4">
              <div>
                <p className="font-mono text-sm font-bold">{donation.txnId || donation.id}</p>
                <p className="text-xs text-[var(--color-ink-soft)]">{m.memberId} • {donation.paymentChannel || donation.type}</p>
                <p className="text-xs text-[var(--color-ink-muted)]">{new Date(donation.verifiedAt || donation.createdAt).toLocaleDateString()}</p>
              </div>
              <span className="font-bold text-[var(--color-primary-dark)]">৳{Number(donation.amount).toLocaleString()}</span>
            </li>
          )))}
        </ul>
      </section>
    </div>
  );
}
