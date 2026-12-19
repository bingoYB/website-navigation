import { z } from "zod";

const text = z.string().trim().min(1);
export const siteSchema = z.object({
  name: text,
  url: z.httpUrl().refine((value) => {
    const url = new URL(value);
    return !url.username && !url.password;
  }, "网址不能包含凭据"),
  desc: text,
  icon: z.string().optional(),
  disabled: z.boolean().optional(),
  tag: z.string().optional(),
});
export const groupsSchema = z.array(
  z.object({
    title: text,
    // Stable in-page anchor; absent until the taxonomy migration has run.
    slug: z
      .string()
      .regex(/^[a-z][a-z0-9-]*$/)
      .optional(),
    description: z.string().optional(),
    icon: z.string().optional(),
    item: z.array(siteSchema),
  }),
);
export type Site = z.infer<typeof siteSchema>;
export type Group = z.infer<typeof groupsSchema>[number];
export const categorySchema = z.object({
  id: z.string().regex(/^[a-z][a-z0-9-]*$/),
  title: text,
  icon: z.string().optional(),
  description: z.string().optional(),
  listed: z.boolean().optional(),
  sub: groupsSchema,
});
// Shape returned by the Supabase nav_tree() RPC and stored in data/catalog.json.
export const catalogSchema = z.array(categorySchema);
export type Category = z.infer<typeof categorySchema>;
