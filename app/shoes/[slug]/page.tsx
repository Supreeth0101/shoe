import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { CompareToggle, Gallery, SizePicker } from "@/components/shoe-ui";
import { getShoe } from "@/lib/server/catalog";
import { categoryNames, price, slug } from "@/lib/shared/catalog";

const product = cache(async (value: string) => slug.safeParse(value).success ? getShoe(value) : undefined);
type Page = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Page) {
  const shoe = await product((await params).slug);
  return { title: shoe?.name ?? "Shoe unavailable", description: shoe?.description };
}

export default async function ShoePage({ params }: Page) {
  const shoe = await product((await params).slug);
  if (!shoe) notFound();
  const specs = [
    ["Upper", shoe.upperMaterial], ["Lining", shoe.liningMaterial], ["Insole", shoe.insoleMaterial],
    ["Outsole", shoe.outsoleMaterial], ["Closure", shoe.closure], ["Fit", shoe.fit], ["Weight per shoe", `${shoe.weightGrams} g (UK 8)`],
  ];
  return <div className="wrap page-section">
    <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/shoes">All shoes</Link><span aria-hidden="true">/</span><Link href={`/category/${shoe.categorySlug}`}>{categoryNames[shoe.categorySlug]}</Link><span aria-hidden="true">/</span><span aria-current="page">{shoe.name}</span></nav>
    <div className="product-layout">
      <Gallery shoe={shoe} />
      <section className="product-details">
        <h1>{shoe.name}</h1><p className="product-price">{price(shoe.priceMinor)}</p>
        <p className="muted">{shoe.colorway} <span aria-hidden="true">·</span> {shoe.available ? "In stock" : "Sold out"}</p>
        <p>{shoe.description}</p>
        <SizePicker shoe={shoe} />
        <CompareToggle shoe={shoe} />
      </section>
    </div>
    <section className="construction"><h2>Construction and fit</h2><p>{shoe.constructionNotes}</p>
      <dl>{specs.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <h3>Care</h3><p>{shoe.care}</p>
    </section>
  </div>;
}
