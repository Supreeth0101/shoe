import { notFound } from "next/navigation";
import { Listing, type CatalogPage } from "@/components/listing";
import { categoryNames, categorySlug } from "@/lib/shared/catalog";

type Page = CatalogPage & { params: Promise<{ category: string }> };
export async function generateMetadata({ params }: Page) {
  const parsed = categorySlug.safeParse((await params).category);
  return { title: parsed.success ? categoryNames[parsed.data] : "Collection unavailable" };
}
export default async function Category({ params, searchParams }: Page) {
  const parsed = categorySlug.safeParse((await params).category);
  if (!parsed.success) notFound();
  return <Listing query={await searchParams} category={parsed.data} />;
}
