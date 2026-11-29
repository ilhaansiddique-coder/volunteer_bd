import { PageHero } from '@/components/page-hero';
import { getServerLang } from '@/lib/server-lang';

export default async function PrivacyPage() {
  const lang = await getServerLang();
  const bn = lang === 'bn';

  return (
    <>
      <PageHero
        title={bn ? 'গোপনীয়তা নীতি' : 'Privacy Policy'}
        subtitle={
          bn
            ? 'ভলান্টিয়ার বাংলাদেশ ট্রাস্ট কীভাবে আপনার ব্যক্তিগত ও পেমেন্ট তথ্য সুরক্ষিত রাখে'
            : 'How Volunteer Bangladesh Trust collects, verifies, and safeguards your personal data'
        }
      />
      <section className="section-pad">
        <article className="container-site max-w-3xl space-y-6 text-sm leading-relaxed text-[var(--color-ink-soft)]">
          <div>
            <h2 className="text-lg font-bold text-[var(--color-ink)]">
              {bn ? '১. আমরা যে তথ্য সংগ্রহ করি' : '1. Information We Collect'}
            </h2>
            <p className="mt-2">
              {bn
                ? 'আপনি যখন অনুদান দেন, কোনো ইভেন্টে নিবন্ধন করেন, সদস্যপদের জন্য আবেদন করেন অথবা যোগাযোগ ফরম পূরণ করেন — তখন আমরা আপনার নাম, মোবাইল নম্বর, ইমেইল, প্রয়োজনে ঠিকানা, রক্তের গ্রুপ, জরুরি যোগাযোগ ও পেমেন্ট প্রমাণ (TrxID/ব্যাংক রেফারেন্স ও রসিদ) সংগ্রহ করি।'
                : 'When you make a donation, register for an event, apply for membership, or submit an enquiry, we collect your name, phone number, email address, optional emergency/blood-group details for field safety, and payment verification details (Transaction ID / bank reference and uploaded slip).'}
            </p>
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--color-ink)]">
              {bn ? '২. পেমেন্ট প্রমাণ ও যাচাইকরণ সুরক্ষা' : '2. Payment Verification & Receipt Security'}
            </h2>
            <p className="mt-2">
              {bn
                ? 'আপনার আপলোড করা মোবাইল ব্যাংকিং বা ব্যাংক ট্রান্সফারের স্ক্রিনশট কেবল অনুমোদিত অ্যাডমিন দল পেমেন্ট যাচাই ও রসিদ অনুমোদনের কাজে ব্যবহার করে। প্রতারণা প্রতিরোধে প্রতিটি ট্রানজেকশন আইডি অডিট লগে সংরক্ষিত থাকে।'
                : 'Uploaded mobile banking or bank transfer receipts are reviewed solely by authorized VBT finance administrators to confirm receipt of funds and prevent duplicate transaction claims. Every authorization decision is recorded in an immutable audit log.'}
            </p>
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--color-ink)]">
              {bn ? '৩. তথ্য সংরক্ষণ ও শেয়ার না করার নীতি' : '3. Data Sharing & Retention'}
            </h2>
            <p className="mt-2">
              {bn
                ? 'ভলান্টিয়ার বাংলাদেশ ট্রাস্ট কখনোই দাতা, স্বেচ্ছাসেবক বা অংশগ্রহণকারীদের ব্যক্তিগত তথ্য তৃতীয় পক্ষের কাছে বিক্রি বা বাণিজ্যিকভাবে শেয়ার করে না। কেবল আইনি বাধ্যবাধকতা বা সরকারি অডিটের ক্ষেত্রে তথ্য প্রদান করা হতে পারে।'
                : 'We never sell, rent, or trade donor, member, or event attendee data. Information is shared only when strictly required for statutory audit compliance or legal obligations under Bangladeshi law.'}
            </p>
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--color-ink)]">
              {bn ? '৪. নিউজলেটার ও তথ্য সংশোধনের অধিকার' : '4. Your Rights & Communication Preferences'}
            </h2>
            <p className="mt-2">
              {bn
                ? 'আপনি যেকোনো সময় info@volunteerbdtrust.org-এ ইমেইল করে আপনার তথ্য আপডেট বা নিউজলেটার থেকে নাম প্রত্যাহার করতে পারবেন।'
                : 'You can unsubscribe from newsletters or request correction/deletion of non-statutory personal records at any time by writing to info@volunteerbdtrust.org.'}
            </p>
          </div>
        </article>
      </section>
    </>
  );
}
