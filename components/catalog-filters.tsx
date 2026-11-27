"use client";

import { useRouter } from "next/navigation";
import type { Filters } from "@/lib/shared/catalog";

export function CatalogFilters({ path, applied }: { path: string; applied: Filters }) {
  const router = useRouter();
  function navigate(form: HTMLFormElement, search: boolean) {
    const values = new FormData(form);
    const q = search ? String(values.get("q") ?? "").trim() : applied.q;
    const size = values.get("size");
    const sort = values.get("sort");
    const query = new URLSearchParams();
    if (q) query.set("q", q);
    if (size) query.set("size", String(size));
    if (sort && sort !== "featured") query.set("sort", String(sort));
    router.push(path + (query.size ? "?" + query : ""), { scroll: false });
  }
  return <form className="filters" action={path} method="get" onSubmit={event => {
    event.preventDefault();
    navigate(event.currentTarget, true);
  }}>
    <div className="search-control"><label htmlFor="q">Search shoes</label><div>
      <input id="q" name="q" type="search" maxLength={80} defaultValue={applied.q} placeholder="Name, color or material" />
      <button className="button" type="submit">Search</button>
    </div></div>
    <div><label htmlFor="size">UK size</label><select id="size" name="size" defaultValue={applied.size ?? ""} onChange={e => e.target.form && navigate(e.target.form, false)}>
      <option value="">Any size</option>{[6, 7, 8, 9, 10, 11].map(size => <option value={size} key={size}>{size}</option>)}
    </select></div>
    <div><label htmlFor="sort">Sort by</label><select id="sort" name="sort" defaultValue={applied.sort ?? "featured"} onChange={e => e.target.form && navigate(e.target.form, false)}>
      <option value="featured">Featured</option><option value="price-asc">Price low to high</option><option value="price-desc">Price high to low</option>
    </select></div>
  </form>;
}
