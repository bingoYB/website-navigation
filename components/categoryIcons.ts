import {
  CodeXml,
  Coffee,
  Lightbulb,
  Newspaper,
  Palette,
  Popcorn,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export const categoryIcons: Record<string, LucideIcon | undefined> = {
  tools: Wrench,
  dev: CodeXml,
  design: Palette,
  study: Lightbulb,
  news: Newspaper,
  life: Coffee,
  films: Popcorn,
};
