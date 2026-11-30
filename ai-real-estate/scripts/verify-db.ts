import { sql } from "drizzle-orm";
import { closeDb, getDb } from "../lib/db";

/**
 * Verifies the database the application itself will connect to.
 *
 * Unlike querying through the provider's SQL editor (which uses a direct
 * connection), this script loads DATABASE_URL the same way the app does, so it
 * exercises the real connection string — including the pooled host and sslmode
 * settings that only break at runtime.
 */

const EXPECTED_TABLES = [
  "users",
  "user_sessions",
  "buyer_workspaces",
  "properties",
  "address",
  "property_details",
  "property_price",
  "property_images",
  "property_sales",
  "property_valuations",
  "property_sources",
  "property_flood_hazards",
  "flood_hazard_sync",
  "open_homes",
  "schools",
  "school_zones",
];

const SEEDED_TABLES = [
  "properties",
  "address",
  "property_details",
  "property_price",
  "property_images",
  "open_homes",
];

type TableCount = { table_name: string; total: number };

async function main(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL or POSTGRES_URL must be set. Check ai-real-estate/.env.local.",
    );
  }

  const protocol = new URL(databaseUrl).protocol;
  if (protocol !== "postgres:" && protocol !== "postgresql:") {
    throw new Error(
      `DATABASE_URL must use the postgres:// or postgresql:// protocol, but it uses ${protocol}. ` +
        "The MySQL-style URL is a leftover from another project.",
    );
  }

  const db = getDb();
  console.info("Connected using the application's DATABASE_URL.\n");

  const identity = await db.execute<{
    database: string;
    user_name: string;
    server_version: string;
  }>(sql`SELECT current_database() AS database, current_user AS user_name, version() AS server_version`);

  const info = identity.rows[0];
  console.info(`Database : ${info.database}`);
  console.info(`User     : ${info.user_name}`);
  console.info(`Server   : ${String(info.server_version).split(",")[0]}`);
  console.info(`Host     : ${new URL(databaseUrl).host}`);
  console.info("");

  const tables = await db.execute<{ table_name: string }>(sql`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    ORDER BY table_name
  `);

  const presentTables = new Set(tables.rows.map((row) => row.table_name));
  const missingTables = EXPECTED_TABLES.filter((name) => !presentTables.has(name));

  if (missingTables.length) {
    console.error(`Missing tables (${missingTables.length}): ${missingTables.join(", ")}`);
    console.error("Run `npm run db:migrate` to create the schema.");
  } else {
    console.info(`Schema   : all ${EXPECTED_TABLES.length} expected tables present.`);
  }

  const counts = await db.execute<TableCount>(sql`
    SELECT table_name, (xpath('/row/c/text()',
      query_to_xml(format('SELECT count(*) AS c FROM %I', table_name), false, true, '')))[1]::text::int AS total
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    ORDER BY table_name
  `);

  const countByName = new Map(counts.rows.map((row) => [row.table_name, Number(row.total)]));

  console.info("\nRow counts:");
  const nameWidth = Math.max(...counts.rows.map((row) => row.table_name.length), 4);
  for (const [name, total] of countByName) {
    const marker = SEEDED_TABLES.includes(name) && total === 0 ? "  <- empty" : "";
    console.info(`  ${name.padEnd(nameWidth)}  ${String(total).padStart(7)}${marker}`);
  }

  const emptySeedTables = SEEDED_TABLES.filter((name) => presentTables.has(name) && !countByName.get(name));
  console.info("");

  if (missingTables.length) {
    process.exitCode = 1;
    console.error("Result   : FAILED — schema is incomplete.");
    return;
  }

  if (emptySeedTables.length) {
    console.warn(
      `Result   : schema OK, but seed data is missing in: ${emptySeedTables.join(", ")}.`,
    );
    console.warn("Run `npm run db:seed` (add FORCE_RESEED=true to replace existing rows).");
    process.exitCode = 1;
    return;
  }

  console.info("Result   : OK — schema and seed data look healthy.");
}

async function run(): Promise<void> {
  try {
    await main();
  } catch (error) {
    console.error("\nDatabase verification failed.");
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  } finally {
    await closeDb();
  }
}

void run();
