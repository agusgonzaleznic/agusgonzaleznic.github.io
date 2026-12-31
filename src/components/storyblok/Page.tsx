import { StoryblokBlock } from "@/lib/storyblok";
import { editableProps } from "@/lib/storyblok-editable";
import { Helmet } from "react-helmet";
import { PageStoryblok } from "@/lib/types/storyblok";

interface PageProps {
  block: PageStoryblok;
}

export const Page = ({ block }: PageProps) => {
  return (
    <div {...editableProps(block)}>
      {/* SEO metadata */}
      {block.seo_title && (
        <Helmet>
          <title>{block.seo_title}</title>
          {block.seo_description && (
            <meta name="description" content={block.seo_description} />
          )}
          {block.og_image && (
            <>
              <meta property="og:image" content={block.og_image.filename} />
              <meta name="twitter:image" content={block.og_image.filename} />
            </>
          )}
        </Helmet>
      )}

      {/* Render nested blocks */}
      <div className="min-h-screen">
        {block.body?.map((nestedBlok) => (
          <StoryblokBlock block={nestedBlok} key={nestedBlok._uid} />
        ))}
      </div>
    </div>
  );
};
