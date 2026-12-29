import { PrismaClient, Prisma, ProductType } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import partnerApplicationLayout from './partner-application-layout.json';
import visionMissionObjectivesLayout from './vision-mission-objectives-layout.json';
import geoSeedData from './geo-seed.json';

const prisma = new PrismaClient();

type SeedNavigationItem = {
  labelEn: string;
  labelBn: string;
  slug: string;
  href?: string;
  descriptionEn?: string;
  descriptionBn?: string;
  bodyEn?: string;
  bodyBn?: string;
  children?: SeedNavigationItem[];
};

async function upsertSetting(key: string, value: Prisma.InputJsonValue) {
  await prisma.siteSetting.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });
}

async function seedGeo() {
  console.log('==> Geo seed running...');
  for (const div of geoSeedData.divisions) {
    const division = await prisma.geoDivision.upsert({
      where: { nameEn: div.nameEn },
      update: { nameBn: div.nameBn, sortOrder: div.sortOrder },
      create: { nameEn: div.nameEn, nameBn: div.nameBn, sortOrder: div.sortOrder },
    });
    for (const dist of div.districts) {
      const district = await prisma.geoDistrict.upsert({
        where: { divisionId_nameEn: { divisionId: division.id, nameEn: dist.nameEn } },
        update: { nameBn: dist.nameBn, sortOrder: dist.sortOrder },
        create: {
          divisionId: division.id,
          nameEn: dist.nameEn,
          nameBn: dist.nameBn,
          sortOrder: dist.sortOrder,
        },
      });
      for (const station of dist.stations) {
        await prisma.geoPoliceStation.upsert({
          where: { districtId_nameEn: { districtId: district.id, nameEn: station.nameEn } },
          update: { nameBn: station.nameBn, sortOrder: station.sortOrder },
          create: {
            districtId: district.id,
            nameEn: station.nameEn,
            nameBn: station.nameBn,
            sortOrder: station.sortOrder,
          },
        });
      }
    }
  }
  console.log('==> Geo seed complete');
}

async function main() {
  console.log('==> VBT seed running...');

  // ---------------------------------------------------------------------------
  // Admin & Super Admin
  // ---------------------------------------------------------------------------
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@vbt.world').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || '12345678';
  const passwordHash = await bcrypt.hash(adminPassword, 10);
  await prisma.admin.upsert({
    where: { email: adminEmail },
    update: { passwordHash, name: 'VBT Admin', role: 'ADMIN' },
    create: { email: adminEmail, passwordHash, name: 'VBT Admin', role: 'ADMIN' },
  });
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { passwordHash, role: 'ADMIN' },
    create: {
      email: adminEmail,
      name: 'VBT Admin',
      phone: '01970534363',
      role: 'ADMIN',
      passwordHash,
    },
  });
  console.log(`    - admin: ${adminEmail}`);

  const superAdminEmail = (process.env.SUPER_ADMIN_EMAIL || 'superadmin@vbt.world').toLowerCase();
  const superAdminPassword = process.env.SUPER_ADMIN_PASSWORD || '12345678';
  const superPasswordHash = await bcrypt.hash(superAdminPassword, 10);
  await prisma.admin.upsert({
    where: { email: superAdminEmail },
    update: { passwordHash: superPasswordHash, name: 'VBT Super Admin', role: 'SUPER_ADMIN' },
    create: {
      email: superAdminEmail,
      passwordHash: superPasswordHash,
      name: 'VBT Super Admin',
      role: 'SUPER_ADMIN',
    },
  });
  await prisma.user.upsert({
    where: { email: superAdminEmail },
    update: { passwordHash: superPasswordHash, role: 'SUPER_ADMIN' },
    create: {
      email: superAdminEmail,
      name: 'VBT Super Admin',
      phone: '01970534364',
      role: 'SUPER_ADMIN',
      passwordHash: superPasswordHash,
    },
  });
  console.log(`    - superadmin: ${superAdminEmail}`);

  // ---------------------------------------------------------------------------
  // Site settings (site --wide configuration)
  // ---------------------------------------------------------------------------
  await upsertSetting('site', {
    name: 'Volunteer Bangladesh Trust',
    nameBn: 'ভলান্টিয়ার বাংলাদেশ ট্রাস্ট',
    sloganEn: 'For Humanity ',
    sloganBn: 'মানবতার জন্য',
    description:
      'A registered non-political, non-profit Bangladeshi charitable trust devoted to youth volunteering, education, disaster relief, and sustainable community welfare.',
    descriptionBn:
      'শিক্ষা, স্বেচ্ছাসেবা, দুর্যোগ ত্রাণ এবং সর্বাঙ্গীণ মানবকল্যাণে নিবেদিত একটি নিবন্ধিত, অরাজনৈতিক, অলাভজনক সেবামূলক প্রতিষ্ঠান।',
    founded: 2017,
    registration: '',
    chairman: 'Board of Trustees, VBT',
    email: 'info@volunteerbdtrust.org',
    phone: '01970534363',
    addressLine1: 'HM Plaza (11th Floor), Rajlaxmi, Uttara',
    addressLine2: 'Dhaka, Bangladesh',
    socials: {
      facebook: 'https://www.facebook.com/volunteerbdtrust',
      youtube: 'https://www.youtube.com/@VolunteerBangladeshTrust',
      linkedin: 'https://www.linkedin.com/company/volunteer-bangladesh-trust',
      twitter: '',
    },
    footer: {
      about:
        'Volunteer Bangladesh Trust is a government-registered Bangladeshi charitable trust serving communities nationwide through youth volunteering, skill development, healthcare camps, and emergency relief.',
    },
  });

  await upsertSetting('zakatNisab', {
    gold: 105000,
    silver: 75000,
    currency: 'BDT',
    updatedLabel: 'Updated quarterly',
  });

  await upsertSetting('contact', {
    officeHours: 'Sat – Thu, 9:00 AM – 5:00 PM',
    hotline: '01970534363',
    bankInfo: {
      bank: 'Prime Bank PLC',
      accountName: 'Volunteer Bangladesh Trust (Welfare Account)',
      accountNumber: '1202 1500 0088',
      routing: '170260413',
    },
    paymentNote:
      'After contributing via Mobile Banking (bKash, Nagad, Rocket, Upay) or Real-Time Bank Transfer (NPSB / BEFTN / RTGS), submit your Transaction ID and receipt slip for verification.',
  });

  await upsertSetting('connect', {
    titleEn: 'Connect With Us',
    titleBn: 'আমাদের সাথে যুক্ত হোন',
    subtitleEn:
      'Every bit of support — time, money or skill — keeps the community moving forward with care.',
    subtitleBn:
      'আপনার সাহায্য — সময়, অর্থ কিংবা দক্ষতা — মানবতার সেবাকে এগিয়ে নিয়ে যায়।',
    items: [
      {
        icon: 'heart-handshake',
        titleEn: 'Monthly Donor',
        titleBn: 'নিয়মিত দাতা',
        link: '/donate',
        buttonEn: 'Join',
        buttonBn: 'যোগ দিন',
      },
      {
        icon: 'award',
        titleEn: 'Lifetime & Donor Member',
        titleBn: 'আজীবন ও দাতা সদস্য',
        link: '/membership',
        buttonEn: 'Join',
        buttonBn: 'যোগ দিন',
      },
      {
        icon: 'users',
        titleEn: 'Volunteer',
        titleBn: 'স্বেচ্ছাসেবক',
        link: '/get-involved?active=volunteer',
        buttonEn: 'Apply',
        buttonBn: 'আবেদন',
      },
      {
        icon: 'briefcase',
        titleEn: 'Career',
        titleBn: 'ক্যারিয়ার',
        link: '/get-involved?active=career',
        buttonEn: 'Apply',
        buttonBn: 'আবেদন',
      },
    ],
  });

  await upsertSetting('newsletter', {
    titleEn: 'Stay in the loop with our latest updates',
    titleBn: 'সাম্প্রতিক আপডেট পেতে আমাদের সাথে থাকুন',
    placeholderEn: 'Enter your email address',
    placeholderBn: 'আপনার ইমেইল লিখুন',
    buttonEn: 'Subscribe',
    buttonBn: 'সাবস্ক্রাইব',
  });

  await upsertSetting('memberCategories', [
    {
      key: 'general',
      labelEn: 'General Member',
      labelBn: 'সাধারণ সদস্য',
      fee: 1000,
      descEn: 'Annual membership',
      descBn: 'বাৎসরিক সদস্যপদ',
    },
    {
      key: 'donor',
      labelEn: 'Donor Member',
      labelBn: 'দাতা সদস্য',
      fee: 500000,
      descEn: 'Annual donor membership',
      descBn: 'বাৎসরিক দাতা সদস্যপদ',
    },
    {
      key: 'lifetime',
      labelEn: 'Lifetime Member',
      labelBn: 'আজীবন সদস্য',
      fee: 500000,
      descEn: 'One-time lifetime membership',
      descBn: 'এককালীন আজীবন সদস্যপদ',
    },
    {
      key: 'volunteer',
      labelEn: 'Volunteer',
      labelBn: 'স্বেচ্ছাসেবক',
      fee: 0,
      descEn: 'Annual volunteer form',
      descBn: 'বাৎসরিক স্বেচ্ছাসেবক ফরম',
    },
  ]);

  // Demo portal user (used for sign-in testing; member photo uploads / password
  // reset rely on SMTP, so a reset token is returned in dev when unconfigured).
  await prisma.user.upsert({
    where: { email: 'demo@vbt.world' },
    update: {},
    create: {
      email: 'demo@vbt.world',
      name: 'Demo Volunteer',
      phone: '+880 1X00-000000',
      role: 'USER',
      passwordHash: await bcrypt.hash('demo1234', 10),
    },
  });

  const saintMartinSections: Prisma.InputJsonValue = [
    {
      type: 'text',
      headingEn: 'Details',
      headingBn: 'বিস্তারিত',
      bodyEn:
        'Dates: 9, 10 & 11 October 2026.\nDays: Friday, Saturday & Sunday.\nPlaces: Saint Martin | Teknaf | Cox’s Bazar.',
      bodyBn:
        'তারিখ: ০৯, ১০ ও ১১ অক্টোবর ২০২৬\nরোজ: শুক্রবার, শনিবার ও রবিবার\nস্থান: সেন্টমার্টিন | টেকনাফ | কক্সবাজার',
    },
    {
      type: 'text',
      headingEn: 'What this 3-day trip includes',
      headingBn: 'এই ৩ দিনের ট্রিপে থাকছে',
      bodyEn:
        'Social work, cleanliness activities, environmental awareness, free medical service, free blood grouping, island sightseeing, getting to know new people, food cooked by our own cook, and free time to explore on your own.',
      bodyBn:
        '• সামাজিক কাজ\n• পরিচ্ছন্নতা কার্যক্রম\n• পরিবেশ সচেতনতা\n• বিনামূল্যে মেডিকেল সেবা\n• ফ্রি ব্লাড গ্রুপিং\n• দ্বীপ ভ্রমণ\n• নতুন মানুষের সঙ্গে পরিচিত হওয়া\n• নিজস্ব বাবুর্চির রান্না\n• অবসর সময়ে নিজের মতো করে ঘোরাফেরা',
    },
    {
      type: 'text',
      headingEn: 'Our programmes',
      headingBn: 'আমাদের কার্যক্রম',
      bodyEn:
        'Cleanliness, free blood grouping & medical camp campaign at Saint Martin Island: 9 October, 7:00 PM.\nOpen meeting on cleanliness at Saint Martin Island: 9 October, 10:00 PM.\nCleanliness drive at Saint Martin Island: 10 & 11 October, 5:00–8:00 AM.\nFree blood grouping & medical camp at Saint Martin Island: 10 October, 11:00 AM & 5:00 PM.\nFree blood grouping & medical camp at Shahpari Island: 11 October, 11:00 AM–2:00 PM.\nEnvironmental awareness rally at Cox’s Bazar: 11 October, 7:00 PM.',
      bodyBn:
        '• সেন্টমার্টিন দ্বীপে পরিচ্ছন্নতা, ফ্রি ব্লাড গ্রুপ ও মেডিকেল ক্যাম্প প্রচারণা: ০৯ অক্টোবর, সন্ধ্যা ৭ টায়।\n• সেন্টমার্টিন দ্বীপে পরিচ্ছন্নতা বিষয়ক খোলা বৈঠক: ০৯ অক্টোবর, রাত ১০ টায়।\n• সেন্টমার্টিন দ্বীপে পরিচ্ছন্নতা কার্যক্রম: ১০ ও ১১ অক্টোবর, ভোর ৫টা–সকাল ৮টা।\n• সেন্টমার্টিন দ্বীপে ফ্রি ব্লাড গ্রুপ ও মেডিকেল ক্যাম্প: ১০ অক্টোবর, সকাল ১১টা ও বিকেল ৫টা।\n• শাহপরীর দ্বীপে ফ্রি ব্লাড গ্রুপ ও মেডিকেল ক্যাম্প: ১১ অক্টোবর, সকাল ১১টা–দুপুর ২টা।\n• কক্সবাজারে পরিবেশ সচেতনতা শোভাযাত্রা: ১১ অক্টোবর, সন্ধ্যা ৭টা।',
    },
    {
      type: 'text',
      headingEn: 'Travel itinerary',
      headingBn: 'ভ্রমণ সময়সূচি',
      bodyEn:
        'Departure Dhaka → Teknaf: 8 October, Thursday | 8:00 PM, Fakirapool (AC bus).\nTeknaf → Saint Martin: 9 October, Friday | 3:00 PM (trawler after lunch).\nArrive Saint Martin & campaign: 9 October, Friday | rest after dinner.\nSaint Martin → Shahpari Island: 11 October, Sunday | 10:00 AM.\nShahpari Island → Cox’s Bazar: 11 October, Sunday | 3:00 PM (after lunch).\nCox’s Bazar → Dhaka: 11 October, Sunday | 9:00 PM.',
      bodyBn:
        '• ঢাকা থেকে টেকনাফ যাত্রা: ০৮ অক্টোবর, বৃহস্পতিবার | রাত ৮টা, ফকিরাপুল (এসি বাস)\n• টেকনাফ থেকে সেন্টমার্টিন যাত্রা: ০৯ অক্টোবর, শুক্রবার | বিকাল ৩টা (দুপুরের খাবার শেষে ট্রলার)\n• সেন্টমার্টিন পৌঁছানো ও প্রচারণা: ০৯ অক্টোবর, শুক্রবার | রাতের খাবার শেষে বিশ্রাম\n• সেন্টমার্টিন থেকে শাহপরীর দ্বীপ যাত্রা: ১১ অক্টোবর, রবিবার | সকাল ১০টা\n• শাহপরীর দ্বীপ থেকে কক্সবাজার যাত্রা: ১১ অক্টোবর, রবিবার | দুপুর ৩টা (লাঞ্চ শেষে)\n• কক্সবাজার থেকে ঢাকা যাত্রা: ১১ অক্টোবর, রবিবার | রাত ৯টা',
    },
    {
      type: 'text',
      headingEn: 'Important note',
      headingBn: 'বিশেষ দ্রষ্টব্য',
      bodyEn:
        'Those who wish to stay in Cox’s Bazar on the way back may do so at their own responsibility and cost. However, bus tickets will not be refunded.',
      bodyBn:
        'ফিরে আসার সময় যারা কক্সবাজারে থাকতে চান, তারা নিজ দায়িত্বে ও নিজ খরচে থাকতে পারবেন। তবে বাসের টিকিট রিফান্ড হবে না।',
    },
    {
      type: 'text',
      headingEn: 'Why go with us?',
      headingBn: 'কেন আমাদের সঙ্গে যাবেন?',
      bodyEn:
        'This time there is comparatively less tourist pressure in Saint Martin, so:\n• Social and cleanliness work becomes easier.\n• Island sightseeing becomes more enjoyable.\n• With less crowd, the cost is comparatively lower.\n• Free time to roam around on your own.\n• A safe and comfortable environment.\n• The chance to combine travel and multiple social works.\nMany who have travelled with us before have said — “This was one of the best trips of our lives.”\nUsually around 50% of our team are new and 50% are returning members, with a balanced participation of men and women.\nApart from work time, there will be free time to roam the island on your own.',
      bodyBn:
        'এই সময়ে সেন্টমার্টিনে পর্যটকের চাপ তুলনামূলক কম থাকায়—\n• সামাজিক কাজ ও পরিচ্ছন্নতা কার্যক্রম সহজে করা যায়।\n• দ্বীপে ঘোরাফেরা আরও আনন্দদায়ক হয়।\n• ভিড় কম থাকায় খরচ তুলনামূলক কম।\n• অবসর সময়ে নিজের মতো করে ঘোরার সুযোগ।\n• নিরাপদ ও স্বাচ্ছন্দ্যময় পরিবেশ।\n• ভ্রমণ ও একাধিক সামাজিক কাজ একসঙ্গে করার সুযোগ।\nইতিপূর্বে যারা আমাদের সঙ্গে গিয়েছেন, তাদের অনেকেই বলেছেন— “এটি ছিল আমাদের জীবনের সেরা ট্রিপগুলোর একটি”।\nআমাদের টিমে সাধারণত প্রায় ৫০% নতুন এবং ৫০% পুরোনো সদস্য থাকেন। পাশাপাশি দলে নারী-পুরুষের অংশগ্রহণ থাকে একটি ভারসাম্যপূর্ণ পরিবেশে।\nকাজের সময় বাদে বাকি সময়ে নিজের মতো করে দ্বীপ ঘুরে দেখার সুযোগ থাকবে।',
    },
    {
      type: 'text',
      headingEn: 'Special instructions',
      headingBn: 'বিশেষ নির্দেশনা',
      bodyEn:
        '• Due to weather or adverse conditions the schedule may change.\n• The main purpose of the trip is participating in social work, so every participant must especially take part in the cleanliness drive.\n• Those who cannot take part due to dust allergy or any other reason will be charged an extra ৳500.\n• You must contribute to collecting at least 2 sacks of waste over the two days.\n• Special gifts await those with the greatest contribution to the cleanliness campaign.',
      bodyBn:
        '• কোনো কারণে আবহাওয়ার পরিবর্তন বা প্রতিকূল পরিস্থিতি সৃষ্টি হলে ভ্রমণের সময়সূচি পরিবর্তন হতে পারে।\n• সফরের অন্যতম প্রধান উদ্দেশ্য হলো সামাজিক কাজে অংশগ্রহণ করা। তাই প্রত্যেক অংশগ্রহণকারীর জন্য বিশেষ করে পরিচ্ছন্নতা অভিযানে অংশগ্রহণ করা আবশ্যক।\n• যারা ময়লার অ্যালার্জি বা অন্য কোনো কারণে পরিচ্ছন্নতা কার্যক্রমে অংশগ্রহণ করতে পারবেন না, তাদের জন্য অতিরিক্ত ৫০০ টাকা প্রযোজ্য হবে।\n• দুই দিনে কমপক্ষে ২ বস্তা বর্জ্য সংগ্রহে অবদান রাখার লক্ষ্য নিয়ে পরিচ্ছন্নতা কার্যক্রমে অংশগ্রহণ করতে হবে।\n• পরিচ্ছন্নতা অভিযানে যারা সর্বাধিক ও উল্লেখযোগ্য অবদান রাখবেন, তাদের জন্য থাকবে বিশেষ উপহার।',
    },
    {
      type: 'text',
      headingEn: 'Important rules',
      headingBn: 'গুরুত্বপূর্ণ নিয়মাবলী',
      bodyEn:
        '• Participants must have the mindset to take part in social and specially cleanliness work.\n• People associated with social organisations will be given priority.\n• Last date to confirm a seat: 24 September 2026 (limited seats).\n• 50% advance of the total cost must be paid by 24 September; the rest is due at the start of the trip.\n• You must be ready for trawler travel.\n• Respectful and sympathetic behaviour between men and women is mandatory.\n• Not suitable for children (below 5), the elderly, the sick or pregnant women.\n• Bring a cap, gamcha, light clothes, sunglasses and sunscreen for the heat.\n• The trip may be cancelled or changed if the weather turns bad.\n• Social bodies may bring their own banners and festoons, but designs must be approved first.',
      bodyBn:
        '• অংশগ্রহণকারীদের সামাজিক কাজ বিশেষ করে পরিচ্ছন্নতা কাজে অংশগ্রহণের মানসিকতা থাকতে হবে।\n• সামাজিক সংগঠনের সঙ্গে যুক্ত ব্যক্তিদের অগ্রাধিকার দেওয়া হবে।\n• আসন নিশ্চিত করার শেষ তারিখ: ২৪ সেপ্টেম্বর ২০২৬। (সীমিত আসন)\n• ২৪ সেপ্টেম্বরের মধ্যে মোট খরচের ৫০% অগ্রিম প্রদান করতে হবে। বাকি টাকা ভ্রমণ শুরুর সময় প্রদান করতে হবে।\n• ট্রলারে ভ্রমণের মানসিকতা থাকতে হবে।\n• নারী ও পুরুষদের মধ্যে সম্মানসূচক ও সহানুভূতিশীল আচরণ আবশ্যক।\n• শিশু (৫ বছরের নিচে), বৃদ্ধ, অসুস্থ বা গর্ভবতী নারীদের জন্য সফর উপযোগী নয়।\n• গরমের জন্য ক্যাপ, গামছা, হালকা কাপড়, সানগ্লাস ও সানস্ক্রিন সাথে নিতে হবে।\n• আবহাওয়া খারাপ হলে যাত্রা বাতিল বা পরিবর্তন করা হতে পারে। এ বিষয়ে পরবর্তী সময়ে সিদ্ধান্ত জানানো হবে।\n• সামাজিক প্রতিষ্ঠান ও সংগঠনগুলো নিজস্ব ব্যানার ও ফেস্টুন বহন করতে পারবে। তবে ডিজাইন আগে অনুমোদন করাতে হবে।',
    },
    {
      type: 'text',
      headingEn: 'Registration',
      headingBn: 'রেজিস্ট্রেশন',
      bodyEn:
        'Limited seats — so contact us quickly to confirm your seat.\nFor any need:\n• Shahadat – 01681635657\n• Sipon – 01745320041\n• Sohel – 01681845999',
      bodyBn:
        'সীমিত আসন। তাই আসন নিশ্চিত করতে দ্রুত যোগাযোগ করুন।\nযে কোনো প্রয়োজনে যোগাযোগ:\n• শাহাদাৎ – ০১৬৮১৬৩৫৬৫৭\n• সিপন – ০১৭৪৫৩২০০৪১\n• সোহেল – ০১৬৮১৮৪৫৯৯৯',
    },
    {
      type: 'text',
      headingEn: 'Trip cost',
      headingBn: 'ভ্রমণ খরচ',
      bodyEn:
        'Regular: BDT 6,250/person (AC Bus, Trawler & 4-person room)\nCouple Room: BDT 7,250/person (AC Bus, Trawler & 2-person room)\nChildren: Bus seat & meals charged separately.',
      bodyBn:
        '• রেগুলার: ৬,২৫০ টাকা/জন (এসি বাস, ট্রলার ও ৪ জনের রুম)\n• কাপল রুম: ৭,২৫০ টাকা/জন (এসি বাস, ট্রলার ও ২ জনের রুম)\n• শিশু: বাসের সিট ও খাবার আলাদাভাবে চার্জ করা হবে।',
    },
    {
      type: 'form',
      headingEn: 'Register for the trip',
      headingBn: 'ভ্রমণের জন্য নিবন্ধন করুন',
      bodyEn:
        'Fill in the form below. Limited seats — confirm your seat by 24 September 2026 with 50% advance payment.',
      bodyBn:
        'নিচের ফরমটি পূরণ করুন। সীমিত আসন — ২৪ সেপ্টেম্বর ২০২৬-এর মধ্যে মোট খরচের ৫০% অগ্রিম প্রদান সাপেক্ষে আসন নিশ্চিত হবে।',
      googleFormUrl:
        'https://docs.google.com/forms/d/e/1FAIpQLScYa6hk-0SXZxmnxTREHGl8N8t7g5U_uNsh9kBanzB_djGL4Q/viewform',
      googleFormResponseUrl:
        'https://docs.google.com/forms/d/e/1FAIpQLScYa6hk-0SXZxmnxTREHGl8N8t7g5U_uNsh9kBanzB_djGL4Q/formResponse',
      fbzx: '-4848356108472141880',
    },
    {
      type: 'text',
      headingEn: 'Volunteer Bangladesh Trust',
      headingBn: 'ভলান্টিয়ার বাংলাদেশ ট্রাস্ট',
      bodyEn:
        'May the trip be joyful, and the work for humanity.\n\nVolunteer Bangladesh Trust — for Humanity.',
      bodyBn: 'ভ্রমণ হোক আনন্দের, কাজ হোক মানবতার।\n\nভলান্টিয়ার বাংলাদেশ ট্রাস্ট\nমানবতার জন্য',
    },
  ];

  await prisma.landingPage.upsert({
    where: { slug: 'saint-martin-trip-2026' },
    update: {
      published: true,
      titleEn: 'Saint Martin Cleanliness Drive & Free Medical Camp 2026',
      titleBn: 'সেন্টমার্টিন পরিচ্ছন্নতা অভিযান ও ফ্রি মেডিকেল ক্যাম্প-২০২৬',
      subtitleEn:
        'Volunteer Bangladesh Trust presents Saint Martin Cleanliness Drive & Free Medical Camp 2026 — a 3-day trip (9, 10 & 11 October 2026) combining social service, environmental awareness, free blood grouping, free medical camp and island sightseeing at Saint Martin, Teknaf & Cox’s Bazar.',
      subtitleBn:
        'ভলান্টিয়ার বাংলাদেশ ট্রাস্টের আয়োজনে সেন্টমার্টিন পরিচ্ছন্নতা অভিযান ও ফ্রি মেডিকেল ক্যাম্প-২০২৬ — সেন্টমার্টিন, টেকনাফ ও কক্সবাজারে সামাজিক কাজ, পরিবেশ সচেতনতা, ফ্রি ব্লাড গ্রুপিং, ফ্রি মেডিকেল ক্যাম্প ও দ্বীপ ভ্রমণসহ ৩ দিনের (০৯, ১০ ও ১১ অক্টোবর ২০২৬) আনন্দময় সফর।',
      sections: saintMartinSections,
    },
    create: {
      slug: 'saint-martin-trip-2026',
      titleEn: 'Saint Martin Cleanliness Drive & Free Medical Camp 2026',
      titleBn: 'সেন্টমার্টিন পরিচ্ছন্নতা অভিযান ও ফ্রি মেডিকেল ক্যাম্প-২০২৬',
      subtitleEn:
        'Volunteer Bangladesh Trust presents Saint Martin Cleanliness Drive & Free Medical Camp 2026 — a 3-day trip (9, 10 & 11 October 2026) combining social service, environmental awareness, free blood grouping, free medical camp and island sightseeing at Saint Martin, Teknaf & Cox’s Bazar.',
      subtitleBn:
        'ভলান্টিয়ার বাংলাদেশ ট্রাস্টের আয়োজনে সেন্টমার্টিন পরিচ্ছন্নতা অভিযান ও ফ্রি মেডিকেল ক্যাম্প-২০২৬ — সেন্টমার্টিন, টেকনাফ ও কক্সবাজারে সামাজিক কাজ, পরিবেশ সচেতনতা, ফ্রি ব্লাড গ্রুপিং, ফ্রি মেডিকেল ক্যাম্প ও দ্বীপ ভ্রমণসহ ৩ দিনের (০৯, ১০ ও ১১ অক্টোবর ২০২৬) আনন্দময় সফর।',
      published: true,
      order: 0,
      sections: saintMartinSections,
    },
  });

  await prisma.landingPage.upsert({
    where: { slug: 'volunteer-bangladesh-trust-a-touch-of-warmth-2026-27' },
    update: {
      titleEn: 'Volunteer Bangladesh Trust | A Touch of Warmth 2026-27',
      titleBn: 'ভলান্টিয়ার বাংলাদেশ ট্রাস্ট | উষ্ণতার ছোঁয়া ২০২৬-২৭',
      subtitleEn: null,
      subtitleBn: null,
      coverPhoto: '/images/landing/a-touch-of-warmth-2026-27.jpg',
      sections: [[]],
      published: true,
      order: 0,
    },
    create: {
      slug: 'volunteer-bangladesh-trust-a-touch-of-warmth-2026-27',
      titleEn: 'Volunteer Bangladesh Trust | A Touch of Warmth 2026-27',
      titleBn: 'ভলান্টিয়ার বাংলাদেশ ট্রাস্ট | উষ্ণতার ছোঁয়া ২০২৬-২৭',
      coverPhoto: '/images/landing/a-touch-of-warmth-2026-27.jpg',
      sections: [[]],
      published: true,
      order: 0,
    },
  });

  // ---------------------------------------------------------------------------
  // Hero
  // ---------------------------------------------------------------------------
  await prisma.hero.upsert({
    where: { id: 'hero-default' },
    update: {
      titleEn: 'Volunteer Bangladesh Trust',
      titleBn: 'ভলান্টিয়ার বাংলাদেশ ট্রাস্ট',
      taglineEn: 'Together for',
      taglineBn: 'মানবতার সেবায়',
      highlightEn: 'Humanity & Bangladesh',
      highlightBn: 'আগামীর বাংলাদেশ গড়ায়',
      descriptionEn:
        'A registered Bangladeshi charitable trust empowering youth, funding education, running medical camps, and delivering emergency disaster relief across all 64 districts.',
      descriptionBn:
        'শিক্ষা, দক্ষতা উন্নয়ন, চিকিৎসা ক্যাম্প, জরুরি ত্রাণ ও স্বেচ্ছাসেবার মাধ্যমে বাংলাদেশের ৬৪ জেলায় মানবকল্যাণে নিবেদিত একটি নিবন্ধিত অলাভজনক ট্রাস্ট।',
    },
    create: {
      id: 'hero-default',
      titleEn: 'Volunteer Bangladesh Trust',
      titleBn: 'ভলান্টিয়ার বাংলাদেশ ট্রাস্ট',
      descriptionEn:
        'A registered Bangladeshi charitable trust empowering youth, funding education, running medical camps, and delivering emergency disaster relief across all 64 districts.',
      descriptionBn:
        'শিক্ষা, দক্ষতা উন্নয়ন, চিকিৎসা ক্যাম্প, জরুরি ত্রাণ ও স্বেচ্ছাসেবার মাধ্যমে বাংলাদেশের ৬৪ জেলায় মানবকল্যাণে নিবেদিত একটি নিবন্ধিত অলাভজনক ট্রাস্ট।',
      taglineEn: 'Together for',
      taglineBn: 'মানবতার সেবায়',
      highlightEn: 'Humanity & Bangladesh',
      highlightBn: 'আগামীর বাংলাদেশ গড়ায়',
      ctaPrimaryText: 'Know More',
      ctaPrimaryLink: '/about',
      ctaSecondaryText: 'All Projects',
      ctaSecondaryLink: '/activities',
      backgroundImage: '/images/home/hero-bg.svg',
    },
  });

  // About section
  const aboutSectionId = 'about-default';
  const aboutContentEn = "Volunteer Bangladesh began its journey on October 5, 2012, through the voluntary participation of a group of young individuals inspired by a strong commitment to social service, moral values, and patriotism.\n\nSince its inception, the organization has been actively conducting social awareness campaigns and humanitarian initiatives across different parts of Bangladesh. Within a short period, Volunteer Bangladesh earned the trust and appreciation of people and established itself as a recognized platform for social engagement.\n\nInspired by its initiatives, thousands of young people and working professionals across the country have become actively involved in social development activities. Today, a large community of people from Bangladesh and abroad are working together to achieve the vision and objectives of Volunteer Bangladesh, united by the shared aspiration of building a developed, compassionate, and prosperous Bangladesh.\n\nThe organization is now officially registered under the name “Volunteer Bangladesh Trust.” All future activities and initiatives of the organization will be conducted under the management and authority of Volunteer Bangladesh Trust.";
  const aboutContentBn = "সমাজসেবার অঙ্গীকারে উজ্জীবিত, বিবেকবান ও দেশপ্রেমে উদ্বুদ্ধ কয়েকজন তরুণের স্বতঃস্ফূর্ত অংশগ্রহণে ২০১২ সালের ৫ অক্টোবর যাত্রা শুরু করে “ভলান্টিয়ার বাংলাদেশ”।\n\nপ্রতিষ্ঠার পর থেকেই সংগঠনটি দেশের বিভিন্ন প্রান্তে নিয়মিত সামাজিক সচেতনতামূলক কর্মসূচি ও সেবামূলক কার্যক্রম পরিচালনা করে আসছে। অল্প সময়ের মধ্যেই “ভলান্টিয়ার বাংলাদেশ” মানুষের আস্থা ও ভালোবাসার একটি সংগঠনে পরিণত হয়।\n\nসংগঠনটির বিভিন্ন কার্যক্রমে অনুপ্রাণিত হয়ে দেশের অসংখ্য তরুণ-তরুণী ও কর্মজীবী মানুষ সামাজিক উন্নয়নমূলক কর্মকাণ্ডে নিজেদের সম্পৃক্ত করছেন। দেশ-বিদেশের বিপুলসংখ্যক মানুষ বর্তমানে “ভলান্টিয়ার বাংলাদেশ”-এর লক্ষ্য ও উদ্দেশ্য বাস্তবায়নে ঐক্যবদ্ধভাবে কাজ করছেন। তাঁদের সম্মিলিত প্রচেষ্টা একটি উন্নত, মানবিক ও সমৃদ্ধ বাংলাদেশ গড়ে তোলার প্রত্যয়ে অব্যাহত রয়েছে।\n\nবর্তমানে সংগঠনটি আনুষ্ঠানিকভাবে “ভলান্টিয়ার বাংলাদেশ ট্রাস্ট” নামে নিবন্ধিত হয়েছে। ভবিষ্যতে সংগঠনের সকল কার্যক্রম “ভলান্টিয়ার বাংলাদেশ ট্রাস্ট”-এর অধীনে পরিচালিত হবে।";
  const aboutItems: Prisma.InputJsonValue = [
    {
      icon: 'book-open',
      titleEn: 'Education & Human Welfare',
      titleBn: 'শিক্ষা ও মানবকল্যাণ',
      descEn: 'Family and social values development.',
      descBn: 'পরিবার ও সামাজিক মূল্যবোধ উন্নয়ন',
    },
    {
      icon: 'hand-heart',
      titleEn: 'Elderly Welfare & Skills Development',
      titleBn: 'প্রবীণ কল্যাণ ও দক্ষতা উন্নয়ন',
      descEn: 'Environmental conservation and climate awareness.',
      descBn: 'পরিবেশ সংরক্ষণ ও জলবায়ু সচেতনতা',
    },
    {
      icon: 'briefcase',
      titleEn: 'Youth Empowerment & Entrepreneurship Development',
      titleBn: 'যুব ক্ষমতায়ন ও উদ্যোক্তা উন্নয়ন',
      descEn: 'Humanitarian assistance and social justice.',
      descBn: 'মানবিক সহায়তা ও সামাজিক ন্যায়বিচার',
    },
  ];
  await prisma.aboutSection.upsert({
    where: { id: aboutSectionId },
    update: {
      taglineEn: 'Together for Humanity & Bangladesh',
      taglineBn: 'মানবতার সেবায়, আগামীর বাংলাদেশ গড়ায়',
      titleEn: 'Who we are',
      titleBn: 'আমরা কারা',
      contentEn:
        aboutContentEn,
      contentBn:
        aboutContentBn,
      items: aboutItems,
    },
    create: {
      id: aboutSectionId,
      taglineEn: 'Together for Humanity & Bangladesh',
      taglineBn: 'মানবতার সেবায়, আগামীর বাংলাদেশ গড়ায়',
      titleEn: 'Who we are',
      titleBn: 'আমরা কারা',
      contentEn:
        aboutContentEn,
      contentBn:
        aboutContentBn,
      image: '/images/home/about-team.svg',
      items: aboutItems,
    },
  });

  // ---------------------------------------------------------------------------
  // Institutions
  // ---------------------------------------------------------------------------
  const institutions = [
    {
      name: 'Volunteer Bangladesh Trust Skill Development Institute',
      website: 'https://skill.volunteerbdtrust.org',
      description:
        'National Skill Development Authority registered institute (STP-DHA-00877) training and placing youth in IT & technical trades.',
      logo: '/images/institutions/skill.svg',
    },
    {
      name: 'Madrasatus-Sunnah',
      website: 'https://madrasatussunnah.org',
      description:
        'A unique madrasah shaping the next generation with authentic Islamic knowledge and modern education side by side.',
      logo: '/images/institutions/madrasah.svg',
    },
    {
      name: 'IQA — Institute of Quranic Affairs',
      website: 'https://iqa.info',
      description:
        'A dedicated institute for researching, translating and spreading the meanings of the Quran.',
      logo: '/images/institutions/iqa.svg',
    },
  ];
  for (let i = 0; i < institutions.length; i++) {
    const inst = institutions[i];
    await prisma.institution.upsert({
      where: { name: inst.name },
      update: { ...inst, order: i },
      create: { ...inst, order: i },
    });
  }

  // ---------------------------------------------------------------------------
  // Activities
  // ---------------------------------------------------------------------------
  const activities = [
    {
      slug: 'skill-development-institute',
      titleEn: 'Volunteer Bangladesh Trust Skill Development Institute',
      titleBn: 'ভলান্টিয়ার বাংলাদেশ ট্রাস্ট স্কিল ডেভেলপমেন্ট ইনস্টিটিউট',
      tagEn: 'Regular program',
      tagBn: 'নিয়মিত কার্যক্রম',
      excerptEn:
        'IT, driving, culinary arts, videography, spoken English, and technical courses turning unemployed youth into self-reliant professionals.',
      excerptBn:
        'আইটি, ড্রাইভিং, শেফ, ভিডিওগ্রাফি, ইংরেজি ও কারিগরি কোর্সের মাধ্যমে কর্মহীন যুবকদের দক্ষ জনশক্তিতে রূপান্তর।',
      contentEn:
        'Our NSDA-registered Skill Development Institute equips young men and women from low-income backgrounds with practical, job-ready vocational training.\n\nEach cohort receives hands-on lab instruction across Web & Graphic Design, Industrial Electrical Trades, Professional Driving, Culinary Arts, and Business Communication, followed by active job-placement mentorship with partner employers across Bangladesh.\n\n100% of donor contributions to this programme subsidize tuition, lab tools, and examination fees for deserving trainees.',
      contentBn:
        'আমাদের এনএসডিএ নিবন্ধিত স্কিল ডেভেলপমেন্ট ইনস্টিটিউট অসচ্ছল পরিবারের তরুণ-তরুণীদের বাস্তবমুখী কারিগরি ও পেশাগত প্রশিক্ষণ প্রদান করে।\n\nওয়েব ও গ্রাফিক ডিজাইন, ইলেকট্রিক্যাল ট্রেড, ড্রাইভিং এবং কুলিনারি আর্টসের হাতে-কলমে প্রশিক্ষণের পাশাপাশি কর্মসংস্থান সহায়তায় কাজ করে আমাদের ক্যারিয়ার ডেস্ক।',
      image: '/images/activities/skill.svg',
      featured: true,
    },
    {
      slug: 'qurbani-for-all',
      titleEn: 'Qurbani for All',
      titleBn: 'সবার জন্য কুরবানী',
      tagEn: 'Annual program',
      tagBn: 'বার্ষিক কার্যক্রম',
      excerptEn:
        'Every Eid-ul-Adha, thousands of underserved families across rural and char regions receive fresh Qurbani meat.',
      excerptBn:
        'প্রতি বছর ঈদের দিনগুলোতে হাজারো অসহায় পরিবারের কাছে পৌঁছে দেওয়া হয় কুরবানীর গোশত।',
      contentEn:
        'For thousands of rural day-labourers, river-island residents, and orphaned households, Eid-ul-Adha is the sole occasion in the year to enjoy fresh nutritious meat.\n\nThrough verified district chapters, VBT coordinates hygienic procurement, veterinary checks, and doorstep cold-chain distribution across poverty-prone upazilas in northern, coastal, and haor districts.\n\nEvery donor receives verified batch tracking via our payment authorization system.',
      contentBn:
        'চরাঞ্চল, হাওর ও প্রত্যন্ত গ্রামের হাজারো শ্রমজীবী ও এতিম পরিবারের জন্য ঈদুল আজহায় বিশুদ্ধ ও সুষম প্রোটিন পৌঁছে দেয় সবার জন্য কুরবানী প্রকল্প।\n\nজেলা স্বেচ্ছাসেবক শাখার মাধ্যমে স্বাস্থ্যসম্মত ব্যবস্থাপনায় সরাসরি তালিকাভুক্ত পরিবারের হাতে গোশত পৌঁছে দেওয়া হয়।',
      image: '/images/activities/qurbani.svg',
      featured: true,
    },
    {
      slug: 'iftar-distribution',
      titleEn: 'Iftar & Ramadan Food Packs',
      titleBn: 'ইফতার ও রমজান খাদ্য সহায়তা',
      tagEn: 'Annual program',
      tagBn: 'বার্ষিক কার্যক্রম',
      excerptEn:
        'Hot nutritious iftar meals served daily on streets, hospitals, and low-income neighbourhoods alongside monthly family ration packs.',
      excerptBn:
        'প্রতি রমজানে পথে, হাসপাতালে ও অসচ্ছল এলাকায় গরম ইফতার ও পরিবারের খাদ্যসামগ্রী বিতরণ।',
      contentEn:
        'Throughout Ramadan, dedicated volunteer kitchen teams prepare and serve warm iftar meals at major railway hubs, public hospital wards, and urban day-labourer shelters.\n\nIn addition to daily street iftar boxes, VBT distributes 15-day essential dry ration packages (rice, lentils, oil, dates, chickpeas, and nutrition staples) directly to elderly, widowed, and disabled households.',
      contentBn:
        'পুরো রমজান মাসজুড়ে রেলস্টেশন, সরকারি হাসপাতাল এবং শ্রমজীবী এলাকায় প্রতিদিন তাজা ও স্বাস্থ্যকর ইফতার পৌঁছে দেন আমাদের স্বেচ্ছাসেবকরা।\n\nপাশাপাশি বিধবা, প্রবীণ ও প্রতিবন্ধী পরিবারের জন্য ১৫ দিনের শুকনো খাদ্য প্যাকেট বিতরণ করা হয়।',
      image: '/images/activities/iftar.svg',
      featured: true,
    },
    {
      slug: 'winter-clothes-distribution',
      titleEn: 'Winter Warmth Drive',
      titleBn: 'শীতবস্ত্র বিতরণ',
      tagEn: 'Seasonal program',
      tagBn: 'মৌসুমি কার্যক্রম',
      excerptEn:
        'Heavy blankets, thermal shawls, and children’s winter jackets delivered to northern river-island and tea-garden communities.',
      excerptBn:
        'প্রতি শীতে উত্তরাঞ্চল ও চা-বাগান এলাকার দুঃস্থ মানুষের কাছে পৌঁছে দেওয়া হয় কম্বল ও শীতবস্ত্র।',
      contentEn:
        'Severe cold waves across Kurigram, Panchagarh, Rangpur, Sylhet tea estates, and remote char settlements hit elderly residents and school children hardest.\n\nOur winter convoys verify households in advance using local volunteer surveys so heavy quilted blankets, children’s hoodies, and woollen caps reach families most exposed to freezing nights.',
      contentBn:
        'পঞ্চগড়, কুড়িগ্রাম, রংপুর ও সিলেট চা-বাগান অঞ্চলের তীব্র শীতে সবচেয়ে অসহায় প্রবীণ ও শিশুদের মাঝে ভারী কম্বল ও গরম পোশাক পৌঁছে দেওয়া হয়।\n\nআগাম জরিপের মাধ্যমে প্রকৃত অসহায় পরিবার নির্বাচন করে বিতরণ সম্পন্ন করা হয়।',
      image: '/images/activities/winter.svg',
      featured: false,
    },
    {
      slug: 'tree-plantation',
      titleEn: 'Green Bangladesh Tree Plantation',
      titleBn: 'সবুজ বাংলাদেশ বৃক্ষরোপণ',
      tagEn: 'Environment program',
      tagBn: 'পরিবেশ কার্যক্রম',
      excerptEn:
        'Native fruit, medicinal, and coastal mangrove saplings planted along schools, embankments, and cyclone shelters.',
      excerptBn:
        'পরিবেশ ও উপকূল রক্ষায় স্কুল, বেড়িবাঁধ ও সারা দেশে ফলদ ও ওষুধি গাছের চারা রোপণ।',
      contentEn:
        'Facing rising heatwaves and coastal erosion, Volunteer Bangladesh Trust mobilizes youth chapters every monsoon to plant and care for native mango, jackfruit, neem, arjun, and coastal saplings.\n\nStudent volunteers tag and monitor sapling survival rates for 12 months alongside partnering primary schools and community clubs.',
      contentBn:
        'উপকূলীয় ভাঙন রোধ ও পরিবেশের ভারসাম্য রক্ষায় প্রতি বর্ষায় আমাদের স্বেচ্ছাসেবক শাখাগুলো আম, কাঁঠাল, নিম ও অর্জুনসহ দেশীয় চারা রোপণ করে।\n\nস্কুল শিক্ষার্থীদের সম্পৃক্ত করে চারাগাছের পরিচর্যা নিয়মিত তদারকি করা হয়।',
      image: '/images/activities/tree.svg',
      featured: false,
    },
    {
      slug: 'flood-relief',
      titleEn: 'Emergency Flood & Disaster Relief',
      titleBn: 'জরুরি বন্যা ও দুর্যোগ ত্রাণ',
      tagEn: 'Emergency response',
      tagBn: 'জরুরি সেবা',
      excerptEn:
        'Rapid boat-borne deployment of emergency dry food, ORS, water purification tablets, hygiene kits, and medical aid during floods.',
      excerptBn:
        'দুর্যোগে পানিবন্দি মানুষের কাছে নৌযানে খাদ্য, বিশুদ্ধ পানি, ওষুধ ও আশ্রয় পৌঁছে দেওয়া।',
      contentEn:
        'When flash floods or cyclones strike Sylhet, Sunamganj, Feni, Noakhali, or Jamuna basin districts, VBT activates emergency rescue boats within 24 hours.\n\nPackages include ready-to-eat high-energy food, bottled drinking water, Oral Rehydration Saline, water-purifying tablets, essential medicines, and post-flood housing repair materials — backed by published district dispatch logs.',
      contentBn:
        'সিলেট, সুনামগঞ্জ, ফেনী, নোয়াখালী কিংবা যমুনা অববাহিকায় বন্যা বা ঘূর্ণিঝড় আঘাত হানলে ২৪ ঘণ্টার মধ্যেই ভলান্টিয়ার বাংলাদেশ ট্রাস্টের জরুরি দল মাঠে নামে।\n\nশুকনো খাবার, খাবার স্যালাইন, পানি বিশুদ্ধকরণ ট্যাবলেট ও প্রয়োজনীয় ওষুধসহ ত্রাণ পৌঁছে দেওয়া হয়।',
      image: '/images/activities/relief.svg',
      featured: true,
    },
    {
      slug: 'tubewell-and-water',
      titleEn: 'Safe Drinking Water & Tubewells',
      titleBn: 'নলকূপ ও নিরাপদ পানি প্রকল্প',
      tagEn: 'Safe water program',
      tagBn: 'সুপেয় পানি কার্যক্রম',
      excerptEn:
        'Deep arsenic-free tubewells and salinity-filtration plants built for remote villages and cyclone-affected coastal belts.',
      excerptBn:
        'নলকূপ ও পানি শোধনাগারের মাধ্যমে গ্রামাঞ্চলে আর্সেনিক ও লবণমুক্ত নিরাপদ পানি।',
      contentEn:
        'Millions across coastal Satkhira, Khulna, Bagerhat, and northern rural hamlets walk miles daily for clean water free from arsenic or salinity.\n\nVBT conducts hydrogeological depth testing before installing shared deep-tube wells and rainwater-harvesting filters that serve 15–40 neighbouring families year-round.',
      contentBn:
        'উপকূলীয় লবণাক্ত ও আর্সেনিকপ্রবণ এলাকায় বিশুদ্ধ পানির সংকট নিরসনে আমরা গভীর নলকূপ এবং পানি শোধন ফিল্টার স্থাপন করি।\n\nপ্রতিটি নলকূপের পানি ল্যাব পরীক্ষার মাধ্যমে নিরাপদ নিশ্চিত করা হয়।',
      image: '/images/activities/water.svg',
      featured: false,
    },
    {
      slug: 'self-reliance',
      titleEn: 'Self-Reliance & Livelihood Support',
      titleBn: 'আত্মকর্মসংস্থান ও জীবিকা সহায়তা',
      tagEn: 'Livelihood program',
      tagBn: 'জীবিকা কার্যক্রম',
      excerptEn:
        'Vans, sewing machines, livestock, and small grocery stock grants empowering widowed mothers and recovering families to earn independently.',
      excerptBn:
        'রিকশা-ভ্যান, সেলাই মেশিন, ক্ষুদ্র দোকান সরঞ্জাম ও অনুদান দিয়ে পরিবারের স্থায়ী আয় সচল করা।',
      contentEn:
        'Instead of temporary handouts alone, our Livelihood Support Committee pairs verified low-income households with sustainable productive assets tailored to their local market — sewing machines, cargo vans, goat-rearing units, or micro-shop inventory.\n\nField coordinators follow up every 90 days to ensure household income stability.',
      contentBn:
        'সাময়িক সাহায্যের পরিবর্তে স্থায়ী স্বাবলম্বিতা গড়ে তুলতে অসচ্ছল ও বিধবা পরিবারকে সেলাই মেশিন, ভ্যান, ক্ষুদ্র ব্যবসার পুঁজি ও কারিগরি সরঞ্জাম দেওয়া হয়।',
      image: '/images/activities/self-reliance.svg',
      featured: false,
    },
    {
      slug: 'scholarships',
      titleEn: 'Merit & Need-Based Student Scholarships',
      titleBn: 'মেধাবী ও অসচ্ছল শিক্ষার্থী বৃত্তি',
      tagEn: 'Education program',
      tagBn: 'শিক্ষা কার্যক্রম',
      excerptEn:
        'Monthly educational stipends, textbooks, and exam fees preventing dropouts among bright students across schools, colleges, and madrasahs.',
      excerptBn:
        'মাসিক বৃত্তি, বই ও পরীক্ষার ফি সহায়তায় স্কুল, কলেজ ও মাদরাসার মেধাবী শিক্ষার্থীদের পড়াশোনা অব্যাহত রাখা।',
      contentEn:
        'Financial hardship should never cut short a promising student’s education. VBT awards annual renewable stipends covering school/college tuition, textbooks, and board exam registration fees to high-achieving students from orphaned or low-income households nationwide.',
      contentBn:
        'আর্থিক সংকটে যেন কোনো মেধাবী শিক্ষার্থীর পড়াশোনা থেমে না যায়, সে লক্ষ্যে স্কুল-কলেজ-মাদরাসার শিক্ষার্থীদের মাসিক বৃত্তি ও পরীক্ষার ফি প্রদান করা হয়।',
      image: '/images/activities/scholarship.svg',
      featured: false,
    },
  ];
  for (let i = 0; i < activities.length; i++) {
    const a = activities[i];
    await prisma.activity.upsert({
      where: { slug: a.slug },
      update: { ...a },
      create: { ...a, order: i },
    });
  }

  // ---------------------------------------------------------------------------
  // Funds
  // ---------------------------------------------------------------------------
  const funds = [
    {
      titleEn: 'Emergency Flood Relief Fund',
      titleBn: 'জরুরি বন্যা ত্রাণ তহবিল',
      descriptionEn:
        'Rapid food, clean water, ORS, essential medicine, and shelter support for flood-affected families across Bangladesh.',
      descriptionBn:
        'বন্যা কবলিত পরিবারের জন্য খাদ্য, বিশুদ্ধ পানি, ওষুধ ও আশ্রয় সহায়তায় জরুরি ত্রাণ তহবিল।',
      image: '/images/activities/relief.svg',
      target: new Prisma.Decimal('5000000'),
      raised: new Prisma.Decimal('3420000'),
      order: 0,
      countdownEnabled: true,
    },
    {
      titleEn: 'Safe Water & Livelihood Fund',
      titleBn: 'সুপেয় পানি ও জীবিকা তহবিল',
      descriptionEn:
        'Arsenic-free deep tubewells, Zakat-eligible family rehabilitation, and student scholarships for deserving households.',
      descriptionBn:
        'নলকূপ স্থাপন, কর্মসংস্থান সৃষ্টি এবং অসচ্ছল পরিবারের শিক্ষার্থী বৃত্তির নির্ভরযোগ্য তহবিল।',
      image: '/images/activities/water.svg',
      target: new Prisma.Decimal('3500000'),
      raised: new Prisma.Decimal('2180000'),
      order: 1,
      countdownEnabled: false,
    },
    {
      titleEn: 'Seasonal Drives & Qurbani Fund',
      titleBn: 'মৌসুমি মানবিক ও কুরবানী তহবিল',
      descriptionEn: 'Annual winter blankets, Ramadan food packs, and Qurbani outreach for remote communities.',
      descriptionBn: 'শীতবস্ত্র, রমজান খাদ্য সহায়তা ও কুরবানীর মাংস প্রান্তিক পরিবারের কাছে পৌঁছানোর তহবিল।',
      image: '/images/activities/qurbani.svg',
      target: new Prisma.Decimal('2500000'),
      raised: new Prisma.Decimal('1640000'),
      order: 2,
      countdownEnabled: false,
    },
  ];
  for (let i = 0; i < funds.length; i++) {
    const f = funds[i];
    await prisma.fund.upsert({
      where: { id: `fund-${f.order}` },
      update: f,
      create: { id: `fund-${f.order}`, ...f },
    });
  }

  // ---------------------------------------------------------------------------
  // Home video
  // ---------------------------------------------------------------------------
  await prisma.homeVideo.upsert({
    where: { id: 'video-1' },
    update: {},
    create: {
      id: 'video-1',
      badgeEn: 'Watch',
      badgeBn: 'দেখুন',
      titleEn: 'Volunteer Bangladesh Trust in 3 minutes',
      titleBn: 'ভলান্টিয়ার বাংলাদেশ ট্রাস্ট ৩ মিনিটে',
      youtubeUrl: 'https://www.youtube.com/embed/DhLf6_ZA4PU',
    },
  });

  // ---------------------------------------------------------------------------
  // Home image slider
  // ---------------------------------------------------------------------------
  const defaultSliders = [
    {
      id: 'slider-1',
      titleEn: 'Community Relief & Support',
      titleBn: 'কমিউনিটি ত্রাণ ও সহায়তা',
      image: '/images/gallery/g1.svg',
      order: 1,
    },
    {
      id: 'slider-2',
      titleEn: 'Education & Youth Empowerment',
      titleBn: 'শিক্ষা ও যুব ক্ষমতায়ন',
      image: '/images/gallery/g2.svg',
      order: 2,
    },
    {
      id: 'slider-3',
      titleEn: 'Healthcare & Humanitarian Aid',
      titleBn: 'স্বাস্থ্যসেবা ও মানবিক সহায়তা',
      image: '/images/gallery/g3.svg',
      order: 3,
    },
    {
      id: 'slider-4',
      titleEn: 'Sustainable Livelihood Programs',
      titleBn: 'টেকসই জীবিকা কর্মসূচি',
      image: '/images/gallery/g4.svg',
      order: 4,
    },
  ];
  for (const s of defaultSliders) {
    await prisma.homeSlider.upsert({
      where: { id: s.id },
      update: {},
      create: s,
    });
  }

  // ---------------------------------------------------------------------------
  // Gallery
  // ---------------------------------------------------------------------------
  const gallery = [
    { titleEn: 'Qurbani distribution', titleBn: 'কুরবানী বিতরণ', category: 'Qurbani', image: '/images/gallery/g1.svg' },
    { titleEn: 'Iftar in the streets', titleBn: 'পথে ইফতার', category: 'Ramadan', image: '/images/gallery/g2.svg' },
    { titleEn: 'Winter clothes', titleBn: 'শীতবস্ত্র', category: 'Winter', image: '/images/gallery/g3.svg' },
    { titleEn: 'Tree plantation', titleBn: 'বৃক্ষরোপণ', category: 'Environment', image: '/images/gallery/g4.svg' },
    { titleEn: 'Skill training class', titleBn: 'স্কিল প্রশিক্ষণ', category: 'Institute', image: '/images/gallery/g5.svg' },
    { titleEn: 'Flood relief convoy', titleBn: 'বন্যা ত্রাণ', category: 'Relief', image: '/images/gallery/g6.svg' },
    { titleEn: 'Community iftar', titleBn: 'সামষ্টিক ইফতার', category: 'Ramadan', image: '/images/gallery/g7.svg' },
    { titleEn: 'Safe water handover', titleBn: 'সুপেয় পানি', category: 'Water', image: '/images/gallery/g8.svg' },
  ];
    if (await prisma.galleryAlbum.count() === 0) {
      for (const [i, g] of gallery.entries()) {
        const category = await prisma.galleryCategory.upsert({
          where: { slug: 'sample-' + g.category.toLowerCase() },
          update: {}, create: { nameEn: g.category, slug: 'sample-' + g.category.toLowerCase() },
        });
        const album = await prisma.galleryAlbum.create({ data: {
          titleEn: g.titleEn, titleBn: g.titleBn, slug: 'sample-album-' + (i + 1),
          categoryId: category.id, status: 'PUBLISHED', featured: i < 6, sortOrder: i,
        } });
        const photo = await prisma.galleryPhoto.create({ data: { albumId: album.id, legacyUrl: g.image, caption: g.titleBn } });
        await prisma.galleryAlbum.update({ where: { id: album.id }, data: { coverPhotoId: photo.id } });
      }
    }

  // ---------------------------------------------------------------------------
  // Blog posts
  // ---------------------------------------------------------------------------
  const posts = [
    {
      slug: 'ramadan-iftar-2026',
      titleEn: '10,000 iftar served every day of Ramadan across 20 zones',
      titleBn: 'রমজানে প্রতিদিন ১০ হাজার ইফতার বিতরণ — ২০টি জোনে স্বেচ্ছাসেবীদের নিরলস সেবা',
      excerptEn:
        'With your contributions, our volunteer teams served warm daily iftar meals across transport hubs, hospitals, and low-income neighbourhoods in Dhaka and partner districts.',
      excerptBn:
        'আপনার সহযোগিতায় আমাদের স্বেচ্ছাসেবক দল ঢাকা ও বিভিন্ন জেলায় প্রতিদিন হাজারো রোজাদারের হাতে গরম ইফতার পৌঁছে দিয়েছেন।',
      contentEn:
        'With your generous support, Volunteer Bangladesh Trust coordinated over 250 active student and youth volunteers across 20 designated zones to prepare and distribute 10,000 hygienic iftar packs daily throughout Ramadan.\n\nEach evening’s menu focused on high-nutrition staples — freshly cooked khichuri/tehari, dates, seasonal fruit, and bottled drinking water — delivered directly outside railway stations, public medical wards, rickshaw garages, and informal settlements before Maghrib.\n\nBeyond daily hot meals, field teams also delivered 15-day dry family ration parcels to widowed mothers and elderly residents unable to queue in person. Full batch expenses and zone logs are verified by our internal audit team.',
      contentBn:
        'আপনার সহযোগিতায় রমজান মাসজুড়ে ঢাকার ২০টি জোনে ২৫০-এর বেশি স্বেচ্ছাসেবক প্রতিদিন ১০,০০০ প্যাকেট তাজা ও স্বাস্থ্যসম্মত ইফতার পৌঁছে দিয়েছেন।\n\nরেলস্টেশন, সরকারি হাসপাতাল ওয়ার্ড এবং শ্রমজীবী এলাকায় সময়মতো ইফতার পৌঁছানোর পাশাপাশি বিধবা ও প্রবীণ পরিবারে ১৫ দিনের খাদ্যসামগ্রীও বিতরণ করা হয়েছে। প্রতিটি ব্যয় আমাদের অভ্যন্তরীণ অডিট টিম কর্তৃক যাচাইকৃত।',
      image: '/images/blog/iftar.svg',
      author: 'VBT Field Operations',
    },
    {
      slug: 'flood-relief-update',
      titleEn: 'Flood relief reaches 40,000 families — Field Dispatch & Fund Report',
      titleBn: 'বন্যা ত্রাণ পৌঁছেছে ৪০ হাজার পরিবারে — মাঠ পর্যায়ের প্রতিবেদন ও হিসাব',
      excerptEn:
        'An operational update from Sylhet, Sunamganj, Feni, and Jamuna basin districts — detailing boat dispatch routes, relief kit contents, and rehabilitation next steps.',
      excerptBn:
        'জরুরি বন্যা সাড়া কার্যক্রমের সর্বশেষ তথ্য — নৌযান রুট, ত্রাণ সামগ্রী এবং পুনর্বাসন পরিকল্পনা।',
      contentEn:
        'During severe flash flooding across northeastern and southeastern districts, Volunteer Bangladesh Trust deployed eight regional rapid-response teams with motorized country boats to reach marooned union parishads cut off from highway access.\n\nEach standardized family relief pack (valued at ৳1,450) contained 10 kg rice, 2 kg lentils, 1 litre soybean oil, 2 kg flattened rice (chira), molasses, Oral Rehydration Saline, water purification tablets, candles, matches, and primary first-aid supplies.\n\nAll incoming bKash, Nagad, and bank donations were verified individually via our Payment Authorization Desk, enabling transparent procurement and upcoming post-flood tubewell disinfection and house-repair grants.',
      contentBn:
        'উত্তর-পূর্বাঞ্চল ও দক্ষিণ-পূর্বাঞ্চলের ভয়াবহ বন্যায় বিচ্ছিন্ন ইউনিয়নে নৌযানে ত্রাণ পৌঁছে দিয়েছে ভলান্টিয়ার বাংলাদেশ ট্রাস্টের ৮টি আঞ্চলিক জরুরি দল।\n\nপ্রতিটি পরিবারকে চাল, ডাল, তেল, চিড়া, গুড়, খাবার স্যালাইন, পানি বিশুদ্ধকরণ ট্যাবলেট ও প্রাথমিক ওষুধসহ পূর্ণাঙ্গ প্যাকেট সরবরাহ করা হয়েছে। প্রাপ্ত সকল অনুদান যাচাই সাপেক্ষে স্বচ্ছভাবে ব্যয় করা হয়েছে।',
      image: '/images/blog/relief.svg',
      author: 'VBT Disaster Response Desk',
    },
    {
      slug: 'skill-institute-2500-graduates',
      titleEn: '2,500+ skilled graduates placed in dignified employment',
      titleBn: '২৫০০+ দক্ষ গ্র্যাজুয়েট পেলেন সম্মানজনক কর্মসংস্থান',
      excerptEn:
        'The VBT Skill Development Institute celebrates another graduating cohort entering software support, electrical engineering, hospitality, and logistics roles.',
      excerptBn:
        'স্কিল ডেভেলপমেন্ট ইনস্টিটিউটের আরেকটি ব্যাচ কারিগরি ও পেশাগত দক্ষতা নিয়ে কাজের জগতে পা রাখছে।',
      contentEn:
        'Empowering youth with marketable skills remains one of Volunteer Bangladesh Trust’s highest-leverage investments against generational poverty. Since inception, more than 2,500 trainees from modest rural and urban families have completed NSDA-aligned certification tracks.\n\nGraduates undergo 12–16 weeks of lab training in Graphic & Web Design, Electrical Installation, Safe Driving, Culinary Operations, and Spoken English before attending on-campus employer interviews.\n\nOver 78% of recent graduates secured employment or launched freelance/micro-enterprise work within 90 days of graduation — multiplying donor impact year after year.',
      contentBn:
        'যুবসমাজকে কারিগরি দক্ষতায় গড়ে তোলাই দারিদ্র্য বিমোচনের সবচেয়ে টেকসই পথ। প্রতিষ্ঠার পর থেকে ২,৫০০-এরও বেশি শিক্ষার্থী আমাদের ইনস্টিটিউট থেকে প্রশিক্ষণ নিয়ে দেশ-বিদেশে কর্মসংস্থান ও ফ্রিল্যান্সিংয়ে যুক্ত হয়েছেন।\n\nগ্রাফিক ও ওয়েব ডিজাইন, ইলেকট্রিক্যাল, ড্রাইভিং ও শেফ প্রশিক্ষণ শেষে সাম্প্রতিক ব্যাচের ৭৮%-এর বেশি শিক্ষার্থী ৯০ দিনের মধ্যে কাজের সুযোগ পেয়েছেন।',
      image: '/images/blog/skill.svg',
      author: 'VBT Education & Skills Wing',
    },
  ];
  for (let i = 0; i < posts.length; i++) {
    const p = posts[i];
    await prisma.blogPost.upsert({
      where: { slug: p.slug },
      update: p,
      create: p,
    });
  }

  // ---------------------------------------------------------------------------
  // Notices
  // ---------------------------------------------------------------------------
  const notices = [
    {
      titleEn: 'Qurbani share registration open for remote district outreach',
      titleBn: 'প্রান্তিক অঞ্চলের জন্য কুরবানী শেয়ার রেজিস্ট্রেশন চলছে',
      contentEn:
        'Register your Qurbani contribution through the Donate or Qurbani Fund portal before Eid-ul-Adha. Confirmed Mobile Banking / Bank Transfer proofs receive verified batch tracking numbers.',
      contentBn: 'ঈদুল আজহার দুই দিন আগে পর্যন্ত নির্ধারিত মোবাইল ব্যাংকিং বা ব্যাংকের মাধ্যমে কুরবানীর অংশ নিবন্ধন করা যাবে।',
    },
    {
      titleEn: 'Annual Impact & Financial Transparency Summary (FY 2025)',
      titleBn: 'বার্ষিক কার্যক্রম ও আর্থিক স্বচ্ছতা প্রতিবেদন (২০২৫)',
      contentEn:
        'Fiscal Year 2025 Audited Highlights: 40,000+ flood-affected households assisted, 2,500+ youth trained across skill cohorts, 120+ safe drinking water tubewells installed, and 94.2% direct programme allocation. For the full certified audit PDF, email info@volunteerbdtrust.org with your request.',
      contentBn:
        '২০২৫ অর্থবছরের নিরীক্ষিত সারসংক্ষেপ: ৪০,০০০+ বন্যার্ত পরিবারে ত্রাণ, ২,৫০০+ যুব প্রশিক্ষণ ও ১২০+ নলকূপ স্থাপন সম্পন্ন হয়েছে এবং সংগৃহীত তহবিলের ৯৪.২% সরাসরি প্রকল্পে ব্যয় হয়েছে। পূর্ণাঙ্গ অডিট কপির জন্য info@volunteerbdtrust.org-এ ইমেইল করুন।',
    },
    {
      titleEn: 'Volunteer Call — Cleanliness & Medical Camp Chapters',
      titleBn: 'স্বেচ্ছাসেবক আহ্বান — পরিচ্ছন্নতা ও মেডিকেল ক্যাম্প শাখা',
      contentEn:
        'Active students, doctors, paramedics, and coordinators across Dhaka, Chattogram, Sylhet, and Cox’s Bazar can register via the Get Involved or Membership page to join upcoming field campaigns.',
      contentBn:
        'ঢাকা, চট্টগ্রাম, সিলেট ও কক্সবাজারসহ বিভিন্ন জেলায় আসন্ন পরিচ্ছন্নতা ও ফ্রি মেডিকেল ক্যাম্পে অংশ নিতে স্বেচ্ছাসেবক হিসেবে যুক্ত হোন।',
    },
  ];
  for (let i = 0; i < notices.length; i++) {
    const n = notices[i];
    await prisma.notice.upsert({
      where: { id: `notice-${i + 1}` },
      update: n,
      create: { id: `notice-${i + 1}`, ...n },
    });
  }

  // ---------------------------------------------------------------------------
  // FAQs
  // ---------------------------------------------------------------------------
  const faqs = [
    {
      id: 'faq-3',
      questionEn: 'Can volunteers join from outside Dhaka?',
      questionBn: 'ঢাকার বাইরের স্বেচ্ছাসেবকরা যোগ দিতে পারেন?',
      answerEn:
        'Yes. Our volunteer chapters operate in many districts. Send the volunteer form and our team will contact you.',
      answerBn:
        'হ্যাঁ। অনেক জেলায় আমাদের স্বেচ্ছাসেবক শাখা সক্রিয়। স্বেচ্ছাসেবক ফরম পাঠান, আমাদের টিম যোগাযোগ করবে।',
    },
    {
      id: 'faq-4',
      questionEn: 'Is there a Qurbani share price?',
      questionBn: 'কুরবানীর শেয়ারের মূল্য কত?',
      answerEn:
        'Share prices are reviewed each year and published on the website before Eid-ul-Adha. See the Qurbani fund for the current price.',
      answerBn:
        'প্রতি বছর ঈদুল আজহার আগে শেয়ারের মূল্য হালনাগাদ করে ওয়েবসাইটে প্রকাশ করা হয়।',
    },
    {
      id: 'faq-1',
      questionEn: 'Is Volunteer Bangladesh Trust a registered organization?',
      questionBn: 'ভলান্টিয়ার বাংলাদেশ ট্রাস্ট কি নিবন্ধিত প্রতিষ্ঠান?',
      answerEn:
        'Yes. It is registered under the Trust Act as a non-profit organisation (registration no. S-13111/2019) and files audited reports regularly.',
      answerBn:
        'জি। এটি অলাভজনক, নিবন্ধিত প্রতিষ্ঠান (নিবন্ধন নম্বর S-13111/2019) এবং নিয়মিত নিরীক্ষিত প্রতিবেদন দাখিল করে।',
    },
    {
      id: 'faq-2',
      questionEn: 'Where does my donation go?',
      questionBn: 'আমার দান কোথায় ব্যবহার হয়?',
      answerEn:
        'Donations are ring-fenced by fund — Zakat, Qurbani, relief and general. Each fund has fixed audited channels and public reporting.',
      answerBn:
        'দান নির্দিষ্ট তহবিলে — যাকাত, কুরবানী, ত্রাণ ও সাধারণ — ভাগ হয়। প্রতিটি তহবিলে নির্ধারিত নিরীক্ষিত চ্যানেল ও প্রকাশ্য হিসাব রয়েছে।',
    },
    {
      id: 'faq-5',
      questionEn: 'How do I get an acknowledgement receipt?',
      questionBn: 'কিভাবে স্বীকৃতিপত্র পাব?',
      answerEn:
        'After your donation is confirmed you will receive a digital acknowledgement with the reference on your phone/email.',
      answerBn:
        'দান নিশ্চিত হলে আপনার ফোন/ইমেইলে রেফারেন্সসহ ডিজিটাল স্বীকৃতিপত্র পৌঁছে যাবে।',
    },
  ];
  for (let i = 0; i < faqs.length; i++) {
    const { id, ...f } = faqs[i];
    await prisma.faq.upsert({
      where: { id },
      update: { ...f, order: i },
      create: { id, ...f, order: i },
    });
  }

  // ---------------------------------------------------------------------------
  // Products
  // ---------------------------------------------------------------------------
  const products = [
    { type: ProductType.REGULAR, titleEn: 'General Donation', titleBn: 'সাধারণ দান', price: new Prisma.Decimal('1000') },
    { type: ProductType.ZAKAT, titleEn: 'Zakat Share', titleBn: 'যাকাত শেয়ার', price: new Prisma.Decimal('1500') },
    { type: ProductType.QURBANI, titleEn: 'Qurbani Share', titleBn: 'কুরবানী শেয়ার', price: new Prisma.Decimal('9500') },
    { type: ProductType.MEMBERSHIP, titleEn: 'Monthly Donor', titleBn: 'নিয়মিত দাতা', price: new Prisma.Decimal('500') },
  ];
  for (let i = 0; i < products.length; i++) {
    const p = products[i];
    await prisma.product.upsert({
      where: { id: `product-${i + 1}` },
      update: { ...p, order: i },
      create: { ...p, id: `product-${i + 1}`, order: i },
    });
  }

  if ((await prisma.navigationMenu.count()) === 0) {
    const navigation: SeedNavigationItem[] = [
      {
        labelEn: 'Home',
        labelBn: 'হোম',
        slug: 'home',
        href: '/',
        descriptionEn: 'Find the latest updates, programmes, and ways to support our work.',
        descriptionBn: 'সর্বশেষ খবর, কার্যক্রম এবং আমাদের কাজে সহায়তার উপায় জানুন।',
      },
      {
        labelEn: 'Organization',
        labelBn: 'সংগঠন',
        slug: 'organization',
        descriptionEn: 'Learn about our organization, mission, leadership, and registration.',
        descriptionBn: 'আমাদের সংগঠন, লক্ষ্য, নেতৃত্ব ও নিবন্ধন সম্পর্কে জানুন।',
        children: [
          {
            labelEn: 'About Us',
            labelBn: 'আমাদের সম্পর্কে',
            slug: 'about-us',
            descriptionEn: 'Learn about our history, mission, and the communities we serve.',
            descriptionBn: 'আমাদের ইতিহাস, লক্ষ্য এবং যেসব কমিউনিটির জন্য কাজ করি সে সম্পর্কে জানুন।',
          },
          {
            labelEn: 'Vision, Mission & Objectives',
            labelBn: 'লক্ষ্য ও উদ্দেশ্য',
            slug: 'vision-mission-objectives',
            descriptionEn: 'Discover our vision, mission, and objectives for community welfare.',
            descriptionBn: 'জনকল্যাণে আমাদের স্বপ্ন, লক্ষ্য ও উদ্দেশ্য সম্পর্কে জানুন।',
          },
          {
            labelEn: 'Approval & Registration',
            labelBn: 'অনুমোদন ও নিবন্ধন',
            slug: 'approval-registration',
            descriptionEn: 'Review our official registration and organizational approvals.',
            descriptionBn: 'আমাদের সরকারি নিবন্ধন ও প্রাতিষ্ঠানিক অনুমোদন সম্পর্কে জানুন।',
          },
          {
            labelEn: 'Board of Trustees',
            labelBn: 'ট্রাষ্টি বোর্ড',
            slug: 'board-of-trustees',
            descriptionEn: 'Meet the trustees who provide governance and oversight.',
            descriptionBn: 'পরিচালনা ও তদারকির দায়িত্বে থাকা ট্রাস্টিদের পরিচিতি জানুন।',
          },
          {
            labelEn: 'Advisory Council',
            labelBn: 'উপদেষ্টা পরিষদ',
            slug: 'advisory-council',
            descriptionEn: 'Meet the advisors who guide our programmes and strategy.',
            descriptionBn: 'আমাদের কার্যক্রম ও পরিকল্পনায় দিকনির্দেশনা দেওয়া উপদেষ্টাদের পরিচিতি জানুন।',
          },
          {
            labelEn: 'Central Committee',
            labelBn: 'কেন্দ্রীয় কমিটি',
            slug: 'central-committee',
            descriptionEn: 'Meet the central committee coordinating our organization’s work.',
            descriptionBn: 'আমাদের সংগঠনের কার্যক্রম সমন্বয়কারী কেন্দ্রীয় কমিটির সদস্যদের পরিচিতি জানুন।',
          },
          {
            labelEn: 'District & Upazila Committees',
            labelBn: 'জেলা ও উপজেলা কমিটি',
            slug: 'district-upazila-committees',
            descriptionEn: 'Find local committees coordinating activities across districts and upazilas.',
            descriptionBn: 'জেলা ও উপজেলায় কার্যক্রম সমন্বয়কারী স্থানীয় কমিটিগুলোর পরিচিতি জানুন।',
          },
          {
            labelEn: 'Previous Committee',
            labelBn: 'পূর্ববর্তী কমিটি',
            slug: 'previous-committee',
            descriptionEn: 'Review the members who served on our previous committees.',
            descriptionBn: 'পূর্ববর্তী কমিটিগুলোতে দায়িত্ব পালনকারী সদস্যদের পরিচিতি দেখুন।',
          },
        ],
      },
      {
        labelEn: 'Our Activities',
        labelBn: 'আমাদের কার্যক্রম',
        slug: 'our-work',
        descriptionEn: 'Explore our projects, programmes, events, and achievements.',
        descriptionBn: 'আমাদের প্রকল্প, কার্যক্রম, ইভেন্ট ও সাফল্য সম্পর্কে জানুন।',
        children: [
          {
            labelEn: 'Campaigns',
            labelBn: 'ক্যাম্পেইনসমূহ',
            slug: 'campaigns',
            href: '/l',
            descriptionEn: 'Special drives & active landing pages',
            descriptionBn: 'বিশেষ ক্যাম্পেইন ও ড্রাইভসমূহ',
          },
          {
            labelEn: 'Ongoing Projects',
            labelBn: 'চলমান প্রকল্পসমূহ',
            slug: 'ongoing-projects',
            descriptionEn: 'See the community projects currently underway.',
            descriptionBn: 'বর্তমানে চলমান জনকল্যাণমূলক প্রকল্পগুলো সম্পর্কে জানুন।',
          },
          {
            labelEn: 'Upcoming Projects',
            labelBn: 'আসন্ন প্রকল্পসমূহ',
            slug: 'upcoming-projects',
            descriptionEn: 'Discover projects planned for the near future.',
            descriptionBn: 'অদূর ভবিষ্যতে পরিকল্পিত প্রকল্পগুলো সম্পর্কে জানুন।',
          },
          {
            labelEn: 'All Events & Programs',
            labelBn: 'সকল ইভেন্ট ও প্রোগ্রামসমূহ',
            slug: 'all-events-programs',
            descriptionEn: 'Browse our events and community programmes.',
            descriptionBn: 'আমাদের ইভেন্ট ও কমিউনিটি কার্যক্রমের তালিকা দেখুন।',
          },
          {
            labelEn: 'Achievements & Success Stories',
            labelBn: 'অর্জন ও সাফল্য',
            slug: 'achievements-success-stories',
            descriptionEn: 'Read about the impact of our work and community success stories.',
            descriptionBn: 'আমাদের কাজের প্রভাব ও কমিউনিটির সাফল্যের গল্প পড়ুন।',
          },
        ],
      },
      {
        labelEn: 'Participate',
        labelBn: 'অংশগ্রহণ করুন',
        slug: 'join-us',
        descriptionEn: 'Find ways to join as a member, volunteer, or community partner.',
        descriptionBn: 'সদস্য, স্বেচ্ছাসেবক বা সহযোগী হিসেবে যুক্ত হওয়ার উপায় জানুন।',
        children: [
          {
            labelEn: 'Become a Member',
            labelBn: 'সদস্য হিসেবে যুক্ত হোন',
            slug: 'become-a-member',
            href: '/membership',
            descriptionEn: 'Become a General, Donor, Lifetime Member or Volunteer',
            descriptionBn: 'দাতা, আজীবন বা সাধারণ সদস্য হোন',
          },
          {
            labelEn: 'Connect With Us',
            labelBn: 'আমাদের সাথে যুক্ত হোন',
            slug: 'connect-with-us',
            href: '/get-involved',
            descriptionEn: 'Volunteer chapters & career opportunities',
            descriptionBn: 'স্বেচ্ছাসেবক ও ক্যারিয়ার আবেদন',
          },
          {
            labelEn: 'Members Directory',
            labelBn: 'সদস্যদের তালিকা',
            slug: 'members-directory',
            descriptionEn: 'Browse the directory of our organization’s members.',
            descriptionBn: 'আমাদের সংগঠনের সদস্যদের তালিকা দেখুন।',
          },
          {
            labelEn: 'Become a Partner',
            labelBn: 'সহযোগী ও পার্টনার হোন',
            slug: 'become-a-partner',
            descriptionEn: 'Learn how organizations and individuals can partner with us.',
            descriptionBn: 'প্রতিষ্ঠান ও ব্যক্তিরা কীভাবে আমাদের সঙ্গে অংশীদার হতে পারেন তা জানুন।',
          },
        ],
      },
      {
        labelEn: 'Media & Publications',
        labelBn: 'মিডিয়া ও প্রকাশনা',
        slug: 'media',
        href: '/media',
        descriptionEn: 'Browse news, publications, reports, photos, and videos.',
        descriptionBn: 'সংবাদ, প্রকাশনা, প্রতিবেদন, ছবি ও ভিডিও দেখুন।',
        children: [
          {
            labelEn: 'Notices',
            labelBn: 'নোটিস সমূহ',
            slug: 'notices',
            descriptionEn: 'All kinds of notices',
            descriptionBn: 'সকল প্রকার নোটিশসমূহ',
          },
          {
            labelEn: 'Media Coverage',
            labelBn: 'সংবাদমাধ্যমে আমরা',
            slug: 'media-coverage',
            descriptionEn: 'Read news and coverage of our work in the media.',
            descriptionBn: 'গণমাধ্যমে আমাদের কাজ সম্পর্কে প্রকাশিত সংবাদ ও প্রতিবেদন পড়ুন।',
          },
          {
            labelEn: 'Photo Gallery',
            labelBn: 'ফটো গ্যালারি',
            slug: 'photo-gallery',
            descriptionEn: 'View photos from our programmes and community activities.',
            descriptionBn: 'আমাদের কার্যক্রম ও কমিউনিটি উদ্যোগের ছবি দেখুন।',
          },
          {
            labelEn: 'Video Gallery',
            labelBn: 'ভিডিও গ্যালারি',
            slug: 'video-gallery',
            descriptionEn: 'Watch videos featuring our programmes and activities.',
            descriptionBn: 'আমাদের কার্যক্রম ও উদ্যোগের ভিডিও দেখুন।',
          },
          {
            labelEn: 'Blog & Articles',
            labelBn: 'ব্লগ ও আর্টিকেলসমূহ',
            slug: 'blog-articles',
            descriptionEn: 'Read articles, stories, and updates from our team.',
            descriptionBn: 'আমাদের দলের নিবন্ধ, গল্প ও সাম্প্রতিক খবর পড়ুন।',
            bodyEn: 'Read our latest reports, articles, and activity updates.',
            bodyBn: 'আমাদের সাম্প্রতিক প্রতিবেদন, প্রবন্ধ ও কার্যক্রমের বিবরণ পড়ুন',
          },
          {
            labelEn: 'Annual Reports',
            labelBn: 'বার্ষিক প্রতিবেদনসমূহ',
            slug: 'annual-reports',
            descriptionEn: 'Read our annual reports and organizational updates.',
            descriptionBn: 'আমাদের বার্ষিক প্রতিবেদন ও প্রাতিষ্ঠানিক অগ্রগতির তথ্য পড়ুন।',
          },
          {
            labelEn: 'Publications & Brochures',
            labelBn: 'প্রকাশনা ও ব্রোশিওর',
            slug: 'publications-brochures',
            descriptionEn: 'Browse informational publications and brochures.',
            descriptionBn: 'তথ্যবহুল প্রকাশনা ও ব্রোশিওর দেখুন।',
          },
        ],
      },
      {
        labelEn: 'Transparency & Accountability',
        labelBn: 'স্বচ্ছতা ও জবাবদিহিতা',
        slug: 'transparency-accountability',
        descriptionEn: 'Access our financial reports, policies, and accountability information.',
        descriptionBn: 'আর্থিক প্রতিবেদন, নীতিমালা ও জবাবদিহিতার তথ্য দেখুন।',
        children: [
          {
            labelEn: 'Financial Reports',
            labelBn: 'আর্থিক প্রতিবেদন',
            slug: 'financial-reports',
            descriptionEn: 'Review financial reports and records of organizational spending.',
            descriptionBn: 'আর্থিক প্রতিবেদন ও সংগঠনের ব্যয়ের হিসাব দেখুন।',
          },
          {
            labelEn: 'Annual Activity Reports',
            labelBn: 'বার্ষিক কার্যক্রমের প্রতিবেদন',
            slug: 'annual-activity-reports',
            descriptionEn: 'Review reports on our activities and outcomes each year.',
            descriptionBn: 'প্রতি বছরের কার্যক্রম ও ফলাফলের প্রতিবেদন দেখুন।',
          },
          {
            labelEn: 'Donations & Expenditure',
            labelBn: 'অনুদান ও ব্যয়ের বিবরণ',
            slug: 'donations-expenditure',
            descriptionEn: 'Learn about donations received and how funds are spent.',
            descriptionBn: 'প্রাপ্ত অনুদান এবং তহবিলের ব্যবহার সম্পর্কে জানুন।',
          },
          {
            labelEn: 'Policies & Guidelines',
            labelBn: 'নীতিমালা ও দিকনির্দেশনা',
            slug: 'policies-guidelines',
            descriptionEn: 'Read the policies and guidelines that guide our work.',
            descriptionBn: 'আমাদের কাজ পরিচালনার নীতিমালা ও নির্দেশিকা পড়ুন।',
          },
          {
            labelEn: 'Complaints & Suggestions',
            labelBn: 'অভিযোগ ও পরামর্শ',
            slug: 'complaints-suggestions',
            descriptionEn: 'Share feedback, complaints, or suggestions with our team.',
            descriptionBn: 'আমাদের দলের সঙ্গে মতামত, অভিযোগ বা পরামর্শ শেয়ার করুন।',
          },
        ],
      },
      {
        labelEn: 'Career',
        labelBn: 'ক্যারিয়ার',
        slug: 'career',
        descriptionEn: 'Explore career, internship, and volunteer opportunities.',
        descriptionBn: 'চাকরি, ইন্টার্নশিপ ও স্বেচ্ছাসেবার সুযোগ দেখুন।',
        children: [
          {
            labelEn: 'Career Opportunities',
            labelBn: 'চাকরির সুযোগ',
            slug: 'career-opportunities',
            descriptionEn: 'Explore current employment opportunities with our organization.',
            descriptionBn: 'আমাদের সংগঠনে বর্তমানে থাকা চাকরির সুযোগগুলো দেখুন।',
          },
          {
            labelEn: 'Internship Opportunities',
            labelBn: 'ইন্টার্নশীপের সুযোগ',
            slug: 'internship-opportunities',
            descriptionEn: 'Find internships to gain experience supporting our programmes.',
            descriptionBn: 'আমাদের কার্যক্রমে সহায়তার মাধ্যমে অভিজ্ঞতা অর্জনের ইন্টার্নশিপের সুযোগ জানুন।',
          },
          {
            labelEn: 'Volunteer Recruitment',
            labelBn: 'স্বেচ্ছাসেবক নিয়োগ',
            slug: 'volunteer-recruitment',
            descriptionEn: 'Learn how to apply and serve as a volunteer.',
            descriptionBn: 'স্বেচ্ছাসেবক হিসেবে আবেদন ও কাজ করার নিয়ম জানুন।',
          },
        ],
      },
      {
        labelEn: 'Contact',
        labelBn: 'যোগাযোগ',
        slug: 'contact',
        href: '/contact',
        descriptionEn: 'Find our contact details and get in touch with our team.',
        descriptionBn: 'যোগাযোগের তথ্য দেখুন এবং আমাদের দলের সঙ্গে যোগাযোগ করুন।',
      },
    ];

    const createNavigationItem = async (
      item: SeedNavigationItem,
      parentId: string | null = null,
      order = 0,
    ) => {
      const initialLayout =
        item.slug === 'become-a-partner'
          ? (partnerApplicationLayout as Prisma.InputJsonValue)
          : item.slug === 'vision-mission-objectives'
            ? (visionMissionObjectivesLayout as Prisma.InputJsonValue)
          : undefined;
      const menu = await prisma.navigationMenu.create({
        data: {
          labelEn: item.labelEn,
          labelEnKey: item.labelEn.trim().toLowerCase(),
          labelBn: item.labelBn,
          labelBnKey: item.labelBn.trim().toLowerCase() || null,
          descriptionEn: item.descriptionEn,
          descriptionBn: item.descriptionBn,
          href: item.href,
          parentId,
          order,
          page: {
            create: {
              slug: item.slug,
              titleEn: item.labelEn,
              titleBn: item.labelBn,
              bodyEn: item.bodyEn ?? '',
              bodyBn: item.bodyBn ?? '',
              ...(initialLayout
                ? {
                    draftLayout: initialLayout,
                    publishedLayout: initialLayout,
                    publishedAt: new Date(),
                  }
                : {}),
            },
          },
        },
      });
      for (let index = 0; index < (item.children?.length ?? 0); index++) {
        await createNavigationItem(item.children![index], menu.id, index);
      }
    };

    for (let index = 0; index < navigation.length; index++) {
      await createNavigationItem(navigation[index], null, index);
    }
  }

  await seedGeo();

  console.log('==> VBT seed complete');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
