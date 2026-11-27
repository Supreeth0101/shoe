import { randomUUID } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { Pool } from "pg";
import { categories, imageViews, shoes } from "../../db/catalog";

export interface Database {
  query<T extends object = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>;
  exec(sql: string): Promise<unknown>;
}

interface Connection extends Database {
  transaction<T>(work: (db: Database) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

export function settings() {
  const env = process.env.DEPLOY_ENV ?? "local";
  if (!["local", "ci", "staging", "production"].includes(env)) throw new Error("Invalid DEPLOY_ENV");
  const hosted = env === "staging" || env === "production";
  const mode = process.env.OTP_MODE ?? "fake";
  if (!["fake", "twilio"].includes(mode)) throw new Error("Invalid OTP_MODE");
  const origin = process.env.APP_ORIGIN ?? "http://localhost:3000";
  const parsedOrigin = new URL(origin);
  if (parsedOrigin.origin !== origin || !["http:", "https:"].includes(parsedOrigin.protocol)) throw new Error("APP_ORIGIN must be an HTTP origin");
  if (mode === "fake" && !["localhost", "127.0.0.1", "[::1]"].includes(parsedOrigin.hostname)) throw new Error("Fake OTP requires a loopback origin");
  const key = process.env.RATE_LIMIT_HMAC_KEY ?? "local-development-only";
  const contact = process.env.PRIVACY_CONTACT_EMAIL;
  if (hosted && (!origin.startsWith("https://") || mode !== "twilio" || !process.env.DATABASE_URL
    || !process.env.RATE_LIMIT_HMAC_KEY || key.length < 32 || !contact || !process.env.TRUSTED_CLIENT_IP_HEADER)) {
    throw new Error("Hosted deployment configuration is incomplete");
  }
  if (mode === "twilio" && ["TWILIO_ACCOUNT_SID", "TWILIO_API_KEY_SID", "TWILIO_API_KEY_SECRET", "TWILIO_VERIFY_SERVICE_SID"].some(k => !process.env[k])) {
    throw new Error("Twilio configuration is incomplete");
  }
  return { mode, origin, key, contact, hosted };
}

export async function connect(url = process.env.DATABASE_URL): Promise<Connection> {
  const config = settings();
  if (url) {
    const endpoint = new URL(url);
    const neon = endpoint.hostname.endsWith(".neon.tech");
    if (neon || config.hosted) {
      endpoint.searchParams.delete("uselibpqcompat");
      endpoint.searchParams.set("sslmode", "verify-full");
    }
    const pool = new Pool({ connectionString: endpoint.toString(), max: 8, connectionTimeoutMillis: neon ? 15000 : 5000,
      enableChannelBinding: neon,
      ...(config.hosted ? { ssl: { rejectUnauthorized: true } } : {}) });
    pool.on("error", () => console.error("database pool connection closed unexpectedly"));
    return {
      query: (sql, params) => pool.query(sql, params),
      exec: (sql) => pool.query(sql),
      async transaction<T>(work: (db: Database) => Promise<T>) {
        const client = await pool.connect();
        try {
          await client.query("BEGIN");
          const value = await work({ query: (sql, params) => client.query(sql, params), exec: (sql) => client.query(sql) });
          await client.query("COMMIT");
          return value;
        } catch (error) {
          await client.query("ROLLBACK").catch(() => undefined);
          throw error;
        } finally {
          client.release();
        }
      },
      close: () => pool.end(),
    };
  }
  const { mkdir } = await import("node:fs/promises");
  const folder = resolve(process.env.LOCAL_DB_DIR ?? ".local/postgres");
  await mkdir(folder, { recursive: true });
  const instance = await PGlite.create(folder);
  return {
    query: (sql, params) => instance.query(sql, params),
    exec: (sql) => instance.exec(sql),
    transaction: (work) => instance.transaction(tx => work({
      query: (sql, params) => tx.query(sql, params), exec: (sql) => tx.exec(sql),
    })),
    close: () => instance.close(),
  };
}

export async function migrate(db: Connection) {
  const folder = resolve("db/migrations");
  const files = (await readdir(folder)).filter(file => file.endsWith(".sql")).sort();
  for (const file of files) {
    const sql = await readFile(resolve(folder, file), "utf8");
    await db.transaction(async tx => {
      await tx.query("SELECT pg_advisory_xact_lock(2415870)");
      await tx.exec("CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY)");
      if ((await tx.query("SELECT name FROM schema_migrations WHERE name = $1", [file])).rows.length) return;
      await tx.exec(sql);
      await tx.query("INSERT INTO schema_migrations (name) VALUES ($1)", [file]);
    });
  }
}

export async function seed(db: Connection, { onlyIfEmpty = false } = {}) {
  return db.transaction(async tx => {
    await tx.query("SELECT pg_advisory_xact_lock(2415871)");
    if (onlyIfEmpty && (await tx.query("SELECT 1 FROM products LIMIT 1")).rows.length) return false;
    for (const [index, category] of categories.entries()) {
      await tx.query(`INSERT INTO categories VALUES ($1,$2,$3) ON CONFLICT (slug)
        DO UPDATE SET name=excluded.name, sort_order=excluded.sort_order`, [category.slug, category.name, index + 1]);
    }
    for (const [index, shoe] of shoes.entries()) {
      const columns = ["category_slug", "name", "colorway", "description", "construction_notes", "upper_material",
        "lining_material", "insole_material", "outsole_material", "closure", "fit", "care", "weight_grams", "price_minor", "currency", "featured_rank", "is_published"];
      const values = [randomUUID(), shoe.slug, shoe.categorySlug, shoe.name, shoe.colorway, shoe.description, shoe.constructionNotes,
        shoe.upperMaterial, shoe.liningMaterial, shoe.insoleMaterial, shoe.outsoleMaterial, shoe.closure, shoe.fit, shoe.care,
        shoe.weightGrams, shoe.price * 100, "INR", index + 1, true];
      const result = await tx.query<{ id: string }>(`INSERT INTO products (id, slug, ${columns.join(",")})
        VALUES (${values.map((_, i) => "$" + (i + 1)).join(",")}) ON CONFLICT (slug) DO UPDATE SET
        ${columns.map(col => col + "=excluded." + col).join(",")}, updated_at=now() RETURNING id`, values);
      const { id } = result.rows[0];
      await tx.query("DELETE FROM product_images WHERE product_id=$1", [id]);
      for (const [position, view] of imageViews.entries()) {
        const path = `/images/shoes/${shoe.slug}/${view.name}.webp`;
        const data = await readFile(resolve("public", "." + path));
        if (data.subarray(12, 16).toString() !== "VP8 ") throw new Error(`Invalid WebP asset ${path}`);
        if ((data.readUInt16LE(26) & 16383) !== view.width || (data.readUInt16LE(28) & 16383) !== view.height) {
          throw new Error(`Unexpected asset dimensions for ${path}`);
        }
        await tx.query("INSERT INTO product_images VALUES ($1,$2,$3,$4,$5,$6)",
          [id, position + 1, path, position === 0 ? shoe.alt : `${shoe.name} — ${view.label.toLowerCase()}`, view.width, view.height]);
      }
      for (let size = 6; size <= 11; size++) {
        await tx.query(`INSERT INTO product_sizes (product_id,uk_size,stock_count) VALUES ($1,$2,$3)
          ON CONFLICT (product_id,uk_size) DO UPDATE SET stock_count=excluded.stock_count, updated_at=now()`, [id, size, shoe.sizes.includes(size) ? 8 : 0]);
      }
    }
    return true;
  });
}

export async function cleanup(db: Connection) {
  await db.transaction(async tx => {
    await tx.query("DELETE FROM login_activity WHERE signed_in_at < now() - interval '90 days'");
    await tx.query("DELETE FROM otp_events WHERE created_at < now() - interval '24 hours'");
    await tx.query("DELETE FROM otp_challenges WHERE least(closed_at, expires_at) < now() - interval '24 hours'");
    await tx.query("DELETE FROM sessions WHERE least(revoked_at, expires_at) < now() - interval '7 days'");
  });
}

const state = globalThis as typeof globalThis & { jcDatabase?: Promise<Connection> };
export function database() {
  if (!state.jcDatabase) {
    state.jcDatabase = (async () => {
      const db = await connect();
      try {
        if (!process.env.DATABASE_URL) {
          await migrate(db);
          if (!(await db.query("SELECT 1 FROM products LIMIT 1")).rows.length) await seed(db);
        }
        return db;
      } catch (error) {
        await db.close();
        throw error;
      }
    })().catch(error => { state.jcDatabase = undefined; throw error; });
  }
  return state.jcDatabase;
}
