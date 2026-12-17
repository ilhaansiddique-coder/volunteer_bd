import { HomeHero } from "@/components/home/hero";
import { ImageSlider } from "@/components/home/image-slider";
import { HomeAbout } from "@/components/home/about-section";
import { ActivitiesSection } from "@/components/home/activities-section";
import { LeadershipMessagesSection } from "@/components/home/leadership-messages-section";
import { FundsSection } from "@/components/home/funds-section";
import { VideoSection } from "@/components/home/video-section";
import { ConnectSection } from "@/components/home/connect-section";
import { GallerySection } from "@/components/home/gallery-section";
import { BlogSection } from "@/components/home/blog-section";
import { NewsletterSection } from "@/components/home/newsletter-section";
import {
  getActivities,
  getBlogs,
  getGallery,
  getSiteBag,
} from "@/lib/get-site";
import type { ConnectSection as ConnectSectionData } from "@/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [bag, activities, gallery, blogs] = await Promise.all([
    getSiteBag(),
    getActivities(),
    getGallery(),
    getBlogs(),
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
      <GallerySection images={gallery.images} />
      <BlogSection posts={blogs} />
      <NewsletterSection />
    </>
  );
}
