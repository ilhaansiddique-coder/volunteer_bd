export type Lang = 'en' | 'bn';

export interface PaymentAccountConfig {
  id: string;
  category: 'MOBILE_BANKING' | 'BANK_TRANSFER' | 'CASH';
  provider: string;
  accountTitle: string;
  accountNumber: string;
  accountType?: string;
  branchName?: string;
  routingNumber?: string;
  transferRails?: string;
  instructionsEn?: string;
  instructionsBn?: string;
  enabled: boolean;
}

export interface CmsTextStyle {
  fontFamily?: string;
  titleSize?: string;
  bodySize?: string;
  titleColor?: string;
  bodyColor?: string;
  accentColor?: string;
  bgColor?: string;
  primaryBtnBg?: string;
  primaryBtnText?: string;
  secondaryBtnBg?: string;
  secondaryBtnText?: string;
}

export interface SiteSettings {
  name?: string;
  nameBn?: string;
  sloganEn?: string;
  sloganBn?: string;
  description?: string;
  descriptionBn?: string;
  founded?: number;
  registration?: string;
  chairman?: string;
  email?: string;
  phone?: string;
  addressLine1?: string;
  addressLine2?: string;
  socials?: {
    facebook?: string;
    youtube?: string;
    linkedin?: string;
    twitter?: string;
  };
  footer?: { about?: string };
}

export interface Hero {
  id: string;
  titleEn: string;
  titleBn?: string | null;
  descriptionEn: string;
  descriptionBn?: string | null;
  taglineEn?: string | null;
  taglineBn?: string | null;
  highlightEn?: string | null;
  highlightBn?: string | null;
  ctaPrimaryText: string;
  ctaPrimaryLink: string;
  ctaSecondaryText: string;
  ctaSecondaryLink: string;
  backgroundImage: string;
  style?: CmsTextStyle | null;
}

export interface AboutSection {
  id: string;
  taglineEn?: string | null;
  taglineBn?: string | null;
  titleEn?: string | null;
  titleBn?: string | null;
  contentEn?: string | null;
  contentBn?: string | null;
  image?: string | null;
  items?: Array<{
    icon: string;
    titleEn: string;
    titleBn: string;
    descEn: string;
    descBn: string;
  }>;
  style?: CmsTextStyle | null;
}

export type LeadershipRole = 'CHAIRMAN' | 'SECRETARY';

export interface LeadershipMessage {
  id: string;
  role: LeadershipRole;
  nameEn: string;
  nameBn?: string | null;
  messageEn: string;
  messageBn?: string | null;
  image: string;
  enabled: boolean;
  order: number;
  style?: CmsTextStyle | null;
}

export interface Institution {
  id: string;
  name: string;
  website: string;
  description?: string | null;
  logo?: string | null;
  style?: CmsTextStyle | null;
}

export interface EventTicketTier {
  id: string;
  nameEn: string;
  nameBn?: string;
  price: number;
  capacity?: number | null;
  descriptionEn?: string;
  descriptionBn?: string;
}

export type EventFieldType =
  | 'text'
  | 'textarea'
  | 'select'
  | 'checkbox'
  | 'checkboxes'
  | 'date'
  | 'waiver';

export interface EventFormField {
  id: string;
  type: EventFieldType;
  labelEn: string;
  labelBn?: string;
  placeholder?: string;
  required?: boolean;
  options?: string[];
  tierIds?: string[];
  condition?: {
    fieldId: string;
    operator?: 'equals' | 'not_equals';
    value: string;
  };
}

export interface EventFormSchema {
  requirePhoto?: boolean;
  requireBloodGroup?: boolean;
  requireEmergency?: boolean;
  requireAddress?: boolean;
  requireOrganization?: boolean;
  declarationEn?: string;
  declarationBn?: string;
  tributeEnabled?: boolean;
  newsletterEnabled?: boolean;
  newsletterLabelEn?: string;
  fields: EventFormField[];
}

export interface EventFormTemplate {
  id: string;
  name: string;
  description?: string | null;
  schema: EventFormSchema;
}

export interface Activity {
  id: string;
  slug: string;
  titleEn: string;
  titleBn?: string | null;
  tagEn?: string | null;
  tagBn?: string | null;
  excerptEn?: string | null;
  excerptBn?: string | null;
  contentEn?: string | null;
  contentBn?: string | null;
  image?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  timezone?: string;
  locationType?: string;
  venueName?: string | null;
  venueAddress?: string | null;
  mapUrl?: string | null;
  virtualLink?: string | null;
  registrationEnabled?: boolean;
  registrationDeadline?: string | null;
  capacity?: number | null;
  waitlistEnabled?: boolean;
  ticketTiers?: EventTicketTier[] | null;
  bkashNumber?: string | null;
  formSchema?: EventFormSchema | null;
  fundraisingEnabled?: boolean;
  goalAmount?: string | number | null;
  raisedAmount?: string | number | null;
  allowDonationOnly?: boolean;
  feeCoverageEnabled?: boolean;
  feePercent?: number | null;
  stats?: {
    registeredCount: number;
    waitlistedCount: number;
    tierCounts: Record<string, number>;
    confirmedDonationsTotal: number;
    confirmedRegistrationsTotal: number;
    totalRaised: number;
  };
  featured: boolean;
  style?: CmsTextStyle | null;
}

export interface Fund {
  id: string;
  titleEn: string;
  titleBn?: string | null;
  descriptionEn?: string | null;
  descriptionBn?: string | null;
  target?: string | null;
  raised?: string | null;
  image?: string | null;
  countdownEnabled: boolean;
  endAt?: string | null;
  style?: CmsTextStyle | null;
}

export interface HomeVideo {
  id: string;
  badgeEn?: string | null;
  badgeBn?: string | null;
  titleEn?: string | null;
  titleBn?: string | null;
  youtubeUrl?: string | null;
  style?: CmsTextStyle | null;
}

export interface LandingSection {
  type: 'hero' | 'text' | 'split' | 'cards' | 'cta' | 'gallery' | 'form';
  headingEn?: string;
  headingBn?: string;
  bodyEn?: string;
  bodyBn?: string;
  items?: Array<Record<string, unknown>>;
  buttonLabelEn?: string;
  buttonLabelBn?: string;
  link?: string;
  image?: string;
  googleFormUrl?: string;
  googleFormResponseUrl?: string;
  fbzx?: string;
  requirePayment?: boolean;
  paymentOptions?: Array<{ value: string; labelEn: string; labelBn?: string }>;
  declarationEn?: string;
  declarationBn?: string;
}

export interface LandingPage {
  id: string;
  slug: string;
  titleEn: string;
  titleBn?: string | null;
  subtitleEn?: string | null;
  subtitleBn?: string | null;
  coverPhoto?: string | null;
  sections: LandingSection[] | null;
  published: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface NavigationPage {
  id: string;
  slug: string;
  titleEn: string;
  titleBn?: string | null;
  bodyEn: string;
  bodyBn: string;
  draftLayout?: PageLayout | null;
  publishedLayout?: PageLayout | null;
  publishedAt?: string | null;
}

export type PageBlock =
  | { id: string; type: 'heading'; textEn: string; textBn: string; level: 2 | 3 }
  | { id: string; type: 'eyebrow'; textEn: string; textBn: string }
  | { id: string; type: 'text'; bodyEn: string; bodyBn: string }
  | { id: string; type: 'feature-card'; icon: string; titleEn: string; titleBn: string; bodyEn: string; bodyBn: string }
  | { id: string; type: 'site-facts'; facts: PageSiteFact[] }
  | {
      id: string;
      type: 'image';
      src: string;
      altEn: string;
      altBn: string;
      captionEn: string;
      captionBn: string;
    }
  | { id: string; type: 'button'; labelEn: string; labelBn: string; href: string }
  | {
      id: string;
      type: 'file';
      labelEn: string;
      labelBn: string;
      href: string;
      mimeType: string;
    }
  | { id: string; type: 'video'; titleEn: string; titleBn: string; src: string }
  | {
      id: string;
      type: 'form';
      headingEn: string;
      headingBn: string;
      bodyEn: string;
      bodyBn: string;
      submitLabelEn: string;
      submitLabelBn: string;
      actionId: 'submission.store';
      fields: PageFormField[];
    };

export type PageFactKey = 'founded' | 'registration' | 'chairman';

export interface PageSiteFact {
  key: PageFactKey;
  labelEn: string;
  labelBn: string;
}

export interface PageSiteFacts {
  founded?: number | string | null;
  registration?: string | null;
  chairman?: string | null;
}

export interface PageFormField {
  key: string;
  labelEn: string;
  labelBn: string;
  type: 'text' | 'email' | 'tel' | 'textarea' | 'select';
  required: boolean;
  maxLength: number;
  options?: Array<string | PageFormOption>;
}

export interface PageFormOption {
  value: string;
  labelEn: string;
  labelBn: string;
}

export interface PageColumn {
  id: string;
  span: 3 | 4 | 6 | 8 | 9 | 12;
  blocks: PageBlock[];
}

export interface PageRow {
  id: string;
  columns: PageColumn[];
  gap?: 'normal' | 'wide';
}

export interface PageLayout {
  version: 1;
  rows: PageRow[];
  hero?: {
    variant: 'brand' | 'light';
    titleEn?: string;
    titleBn?: string;
    subtitleEn: string;
    subtitleBn: string;
  };
}

export interface NavigationMenuItem {
  id: string;
  labelEn: string;
  labelBn?: string | null;
  descriptionEn?: string | null;
  descriptionBn?: string | null;
  href?: string | null;
  order: number;
  enabled: boolean;
  parentId?: string | null;
  isGroup?: boolean;
  page: Pick<NavigationPage, 'slug'> | null;
  children: NavigationMenuItem[];
}

export interface GalleryImage {
  id: string;
  titleEn?: string | null;
  titleBn?: string | null;
  category: string;
  image: string;
  style?: CmsTextStyle | null;
}

export interface GalleryData {
  categories: string[];
  images: GalleryImage[];
}

export interface BlogPost {
  id: string;
  slug: string;
  titleEn: string;
  titleBn?: string | null;
  excerptEn?: string | null;
  excerptBn?: string | null;
  contentEn?: string | null;
  contentBn?: string | null;
  image?: string | null;
  author?: string | null;
  publishedAt: string;
  style?: CmsTextStyle | null;
}

export interface Notice {
  id: string;
  titleEn: string;
  titleBn?: string | null;
  contentEn?: string | null;
  contentBn?: string | null;
  publishedAt: string;
  style?: CmsTextStyle | null;
}

export interface Faq {
  id: string;
  questionEn: string;
  questionBn?: string | null;
  answerEn: string;
  answerBn?: string | null;
  style?: CmsTextStyle | null;
}

export interface Product {
  id: string;
  type: string;
  titleEn: string;
  titleBn?: string | null;
  descriptionEn?: string | null;
  descriptionBn?: string | null;
  price?: string | null;
  style?: CmsTextStyle | null;
}

export interface ConnectSection {
  titleEn?: string;
  titleBn?: string;
  subtitleEn?: string;
  subtitleBn?: string;
  items?: Array<{
    icon: string;
    titleEn: string;
    titleBn: string;
    link: string;
    buttonEn: string;
    buttonBn: string;
  }>;
}

export interface ZakatNisab {
  gold: number;
  silver: number;
  currency: string;
  updatedLabel?: string;
}

export interface HomeSlider {
  id: string;
  titleEn?: string | null;
  titleBn?: string | null;
  image: string;
  link?: string | null;
  enabled?: boolean;
  order?: number;
}

export interface SiteBag {
  settings: Record<string, unknown> & { site?: SiteSettings };
  hero: Hero | null;
  about: AboutSection | null;
  leadershipMessages: LeadershipMessage[];
  funds: Fund[];
  videos: HomeVideo[];
  sliders?: HomeSlider[];
  institutions: Institution[];
  products: Product[];
  faqs: Faq[];
}
