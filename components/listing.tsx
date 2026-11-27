import Link from "next/link";
import { redirect } from "next/navigation";
import { categoryNames, filters, type Filters } from "@/lib/shared/catalog";
import { listShoes } from "@/lib/server/catalog";
import { ShoeCard } from "./shoe-ui";
import { CatalogFilters } from "./catalog-filters";

type Query = Record<string, string | string[] | undefined>;
export type CatalogPage = { searchParams: Promise<Query> };

export async function Listing({ query, category }: { query: Query; category?: keyof typeof categoryNames }) {
  const path = category ? `/category/${category}` : "/shoes";
  const canonical = new URLSearchParams();
  let normalize = false;
  for (const [key, value] of Object.entries(query)) {
    if (key !== "q" && key !== "size" && key !== "sort" && key !== "page") { normalize = true; continue; }
    const result = filters.shape[key].safeParse(value);
    if (!result.success) { normalize = true; continue; }
    if (result.data === "" || (key === "sort" && result.data === "featured") || (key === "page" && result.data === 1)) continue;
    if (result.data !== undefined) canonical.set(key, String(result.data));
  }
  const url = (params: URLSearchParams) => path + (params.size ? "?" + params.toString() : "");
  if (normalize) redirect(url(canonical));
  const applied: Filters = { ...filters.parse(Object.fromEntries(canonical)), category };
  const data = await listShoes(applied);
  const pages = Math.ceil(data.total / data.pageSize);
  function pageLink(page: number) {
    const params = new URLSearchParams(canonical);
    if (page > 1) params.set("page", String(page));
    else params.delete("page");
    return url(params);
  }
  return <div className="wrap page-section">
    <div className="page-heading"><h1>{category ? categoryNames[category] : "All shoes"}</h1></div>
    <CatalogFilters key={url(canonical)} path={path} applied={applied} />
    <p className="results-count">{data.total} {data.total === 1 ? "shoe" : "shoes"}</p>
    {data.items.length ? <div className="shoe-grid">{data.items.map(shoe => <ShoeCard shoe={shoe} key={shoe.slug} />)}</div>
      : <div className="empty-state"><h2>{data.total ? "No shoes on this page" : "No shoes found"}</h2>
        <Link className="button" href={data.total ? pageLink(1) : path}>{data.total ? "Back to results" : "Clear filters"}</Link>
      </div>}
    {pages > 1 && data.items.length > 0 && <nav className="pagination" aria-label="Results pages">
      {data.page > 1 && <Link href={pageLink(data.page - 1)}>Previous</Link>}<span>Page {data.page} of {pages}</span>
      {data.page < pages && <Link href={pageLink(data.page + 1)}>Next</Link>}
    </nav>}
  </div>;
}
