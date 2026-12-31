import { StoryblokBlock } from "@/lib/storyblok";
import { editableProps } from "@/lib/storyblok-editable";
import { TestimonialsBlockStoryblok } from "@/lib/types/storyblok";
import { SECTION_HEADER_MARGIN, SECTION_PADDING } from "@/lib/layout";

interface TestimonialsBlockProps {
  block: TestimonialsBlockStoryblok;
}

export const TestimonialsBlock = ({ block }: TestimonialsBlockProps) => {
  if (!block.show_section) {
    return null;
  }

  return (
    <section
      {...editableProps(block)}
      id="testimonials"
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

          {/* Testimonials grid */}
          {block.testimonials && block.testimonials.length > 0 && (
            <div className="grid md:grid-cols-3 gap-8">
              {block.testimonials.map((testimonial, index) => (
                <div
                  key={testimonial._uid}
                  className={`animate-fade-in-up delay-${index * 100}`}
                >
                  <StoryblokBlock block={testimonial} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
