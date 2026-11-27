"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { type Shoe, type ShoeDetail, price } from "@/lib/shared/catalog";
import { useCompare } from "./compare-provider";

export function CompareToggle({ shoe }: { shoe: Shoe }) {
  const { items, ready, toggle } = useCompare();
  const checked = items.includes(shoe.slug);
  return <button type="button" className="compare-toggle" disabled={!ready} onClick={() => toggle(shoe.slug)}
    aria-pressed={checked} aria-label={`Compare ${shoe.name}`}>
    <span aria-hidden="true">{checked ? "✓" : "+"}</span> {checked ? "Added to compare" : "Compare"}
  </button>;
}

export function ShoeCard({ shoe }: { shoe: Shoe }) {
  return <article className="shoe-card">
    <Link href={`/shoes/${shoe.slug}`} className="card-photo" aria-label={shoe.name}>
      <Image {...shoe.primaryImage} alt={shoe.primaryImage.alt} sizes="(max-width:639px) 100vw, (max-width:1023px) 50vw, 33vw" />
    </Link>
    <div className="card-body">
      <div className="card-title"><h2><Link href={`/shoes/${shoe.slug}`}>{shoe.name}</Link></h2><strong>{price(shoe.priceMinor)}</strong></div>
      <p>{shoe.colorway}</p>
      <div className="card-actions"><span className={shoe.available ? "stock" : "sold-out"}>{shoe.available ? "In stock" : "Sold out"}</span><CompareToggle shoe={shoe} /></div>
    </div>
  </article>;
}

export function Gallery({ shoe }: { shoe: ShoeDetail }) {
  const [active, setActive] = useState(0);
  const labels = ["Overview", "Upper detail", "Sole detail"];
  return <div>
    <div className="gallery-main"><Image {...shoe.images[active]} alt={shoe.images[active].alt} sizes="(max-width:1023px) 100vw, 55vw" loading="eager" /></div>
    <div className="gallery-nav" aria-label="Shoe photos">{shoe.images.map((image, index) => (
      <button key={image.src} className="gallery-thumb" type="button" aria-pressed={active === index} aria-label={labels[index]} onClick={() => setActive(index)}>
        <Image {...image} alt="" sizes="90px" />
      </button>
    ))}</div>
  </div>;
}

export function SizePicker({ shoe }: { shoe: ShoeDetail }) {
  const [selected, setSelected] = useState<number>();
  return <fieldset className="size-picker">
    <legend>UK size{selected ? ` · ${selected} selected` : ""}</legend>
    <div className="size-grid">{shoe.sizes.map(size => <button key={size.ukSize} type="button" disabled={!size.available} aria-pressed={selected === size.ukSize}
      aria-label={`UK size ${size.ukSize}${size.available ? "" : ", unavailable"}`} onClick={() => setSelected(size.ukSize)}>{size.ukSize}</button>)}</div>
    <p className="muted">{shoe.available ? "Crossed-out sizes are unavailable." : "All sizes are currently sold out."}</p>
  </fieldset>;
}
