"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { selection } from "@/lib/shared/catalog";

type CompareContext = { items: string[]; ready: boolean; change: (values: string[]) => void; toggle: (value: string) => void };
const Context = createContext<CompareContext | null>(null);
const key = "jc.compare.v1";

export function CompareProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    function read() {
      try {
        const stored: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
        setItems(Array.isArray(stored) ? selection(stored.filter(value => typeof value === "string").join(",")) : []);
      } catch { setItems([]); }
      setReady(true);
    }
    read();
    function sync(event: StorageEvent) { if (event.key === key) read(); }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  function change(values: string[]) {
    setItems(values);
    try {
      if (values.length) localStorage.setItem(key, JSON.stringify(values));
      else localStorage.removeItem(key);
    } catch { /* In-memory selection still works. */ }
    setNotice(values.length ? `${values.length} of 3 shoes selected.` : "Comparison cleared.");
  }
  function toggle(value: string) {
    if (items.includes(value)) change(items.filter(item => item !== value));
    else if (items.length < 3) change([...items, value]);
    else setNotice("You can compare up to 3 shoes. Remove one to add another.");
  }
  return <Context.Provider value={{ items, ready, change, toggle }}>
    {children}
    <div className={notice.startsWith("You can") ? "compare-notice" : "sr-only"} role="status">{notice}</div>
  </Context.Provider>;
}

export function useCompare() {
  const context = useContext(Context);
  if (!context) throw new Error("Missing comparison provider");
  return context;
}
