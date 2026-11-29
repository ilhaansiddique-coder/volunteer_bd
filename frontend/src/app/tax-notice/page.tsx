import Link from 'next/link';
import { PageHero } from '@/components/page-hero';
import { getServerLang } from '@/lib/server-lang';

export default async function TaxNoticePage() {
  const lang = await getServerLang();
  const bn = lang === 'bn';

  return (
    <>
      <PageHero
        title={bn ? 'কর নোটিশ ও দান রসিদ' : 'Tax Notice & Donation Receipts'}
        subtitle={
          bn
            ? 'বাংলাদেশ আয়কর আইন অনুযায়ী কর রেয়াত ও অনুদান স্বীকৃতিপত্র সংক্রান্ত তথ্য'
            : 'Income tax exemption eligibility and official acknowledgement certificate guidance'
        }
      />
      <section className="section-pad">
        <article className="container-site max-w-3xl space-y-5 text-sm leading-relaxed text-[var(--color-ink-soft)]">
          <p>
            {bn
              ? 'নিবন্ধিত অলাভজনক দাতব্য প্রতিষ্ঠান ভলান্টিয়ার বাংলাদেশ ট্রাস্টে প্রদত্ত অনুদান প্রযোজ্য ক্ষেত্রে বাংলাদেশের প্রচলিত আয়কর আইন (Sixth Schedule / অনুদান সংক্রান্ত ধারা) অনুযায়ী কর রেয়াতের জন্য বিবেচিত হতে পারে।'
              : 'Donations made to Volunteer Bangladesh Trust (a registered non-profit charitable trust) may qualify for income tax rebate under applicable provisions of Bangladesh Income Tax law where eligible.'}
          </p>
          <div className="rounded-2xl border border-black/10 bg-[var(--color-mist)]/60 p-5">
            <h2 className="text-base font-bold text-[var(--color-ink)]">
              {bn ? 'কিভাবে অফিসিয়াল অনুদান সনদ সংগ্রহ করবেন?' : 'How to Obtain an Official Tax Acknowledgement Receipt'}
            </h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5">
              <li>
                {bn
                  ? 'দান করার সময় আপনার সঠিক নাম, ফোন/ইমেইল এবং TrxID / ব্যাংক রেফারেন্স প্রদান করুন।'
                  : 'Include your full legal name, phone/email, and Mobile Banking TrxID or Bank Reference when submitting a donation.'}
              </li>
              <li>
                {bn
                  ? 'আমাদের অর্থ টিম আপনার পেমেন্ট যাচাই ও অনুমোদন (Authorized) সম্পন্ন করার পর রেফারেন্স নম্বর (VBT-XXXXXXXX) সংরক্ষণ করুন।'
                  : 'Keep your VBT tracking reference (e.g. VBT-XXXXXXXX) after our finance team verifies and authorizes the payment.'}
              </li>
              <li>
                {bn
                  ? 'কর রিটার্নের সময় সত্যায়িত দান সনদের জন্য info@volunteerbdtrust.org-এ আপনার রেফারেন্স নম্বর পাঠান।'
                  : 'Email your reference number and fiscal year period to info@volunteerbdtrust.org to receive a signed acknowledgement certificate.'}
              </li>
            </ol>
          </div>
          <p>
            <Link href="/contact" className="font-bold text-[var(--color-primary-dark)] underline">
              {bn ? 'রসিদ বা কর সনদের জন্য যোগাযোগ করুন →' : 'Contact our office for tax receipt support →'}
            </Link>
          </p>
        </article>
      </section>
    </>
  );
}
