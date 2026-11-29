import { NavBarClient, type NavItem } from './nav-bar-client';
import { getSiteSettings } from '@/lib/get-site';
import { getServerLang } from '@/lib/server-lang';

export async function NavBar() {
  const settings = await getSiteSettings();
  const lang = await getServerLang();
  const t = (_key: string, en: string, bn: string) => (lang === 'bn' ? bn : en);

  const items: NavItem[] = [
    { href: '/', label: t('home', 'Home', 'হোম') },
    { href: '/about', label: t('about', 'About Us', 'আমাদের সম্পর্কে') },
    {
      label: t('ourWork', 'Our Work', 'আমাদের কার্যক্রম'),
      children: [
        {
          href: '/activities',
          label: t('eventsProgram', 'Event & Program', 'ইভেন্ট ও প্রোগ্রাম'),
          desc: t('eventsProgramDesc', 'All charitable events & ongoing programmes', 'সকল ইভেন্ট ও চলমান প্রোগ্রাম'),
        },
        {
          href: '/l',
          label: t('campaigns', 'Campaigns', 'ক্যাম্পেইনসমূহ'),
          desc: t('campaignsDesc', 'Special drives & active landing pages', 'বিশেষ ক্যাম্পেইন ও ড্রাইভসমূহ'),
        },
        {
          href: '/gallery',
          label: t('gallery', 'Gallery', 'গ্যালারি'),
          desc: t('galleryDesc', 'Field photos & programme highlights', 'মাঠ পর্যায়ের ছবি ও গ্যালারি'),
        },
      ],
    },
    {
      label: t('joinUs', 'Join Us', 'যুক্ত হোন'),
      children: [
        {
          href: '/membership',
          label: t('membership', 'Membership', 'সদস্যপদ'),
          desc: t('membershipDesc', 'Become a General, Donor, Lifetime Member or Volunteer', 'দাতা, আজীবন বা সাধারণ সদস্য হোন'),
        },
        {
          href: '/get-involved',
          label: t('connectWithUs', 'Connect With Us', 'আমাদের সাথে যুক্ত হোন'),
          desc: t('connectDesc', 'Volunteer chapters & career opportunities', 'স্বেচ্ছাসেবক ও ক্যারিয়ার আবেদন'),
        },
      ],
    },
    { href: '/blog', label: t('blog', 'Blogs', 'ব্লগ') },
    { href: '/notice', label: t('notices', 'Notice', 'নোটিশ') },
    { href: '/contact', label: t('contact', 'Contact', 'যোগাযোগ') },
  ];

  return (
    <NavBarClient
      items={items}
      logo="/images/brand/logo.png"
      siteName={lang === 'bn' ? settings.nameBn || 'ভলান্টিয়ার বাংলাদেশ ট্রাস্ট' : settings.name || 'Volunteer Bangladesh Trust'}
      donateLabel={lang === 'bn' ? 'দান করুন' : 'Donate'}
      profileLabel={lang === 'bn' ? 'প্রোফাইল' : 'Profile'}
      menuLabel={t('menu', 'Menu', 'মেনু')}
    />
  );
}
