import { PageHero } from '@/components/page-hero';
import { getServerLang } from '@/lib/server-lang';

export default async function TermsPage() {
  const lang = await getServerLang();
  const bn = lang === 'bn';

  return (
    <>
      <PageHero
        title={bn ? 'শর্তাবলি ও নীতিমালা' : 'Terms & Conditions'}
        subtitle={
          bn
            ? 'অনুদান, ইভেন্ট নিবন্ধন, ম্যানুয়াল পেমেন্ট যাচাইকরণ এবং স্বেচ্ছাসেবা সংক্রান্ত নিয়মাবলী'
            : 'Guidelines governing donations, manual payment verification, event registrations, and volunteering'
        }
      />
      <section className="section-pad">
        <article className="container-site max-w-3xl space-y-6 text-sm leading-relaxed text-[var(--color-ink-soft)]">
          <div>
            <h2 className="text-lg font-bold text-[var(--color-ink)]">
              {bn ? '১. অনুদান ও স্বচ্ছতা' : '1. Voluntary Donations & Fund Allocation'}
            </h2>
            <p className="mt-2">
              {bn
                ? 'এই ওয়েবসাইটে প্রদত্ত সকল অনুদান সম্পূর্ণ স্বেচ্ছায় প্রদত্ত। অনুদান নিশ্চিত হওয়ার পর নির্ধারিত তহবিল বা জরুরি ত্রাণ ও কল্যাণ কার্যক্রমে ব্যয় করা হয়।'
                : 'All donations contributed through this platform are voluntary charitable gifts. Once verified and authorized, funds are allocated to the selected campaign, relief fund, or general trust welfare programmes.'}
            </p>
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--color-ink)]">
              {bn ? '২. ম্যানুয়াল পেমেন্ট যাচাইকরণ (bKash / Nagad / ব্যাংক)' : '2. Manual Payment Verification SLA'}
            </h2>
            <p className="mt-2">
              {bn
                ? 'সরাসরি মোবাইল ব্যাংকিং বা ব্যাংক ট্রান্সফার (NPSB/BEFTN/RTGS) ব্যবহারের পর প্রদত্ত TrxID ও রসিদ আমাদের টিম ২৪–৪৮ ঘণ্টার মধ্যে ব্যাংক স্টেটমেন্টের সাথে মিলিয়ে অনুমোদন করে। ভুল বা অসম্পূর্ণ তথ্য দিলে অনুমোদন বাতিল হতে পারে।'
                : 'Payments submitted via Mobile Banking (bKash, Nagad, Rocket, Upay) or Direct Bank Transfer (NPSB, RTGS, BEFTN) undergo manual reconciliation against our trust statements within 24–48 business hours. Duplicate or unverifiable transaction IDs will be declined.'}
            </p>
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--color-ink)]">
              {bn ? '৩. ইভেন্ট নিবন্ধন, অপেক্ষমান তালিকা ও বাতিলকরণ' : '3. Event Registrations, Waitlists & Cancellations'}
            </h2>
            <p className="mt-2">
              {bn
                ? 'কোনো ইভেন্টের আসন পূর্ণ হলে সক্রিয় ইভেন্টে অংশগ্রহণকারীদের অগ্রাধিকারমূলক অপেক্ষমান তালিকায় (Waitlist) রাখা হয়। ইভেন্ট শুরুর অন্তত ৪৮ ঘণ্টা পূর্বে আমাদের ইমেইল বা হটলাইনে যোগাযোগ করে নিবন্ধন সংক্রান্ত সহায়তা নেওয়া যাবে।'
                : 'Event seat limits are enforced per ticket tier. Waitlisted registrants are contacted in order if seats become available and are not required to pay until a confirmed seat opens. Any cancellation or reschedule notice is published on the event page and Notices section.'}
            </p>
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--color-ink)]">
              {bn ? '৪. স্বেচ্ছাসেবক ও সদস্য আচরণবিধি' : '4. Volunteer & Member Code of Conduct'}
            </h2>
            <p className="mt-2">
              {bn
                ? 'ভলান্টিয়ার বাংলাদেশ ট্রাস্টের সকল ক্যাম্প ও কার্যক্রমে অংশগ্রহণকারীদের নিরাপত্তা নির্দেশনা, শৃঙ্খলা এবং মানবিক মর্যাদা বজায় রেখে অংশগ্রহণ করতে হবে।'
                : 'Participants, members, and field volunteers must follow organizer safety guidance, respect beneficiary privacy, and uphold transparent, non-political humanitarian conduct during all VBT events.'}
            </p>
          </div>
        </article>
      </section>
    </>
  );
}
