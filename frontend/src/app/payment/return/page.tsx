import Link from "next/link";
import { PageHero } from "@/components/page-hero";
import { getServerLang } from "@/lib/server-lang";

type ReturnSearchParams = {
  status?: string | string[];
  payment_status?: string | string[];
  result?: string | string[];
};

function getGatewayStatus(params: ReturnSearchParams) {
  const value = params.status ?? params.payment_status ?? params.result;
  return (Array.isArray(value) ? value[0] : value)?.trim().toLowerCase() ?? "";
}

export default async function PaymentReturnPage({
  searchParams,
}: {
  searchParams: Promise<ReturnSearchParams>;
}) {
  const [lang, params] = await Promise.all([getServerLang(), searchParams]);
  const bn = lang === "bn";
  const status = getGatewayStatus(params);
  const cancelled = [
    "cancel",
    "cancelled",
    "canceled",
    "failed",
    "failure",
  ].includes(status);
  let resultTitle: string;
  let resultMessage: string;
  let donationAction: string;
  if (cancelled) {
    resultTitle = bn ? "পেমেন্ট সম্পন্ন হয়নি" : "Payment was not completed";
    resultMessage = bn
      ? "আপনি পেমেন্ট বাতিল করেছেন অথবা পেমেন্ট সম্পন্ন হয়নি। কোনো অর্থ কাটা হয়ে থাকলে আবার চেষ্টা করার আগে আপনার পেমেন্ট সেবাদাতার সাথে যাচাই করুন।"
      : "You cancelled the payment or it did not complete. If money was deducted, check with your payment provider before trying again.";
    donationAction = bn ? "আবার চেষ্টা করুন" : "Try again";
  } else {
    resultTitle = bn
      ? "পেমেন্টের ফলাফল যাচাই করা হচ্ছে"
      : "Payment status needs verification";
    resultMessage = bn
      ? "এই পৃষ্ঠায় ফিরে আসা পেমেন্ট নিশ্চিত করে না। আপনার লেনদেন Volunteer Bangladesh Trust-এর যাচাই সম্পন্ন না হওয়া পর্যন্ত অনুদানের অবস্থা নিশ্চিত হবে না।"
      : "Returning to this page does not confirm a payment. Your donation is not confirmed until the transaction has been verified by Volunteer Bangladesh Trust.";
    donationAction = bn ? "অনুদান পৃষ্ঠায় যান" : "Go to donations";
  }

  return (
    <>
      <PageHero
        title={bn ? "পেমেন্টে ফিরে এসেছেন" : "Payment return"}
        subtitle={
          bn
            ? "আপনাকে Volunteer Bangladesh Trust-এ ফিরিয়ে আনা হয়েছে।"
            : "You have been redirected back to Volunteer Bangladesh Trust."
        }
      />
      <section className="section-pad">
        <div className="container-site max-w-2xl">
          <div className="rounded-2xl border border-black/5 bg-white p-6 shadow-[var(--shadow-card)] sm:p-8">
            <h2 className="text-xl font-bold text-[var(--color-ink)]">
              {resultTitle}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--color-ink-soft)]">
              {resultMessage}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[var(--color-ink-soft)]">
              {bn
                ? "লেনদেনের রসিদ বা রেফারেন্স সংরক্ষণ করুন। সহায়তার জন্য আমাদের সাথে যোগাযোগ করুন।"
                : "Keep your transaction receipt or reference. Contact us if you need help."}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/donate"
                className="inline-flex min-h-11 items-center justify-center rounded-full bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[var(--color-primary-dark)]"
              >
                {donationAction}
              </Link>
              <Link
                href="/"
                className="inline-flex min-h-11 items-center justify-center rounded-full border border-black/10 px-5 py-2.5 text-sm font-bold text-[var(--color-ink)] transition hover:bg-[var(--color-mist)]"
              >
                {bn ? "হোম পৃষ্ঠায় ফিরুন" : "Return home"}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
