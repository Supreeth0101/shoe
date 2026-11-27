import Image from "next/image";
import Link from "next/link";
import { categories } from "@/db/catalog";
import { getShoe } from "@/lib/server/catalog";
import { price } from "@/lib/shared/catalog";

export default async function Home() {
  const featured = await getShoe("alder-court");
  return <div className="wrap home">
    <section className="hero" aria-labelledby="home-title">
      <div className="hero-copy">
        <h1 id="home-title">Find your<br className="desktop-break" /> <em>next pair.</em></h1>
        <p>Explore casuals, sneakers and formal shoes. Find the details that make a pair right for you.</p>
        <Link className="button" href="/shoes">Browse all shoes</Link>
      </div>
      {featured && <Link href={`/shoes/${featured.slug}`} className="hero-photo">
        <Image {...featured.primaryImage} alt={featured.primaryImage.alt} sizes="(max-width:1023px) 100vw, 55vw" loading="eager" fetchPriority="high" />
        <div className="hero-caption"><span>{featured.name}</span><strong>{price(featured.priceMinor)}</strong></div>
      </Link>}
    </section>
    <section className="collections" aria-labelledby="collection-title">
      <div className="section-heading"><h2 id="collection-title">Explore the collections</h2><Link href="/shoes">View all shoes</Link></div>
      <div className="collection-grid">{categories.map(category => <Link className="collection-card" href={`/category/${category.slug}`} key={category.slug}>
        <div className="collection-photo"><Image src={`/images/shoes/${category.image}/overview.webp`} alt="" width={1100} height={1100} sizes="(max-width:639px) 100vw, 33vw" /></div>
        <h3>{category.name}</h3>
      </Link>)}</div>
    </section>
  </div>;
}
