import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import { useStoryblokState, type Story } from "@storyblok/react";
import { createStoryblokClient, StoryblokBlock } from "@/lib/storyblok";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { RichText } from "@/components/blog/RichText";
import { storyblokImage, type BlogImage, type RichtextNode } from "@/lib/richtext";
import { SOURCE_LOCALE } from "@/i18n/locales";
import { CoverImage } from "@/components/blog/CoverImage";
import type { PageBlock, PageContent, PagePreviewProps } from "@/lib/pages";
// The real production page wrappers: rendered (fed the draft) so a page
// preview is pixel-identical to the live site instead of the divergent bloks.
import Index from "@/pages/Index";
import About from "@/pages/About";
import Services from "@/pages/Services";
import Impact from "@/pages/Impact";
import Faq from "@/pages/Faq";
import Contact from "@/pages/Contact";
import Links from "@/pages/Links";
import Philosophy from "@/pages/Philosophy";

// Create the Storyblok API client HERE rather than in main.tsx: this module is
// only ever reached via the lazily-imported /preview/* route, so the SDK, the
// client and all 15 block components (registered in @/lib/storyblok) stay off
// every other page's critical path. Null when no access token is configured.
const storyblokApi = createStoryblokClient();

interface StoryblokPageProps {
  /** The story's full_slug, e.g. "blog/my-post" or "pages/philosophy". */
  slug?: string;
}

// The blog_post fields the preview reads off the LIVE (bridge-updated) story.
interface BlogPostContent {
  component?: string;
  title?: string;
  body?: RichtextNode | null;
  cover_image?: BlogImage | null;
  published_date?: string;
}

const Shell = ({ children }: { children: ReactNode }) => (
  <>
    <Navigation />
    {children}
    <Footer />
  </>
);

const Centered = ({ children }: { children: ReactNode }) => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="text-center max-w-md px-6">{children}</div>
  </div>
);

// Render a live blog_post draft with the SAME RichText renderer + article
// container the production /blog/:slug page uses, so the preview matches what
// ships. Page stories render through <StoryblokBlock> (the blok registry)
// instead; see the dispatch in StoryblokPage below.
const BlogPostPreview = ({ content }: { content: BlogPostContent }) => {
  const cover = content.cover_image?.filename ? content.cover_image : null;
  return (
    <main className="pt-16">
      <article className="bg-background">
        <div className="container px-6 py-16 md:py-24">
          <div className="mx-auto max-w-3xl">
            <header className="mb-10">
              <h1 className="mb-6 text-fluid-3xl font-bold leading-tight">{content.title}</h1>
              {content.published_date && (
                <p className="text-sm text-muted-foreground">{content.published_date}</p>
              )}
            </header>
            {cover && (
              <figure className="mb-12">
                <CoverImage image={cover} fallbackAlt={content.title || ""} priority />
              </figure>
            )}
            <div className="max-w-[70ch]">
              <RichText
                  document={content.body ?? null}
                  // The Visual Editor preview has no locale prefix in its URL and
                  // renders the draft as authored, which is the English source.
                  // Stated rather than defaulted, so the choice is visible.
                  locale={SOURCE_LOCALE}
                />
            </div>
          </div>
        </div>
      </article>
    </main>
  );
};

// story.slug → the real production page component. Rendered with the draft as
// previewContent, so a page preview matches prod exactly (no divergent bloks).
const PAGE_WRAPPERS: Record<string, ComponentType<PagePreviewProps>> = {
  home: Index,
  about: About,
  services: Services,
  impact: Impact,
  faq: Faq,
  contact: Contact,
  philosophy: Philosophy,
  links: Links,
};

// Map a live (bridge-updated) `page` story to the PageContent shape the real
// wrappers read via getPageContent; mirrors mapPage in scripts/lib.
const pageContentFromStory = (story: Story): PageContent => {
  const c = story.content as unknown as {
    seo_title?: string;
    seo_description?: string;
    og_image?: { filename?: string } | null;
    body?: PageBlock[];
  };
  return {
    slug: story.slug,
    seo_title: c.seo_title ?? "",
    seo_description: c.seo_description ?? "",
    og_image: c.og_image?.filename ?? "",
    blocks: Array.isArray(c.body) ? c.body : [],
  };
};

/**
 * Storyblok Visual Editor preview host (dev-only; excluded from prerender).
 *
 * The Visual Editor loads {preview URL}/{story.full_slug} in an iframe. With
 * the Dev environment set to https://localhost:8080/preview/, that becomes
 * /preview/blog/<slug> or /preview/pages/<slug>. The App route captures the
 * full_slug (splat) and passes it here. We fetch the DRAFT once for the first
 * paint, then useStoryblokState subscribes to the bridge for live edits, and
 * dispatch by content type: blog_post → the blog article render, everything
 * else → the registered blok components.
 *
 * Requires VITE_STORYBLOK_ACCESS_TOKEN (a draft-capable preview token) in
 * .env.development.local, loaded by `vite` in dev, never by a prod build.
 */
export const StoryblokPage = ({ slug = "home" }: StoryblokPageProps) => {
  const [initialStory, setInitialStory] = useState<Story | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const fetchStory = async () => {
      if (!storyblokApi) {
        setError(
          "Storyblok is disabled. Set VITE_STORYBLOK_ACCESS_TOKEN in .env.development.local, then restart the dev server.",
        );
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const { data, error: apiError } = await storyblokApi.stories.get(slug, {
          query: { version: "draft" },
        });
        // The client returns errors (a 404, a refused token) instead of throwing.
        if (apiError || !data) throw apiError ?? new Error("empty response");
        if (!cancelled) {
          setInitialStory(data.story as Story);
          setError(null);
        }
      } catch {
        if (!cancelled) {
          setError(`Couldn't load draft "${slug}". Check the slug and that the token can read drafts.`);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchStory();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <Centered>
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent mx-auto mb-4" />
        <p className="text-muted-foreground">Loading draft from Storyblok…</p>
      </Centered>
    );
  }

  if (error || !initialStory) {
    return (
      <Centered>
        <h1 className="text-2xl font-bold mb-4">Preview unavailable</h1>
        <p className="text-muted-foreground mb-6">{error || "The requested story could not be loaded."}</p>
        <a href="/" className="text-accent-hover hover:underline font-medium">
          Return to homepage
        </a>
      </Centered>
    );
  }

  // Keyed by story so a new slug starts a fresh bridge subscription.
  return <LivePreview key={initialStory.uuid ?? slug} initialStory={initialStory} />;
};

// useStoryblokState needs a loaded story, so it lives in this child, which
// renders only once the draft is in. It subscribes to the bridge and returns
// the latest story on every change in the Visual Editor.
const LivePreview = ({ initialStory }: { initialStory: Story }) => {
  const story = useStoryblokState(initialStory);

  const component = (story.content as unknown as { component?: string })?.component;

  if (component === "blog_post") {
    return (
      <Shell>
        <BlogPostPreview content={story.content as unknown as BlogPostContent} />
      </Shell>
    );
  }

  if (component === "page") {
    const pageContent = pageContentFromStory(story);
    const Wrapper = PAGE_WRAPPERS[pageContent.slug];
    // Real wrappers render their own Navigation/Footer (via SeoPage), so no
    // <Shell> here: this is the exact production page fed the live draft.
    if (Wrapper) return <Wrapper previewContent={pageContent} />;
  }

  // Unknown component, or a page slug with no wrapper: fall back to the blok
  // registry so something still renders.
  return (
    <Shell>
      <StoryblokBlock block={story.content} />
    </Shell>
  );
};
