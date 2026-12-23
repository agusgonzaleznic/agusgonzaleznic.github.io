import { editableProps } from "@/lib/storyblok-editable";
import { TestimonialItemStoryblok } from "@/lib/types/storyblok";
import { Card } from "@/components/ui/card";
import { Quote, Star } from "lucide-react";

interface TestimonialItemProps {
  block: TestimonialItemStoryblok;
}

export const TestimonialItem = ({ block }: TestimonialItemProps) => {
  return (
    <Card
      {...editableProps(block)}
      className="p-8 hover-lift border-2 hover:border-accent/30 transition-all duration-300 relative"
    >
      {/* Quote icon */}
      <div className="absolute -top-4 left-8 w-12 h-12 rounded-full bg-accent flex items-center justify-center shadow-md">
        <Quote className="w-6 h-6 text-accent-foreground" fill="currentColor" />
      </div>

      <div className="pt-6">
        {/* Rating */}
        {block.rating && (
          <div className="flex gap-1 mb-4">
            {Array.from({ length: block.rating }).map((_, i) => (
              <Star
                key={i}
                className="w-4 h-4 text-accent fill-accent"
              />
            ))}
          </div>
        )}

        {/* Quote */}
        <p className="text-foreground leading-relaxed mb-8 italic">
          "{block.quote}"
        </p>

        {/* Author info */}
        <div className="flex items-center gap-4">
          {block.author_image ? (
            <img
              src={block.author_image.filename}
              alt={block.author_image.alt || block.author_name}
              className="w-12 h-12 rounded-full object-cover"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-linear-to-br/srgb from-accent to-accent-hover flex items-center justify-center text-accent-foreground font-bold">
              {block.author_name
                .split(" ")
                .map((n) => n[0])
                .join("")
                .toUpperCase()
                .slice(0, 2)}
            </div>
          )}
          <div>
            <p className="font-medium text-foreground">{block.author_name}</p>
            <p className="text-sm text-muted-foreground">
              {block.author_role}
              {block.author_company && ` • ${block.author_company}`}
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
};
