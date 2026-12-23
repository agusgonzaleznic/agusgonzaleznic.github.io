import { editableProps } from "@/lib/storyblok-editable";
import { MetricItemStoryblok } from "@/lib/types/storyblok";
import { Card } from "@/components/ui/card";
import * as LucideIcons from "lucide-react";

interface MetricItemProps {
  block: MetricItemStoryblok;
}

export const MetricItem = ({ block }: MetricItemProps) => {
  const IconComponent = block.icon
    ? (LucideIcons[block.icon as keyof typeof LucideIcons] as React.ElementType)
    : null;

  return (
    <Card
      {...editableProps(block)}
      className="p-6 hover-lift border-2 hover:border-accent/30 transition-all duration-300"
    >
      <div className="flex items-start gap-4">
        {IconComponent && (
          <div className="shrink-0 w-12 h-12 rounded-lg bg-accent/10 flex items-center justify-center">
            <IconComponent className="w-6 h-6 text-accent" strokeWidth={2} />
          </div>
        )}
        <div className="flex-1">
          <div className="text-3xl font-bold text-accent mb-1">{block.value}</div>
          <div className="text-sm font-medium text-foreground mb-2">{block.label}</div>
          {block.description && (
            <p className="text-xs text-muted-foreground leading-relaxed">
              {block.description}
            </p>
          )}
        </div>
      </div>
    </Card>
  );
};
