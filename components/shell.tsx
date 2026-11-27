"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { categoryNames, compareUrl } from "@/lib/shared/catalog";
import { useCompare } from "./compare-provider";

export function CategoryLinks({ current }: { current?: string }) {
  return Object.entries(categoryNames).map(([slug, name]) => <Link key={slug} href={`/category/${slug}`} aria-current={current === `/category/${slug}` ? "page" : undefined}>{name}</Link>);
}

export function Header({ signedIn }: { signedIn: boolean }) {
  const path = usePathname();
  const search = useSearchParams();
  const { items, ready } = useCompare();
  const dialog = useRef<HTMLDialogElement>(null);
  const menu = useRef<HTMLButtonElement>(null);
  const current = path + (search.size ? "?" + search.toString() : "");
  const account = signedIn ? "/account" : `/sign-in?returnTo=${encodeURIComponent(current)}`;
  return <header className="site-header">
    <div className="wrap header-inner">
      <Link className="wordmark" href="/" aria-label="Johnson & Co home">Johnson <i>&amp;</i> Co<span>.</span></Link>
      <nav className="desktop-nav" aria-label="Collections"><CategoryLinks current={path} /></nav>
      <div className="header-actions">
        <Link className="compare-link" href="/compare" aria-current={path === "/compare" ? "page" : undefined}><span className="compare-icon" aria-hidden="true" />Compare{ready && items.length > 0 ? <span className="count">{items.length}</span> : null}</Link>
        <Link className="header-account" href={account}>{signedIn ? "Account" : "Sign in"}</Link>
        <button className="menu-button" ref={menu} type="button" onClick={() => dialog.current?.showModal()}>Menu</button>
      </div>
      <dialog ref={dialog} className="mobile-menu" aria-label="Menu" onClose={() => menu.current?.focus()}>
        <button type="button" className="quiet" onClick={() => dialog.current?.close()} autoFocus>Close</button>
        <nav aria-label="Collections" onClick={() => dialog.current?.close()}><CategoryLinks current={path} /><Link href={account}>{signedIn ? "Account" : "Sign in"}</Link></nav>
      </dialog>
    </div>
  </header>;
}

export function CompareTray() {
  const { items, ready, change } = useCompare();
  const path = usePathname();
  const [products, setProducts] = useState<{ slug: string; name: string }[]>([]);
  const active = ready && items.length > 0 && !["/compare", "/sign-in", "/account", "/privacy"].includes(path);
  const list = items.join(",");
  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    fetch(`/api/compare?shoes=${list}`, { signal: controller.signal })
      .then(response => response.ok ? response.json() : null).then(result => { if (result) setProducts(result.items); }).catch(() => undefined);
    return () => controller.abort();
  }, [active, list]);
  if (!active) return null;
  return <aside className="compare-tray" aria-label="Selected shoes">
    <strong>{items.length} of 3 selected</strong>
    <div className="tray-items">{items.map(slug => {
      const name = products.find(item => item.slug === slug)?.name ?? slug.replaceAll("-", " ").replace(/\b\w/g, c => c.toUpperCase());
      return <button key={slug} type="button" className="tray-chip" aria-label={`Remove ${name}`} onClick={() => change(items.filter(item => item !== slug))}>{name} <span aria-hidden="true">×</span></button>;
    })}</div>
    <button type="button" className="quiet" onClick={() => change([])}>Clear all</button>
    {items.length > 1 ? <Link className="button" href={compareUrl(items)}>View comparison</Link> : <button className="button" disabled>View comparison</button>}
  </aside>;
}
