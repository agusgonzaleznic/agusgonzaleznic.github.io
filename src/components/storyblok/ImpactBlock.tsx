import { StoryblokBlock } from "@/lib/storyblok";
import { editableProps } from "@/lib/storyblok-editable";
import { ImpactBlockStoryblok } from "@/lib/types/storyblok";
import { SECTION_HEADER_MARGIN, SECTION_PADDING } from "@/lib/layout";

interface ImpactBlockProps {
  block: ImpactBlockStoryblok;
}

export const ImpactBlock = ({ block }: ImpactBlockProps) => {
  if (!block.show_section) {
    return null;
  }

  return (
    <section
      {...editableProps(block)}
      id="impact"
      className={`${SECTION_PADDING} bg-linear-to-b/srgb from-background via-secondary/30 to-background`}
    >
      <div className="container px-6">
        <div className="max-w-6xl mx-auto">
          {/* Section header */}
          <div className={`text-center max-w-3xl mx-auto ${SECTION_HEADER_MARGIN} animate-fade-in-up`}>
            {block.heading && (
              <h2 className="text-fluid-3xl font-bold mb-6">{block.heading}</h2>
            )}
            {block.subheading && (
              <p className="text-fluid-lg text-muted-foreground whitespace-pre-wrap">
                {block.subheading}
              </p>
            )}
          </div>

          {/* Metrics grid */}
          {block.metrics && block.metrics.length > 0 && (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {block.metrics.map((metric, index) => (
                <div
                  key={metric._uid}
                  className={`animate-fade-in-up delay-${index * 100}`}
                >
                  <StoryblokBlock block={metric} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
