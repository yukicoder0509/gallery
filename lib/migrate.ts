import fs from "fs";
import path from "path";
import { pool } from "./db";

export async function runMigrations() {
  // create tracking table if not exists
  await pool.query(`
    CREATE TABLE IF NOT EXISTS migrations (
      name TEXT PRIMARY KEY,
      run_at TIMESTAMPTZ DEFAULT now()
    )
  `);

  const dir = path.join(process.cwd(), "migrations");
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  for (const file of files) {
    const { rows } = await pool.query(
      "SELECT 1 FROM migrations WHERE name = $1",
      [file],
    );
    if (rows.length > 0) continue; // already ran

    const sql = fs.readFileSync(path.join(dir, file), "utf8");
    await pool.query(sql);
    await pool.query("INSERT INTO migrations (name) VALUES ($1)", [file]);
    console.log(`Migrated: ${file}`);
  }
}
