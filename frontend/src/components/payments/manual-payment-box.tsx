"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  Building2,
  Check,
  Copy,
  FileText,
  Landmark,
  Smartphone,
} from "lucide-react";
import { clientApi } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { PaymentAccountConfig } from "@/types";

export interface ManualPaymentProof {
  paymentCategory: "MOBILE_BANKING" | "BANK_TRANSFER" | "CASH";
  paymentChannel: string;
  accountPaidTo: string;
  senderAccount: string;
  trxId: string;
  receipt: string;
  receiptName: string;
}

const FALLBACK_ACCOUNTS: PaymentAccountConfig[] = [
  {
    id: "bkash-merchant",
    category: "MOBILE_BANKING",
    provider: "bKash",
    accountTitle: "Volunteer Bangladesh Trust",
    accountNumber: "01970534363",
    accountType: "Merchant / Payment",
    instructionsEn:
      "Open bKash app -> Payment or Send Money -> Enter number -> Save TrxID & screenshot.",
    instructionsBn:
      "বিকাশ অ্যাপ থেকে Payment বা Send Money করে TrxID ও স্ক্রিনশট আপলোড করুন।",
    enabled: true,
  },
  {
    id: "nagad-wallet",
    category: "MOBILE_BANKING",
    provider: "Nagad",
    accountTitle: "Volunteer Bangladesh Trust",
    accountNumber: "01970534363",
    accountType: "Personal / Send Money",
    instructionsEn: "Send via Nagad app or *167# -> Save TxnID & screenshot.",
    instructionsBn: "নগদ অ্যাপ বা *167# থেকে পাঠিয়ে TxnID ও রসিদ আপলোড করুন।",
    enabled: true,
  },
  {
    id: "rocket-dbbl",
    category: "MOBILE_BANKING",
    provider: "Rocket (DBBL)",
    accountTitle: "Volunteer Bangladesh Trust",
    accountNumber: "01970534363-0",
    accountType: "Personal / Mobile Account",
    instructionsEn: "Send via DBBL Rocket -> Save Transaction ID & screenshot.",
    instructionsBn:
      "ডাচ-বাংলা রকেটের মাধ্যমে পাঠিয়ে ট্রানজেকশন আইডি ও রসিদ দিন।",
    enabled: true,
  },
  {
    id: "upay-wallet",
    category: "MOBILE_BANKING",
    provider: "Upay",
    accountTitle: "Volunteer Bangladesh Trust",
    accountNumber: "01970534363",
    accountType: "Personal Wallet",
    instructionsEn: "Send via Upay app -> Save Transaction ID & screenshot.",
    instructionsBn: "উপায় অ্যাপে পাঠিয়ে ট্রানজেকশন আইডি ও রসিদ আপলোড করুন।",
    enabled: true,
  },
  {
    id: "prime-bank-rtgs",
    category: "BANK_TRANSFER",
    provider: "Prime Bank PLC",
    accountTitle: "Volunteer Bangladesh Trust (Welfare Account)",
    accountNumber: "120215000088",
    accountType: "Current / Welfare Account",
    branchName: "Uttara Branch, Dhaka",
    routingNumber: "170260413",
    transferRails: "NPSB (Instant) / BEFTN / RTGS / Bank Slip",
    instructionsEn:
      "Transfer via NPSB (Instant), RTGS, or BEFTN -> Enter Bank Reference/UTR & attach slip.",
    instructionsBn:
      "যেকোনো ব্যাংক থেকে NPSB / RTGS / BEFTN করে ব্যাংক রেফারেন্স ও রসিদ আপলোড করুন।",
    enabled: true,
  },
];

export function ManualPaymentBox({
  amountLabel,
  overrideBkashNumber,
  accounts: propAccounts,
  value,
  required = true,
  proofRequirement = "transaction",
  onChange,
  onError,
}: {
  amountLabel?: string;
  overrideBkashNumber?: string | null;
  accounts?: PaymentAccountConfig[];
  value: ManualPaymentProof;
  required?: boolean;
  proofRequirement?: "transaction" | "either";
  onChange: (next: ManualPaymentProof) => void;
  onError?: (msg: string) => void;
}) {
  const proofId = useId();
  const { lang } = useI18n();
  const bn = lang === "bn";
  const t = (en: string, bnText: string) => (bn ? bnText : en);

  const [fetchedAccounts, setFetchedAccounts] = useState<
    PaymentAccountConfig[] | null
  >(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (propAccounts && propAccounts.length > 0) return;
    clientApi<PaymentAccountConfig[] | null>("/public/settings/paymentAccounts")
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) setFetchedAccounts(res);
      })
      .catch(() => {});
  }, [propAccounts]);

  const activeAccounts = useMemo(() => {
    const base =
      propAccounts && propAccounts.length > 0
        ? propAccounts
        : fetchedAccounts && fetchedAccounts.length > 0
          ? fetchedAccounts
          : FALLBACK_ACCOUNTS;
    const enabled = base.filter((a) => a.enabled !== false);
    if (overrideBkashNumber?.trim()) {
      return enabled.map((a) =>
        a.provider.toLowerCase().includes("bkash")
          ? { ...a, accountNumber: overrideBkashNumber.trim() }
          : a,
      );
    }
    return enabled;
  }, [propAccounts, fetchedAccounts, overrideBkashNumber]);

  const mobileAccounts = activeAccounts.filter(
    (a) => a.category === "MOBILE_BANKING",
  );
  const bankAccounts = activeAccounts.filter(
    (a) => a.category !== "MOBILE_BANKING",
  );

  const currentTab: "MOBILE_BANKING" | "BANK_TRANSFER" =
    value.paymentCategory === "BANK_TRANSFER" && bankAccounts.length > 0
      ? "BANK_TRANSFER"
      : mobileAccounts.length > 0
        ? "MOBILE_BANKING"
        : "BANK_TRANSFER";

  const currentList =
    currentTab === "MOBILE_BANKING" ? mobileAccounts : bankAccounts;
  const selectedAccount =
    currentList.find((a) => a.provider === value.paymentChannel) ||
    currentList[0] ||
    activeAccounts[0];

  useEffect(() => {
    if (!selectedAccount) return;
    const desiredPaidTo = `${selectedAccount.provider}: ${selectedAccount.accountNumber}`;
    if (!value.paymentChannel || value.accountPaidTo !== desiredPaidTo) {
      onChange({
        ...value,
        paymentCategory: selectedAccount.category,
        paymentChannel: selectedAccount.provider,
        accountPaidTo: desiredPaidTo,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    selectedAccount?.id,
    selectedAccount?.provider,
    selectedAccount?.accountNumber,
  ]);

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const onFile = (file?: File) => {
    if (!file) return;
    if (!/^(image\/(png|jpe?g|webp)|application\/pdf)$/i.test(file.type)) {
      onError?.(
        t(
          "Receipt must be PNG, JPG, WebP, or PDF.",
          "রসিদ অবশ্যই PNG, JPG, WebP বা PDF হতে হবে।",
        ),
      );
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      onError?.(
        t("Receipt file must be under 5MB.", "রসিদের ফাইল ৫ এমবির কম হতে হবে।"),
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      onError?.("");
      onChange({
        ...value,
        receipt: String(reader.result || ""),
        receiptName: file.name,
      });
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-3.5 rounded-2xl border border-[var(--color-primary)]/30 bg-[var(--color-primary-light)]/20 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-[var(--color-primary-dark)]">
            {t(
              "Manual Payment & Proof Verification",
              "ম্যানুয়াল পেমেন্ট ও যাচাইকরণ",
            )}
          </p>
          <p className="text-xs text-[var(--color-ink-soft)]">
            {t(
              "No automatic gateway charge — pay via any Mobile Banking or Real-Time Bank channel and submit reference for admin verification.",
              "যেকোনো মোবাইল ব্যাংকিং বা রিয়েল-টাইম ব্যাংক ট্রান্সফার করে ট্রানজেকশন আইডি ও রসিদ জমা দিন।",
            )}
          </p>
        </div>
        {amountLabel ? (
          <span className="rounded-lg bg-white px-3 py-1 text-sm font-bold text-[var(--color-primary-dark)] ring-1 ring-black/10">
            {amountLabel}
          </span>
        ) : null}
      </div>

      {/* Category Switcher: Mobile Banking vs Real-Time Bank Transfer */}
      <div className="grid grid-cols-2 gap-2 rounded-xl bg-white p-1 ring-1 ring-black/10">
        {mobileAccounts.length > 0 ? (
          <button
            type="button"
            onClick={() => {
              const first = mobileAccounts[0];
              onChange({
                ...value,
                paymentCategory: "MOBILE_BANKING",
                paymentChannel: first.provider,
                accountPaidTo: `${first.provider}: ${first.accountNumber}`,
              });
            }}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition",
              currentTab === "MOBILE_BANKING"
                ? "bg-[var(--color-primary)] text-white shadow-sm"
                : "text-[var(--color-ink-soft)] hover:bg-[var(--color-mist)]",
            )}
          >
            <Smartphone size={14} />{" "}
            {t("Mobile Banking (MFS)", "মোবাইল ব্যাংকিং")}
          </button>
        ) : null}
        {bankAccounts.length > 0 ? (
          <button
            type="button"
            onClick={() => {
              const first = bankAccounts[0];
              onChange({
                ...value,
                paymentCategory: first.category,
                paymentChannel: first.provider,
                accountPaidTo: `${first.provider}: ${first.accountNumber}`,
              });
            }}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition",
              currentTab === "BANK_TRANSFER"
                ? "bg-[var(--color-royal)] text-white shadow-sm"
                : "text-[var(--color-ink-soft)] hover:bg-[var(--color-mist)]",
            )}
          >
            <Landmark size={14} />{" "}
            {t("Real-Time Bank (NPSB/RTGS/BEFTN)", "ব্যাংক ট্রান্সফার")}
          </button>
        ) : null}
      </div>

      {/* Provider Pills */}
      <div className="flex flex-wrap gap-2">
        {currentList.map((acc) => {
          const active = selectedAccount?.id === acc.id;
          return (
            <button
              key={acc.id}
              type="button"
              onClick={() =>
                onChange({
                  ...value,
                  paymentCategory: acc.category,
                  paymentChannel: acc.provider,
                  accountPaidTo: `${acc.provider}: ${acc.accountNumber}`,
                })
              }
              className={cn(
                "rounded-xl border px-3 py-1.5 text-xs font-bold transition",
                active
                  ? currentTab === "BANK_TRANSFER"
                    ? "border-[var(--color-royal)] bg-[var(--color-royal-light)] text-[var(--color-royal)]"
                    : "border-[var(--color-primary)] bg-white text-[var(--color-primary-dark)] ring-2 ring-[var(--color-primary-light)]"
                  : "border-black/10 bg-white text-[var(--color-ink-soft)]",
              )}
            >
              {acc.provider}
            </button>
          );
        })}
      </div>

      {/* Selected Account Details Card */}
      {selectedAccount ? (
        <div className="space-y-2 rounded-xl border border-black/10 bg-white p-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-bold text-[var(--color-ink)]">
                {selectedAccount.provider}{" "}
                {selectedAccount.accountType ? (
                  <span className="font-normal text-[var(--color-ink-soft)]">
                    ({selectedAccount.accountType})
                  </span>
                ) : null}
              </p>
              <p className="text-xs text-[var(--color-ink-soft)]">
                {selectedAccount.accountTitle}
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-[var(--color-mist)] px-2.5 py-1.5">
              <span className="font-mono text-sm font-bold text-[var(--color-royal)]">
                {selectedAccount.accountNumber}
              </span>
              <button
                type="button"
                onClick={() => copyText("acct", selectedAccount.accountNumber)}
                className="inline-flex items-center gap-1 font-semibold text-[var(--color-primary-dark)]"
              >
                {copiedKey === "acct" ? (
                  <Check size={13} />
                ) : (
                  <Copy size={13} />
                )}{" "}
                Copy
              </button>
            </div>
          </div>

          {selectedAccount.category === "BANK_TRANSFER" ? (
            <div className="grid gap-2 rounded-lg bg-[var(--color-mist)]/70 p-2.5 text-xs sm:grid-cols-2">
              {selectedAccount.branchName ? (
                <p>
                  <Building2 size={11} className="mr-1 inline" /> Branch:{" "}
                  <strong>{selectedAccount.branchName}</strong>
                </p>
              ) : null}
              {selectedAccount.routingNumber ? (
                <p>
                  Routing No:{" "}
                  <strong className="font-mono">
                    {selectedAccount.routingNumber}
                  </strong>{" "}
                  <button
                    type="button"
                    onClick={() =>
                      copyText("routing", selectedAccount.routingNumber!)
                    }
                    className="ml-1 font-bold text-[var(--color-primary-dark)] underline"
                  >
                    {copiedKey === "routing" ? "Copied" : "Copy"}
                  </button>
                </p>
              ) : null}
              {selectedAccount.transferRails ? (
                <p className="sm:col-span-2 text-[var(--color-royal)] font-semibold">
                  Supported Rails: {selectedAccount.transferRails}
                </p>
              ) : null}
            </div>
          ) : null}

          {selectedAccount.instructionsEn || selectedAccount.instructionsBn ? (
            <p className="text-xs leading-relaxed text-[var(--color-ink-soft)]">
              {bn && selectedAccount.instructionsBn
                ? selectedAccount.instructionsBn
                : selectedAccount.instructionsEn}
            </p>
          ) : null}
        </div>
      ) : null}

      <p
        id={proofId + "-help"}
        className="rounded-lg bg-white p-3 text-sm font-medium text-[var(--color-primary-dark)]"
      >
        {proofRequirement === "either"
          ? t(
              "Provide a transaction ID / bank reference OR upload a screenshot or bank slip. Either is enough; you may provide both.",
              "ট্রানজেকশন আইডি / ব্যাংক রেফারেন্স অথবা স্ক্রিনশট / ব্যাংক স্লিপ দিন। যেকোনো একটি যথেষ্ট; দুটোই দিতে পারেন।",
            )
          : t(
              "Enter your transaction ID / bank reference. A screenshot or bank slip is optional.",
              "ট্রানজেকশন আইডি / ব্যাংক রেফারেন্স লিখুন। স্ক্রিনশট বা ব্যাংক স্লিপ ঐচ্ছিক।",
            )}
      </p>
      {/* Sender & Proof Inputs */}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs font-semibold">
          {currentTab === "BANK_TRANSFER"
            ? t("Sender Bank / Account No", "প্রেরকের ব্যাংক / হিসাব নম্বর")
            : t("Sender Mobile Number", "যে নম্বর থেকে টাকা পাঠিয়েছেন")}
          <input
            value={value.senderAccount}
            onChange={(e) =>
              onChange({ ...value, senderAccount: e.target.value })
            }
            placeholder={
              currentTab === "BANK_TRANSFER"
                ? "e.g. City Bank ****1234"
                : "017XXXXXXXX"
            }
            className="mt-1 w-full rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-sm font-normal outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
          />
        </label>
        <label className="block text-xs font-semibold">
          {currentTab === "BANK_TRANSFER"
            ? t("Bank Ref / UTR / FT Number", "ব্যাংক রেফারেন্স / UTR নম্বর")
            : t("Transaction ID (TrxID)", "ট্রানজেকশন আইডি (TrxID)")}{" "}
          {required && proofRequirement === "transaction" ? (
            <span className="text-[var(--color-crimson)]">*</span>
          ) : null}
          <input
            aria-describedby={proofId + "-help"}
            required={
              required && (proofRequirement === "transaction" || !value.receipt)
            }
            value={value.trxId}
            onChange={(e) => onChange({ ...value, trxId: e.target.value })}
            placeholder={
              currentTab === "BANK_TRANSFER"
                ? "e.g. NPSB2026..."
                : "e.g. BKA94X72K1"
            }
            className="mt-1 w-full rounded-xl border border-black/10 bg-white px-3.5 py-2.5 font-mono text-sm font-normal uppercase outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
          />
        </label>
      </div>

      <div>
        <input
          ref={fileRef}
          type="file"
          aria-label={t(
            "Payment screenshot or bank slip",
            "পেমেন্ট স্ক্রিনশট বা ব্যাংক স্লিপ",
          )}
          accept="image/png,image/jpeg,image/webp,application/pdf"
          onChange={(e) => onFile(e.target.files?.[0])}
          className="hidden"
        />
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-[var(--color-ink)] ring-1 ring-black/10 hover:bg-[var(--color-mist)]"
          >
            <FileText size={14} className="text-[var(--color-primary)]" />
            {value.receiptName
              ? value.receiptName
              : t(
                  "Upload Payment Screenshot / Bank Slip",
                  "পেমেন্ট স্ক্রিনশট বা ব্যাংক স্লিপ আপলোড করুন",
                )}
          </button>
          <span role="status" className="sr-only">
            {value.receiptName
              ? t(
                  "Attached: " + value.receiptName,
                  "যুক্ত হয়েছে: " + value.receiptName,
                )
              : ""}
          </span>
          {value.receipt ? (
            <button
              type="button"
              onClick={() =>
                onChange({ ...value, receipt: "", receiptName: "" })
              }
              className="text-xs font-semibold text-[var(--color-crimson)]"
            >
              {t("Remove", "মুছুন")}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
