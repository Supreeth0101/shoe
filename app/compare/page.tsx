import { Suspense } from "react";
import { Comparison } from "@/components/comparison";
export const metadata = { title: "Compare shoes" };
export default function Compare() {
  return <div className="wrap page-section">
    <div className="page-heading"><h1>Compare shoes</h1><p>See prices, materials and fit side by side.</p></div>
    <Suspense fallback={<p role="status">Loading comparison…</p>}><Comparison /></Suspense>
  </div>;
}
