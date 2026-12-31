import { StoryblokBlock } from "@/lib/storyblok";
import { editableProps } from "@/lib/storyblok-editable";
import { ServicesBlockStoryblok } from "@/lib/types/storyblok";
import { SECTION_HEADER_MARGIN, SECTION_PADDING } from "@/lib/layout";

interface ServicesBlockProps {
  block: ServicesBlockStoryblok;
}

export const ServicesBlock = ({ block }: ServicesBlockProps) => {
  if (!block.show_section) {
    return null;
  }

  return (
    <section
      {...editableProps(block)}
      id="services"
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
              <p className="text-fluid-lg text-muted-foreground whitespace-pre-wrap">
                {block.subheading}
              </p>
            )}
          </div>

          {/* Services grid */}
          {block.services && block.services.length > 0 && (
            <div className="grid lg:grid-cols-3 gap-8">
              {block.services.map((service, index) => (
                <div
                  key={service._uid}
                  className={`animate-fade-in-up delay-${index * 100}`}
                >
                  <StoryblokBlock block={service} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
