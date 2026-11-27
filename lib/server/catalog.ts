import "server-only";
import { database } from "./database";
import type { Filters, Shoe, ShoeDetail } from "../shared/catalog";

const image = "json_build_object('src', i.src, 'alt', i.alt, 'width', i.width, 'height', i.height)";
const summary = `p.slug, p.name, p.category_slug AS "categorySlug", p.colorway, p.price_minor AS "priceMinor",
  p.currency, p.featured_rank AS "featuredRank",
  EXISTS (SELECT 1 FROM product_sizes s WHERE s.product_id=p.id AND s.stock_count > 0) AS available,
  (SELECT ${image} FROM product_images i WHERE i.product_id=p.id AND i.position=1) AS "primaryImage"`;
const detail = `${summary}, p.description, p.construction_notes AS "constructionNotes", p.upper_material AS "upperMaterial",
  p.lining_material AS "liningMaterial", p.insole_material AS "insoleMaterial", p.outsole_material AS "outsoleMaterial",
  p.closure, p.fit, p.weight_grams AS "weightGrams", p.care,
  (SELECT json_agg(${image} ORDER BY i.position) FROM product_images i WHERE i.product_id=p.id) AS images,
  (SELECT json_agg(json_build_object('ukSize', s.uk_size, 'available', s.stock_count > 0) ORDER BY s.uk_size)
    FROM product_sizes s WHERE s.product_id=p.id) AS sizes`;

export async function listCategories() {
  return (await (await database()).query("SELECT slug, name, sort_order AS \"sortOrder\" FROM categories ORDER BY sort_order")).rows;
}

export async function listShoes(input: Filters = {}) {
  const args: unknown[] = [];
  const bind = (value: unknown) => "$" + args.push(value);
  const clauses = ["p.is_published"];
  if (input.category) clauses.push(`p.category_slug=${bind(input.category)}`);
  if (input.q) {
    const literal = "%" + input.q.replace(/[\\%_]/g, "\\$&") + "%";
    const param = bind(literal);
    clauses.push(`(p.name ILIKE ${param} OR p.colorway ILIKE ${param} OR p.upper_material ILIKE ${param})`);
  }
  if (input.size) clauses.push(`EXISTS (SELECT 1 FROM product_sizes s WHERE s.product_id=p.id AND s.uk_size=${bind(input.size)} AND s.stock_count > 0)`);
  const order = input.sort === "price-asc" ? "price_minor ASC" : input.sort === "price-desc" ? "price_minor DESC" : "featured_rank ASC";
  const page = input.page ?? 1;
  const pageSize = 12;
  const where = clauses.join(" AND ");
  const result = await (await database()).query<{ items: Shoe[]; total: number }>(
    `WITH matched AS (SELECT ${summary} FROM products p WHERE ${where}),
      result AS (SELECT *, row_number() OVER (ORDER BY ${order.replace("price_minor", '"priceMinor"').replace("featured_rank", '"featuredRank"')}, slug) AS seq FROM matched)
      SELECT coalesce((SELECT json_agg(to_jsonb(result) - 'seq' ORDER BY seq)
        FROM result WHERE seq > ${bind((page - 1) * pageSize)} AND seq <= ${bind(page * pageSize)}), '[]') AS items,
        (SELECT count(*)::integer FROM matched) AS total`, args);
  return { ...result.rows[0], page, pageSize };
}

export async function getComparison(slugs: string[]) {
  const { rows } = await (await database()).query<ShoeDetail>(
    `SELECT ${detail} FROM products p WHERE p.is_published AND p.slug=ANY($1::text[])`, [slugs]);
  const indexed = new Map(rows.map(row => [row.slug, row]));
  return { items: slugs.flatMap(key => indexed.get(key) ?? []), missingSlugs: slugs.filter(key => !indexed.has(key)) };
}

export async function getShoe(slug: string) {
  return (await getComparison([slug])).items[0];
}
