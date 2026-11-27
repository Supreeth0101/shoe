"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { categoryNames, compareUrl, price, selection, type ShoeDetail } from "@/lib/shared/catalog";
import { useCompare } from "./compare-provider";

type Data = { items: ShoeDetail[]; missingSlugs: string[] };
const rows: [string, (item: ShoeDetail) => string][] = [
  ["Price", s => price(s.priceMinor)], ["Category", s => categoryNames[s.categorySlug]], ["Colorway", s => s.colorway],
  ["Upper", s => s.upperMaterial], ["Lining", s => s.liningMaterial], ["Insole", s => s.insoleMaterial], ["Outsole", s => s.outsoleMaterial],
  ["Closure", s => s.closure], ["Fit", s => s.fit], ["Weight per shoe", s => `${s.weightGrams} g (UK 8)`],
  ["Available UK sizes", s => s.sizes.filter(size => size.available).map(size => size.ukSize).join(", ") || "Sold out"], ["Care", s => s.care],
];

export function Comparison() {
  const params = useSearchParams();
  const encoded = params.get("shoes");
  const { ready, items, change } = useCompare();
  const desired = (encoded === null ? items : selection(encoded)).join(",");
  const [result, setResult] = useState<{ for: string; data?: Data; failed?: true }>();
  const [attempt, retry] = useState(0);
  const [missing, setMissing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showLink, setShowLink] = useState(false);
  useEffect(() => {
    if (!ready || !desired) return;
    const controller = new AbortController();
    fetch(`/api/compare?shoes=${desired}`, { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error("Comparison unavailable");
      const data: Data = await response.json();
      if (!controller.signal.aborted) {
        setResult({ for: desired, data });
        if (data.missingSlugs.length) setMissing(true);
      }
    }).catch(() => { if (!controller.signal.aborted) setResult({ for: desired, failed: true }); });
    return () => controller.abort();
  }, [ready, desired, attempt]);

  const loaded = result?.for === desired ? result.data : undefined;
  const surviving = loaded?.items.map(shoe => shoe.slug).join(",");
  useEffect(() => {
    if (!ready || (desired && surviving === undefined)) return;
    const canonical = surviving ?? "";
    if (items.join(",") !== canonical) change(canonical ? canonical.split(",") : []);
    const url = compareUrl(canonical ? canonical.split(",") : []);
    if ((encoded !== null || canonical) && location.pathname + location.search !== url) {
      history.replaceState(null, "", url);
    }
  }, [ready, desired, surviving, encoded, items, change]);

  function update(values: string[]) {
    change(values);
    setCopied(false);
    setShowLink(false);
    setMissing(false);
    if (loaded) setResult({ for: values.join(","), data: { items: loaded.items.filter(item => values.includes(item.slug)), missingSlugs: [] } });
    history.replaceState(null, "", compareUrl(values));
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(location.origin + compareUrl(loaded!.items.map(item => item.slug)));
      setCopied(true);
    } catch { setShowLink(true); }
  }
  if (!ready || (desired && result?.for !== desired)) return <p role="status">Loading comparison…</p>;
  if (desired && result?.failed) return <div className="empty-state"><h2>We couldn’t load the comparison.</h2><button className="button" onClick={() => { setResult(undefined); retry(value => value + 1); }}>Retry</button></div>;
  const shoes = loaded?.items ?? [];
  return <>
    {missing && <p className="notice" role="status">One or more shoes are no longer in the catalog.</p>}
    {!!shoes.length && <div className="compare-toolbar"><p>{shoes.length} {shoes.length === 1 ? "shoe" : "shoes"} selected</p>
      <div><button type="button" className="quiet" onClick={() => update([])}>Clear all</button>
        {shoes.length > 1 && <button type="button" className="button" onClick={copy}>{copied ? "Link copied" : "Copy link"}</button>}</div>
    </div>}
    {showLink && <label className="share-fallback">Select and copy this link<input aria-label="Comparison link" readOnly value={location.origin + compareUrl(shoes.map(shoe => shoe.slug))} onFocus={event => event.target.select()} /></label>}
    {shoes.length < 2 && <div className="empty-state">
      <h2>{shoes.length ? "Add one more shoe" : "Start with two shoes"}</h2><p>Use Compare on any shoe to build your shortlist.</p>
      {!!shoes.length && <p><Link href={`/shoes/${shoes[0].slug}`}>{shoes[0].name}</Link> · {price(shoes[0].priceMinor)} <button className="quiet" aria-label={`Remove ${shoes[0].name}`} onClick={() => update([])}>Remove</button></p>}
      <Link className="button" href="/shoes">Browse shoes</Link>
    </div>}
    {shoes.length > 1 && <>
      <p className="scroll-tip muted">Scroll the table to see more details.</p>
      <div className="compare-scroll" tabIndex={0} role="region" aria-label="Shoe comparison table">
        <table className="compare-table">
          <thead><tr><th scope="col">Details</th>{shoes.map(shoe => <th key={shoe.slug} scope="col">
            <Link href={`/shoes/${shoe.slug}`}><Image {...shoe.primaryImage} alt={shoe.primaryImage.alt} sizes="26vw" /><span>{shoe.name}</span></Link>
            <button className="quiet" aria-label={`Remove ${shoe.name}`} onClick={() => update(shoes.filter(item => item.slug !== shoe.slug).map(item => item.slug))}>Remove</button>
          </th>)}</tr></thead>
          <tbody>{rows.map(([label, display]) => <tr key={label}><th scope="row">{label}</th>{shoes.map(shoe => <td key={shoe.slug}>{display(shoe)}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </>}
  </>;
}
