import { NextRequest } from "next/server";
import { filters, slug } from "@/lib/shared/catalog";
import { getComparison, getShoe, listCategories, listShoes } from "@/lib/server/catalog";
import { failure, invalid, RequestError } from "@/lib/server/http";
import { authRequest } from "@/lib/server/auth-http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ path: string[] }> };

async function handler(request: NextRequest, context: Context) {
  const { path: parts } = await context.params;
  const path = parts.join("/");
  try {
    if (parts[0] === "auth") return await authRequest(request, parts.slice(1).join("/"));
    if (request.method !== "GET") throw new RequestError(405, "METHOD_NOT_ALLOWED", "Method not allowed.");
    const query: Record<string, string> = Object.create(null);
    for (const [key, value] of request.nextUrl.searchParams) {
      if (key in query) throw invalid();
      query[key] = value;
    }
    let payload;
    if (path === "health" || path === "categories") {
      if (Object.keys(query).length) throw invalid();
      payload = path === "health" ? { status: "ok" } : { items: await listCategories() };
    } else if (path === "shoes") {
      const parsed = filters.safeParse(query);
      if (!parsed.success) throw invalid();
      payload = await listShoes(parsed.data);
    } else if (parts.length === 2 && parts[0] === "shoes") {
      if (Object.keys(query).length || !slug.safeParse(parts[1]).success) throw invalid();
      const item = await getShoe(parts[1]);
      if (!item) throw new RequestError(404, "NOT_FOUND", "We couldn’t find that shoe.");
      payload = { item };
    } else if (path === "compare") {
      const items = (query.shoes ?? "").split(",");
      if (Object.keys(query).length !== 1 || items.length > 3 || new Set(items).size !== items.length || items.some(item => !slug.safeParse(item).success)) throw invalid();
      payload = await getComparison(items);
    } else throw new RequestError(404, "NOT_FOUND", "We couldn’t find that endpoint.");
    return Response.json(payload, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return failure(error);
  }
}

export { handler as GET, handler as POST, handler as DELETE };
