"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ChevronDown, Info, Loader2 } from "lucide-react";
import {
  ManualPaymentBox,
  type ManualPaymentProof,
} from "@/components/payments/manual-payment-box";
import { assetUrl, clientApi } from "@/lib/api";
import { CustomSelect } from "@/components/ui/custom-select";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { PaymentAccountConfig, Product, SiteSettings } from "@/types";

const INITIAL_PROOF: ManualPaymentProof = {
  paymentCategory: "MOBILE_BANKING",
  paymentChannel: "bKash",
  accountPaidTo: "",
  senderAccount: "",
  trxId: "",
  receipt: "",
  receiptName: "",
};
const MEMBERSHIP_DONATION = "__membership_donation__";

interface MembershipPaymentQuote {
  amount: string;
  currency: string;
  billingCycle?: "MONTHLY" | "ANNUAL";
  allowBillingChoice?: boolean;
  annualAmount?: string;
  monthlyAmount?: string;
  member: {
    name: string;
    email: string;
    phone: string;
    membershipType: string;
    membershipTypeBn: string;
  };
}

export function DonationForm({
  products,
  settings,
  expandedPayment = false,
  overlapHero = true,
  initialMembership = false,
  initialMemberId = '',
}: {
  products: Product[];
  settings: Record<string, unknown> | null;
  expandedPayment?: boolean;
  overlapHero?: boolean;
  initialMembership?: boolean;
  initialMemberId?: string;
}) {
  const { t, lang } = useI18n();
  const formId = useId();
  const bn = lang === "bn";
  const [amount, setAmount] = useState<string>("100");
  const [contact, setContact] = useState("");
  const [donorName, setDonorName] = useState("");
  const [memberId, setMemberId] = useState(initialMemberId.toUpperCase());
  const [billingCycle, setBillingCycle] = useState<"ANNUAL" | "MONTHLY">(
    "ANNUAL",
  );
  const [productId, setProductId] = useState<string>(
    initialMembership
      ? MEMBERSHIP_DONATION
      : (products.find((p) => p.type !== "MEMBERSHIP")?.id ?? ""),
  );
  const [showPaymentProof, setShowPaymentProof] = useState(expandedPayment);
  const [proof, setProof] = useState<ManualPaymentProof>(INITIAL_PROOF);
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">(
    "idle",
  );
  const [message, setMessage] = useState("");
  const [quote, setQuote] = useState<
    (MembershipPaymentQuote & { key: string }) | null
  >(null);
  const [quoteError, setQuoteError] = useState("");
  const [checkingMember, setCheckingMember] = useState(false);

  const product = products.find((p) => p.id === productId);
  const isMembership =
    productId === MEMBERSHIP_DONATION || product?.type === "MEMBERSHIP";
  const donationProducts = products.filter((p) => p.type !== "MEMBERSHIP");
  const quoteKey = JSON.stringify([contact.trim(), memberId.trim(), billingCycle]);
  const currentQuote = quote?.key === quoteKey ? quote : null;
  const displayedAmount = isMembership ? currentQuote?.amount || "" : amount;
  const paymentVisible = showPaymentProof || isMembership;

  useEffect(() => {
    if (!isMembership) return;
    const controller = new AbortController();
    let cancelled = false;
    const registeredContact = contact.trim();
    const digits = registeredContact
      .replace(/[০-৯]/g, (char) => String("০১২৩৪৫৬৭৮৯".indexOf(char)))
      .replace(/\D/g, "");
    const validContact = registeredContact.includes("@")
      ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(registeredContact)
      : /^[+\d\s()০-৯-]+$/.test(registeredContact) && digits.length >= 8;
    if (!validContact) return;
    const timer = setTimeout(async () => {
      setCheckingMember(true);
      try {
        const result = await clientApi<MembershipPaymentQuote>(
          "/public/members/payment-quote",
          {
            method: "POST",
            signal: controller.signal,
            body: JSON.stringify({
              phoneOrEmail: registeredContact,
              memberId: memberId.trim() || undefined,
              billingCycle,
            }),
          },
        );
        if (!cancelled) setQuote({ ...result, key: quoteKey });
      } catch (error) {
        if (!cancelled) setQuoteError((error as Error).message);
      } finally {
        if (!cancelled) setCheckingMember(false);
      }
    }, 500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [isMembership, contact, memberId, billingCycle, quoteKey]);

  const resetLookup = () => {
    setQuote(null);
    setQuoteError("");
    setCheckingMember(false);
    setState("idle");
    setMessage("");
  };
  const paymentAccounts = Array.isArray(settings?.paymentAccounts)
    ? (settings.paymentAccounts as PaymentAccountConfig[])
    : undefined;

  const siteSettings = (settings?.site as SiteSettings | undefined) ?? {};
  const orgName =
    lang === "bn"
      ? siteSettings?.nameBn || "ভলান্টিয়ার বাংলাদেশ ট্রাস্ট"
      : siteSettings?.name || "Volunteer Bangladesh Trust";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isMembership && !currentQuote) return;
    if (!paymentVisible) {
      setShowPaymentProof(true);
      return;
    }
    if (paymentVisible && !proof.trxId.trim() && !proof.receipt) {
      setState("error");
      setMessage(
        bn
          ? "যাচাইয়ের জন্য ট্রানজেকশন আইডি / ব্যাংক রেফারেন্স লিখুন অথবা পেমেন্ট প্রমাণ আপলোড করুন।"
          : "Enter a transaction ID / bank reference or upload payment proof for verification.",
      );
      return;
    }
    setState("loading");
    setMessage("");
    try {
      const res = await clientApi<{
        success: boolean;
        txnId?: string;
        paymentId?: string;
        message?: string;
      }>(
        isMembership ? "/public/members/donation-payment" : "/public/donations",
        {
          method: "POST",
          body: JSON.stringify(
            isMembership
              ? {
                  phoneOrEmail: contact.trim(),
                  memberId: memberId.trim() || undefined,
                  billingCycle: currentQuote?.allowBillingChoice
                    ? billingCycle
                    : undefined,
                  expectedAmount: currentQuote!.amount,
                  paymentCategory: proof.paymentCategory,
                  paymentChannel: proof.paymentChannel,
                  accountPaidTo: proof.accountPaidTo,
                  senderAccount: proof.senderAccount.trim() || undefined,
                  trxId: proof.trxId.trim() || undefined,
                  receipt: proof.receipt || undefined,
                }
              : {
                  name: donorName.trim() || undefined,
                  memberId: memberId.trim() || undefined,
                  amount,
                  phoneOrEmail: contact,
                  type: product?.type || "REGULAR",
                  ...(paymentVisible
                    ? {
                        paymentCategory: proof.paymentCategory,
                        paymentChannel: proof.paymentChannel,
                        accountNumberPaidTo: proof.accountPaidTo,
                        senderAccount: proof.senderAccount.trim() || undefined,
                        paymentTrxId: proof.trxId.trim() || undefined,
                        receipt: proof.receipt || undefined,
                      }
                    : {}),
                },
          ),
        },
      );
      setState("done");
      if (isMembership) {
        setMessage(
          bn
            ? `সদস্যপদের পেমেন্ট প্রমাণ জমা হয়েছে (রেফারেন্স: ${res.paymentId})। অ্যাডমিন যাচাই করার পর নিশ্চিত হবে।`
            : `Membership payment proof submitted (Ref: ${res.paymentId}). It will be confirmed after admin verification.`,
        );
        setProof((current) => ({
          ...current,
          senderAccount: "",
          trxId: "",
          receipt: "",
          receiptName: "",
        }));
        return;
      }
      setMessage(
        (paymentVisible
          ? bn
            ? `পেমেন্ট প্রমাণ জমা হয়েছে (রেফারেন্স: ${res.txnId})। অ্যাডমিন যাচাই করে অনুমোদন করার পর আপনার দান নিশ্চিত হবে।`
            : `Payment proof submitted (Ref: ${res.txnId}). Your donation is pending admin verification; this form does not charge your account.`
          : bn
            ? `আপনার রেফারেন্স: ${res.txnId}। মোবাইল ব্যাংকিং বা ব্যাংকে পেমেন্ট করে রেফারেন্স সংরক্ষণ করুন।`
            : `Reference: ${res.txnId}. Complete your mobile/bank transfer and share the TrxID with our team for verification.`) +
          (memberId.trim()
            ? bn
              ? " সদস্য আইডি যাচাইয়ের জন্য সংরক্ষিত হয়েছে; অ্যাডমিন নিশ্চিত করার পর দানটি সদস্যপদের সাথে যুক্ত হবে।"
              : " Your member ID is saved for private review. The donation will be linked only after admin confirmation."
            : ""),
      );
      if (paymentVisible) {
        setProof((current) => ({
          ...current,
          senderAccount: "",
          trxId: "",
          receipt: "",
          receiptName: "",
        }));
      }
    } catch (err) {
      setState("error");
      setMessage((err as Error).message);
    }
  };

  return (
    <section
      className={
        overlapHero ? "relative z-20 -mt-14 sm:-mt-20" : "relative z-20"
      }
    >
      <div className="container-site">
        <div
          className="mx-auto max-w-5xl rounded-2xl p-5 sm:p-7 lg:px-8 lg:py-8 shadow-[0_18px_45px_rgba(0,0,0,0.14)]"
          style={{
            backgroundColor: "#e8b65d",
            backgroundImage: `url(${assetUrl("/images/home/donation-pattern.svg")})`,
            backgroundRepeat: "repeat",
          }}
        >
          <h2 className="text-center text-xl font-bold tracking-tight text-[#0f2920] sm:text-2xl">
            {t("donate.title")}
          </h2>

          <form onSubmit={submit} className="mt-5 space-y-4">
            <div
              className={cn(
                "grid grid-cols-1 items-end gap-3.5 sm:grid-cols-2",
                paymentVisible ? "lg:grid-cols-3" : "lg:grid-cols-4",
              )}
            >
              <div>
                <label
                  htmlFor={`${formId}-fund`}
                  className="mb-1.5 block text-xs font-bold text-[#0f2920] sm:text-sm"
                >
                  {t("donate.product")}{" "}
                  <span className="font-bold text-[#dc2626]">*</span>
                </label>
                <CustomSelect
                  id={`${formId}-fund`}
                  value={productId}
                  onChange={(val) => {
                    setProductId(val);
                    resetLookup();
                  }}
                  placeholder={donationProducts.length === 0 ? t("donate.causePlaceholder") : ""}
                  options={[
                    ...donationProducts.map((p) => ({
                      value: p.id,
                      label: lang === "bn" ? p.titleBn || p.titleEn : p.titleEn,
                    })),
                    {
                      value: MEMBERSHIP_DONATION,
                      label: bn ? "সদস্যপদের অনুদান" : "Membership Donation",
                    },
                  ]}
                  className="mt-0 h-11 rounded-lg border-0 px-3.5 shadow-sm focus-visible:ring-[#087f42]"
                />
              </div>

              <div>
                <label
                  htmlFor={`${formId}-contact`}
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#0f2920] sm:text-sm"
                >
                  <span>
                    {isMembership
                      ? bn
                        ? "সদস্যের ইমেইল / মোবাইল"
                        : "Member email / phone"
                      : t("donate.contact")}
                  </span>
                  <span className="font-bold text-[#dc2626]">*</span>
                  <span
                    title={
                      lang === "bn"
                        ? "পেমেন্ট রসিদ এবং আপডেটের জন্য"
                        : "For payment receipt and updates"
                    }
                    className="inline-flex cursor-help items-center justify-center text-[#0f2920]"
                  >
                    <Info size={14} className="fill-[#0f2920] text-[#e8b65d]" />
                  </span>
                </label>
                <input
                  id={`${formId}-contact`}
                  type="text"
                  required
                  value={contact}
                  onChange={(e) => {
                    setContact(e.target.value);
                    resetLookup();
                  }}
                  placeholder={t("donate.contactPlaceholder")}
                  className="h-11 w-full rounded-lg border-0 bg-white px-3.5 text-sm font-medium text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 focus:ring-2 focus:ring-[#087f42]"
                />
              </div>

              <div>
                <label
                  htmlFor={`${formId}-amount`}
                  className="mb-1.5 block text-xs font-bold text-[#0f2920] sm:text-sm"
                >
                  {t("donate.amount")}{" "}
                  <span className="font-bold text-[#dc2626]">*</span>
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-700">
                    ৳
                  </span>
                  <input
                    id={`${formId}-amount`}
                    type="number"
                    min={1}
                    step="0.01"
                    required
                    value={displayedAmount}
                    readOnly={isMembership}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder={t("donate.amountPlaceholder")}
                    className="h-11 w-full rounded-lg border-0 bg-white pl-8 pr-3.5 text-sm font-semibold text-slate-800 shadow-sm outline-none transition focus:ring-2 focus:ring-[#087f42]"
                  />
                </div>
              </div>

              {!paymentVisible && (
                <div>
                  <button
                    type="submit"
                    className="flex min-h-11 w-full items-center justify-center rounded-lg bg-[#087f42] px-5 py-3 text-sm font-bold text-white hover:bg-[#007a3e]"
                  >
                    {bn ? "পেমেন্টের ধাপে যান" : "Continue to payment"}
                  </button>
                </div>
              )}
            </div>

            {isMembership && (
              <div
                role="status"
                aria-live="polite"
                className={cn(
                  "text-sm font-medium",
                  quoteError ? "text-red-800" : "text-[#0f2920]",
                )}
              >
                {currentQuote && !checkingMember && !quoteError ? (
                  <section
                    aria-labelledby={`${formId}-member-summary`}
                    className="rounded-xl border border-[#087f42]/20 bg-white/90 p-4 sm:p-5"
                  >
                    <h3
                      id={`${formId}-member-summary`}
                      className="flex items-center gap-2 font-bold text-[#006e36]"
                    >
                      <CheckCircle2 size={18} aria-hidden="true" />
                      {bn
                        ? "সদস্যের তথ্য ও অনুদানের পরিমাণ"
                        : "Member details & donation amount"}
                    </h3>
                    {currentQuote.allowBillingChoice ? (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-slate-600">
                          {bn ? "পরিশোধের ধরন:" : "Payment plan:"}
                        </span>
                        {(["ANNUAL", "MONTHLY"] as const).map((cycle) => {
                          const active = billingCycle === cycle;
                          const label =
                            cycle === "ANNUAL"
                              ? bn
                                ? `বাৎসরিক (৳${Number(currentQuote.annualAmount || currentQuote.amount).toLocaleString()})`
                                : `Annually (৳${Number(currentQuote.annualAmount || currentQuote.amount).toLocaleString()})`
                              : bn
                                ? `মাসিক (৳${Number(currentQuote.monthlyAmount || 0).toLocaleString()})`
                                : `Monthly (৳${Number(currentQuote.monthlyAmount || 0).toLocaleString()})`;
                          return (
                            <button
                              key={cycle}
                              type="button"
                              onClick={() => setBillingCycle(cycle)}
                              aria-pressed={active}
                              className={cn(
                                "rounded-lg border px-3 py-1.5 text-xs font-bold transition",
                                active
                                  ? "border-[#087f42] bg-[#087f42] text-white"
                                  : "border-black/10 bg-white text-slate-700 hover:border-[#087f42]/50",
                              )}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    ) : null}
                    <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
                      <div className="min-w-0">
                        <dt className="text-xs text-slate-500">
                          {bn ? "নাম" : "Name"}
                        </dt>
                        <dd className="mt-1 font-semibold [overflow-wrap:anywhere]">
                          {currentQuote.member?.name || "—"}
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-xs text-slate-500">
                          {bn ? "ইমেইল" : "Email"}
                        </dt>
                        <dd className="mt-1 [overflow-wrap:anywhere]">
                          {currentQuote.member?.email || "—"}
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-xs text-slate-500">
                          {bn ? "মোবাইল নম্বর" : "Phone number"}
                        </dt>
                        <dd className="mt-1 tabular-nums [overflow-wrap:anywhere]">
                          {currentQuote.member?.phone || "—"}
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-xs text-slate-500">
                          {bn ? "সদস্যপদের ধরন" : "Membership type"}
                        </dt>
                        <dd className="mt-1 font-semibold [overflow-wrap:anywhere]">
                          {(bn
                            ? currentQuote.member?.membershipTypeBn
                            : currentQuote.member?.membershipType) || "—"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-slate-500">
                          {bn ? "অনুদানের পরিমাণ" : "Donation amount"}
                        </dt>
                        <dd className="mt-1 text-xl font-bold tabular-nums text-[#006e36]">
                          ৳
                          {Number(currentQuote.amount).toLocaleString(
                            bn ? "bn-BD" : "en-BD",
                            {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            },
                          )}
                        </dd>
                      </div>
                    </dl>
                    <p className="mt-4 border-t border-[#087f42]/10 pt-3 text-xs leading-relaxed text-slate-600">
                      {bn
                        ? "পেমেন্টের আগে সদস্যের তথ্য মিলিয়ে নিন। ট্রান্সফার সম্পন্ন করে নিচে পেমেন্ট প্রমাণ জমা দিন।"
                        : "Check these member details before paying. Complete the transfer and submit proof below."}
                    </p>
                  </section>
                ) : checkingMember ? (
                  bn ? (
                    "সদস্যপদের পরিমাণ যাচাই হচ্ছে…"
                  ) : (
                    "Checking membership amount…"
                  )
                ) : (
                  quoteError ||
                  (bn
                    ? "পরিমাণ দেখতে অনুমোদিত সদস্যের নিবন্ধিত ইমেইল বা মোবাইল লিখুন।"
                    : "Enter an approved member’s registered email or phone to load the payment amount.")
                )}
              </div>
            )}

            <details open={Boolean(initialMemberId)} className="rounded-xl bg-white/70 px-4 py-3 text-sm text-[#0f2920]">
              <summary className="cursor-pointer font-semibold">
                {bn
                  ? "সদস্য আইডি আছে? (ঐচ্ছিক)"
                  : "Have a member ID? (optional)"}
              </summary>
              <label className="mt-3 block max-w-sm text-xs font-semibold">
                {bn ? "সদস্য আইডি (ঐচ্ছিক)" : "Member ID (optional)"}
                <input
                  value={memberId}
                  onChange={(e) => {
                    setMemberId(e.target.value.toUpperCase());
                    resetLookup();
                  }}
                  maxLength={64}
                  autoCapitalize="characters"
                  pattern="[A-Za-z0-9][A-Za-z0-9-]{2,63}"
                  placeholder="VBT-A1B2C3"
                  aria-describedby={`${formId}-member-help`}
                  className="mt-1.5 h-11 w-full rounded-lg bg-white px-3.5 font-mono text-sm font-normal outline-none focus:ring-2 focus:ring-[#087f42]"
                />
              </label>
              <p
                id={`${formId}-member-help`}
                className="mt-2 text-xs leading-relaxed"
              >
                {bn
                  ? isMembership
                    ? "একই ইমেইল বা মোবাইলে একাধিক সদস্যপদ থাকলে সঠিক পরিমাণ বাছাই করতে সদস্য আইডি লিখুন। লগইন প্রয়োজন নেই।"
                    : "লগইন প্রয়োজন নেই। আইডি না দিলেও দান করতে পারবেন। সদস্যের ব্যক্তিগত তথ্য দেখানো হয় না; অ্যাডমিন যাচাই করে দানটি যুক্ত করবেন।"
                  : isMembership
                    ? "If more than one membership uses this contact, enter the member ID to select the correct amount. No login needed."
                    : "No login needed. Leave blank to donate as a guest. Member details are never shown here; an admin must verify and confirm the link."}
              </p>
            </details>

            {paymentVisible && (!isMembership || currentQuote) ? (
              <div className="rounded-2xl bg-white p-4 shadow-md sm:p-5">
                {!isMembership && (
                  <div className="mb-3">
                    <label className="block text-xs font-semibold text-[var(--color-ink-soft)]">
                      {bn ? "দাতার নাম (ঐচ্ছিক)" : "Donor Full Name (Optional)"}
                      <input
                        value={donorName}
                        onChange={(e) => setDonorName(e.target.value)}
                        placeholder={
                          bn ? "আপনার নাম" : "For your receipt & ledger"
                        }
                        className="mt-1 w-full rounded-xl border border-black/10 px-3.5 py-2 text-sm font-normal outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
                      />
                    </label>
                  </div>
                )}
                <ManualPaymentBox
                  amountLabel={
                    displayedAmount
                      ? `৳${Number(displayedAmount).toLocaleString()}`
                      : bn
                        ? "সদস্যপদ যাচাই করুন"
                        : "Verify membership first"
                  }
                  accounts={paymentAccounts}
                  value={proof}
                  required
                  proofRequirement="either"
                  onChange={setProof}
                  onError={(msg) => {
                    if (msg) {
                      setState("error");
                      setMessage(msg);
                    }
                  }}
                />
              </div>
            ) : null}
            {paymentVisible && (
              <div className="space-y-3 border-t border-[#0f2920]/15 pt-4">
                <p className="text-sm leading-relaxed text-[#0f2920]">
                  {bn
                    ? "প্রথমে উপরের হিসাবে টাকা পাঠান, তারপর প্রমাণ জমা দিন। অ্যাডমিন যাচাইয়ের পর পেমেন্ট নিশ্চিত হবে। এই ফর্ম আপনার হিসাব থেকে টাকা কাটে না।"
                    : "Transfer to the account above, then submit your proof. Payment is confirmed after admin verification. This form does not charge your account."}
                </p>
                <button
                  type="submit"
                  disabled={
                    state === "loading" || (isMembership && !currentQuote)
                  }
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#087f42] px-6 py-3 text-base font-bold text-white shadow-sm hover:bg-[#007a3e] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {state === "loading" ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      {bn ? "জমা হচ্ছে…" : "Submitting…"}
                    </>
                  ) : bn ? (
                    "পেমেন্ট প্রমাণ জমা দিন"
                  ) : (
                    "Submit payment proof"
                  )}
                </button>
              </div>
            )}
          </form>

          {!isMembership && (
            <p className="mt-4 text-center text-xs font-medium text-[#1b3a2b] sm:text-[13px]">
              <span>
                {lang === "bn"
                  ? `${orgName}-এ দান করলে কর রেয়াত পাবেন। `
                  : `Donations to ${orgName} are eligible for tax credit. `}
              </span>
              <Link
                href="/tax-notice"
                className="font-bold text-[#006e36] underline hover:text-[#004d26]"
              >
                {lang === "bn"
                  ? "বিস্তারিত জানতে ক্লিক করুন।"
                  : "Click to learn more."}
              </Link>
            </p>
          )}

          {(state === "done" || state === "error") && (
            <div
              role={state === "error" ? "alert" : "status"}
              className={cn(
                "mt-4 flex items-start gap-2.5 rounded-xl p-3.5 text-sm font-medium transition-all",
                state === "done"
                  ? "border border-emerald-300 bg-emerald-50 text-emerald-950"
                  : "border border-red-300 bg-red-50 text-red-900",
              )}
            >
              {state === "done" && (
                <CheckCircle2
                  size={18}
                  className="mt-0.5 shrink-0 text-[#087f42]"
                />
              )}
              <span>{message}</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
