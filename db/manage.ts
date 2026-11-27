import { cleanup, connect, migrate, seed } from "../lib/server/database";
import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";

const tasks = { migrate, seed, cleanup };
async function main() {
  for (const path of [".env.local", ".env"]) {
    if (existsSync(path)) loadEnvFile(path);
  }
  const action = process.argv[2] as keyof typeof tasks;
  const task = tasks[action];
  if (!task) throw new Error("Expected migrate, seed, or cleanup");
  const db = await connect(action === "cleanup" ? process.env.DATABASE_URL : process.env.MIGRATION_DATABASE_URL ?? process.env.DATABASE_URL);
  try {
    await task(db);
    console.log(`Database ${process.argv[2]} complete`);
  } finally {
    await db.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
