import type { ComponentType } from "react";
import { createApiClient } from "@storyblok/api-client";
import { defineStoryblokBlocks, type StoryblokBlockData } from "@storyblok/react";
import type { StoryblokComponent } from "@/lib/types/storyblok";
import {
  Page,
  HeroBlock,
  AboutBlock,
  StatItem,
  ServicesBlock,
  ServiceItem,
  TestimonialsBlock,
  TestimonialItem,
  PhilosophyBlock,
  PrincipleItem,
  ImpactBlock,
  MetricItem,
} from "@/components/storyblok";

/**
 * Create the Content Delivery API client the Visual Editor preview fetches
 * drafts with.
 *
 * @returns the client, or null if VITE_STORYBLOK_ACCESS_TOKEN is not configured
 */
const createStoryblokClient = () => {
  const accessToken = import.meta.env.VITE_STORYBLOK_ACCESS_TOKEN;

  // Check if access token is configured
  if (!accessToken) {
    console.warn(
      "⚠️ Storyblok access token not found. CMS features will be disabled.\n" +
      "To enable Storyblok:\n" +
      "1. Copy .env.example to .env\n" +
      "2. Add your Storyblok access token to VITE_STORYBLOK_ACCESS_TOKEN\n" +
      "3. Get your token from: Storyblok Dashboard > Settings > Access Tokens"
    );
    return null;
  }

  return createApiClient({
    accessToken,
    region: getStoryblokRegion(), // Use region from environment or default to EU
  });
};

/**
 * The blok registry.
 *
 * The block components import StoryblokBlock from this module, and this module
 * imports them. The circular import is safe: defineStoryblokBlocks calls its
 * function on the first render, after every module has loaded.
 */
const registry = defineStoryblokBlocks(() => ({
  // Register all Storyblok components
  components: {
    page: Page,
    hero_block: HeroBlock,
    about_block: AboutBlock,
    stat_item: StatItem,
    services_block: ServicesBlock,
    service_item: ServiceItem,
    testimonials_block: TestimonialsBlock,
    testimonial_item: TestimonialItem,
    philosophy_block: PhilosophyBlock,
    principle_item: PrincipleItem,
    impact_block: ImpactBlock,
    metric_item: MetricItem,
  },
}));

/**
 * Render one blok through the registry.
 *
 * The SDK types `block` as `StoryblokBlockData`, which carries an
 * `[key: string]: unknown` index signature. Our blok interfaces in
 * `@/lib/types/storyblok` deliberately do NOT (see `storyblok-editable.ts`), so
 * the mismatch is absorbed here, once, instead of at every nested render. The
 * cast is sound at runtime: StoryblokBlock picks the registered component by
 * `component` and passes the block to it unchanged.
 */
export const StoryblokBlock = registry.StoryblokBlock as unknown as ComponentType<{
  block?: StoryblokComponent | StoryblokBlockData;
}>;

/**
 * Check if Storyblok is enabled
 * @returns true if Storyblok access token is configured
 */
export const isStoryblokEnabled = (): boolean => {
  return !!import.meta.env.VITE_STORYBLOK_ACCESS_TOKEN;
};

/**
 * Get Storyblok API region
 * Can be overridden via VITE_STORYBLOK_REGION environment variable
 * @returns "eu" or "us"
 */
export const getStoryblokRegion = (): "eu" | "us" => {
  const region = import.meta.env.VITE_STORYBLOK_REGION;
  return region === "us" ? "us" : "eu";
};

export { createStoryblokClient };
