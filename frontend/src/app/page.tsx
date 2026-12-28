import { HomeHero } from "@/components/home/hero";
import { ImageSlider } from "@/components/home/image-slider";
import { HomeAbout } from "@/components/home/about-section";
import { ActivitiesSection } from "@/components/home/activities-section";
import { LeadershipMessagesSection } from "@/components/home/leadership-messages-section";
import { FundsSection } from "@/components/home/funds-section";
import { VideoSection } from "@/components/home/video-section";
import { ConnectSection } from "@/components/home/connect-section";
import { AlbumGallerySection } from "@/components/home/album-gallery-section";
import { BlogSection } from "@/components/home/blog-section";
import { PartnerCarousel } from "@/components/partner-carousel";
import {
  getActivities,
  getBlogs,
  getSiteBag,
} from "@/lib/get-site";
import { getServerLang } from "@/lib/server-lang";
import type { ConnectSection as ConnectSectionData } from "@/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [bag, activities, blogs, lang] = await Promise.all([
    getSiteBag(),
    getActivities(),
    getBlogs(),
    getServerLang(),
  ]);

  const connect = bag.settings?.connect as ConnectSectionData | undefined;

  return (
    <>
      <HomeHero hero={bag.hero} />
      <ImageSlider sliders={bag.sliders} />
      <HomeAbout about={bag.about} />
      <ActivitiesSection activities={activities} />
      <LeadershipMessagesSection messages={bag.leadershipMessages ?? []} />
      <FundsSection funds={bag.funds} />
      <VideoSection videos={bag.videos} />
      <ConnectSection connect={connect ?? null} />
      <AlbumGallerySection />
      <BlogSection posts={blogs} />
      <PartnerCarousel partners={bag.institutions} lang={lang} />
    </>
  );
}
