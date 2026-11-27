import { Listing, type CatalogPage } from "@/components/listing";
export const metadata = { title: "All shoes" };
export default async function Page({ searchParams }: CatalogPage) {
  return <Listing query={await searchParams} />;
}
