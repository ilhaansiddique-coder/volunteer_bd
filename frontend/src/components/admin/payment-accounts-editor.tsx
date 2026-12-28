'use client';
import { StyledSelect } from '@/components/ui/styled-select';

import { useEffect, useState } from 'react';
import { Building2, Loader2, Plus, Save, Smartphone, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { PaymentAccountConfig } from '@/types';

const MOBILE_PRESETS = ['bKash', 'Nagad', 'Rocket (DBBL)', 'Upay', 'SureCash', 'Tap', 'CellFin'];
const BANK_RAILS = [
  'NPSB (Instant 24/7)',
  'BEFTN',
  'RTGS',
  'IBFT (App Transfer)',
  'BACPS / Cheque',
  'Branch Cash Deposit',
  'SWIFT (International)',
];

export function PaymentAccountsEditor({
  accounts,
  saving,
  onSave,
}: {
  accounts: PaymentAccountConfig[];
  saving: boolean;
  onSave: (next: PaymentAccountConfig[]) => void;
}) {
  const [list, setList] = useState<PaymentAccountConfig[]>(accounts);

  useEffect(() => {
    setList(accounts);
  }, [accounts]);

  const addMobilePreset = (provider: string) => {
    const id = `mfs-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
    setList((prev) => [
      ...prev,
      {
        id,
        category: 'MOBILE_BANKING',
        provider,
        accountTitle: 'Volunteer Bangladesh Trust',
        accountNumber: '',
        accountType: 'Personal / Merchant',
        instructionsEn: `Send payment via ${provider} app -> Copy Transaction ID & upload receipt screenshot.`,
        instructionsBn: `${provider} অ্যাপ থেকে পেমেন্ট পাঠিয়ে TrxID এবং স্ক্রিনশট আপলোড করুন।`,
        enabled: true,
      },
    ]);
  };

  const addBankAccount = () => {
    const id = `bank-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
    setList((prev) => [
      ...prev,
      {
        id,
        category: 'BANK_TRANSFER',
        provider: '',
        accountTitle: 'Volunteer Bangladesh Trust',
        accountNumber: '',
        accountType: 'Current / Welfare Account',
        branchName: '',
        routingNumber: '',
        transferRails: 'NPSB (Instant 24/7) / BEFTN / RTGS / Branch Cash Deposit',
        instructionsEn:
          'Transfer via NPSB (Instant), RTGS, BEFTN or branch slip from any bank -> Enter Bank Ref/UTR & upload deposit slip.',
        instructionsBn:
          'যেকোনো ব্যাংক থেকে NPSB / RTGS / BEFTN বা ব্রাঞ্চে জমা দিয়ে ব্যাংক রেফারেন্স ও রসিদ আপলোড করুন।',
        enabled: true,
      },
    ]);
  };

  const addCashCounter = () => {
    const id = `cash-${Date.now().toString(36)}`;
    setList((prev) => [
      ...prev,
      {
        id,
        category: 'CASH',
        provider: 'Office Counter / Cash Receipt',
        accountTitle: 'Volunteer Bangladesh Trust Head Office',
        accountNumber: 'Uttara Office Desk',
        accountType: 'Cash Voucher',
        instructionsEn: 'Pay directly at office desk and enter the printed Money Receipt number.',
        instructionsBn: 'অফিস ডেস্কে নগদ জমা দিয়ে মানি রিসিট নম্বর দিন।',
        enabled: true,
      },
    ]);
  };

  const update = (idx: number, patch: Partial<PaymentAccountConfig>) => {
    setList((prev) => {
      const next = [...prev];
      next[idx] = { ...next[idx], ...patch };
      return next;
    });
  };

  const toggleRail = (idx: number, rail: string) => {
    const current = (list[idx]?.transferRails || '')
      .split('/')
      .map((s) => s.trim())
      .filter(Boolean);
    const exists = current.some((r) => r.toLowerCase() === rail.toLowerCase());
    const next = exists
      ? current.filter((r) => r.toLowerCase() !== rail.toLowerCase())
      : [...current, rail];
    update(idx, { transferRails: next.join(' / ') });
  };

  const remove = (idx: number) => setList((prev) => prev.filter((_, i) => i !== idx));

  return (
    <div className="space-y-5 rounded-2xl border border-black/5 bg-white p-6 shadow-[var(--shadow-card)]">
      <div>
        <h2 className="text-lg font-bold">Mobile Banking &amp; Direct / Real-Time Bank Transfer Setup</h2>
        <p className="mt-1 text-xs text-[var(--color-ink-soft)]">
          Add any Mobile Banking wallet or Direct Bank Account with Bangladeshi transfer rails (NPSB Instant, BEFTN, RTGS, IBFT, BACPS, Branch Deposit, SWIFT). Every enabled channel immediately appears on Donate, Events, Landing Pages, and Membership forms.
        </p>
      </div>

      {/* Quick-Add Toolbar */}
      <div className="space-y-3 rounded-xl border border-dashed border-[var(--color-primary)]/35 bg-[var(--color-mist)]/60 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--color-primary-dark)]">
            <Smartphone size={14} /> Add Mobile Banking:
          </span>
          {MOBILE_PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => addMobilePreset(p)}
              className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-bold text-[var(--color-ink)] ring-1 ring-black/10 hover:bg-[var(--color-primary-light)] hover:text-[var(--color-primary-dark)]"
            >
              <Plus size={12} /> {p}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--color-royal)]">
            <Building2 size={14} /> Add Direct Banking / Cash:
          </span>
          <button
            type="button"
            onClick={addBankAccount}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-royal-light)] px-3 py-1.5 text-xs font-bold text-[var(--color-royal)] hover:bg-[var(--color-royal)] hover:text-white"
          >
            <Plus size={13} /> New Bank Account (NPSB / BEFTN / RTGS / IBFT / SWIFT)
          </button>
          <button
            type="button"
            onClick={addCashCounter}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[var(--color-ink-soft)] ring-1 ring-black/10 hover:bg-[var(--color-mist)]"
          >
            <Plus size={13} /> Cash / Office Desk
          </button>
        </div>
      </div>

      {/* Configured Accounts List */}
      <div className="space-y-4">
        {list.map((acc, idx) => {
          const activeRails = (acc.transferRails || '')
            .split('/')
            .map((s) => s.trim().toLowerCase());
          return (
            <div key={acc.id} className="space-y-3 rounded-xl border border-black/10 bg-[var(--color-mist)]/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/5 pb-2.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <StyledSelect
                    value={acc.category}
                    onChange={(e) =>
                      update(idx, { category: e.target.value as PaymentAccountConfig['category'] })
                    }
                    className="rounded-lg border border-black/10 bg-white px-2.5 py-1 text-xs font-bold"
                  >
                    <option value="MOBILE_BANKING">Mobile Banking (MFS)</option>
                    <option value="BANK_TRANSFER">Direct / Real-Time Bank Transfer</option>
                    <option value="CASH">Cash / Office Desk</option>
                  </StyledSelect>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={acc.enabled !== false}
                      onChange={(e) => update(idx, { enabled: e.target.checked })}
                      className="h-3.5 w-3.5 accent-[var(--color-primary)]"
                    />
                    Enabled on Public Forms
                  </label>
                </div>
                <button
                  type="button"
                  onClick={() => remove(idx)}
                  className="rounded-lg bg-[var(--color-crimson-light)] p-1.5 text-[var(--color-crimson)] hover:bg-[var(--color-crimson)] hover:text-white"
                  title="Remove account"
                >
                  <Trash2 size={14} />
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <Field
                  label={acc.category === 'BANK_TRANSFER' ? 'Bank Name (e.g. Prime Bank PLC)' : 'Provider Name (e.g. bKash, Nagad)'}
                  value={acc.provider}
                  onChange={(v) => update(idx, { provider: v })}
                />
                <Field
                  label={acc.category === 'BANK_TRANSFER' ? 'Bank Account Number' : 'Mobile / Wallet Number'}
                  value={acc.accountNumber}
                  onChange={(v) => update(idx, { accountNumber: v })}
                />
                <Field
                  label="Account Title / Holder Name"
                  value={acc.accountTitle}
                  onChange={(v) => update(idx, { accountTitle: v })}
                />
                <Field
                  label="Account Type (e.g. Merchant, Personal, Current)"
                  value={acc.accountType || ''}
                  onChange={(v) => update(idx, { accountType: v })}
                />
                {acc.category === 'BANK_TRANSFER' ? (
                  <>
                    <Field
                      label="Branch Name"
                      value={acc.branchName || ''}
                      onChange={(v) => update(idx, { branchName: v })}
                    />
                    <Field
                      label="Routing Number"
                      value={acc.routingNumber || ''}
                      onChange={(v) => update(idx, { routingNumber: v })}
                    />
                  </>
                ) : null}
              </div>

              {acc.category === 'BANK_TRANSFER' ? (
                <div className="rounded-lg border border-black/10 bg-white p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--color-ink-muted)]">
                    Supported Banking Transfer Options (Click to toggle)
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {BANK_RAILS.map((rail) => {
                      const on = activeRails.some((r) => r === rail.toLowerCase());
                      return (
                        <button
                          key={rail}
                          type="button"
                          onClick={() => toggleRail(idx, rail)}
                          className={cn(
                            'rounded-lg border px-2.5 py-1 text-[11px] font-bold transition',
                            on
                              ? 'border-[var(--color-royal)] bg-[var(--color-royal-light)] text-[var(--color-royal)]'
                              : 'border-black/10 bg-[var(--color-mist)]/40 text-[var(--color-ink-muted)]',
                          )}
                        >
                          {on ? '✓ ' : '+ '}
                          {rail}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-2.5">
                    <Field
                      label="Custom / Combined Transfer Rails Summary"
                      value={acc.transferRails || ''}
                      onChange={(v) => update(idx, { transferRails: v })}
                    />
                  </div>
                </div>
              ) : null}

              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  label="Instructions Shown to Payer (EN)"
                  value={acc.instructionsEn || ''}
                  onChange={(v) => update(idx, { instructionsEn: v })}
                />
                <Field
                  label="Instructions Shown to Payer (BN)"
                  value={acc.instructionsBn || ''}
                  onChange={(v) => update(idx, { instructionsBn: v })}
                />
              </div>
            </div>
          );
        })}
        {list.length === 0 ? (
          <p className="rounded-xl border border-black/10 p-6 text-center text-xs text-[var(--color-ink-muted)]">
            No payment channels configured yet. Use the quick-add buttons above to add Mobile Banking or Bank accounts.
          </p>
        ) : null}
      </div>

      <div className="flex justify-end border-t border-black/5 pt-4">
        <button
          type="button"
          onClick={() => onSave(list)}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-6 py-2.5 text-sm font-bold text-white hover:bg-[var(--color-primary-dark)] disabled:opacity-60"
        >
          {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} Save Payment Accounts
        </button>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block text-xs font-semibold text-[var(--color-ink-soft)]">
      {label}
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-xs font-normal text-[var(--color-ink)] outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
      />
    </label>
  );
}
