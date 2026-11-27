import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test, vi } from "vitest";
import { cleanup, connect, migrate, seed } from "../../lib/server/database";

test("migrations and demo seed preserve product IDs and build inventory against PostgreSQL", async () => {
  const folder = await mkdtemp(join(tmpdir(), "johnson-test-"));
  vi.stubEnv("LOCAL_DB_DIR", folder);
  vi.stubEnv("DATABASE_URL", undefined);
  vi.stubEnv("DEPLOY_ENV", "ci");
  vi.stubEnv("OTP_MODE", "fake");
  const db = await connect();
  try {
    await migrate(db);
    await seed(db);
    const ids = "SELECT id,slug,price_minor FROM products WHERE is_published ORDER BY featured_rank";
    const first = (await db.query(ids)).rows;
    await db.query("UPDATE products SET price_minor = 239900 WHERE slug = 'alder-court'");
    expect(await seed(db, { onlyIfEmpty: true })).toBe(false);
    expect((await db.query(ids)).rows[0]).toMatchObject({ price_minor: 239900 });
    await migrate(db);
    await seed(db);
    expect(first).toHaveLength(6);
    expect(first[0]).toMatchObject({ slug: "alder-court", price_minor: 249900 });
    expect((await db.query(ids)).rows).toEqual(first);
    expect((await db.query("SELECT count(*)::int AS count FROM product_images")).rows[0]).toEqual({ count: 18 });
    expect((await db.query("SELECT count(*)::int AS count FROM product_sizes")).rows[0]).toEqual({ count: 36 });
    await db.exec(`
      INSERT INTO users (id, phone_e164, last_verified_at)
      VALUES ('10000000-0000-4000-8000-000000000000', '+919000000000', now());
      INSERT INTO login_activity (id,user_id,signed_in_at) VALUES
        ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000000',now()-interval '91 days'),
        ('20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000000',now()-interval '89 days');
    `);
    await cleanup(db);
    expect((await db.query("SELECT id FROM login_activity")).rows).toEqual([
      { id: "20000000-0000-4000-8000-000000000002" },
    ]);
  } finally {
    await db.close();
    vi.unstubAllEnvs();
    await rm(folder, { recursive: true, force: true });
  }
}, 30000);
