import { NavBarClient, type NavItem } from './nav-bar-client';
import { getNavigation, getSiteSettings } from '@/lib/get-site';
import { getServerLang } from '@/lib/server-lang';

export async function NavBar() {
  const [settings, navigation, lang] = await Promise.all([
    getSiteSettings(),
    getNavigation(),
    getServerLang(),
  ]);
  const items: NavItem[] = navigation.map((item) => {
    const mapItem = (menu: typeof item): NavItem => {
      const isGroup = menu.isGroup ?? menu.children.length > 0;
      return {
        id: menu.id,
        href: isGroup ? undefined : menu.href || (menu.page?.slug ? `/pages/${menu.page.slug}` : undefined),
        label: lang === 'bn' ? menu.labelBn || menu.labelEn : menu.labelEn,
        desc: lang === 'bn' ? menu.descriptionBn || undefined : menu.descriptionEn || undefined,
        isGroup,
        children: menu.children.map(mapItem),
      };
    };
    return mapItem(item);
  });

  return (
    <NavBarClient
      items={items}
      logo="/images/brand/logo.png"
      siteName={lang === 'bn' ? settings.nameBn || 'ভলান্টিয়ার বাংলাদেশ ট্রাস্ট' : settings.name || 'Volunteer Bangladesh Trust'}
      donateLabel={lang === 'bn' ? 'দান করুন' : 'Donate'}
      profileLabel={lang === 'bn' ? 'প্রোফাইল' : 'Profile'}
      menuLabel={lang === 'bn' ? 'মেনু' : 'Menu'}
    />
  );
}
