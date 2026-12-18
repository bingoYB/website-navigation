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
    icon: z.string().optional(),
    item: z.array(siteSchema),
  }),
);
export type Site = z.infer<typeof siteSchema>;
export type Group = z.infer<typeof groupsSchema>[number];
