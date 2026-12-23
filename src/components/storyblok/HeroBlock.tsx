import { editableProps } from "@/lib/storyblok-editable";
import { HeroBlockStoryblok } from "@/lib/types/storyblok";
import { SECTION_HEADER_MARGIN, SECTION_PADDING } from "@/lib/layout";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { scrollBehavior } from "@/lib/motion";

interface HeroBlockProps {
  block: HeroBlockStoryblok;
}

export const HeroBlock = ({ block }: HeroBlockProps) => {
  const handlePrimaryCTA = () => {
    if (block.cta_url) {
      if (block.cta_url.startsWith("http")) {
        window.open(block.cta_url, "_blank");
      } else {
        window.location.href = block.cta_url;
      }
    }
  };

  const handleSecondaryCTA = () => {
    if (block.secondary_cta_url) {
      if (block.secondary_cta_url.startsWith("#")) {
        document.getElementById(block.secondary_cta_url.slice(1))?.scrollIntoView({ behavior: scrollBehavior() });
      } else if (block.secondary_cta_url.startsWith("http")) {
        window.open(block.secondary_cta_url, "_blank");
      } else {
        window.location.href = block.secondary_cta_url;
      }
    }
  };

  return (
    <section
      {...editableProps(block)}
      id="home"
      className="relative min-h-screen flex items-center justify-center overflow-hidden bg-linear-to-b/srgb from-background via-secondary/30 to-background"
    >
      {/* Decorative background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 -left-48 w-96 h-96 bg-accent/5 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 -right-48 w-96 h-96 bg-accent/5 rounded-full blur-3xl animate-pulse delay-300" />
      </div>

      <div className={`container relative z-10 px-6 ${SECTION_PADDING}`}>
        <div className="max-w-6xl mx-auto">
          {/* Running head: the tagline as the page's masthead line, with a short
              accent mark beside it rather than a rule under it. Mirrors
              src/components/Hero.tsx, which carries the full rationale. */}
          <p
            className={`${SECTION_HEADER_MARGIN} flex items-center gap-3 text-xs md:text-sm font-medium uppercase tracking-wider text-muted-foreground animate-fade-in-up`}
          >
            <span className="h-0.5 w-8 shrink-0 bg-accent" aria-hidden="true" />
            {block.tagline}
          </p>

          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            {/* Content */}
            <div className="space-y-8 animate-fade-in-up">
              <h1 className="text-fluid-4xl font-bold leading-tight">
                {/* Squiggle underline as a wrapping-safe background (box-decoration-
                    break:clone) around the gradient text, not a child SVG, which
                    background-clip:text would clip in Chrome, and not an absolute
                    SVG, which only underlines the last line when the title wraps.
                    See .underline-squiggle. */}
                <span className="underline-squiggle">
                  <span className="text-gradient-accent">{block.title}</span>
                </span>
              </h1>

              <div
                className="text-fluid-lg text-muted-foreground leading-relaxed prose prose-slate max-w-none"
                dangerouslySetInnerHTML={{ __html: block.description }}
              />

              <div className="flex flex-col sm:flex-row gap-4 pt-4">
                {block.cta_text && block.cta_url && (
                  <Button
                    size="lg"
                    onClick={handlePrimaryCTA}
                    className="bg-accent hover:bg-accent-hover text-accent-foreground shadow-accent hover:shadow-lg transition-all duration-300 group"
                  >
                    {block.cta_text}
                    <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                  </Button>
                )}
                {block.secondary_cta_text && block.secondary_cta_url && (
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={handleSecondaryCTA}
                    // Charcoal on hover: the variant's white hover text is 1.20:1
                    // on the light surface this button hovers to.
                    className="border-2 hover:bg-secondary hover:text-secondary-foreground"
                  >
                    {block.secondary_cta_text}
                  </Button>
                )}
              </div>

              <div className="pt-8 border-t border-border">
                <p className="text-sm text-muted-foreground mb-3">Hi! I'm {block.name}</p>
              </div>
            </div>

            {/* Profile Image */}
            <div className="relative animate-fade-in delay-200">
              <div className="relative aspect-square max-w-lg mx-auto">
                {/* Glow effect */}
                <div className="absolute inset-0 bg-linear-to-br/srgb from-accent/20 to-accent/5 rounded-3xl blur-2xl" />

                {/* Image container */}
                <div className="relative rounded-3xl overflow-hidden shadow-2xl hover-lift">
                  <img
                    src={block.profile_image.filename}
                    alt={block.profile_image.alt || `${block.name} - ${block.title}`}
                    className="w-full h-full object-cover"
                    loading="eager"
                    width="512"
                    height="512"
                  />
                  <div className="absolute inset-0 bg-linear-to-t/srgb from-primary/20 to-transparent" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
