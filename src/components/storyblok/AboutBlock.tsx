import { StoryblokBlock } from "@/lib/storyblok";
import { editableProps } from "@/lib/storyblok-editable";
import { AboutBlockStoryblok } from "@/lib/types/storyblok";
import { SECTION_HEADER_MARGIN, SECTION_PADDING } from "@/lib/layout";

interface AboutBlockProps {
  block: AboutBlockStoryblok;
}

export const AboutBlock = ({ block }: AboutBlockProps) => {
  if (!block.show_section) {
    return null;
  }

  return (
    <section
      {...editableProps(block)}
      id="about"
      className={`${SECTION_PADDING} bg-background`}
    >
      <div className="container px-6">
        <div className="max-w-6xl mx-auto">
          {/* Section header */}
          <div className={`text-center max-w-3xl mx-auto ${SECTION_HEADER_MARGIN} animate-fade-in-up`}>
            {block.heading && (
              <h2 className="text-fluid-3xl font-bold mb-6">{block.heading}</h2>
            )}
            {block.subheading && (
              <p className="text-fluid-base text-muted-foreground mb-4">{block.subheading}</p>
            )}
            {block.content && (
              <div
                className="text-fluid-lg text-muted-foreground leading-relaxed prose prose-slate max-w-none"
                dangerouslySetInnerHTML={{ __html: block.content }}
              />
            )}
          </div>

          {/* Image */}
          {block.image && (
            <div className="mb-12 animate-fade-in-up delay-100">
              <img
                src={block.image.filename}
                alt={block.image.alt || block.heading || "About"}
                className="w-full max-w-2xl mx-auto rounded-2xl shadow-xl"
              />
            </div>
          )}

          {/* Stats */}
          {block.stats && block.stats.length > 0 && (
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {block.stats.map((stat) => (
                <StoryblokBlock block={stat} key={stat._uid} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
