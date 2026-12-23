import { StoryblokBlock } from "@/lib/storyblok";
import { editableProps } from "@/lib/storyblok-editable";
import { PhilosophyBlockStoryblok } from "@/lib/types/storyblok";
import { SECTION_HEADER_MARGIN, SECTION_PADDING } from "@/lib/layout";

interface PhilosophyBlockProps {
  block: PhilosophyBlockStoryblok;
}

export const PhilosophyBlock = ({ block }: PhilosophyBlockProps) => {
  if (!block.show_section) {
    return null;
  }

  return (
    <section
      {...editableProps(block)}
      id="philosophy"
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
            {block.content && (
              <div
                className="mt-6 text-fluid-base text-muted-foreground leading-relaxed prose prose-slate max-w-none"
                dangerouslySetInnerHTML={{ __html: block.content }}
              />
            )}
          </div>

          {/* Principles */}
          {block.principles && block.principles.length > 0 && (
            <div className="space-y-8">
              {block.principles.map((principle, index) => (
                <div
                  key={principle._uid}
                  className={`group animate-fade-in-up delay-${index * 100}`}
                >
                  <div className="relative">
                    {/* Connecting line (except for last item) */}
                    {index < block.principles!.length - 1 && (
                      <div className="absolute left-8 top-24 w-0.5 h-16 bg-linear-to-b/srgb from-border to-transparent hidden md:block" />
                    )}
                    <StoryblokBlock block={principle} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
