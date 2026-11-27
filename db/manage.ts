import { cleanup, connect, migrate, seed } from "../lib/server/database";
import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";

async function setup(db: Awaited<ReturnType<typeof connect>>) {
  await migrate(db);
  const seeded = await seed(db, { onlyIfEmpty: true });
  const { rows: [status] } = await db.query<{ migrations: number; products: number; images: number }>(`
    SELECT (SELECT count(*)::int FROM schema_migrations) AS migrations,
           (SELECT count(*)::int FROM products WHERE is_published) AS products,
           (SELECT count(*)::int FROM product_images) AS images
  `);
  console.log(seeded ? "Loaded the sample catalog." : "Kept the existing catalog.");
  console.log(`Verified ${status.migrations} migrations, ${status.products} published products, and ${status.images} image records.`);
}

const tasks = { migrate, seed, cleanup, setup };
async function main() {
  for (const path of [".env.local", ".env"]) {
    if (existsSync(path)) loadEnvFile(path);
  }
  const action = process.argv[2] as keyof typeof tasks;
  const task = tasks[action];
  if (!task) throw new Error("Expected migrate, seed, cleanup, or setup");
  const db = await connect(action === "cleanup" ? process.env.DATABASE_URL : process.env.MIGRATION_DATABASE_URL ?? process.env.DATABASE_URL);
  try {
    await task(db);
    console.log(`Database ${process.argv[2]} complete`);
  } finally {
    await db.close();
  }
}
main().catch(error => {
  const message = error instanceof Error ? error.message : "Unexpected database error";
  console.error(message.replace(/postgres(?:ql)?:\/\/[^\s"']+/gi, "[redacted database URL]"));
  process.exitCode = 1;
});
