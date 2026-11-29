'use client';

import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, Loader2, Save } from 'lucide-react';
import { PaymentAccountsEditor } from '@/components/admin/payment-accounts-editor';
import { PasswordInput } from '@/components/password-input';
import { adminFetch } from '@/lib/admin-api';
import { cn } from '@/lib/utils';
import type { PaymentAccountConfig } from '@/types';

interface SettingRow {
  id: string;
  key: string;
  value: Record<string, unknown>;
}

const SETTING_TABS = [
  { key: 'site', label: 'Site & Organization' },
  { key: 'paymentAccounts', label: 'Payment Accounts (Mobile & Bank)' },
  { key: 'zakatNisab', label: 'Zakat Nisab' },
  { key: 'contact', label: 'Contact & Bank Info' },
  { key: 'connect', label: 'Connect Cards' },
  { key: 'memberCategories', label: 'Membership Fees' },
  { key: 'newsletter', label: 'Newsletter' },
  { key: 'security', label: 'Change Password' },
] as const;

type SettingTab = (typeof SETTING_TABS)[number]['key'];

export function AdminSettings() {
  const [tab, setTab] = useState<SettingTab>('site');
  const [settingsMap, setSettingsMap] = useState<Record<string, unknown>>({});
  const [jsonDraft, setJsonDraft] = useState('{}');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    adminFetch<{ items: SettingRow[] }>('/admin/settings')
      .then((res) => {
        const map: Record<string, unknown> = {};
        for (const item of res.items || []) {
          map[item.key] = item.value;
        }
        setSettingsMap(map);
        setJsonDraft(JSON.stringify(map[tab] ?? {}, null, 2));
      })
      .catch((e) => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, [tab]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (tab !== 'security') {
      setJsonDraft(JSON.stringify(settingsMap[tab] ?? {}, null, 2));
    }
    setNotice('');
    setError('');
  }, [tab, settingsMap]);

  const saveSetting = async (key: string, value: unknown) => {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await adminFetch(`/admin/settings/${key}`, {
        method: 'PUT',
        body: JSON.stringify({ value }),
      });
      setSettingsMap((prev) => ({ ...prev, [key]: value }));
      setNotice(`Setting "${key}" saved.`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const saveFromJson = () => {
    try {
      const parsed = JSON.parse(jsonDraft);
      saveSetting(tab, parsed);
    } catch {
      setError('Invalid JSON syntax. Please check commas and quotes.');
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await adminFetch('/admin/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setNotice('Your password has been updated.');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const site = (settingsMap.site ?? {}) as Record<string, unknown>;
  const socials = ((site.socials as Record<string, string> | undefined) ?? {});
  const footer = ((site.footer as Record<string, string> | undefined) ?? {});
  const zakat = (settingsMap.zakatNisab ?? {}) as Record<string, unknown>;

  const updateSiteField = (field: string, val: unknown) => {
    const next = { ...site, [field]: val };
    setSettingsMap((prev) => ({ ...prev, site: next }));
    setJsonDraft(JSON.stringify(next, null, 2));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Site Settings &amp; Security</h1>
        <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
          Manage organization profile, bank details, Zakat Nisab, membership fees, and your password.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {SETTING_TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              'rounded-xl px-3.5 py-2 text-xs font-bold transition-colors sm:text-sm',
              tab === t.key
                ? 'bg-[var(--color-primary)] text-white'
                : 'bg-white text-[var(--color-ink-soft)] hover:bg-[var(--color-primary-lighter)]',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {notice ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-900">
          <CheckCircle2 size={16} /> {notice}
        </div>
      ) : null}
      {error ? <p className="text-sm font-medium text-[var(--color-crimson)]">{error}</p> : null}

      {loading && tab !== 'security' ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-black/5 bg-white p-16 text-[var(--color-ink-soft)]">
          <Loader2 size={18} className="animate-spin" /> Loading settings…
        </div>
      ) : tab === 'security' ? (
        <form
          onSubmit={changePassword}
          className="max-w-md space-y-4 rounded-2xl border border-black/5 bg-white p-6 shadow-[var(--shadow-card)]"
        >
          <div className="flex items-center gap-2.5">
            <KeyRound size={18} className="text-[var(--color-primary)]" />
            <h2 className="text-lg font-bold">Change Your Password</h2>
          </div>
          <label className="block text-sm font-semibold">
            Current Password
            <PasswordInput
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              className="mt-1.5 w-full rounded-xl border border-black/10 px-3.5 py-2.5 text-sm font-normal outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
            />
          </label>
          <label className="block text-sm font-semibold">
            New Password (min 6 characters)
            <PasswordInput
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={6}
              className="mt-1.5 w-full rounded-xl border border-black/10 px-3.5 py-2.5 text-sm font-normal outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
            />
          </label>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--color-primary-dark)] disabled:opacity-60"
          >
            {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} Update Password
          </button>
        </form>
      ) : tab === 'site' ? (
        <div className="space-y-4 rounded-2xl border border-black/5 bg-white p-6 shadow-[var(--shadow-card)]">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Organization Name (EN)"
              value={String(site.name ?? '')}
              onChange={(v) => updateSiteField('name', v)}
            />
            <Input
              label="Organization Name (BN)"
              value={String(site.nameBn ?? '')}
              onChange={(v) => updateSiteField('nameBn', v)}
            />
            <Input
              label="Slogan (EN)"
              value={String(site.sloganEn ?? '')}
              onChange={(v) => updateSiteField('sloganEn', v)}
            />
            <Input
              label="Slogan (BN)"
              value={String(site.sloganBn ?? '')}
              onChange={(v) => updateSiteField('sloganBn', v)}
            />
            <Input
              label="Registration No."
              value={String(site.registration ?? '')}
              onChange={(v) => updateSiteField('registration', v)}
            />
            <Input
              label="Email"
              value={String(site.email ?? '')}
              onChange={(v) => updateSiteField('email', v)}
            />
            <Input
              label="Phone"
              value={String(site.phone ?? '')}
              onChange={(v) => updateSiteField('phone', v)}
            />
            <Input
              label="Chairman"
              value={String(site.chairman ?? '')}
              onChange={(v) => updateSiteField('chairman', v)}
            />
            <Input
              label="Address Line 1"
              value={String(site.addressLine1 ?? '')}
              onChange={(v) => updateSiteField('addressLine1', v)}
            />
            <Input
              label="Address Line 2"
              value={String(site.addressLine2 ?? '')}
              onChange={(v) => updateSiteField('addressLine2', v)}
            />
            <Input
              label="Facebook URL"
              value={socials.facebook ?? ''}
              onChange={(v) => updateSiteField('socials', { ...socials, facebook: v })}
            />
            <Input
              label="YouTube URL"
              value={socials.youtube ?? ''}
              onChange={(v) => updateSiteField('socials', { ...socials, youtube: v })}
            />
            <Input
              label="LinkedIn URL"
              value={socials.linkedin ?? ''}
              onChange={(v) => updateSiteField('socials', { ...socials, linkedin: v })}
            />
            <Input
              label="Footer About"
              value={footer.about ?? ''}
              onChange={(v) => updateSiteField('footer', { ...footer, about: v })}
            />
          </div>
          <div className="flex justify-end pt-2">
            <button
              onClick={() => saveSetting('site', site)}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--color-primary-dark)] disabled:opacity-60"
            >
              {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} Save Site Info
            </button>
          </div>
        </div>
      ) : tab === 'paymentAccounts' ? (
        <PaymentAccountsEditor
          accounts={
            Array.isArray(settingsMap.paymentAccounts)
              ? (settingsMap.paymentAccounts as PaymentAccountConfig[])
              : []
          }
          saving={saving}
          onSave={(accounts) => saveSetting('paymentAccounts', accounts)}
        />
      ) : tab === 'zakatNisab' ? (
        <div className="max-w-lg space-y-4 rounded-2xl border border-black/5 bg-white p-6 shadow-[var(--shadow-card)]">
          <Input
            label="Gold Nisab Value (BDT)"
            type="number"
            value={String(zakat.gold ?? 105000)}
            onChange={(v) =>
              setSettingsMap((prev) => ({
                ...prev,
                zakatNisab: { ...zakat, gold: Number(v) },
              }))
            }
          />
          <Input
            label="Silver Nisab Value (BDT)"
            type="number"
            value={String(zakat.silver ?? 75000)}
            onChange={(v) =>
              setSettingsMap((prev) => ({
                ...prev,
                zakatNisab: { ...zakat, silver: Number(v) },
              }))
            }
          />
          <Input
            label="Updated Label"
            value={String(zakat.updatedLabel ?? '')}
            onChange={(v) =>
              setSettingsMap((prev) => ({
                ...prev,
                zakatNisab: { ...zakat, updatedLabel: v },
              }))
            }
          />
          <button
            onClick={() => saveSetting('zakatNisab', settingsMap.zakatNisab)}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--color-primary-dark)] disabled:opacity-60"
          >
            {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} Save Zakat Nisab
          </button>
        </div>
      ) : (
        <div className="space-y-4 rounded-2xl border border-black/5 bg-white p-6 shadow-[var(--shadow-card)]">
          <p className="text-xs font-semibold text-[var(--color-ink-soft)]">
            Editing JSON configuration for setting key <code className="font-mono font-bold">{tab}</code>:
          </p>
          <textarea
            rows={16}
            value={jsonDraft}
            onChange={(e) => setJsonDraft(e.target.value)}
            className="w-full rounded-xl border border-black/10 bg-[var(--color-mist)] p-4 font-mono text-xs outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
          />
          <div className="flex justify-end">
            <button
              onClick={saveFromJson}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--color-primary-dark)] disabled:opacity-60"
            >
              {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} Save {tab}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
  type = 'text',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
}) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 w-full rounded-xl border border-black/10 px-3.5 py-2.5 text-sm font-normal outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
      />
    </label>
  );
}
