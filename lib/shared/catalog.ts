import { z } from "zod";

export const categoryNames = { casuals: "Casuals", sneakers: "Sneakers", formal: "Formal Shoes" } as const;
export const categorySlug = z.enum(["casuals", "sneakers", "formal"]);
export const slug = z.string().min(1).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const integer = (min: number, max: number) => z.string().regex(/^[1-9][0-9]*$/).transform(Number).pipe(z.number().int().min(min).max(max));
export const filters = z.strictObject({
  category: categorySlug.optional(),
  q: z.string().trim().max(80).optional(),
  size: integer(6, 11).optional(),
  page: integer(1, 10000).optional(),
  sort: z.enum(["featured", "price-asc", "price-desc"]).optional(),
});
export type Filters = z.infer<typeof filters>;
export type ShoeImage = { src: string; alt: string; width: number; height: number };
export type Shoe = {
  slug: string; name: string; categorySlug: keyof typeof categoryNames; colorway: string;
  priceMinor: number; currency: "INR"; featuredRank: number; available: boolean; primaryImage: ShoeImage;
};
export type ShoeDetail = Shoe & {
  description: string; constructionNotes: string; upperMaterial: string; liningMaterial: string;
  insoleMaterial: string; outsoleMaterial: string; closure: string; fit: string; weightGrams: number; care: string;
  images: ShoeImage[]; sizes: { ukSize: number; available: boolean }[];
};

export function selection(input: string | null) {
  return [...new Set((input ?? "").split(",").filter(value => slug.safeParse(value).success))].slice(0, 3);
}

export function compareUrl(shoes: string[]) {
  return `/compare?shoes=${shoes.join(",")}`;
}

export function price(value: number) {
  const fraction = value % 100 === 0 ? 0 : 2;
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR",
    minimumFractionDigits: fraction, maximumFractionDigits: fraction }).format(value / 100);
}
