import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

/**
 * PostgreSQL lokal untuk development offline.
 * Memakai binary dari paket `@embedded-postgres/<platform>`.
 *
 *   node scripts/local-db.mjs start    # init (sekali) + start + buat database
 *   node scripts/local-db.mjs stop
 *   node scripts/local-db.mjs status
 *
 * Port: 55432 · User: postgres · Password: postgres · Database: siakad
 * Hanya untuk lokal. Untuk Supabase, isi DATABASE_URL & DIRECT_URL di .env.
 */

const PORT = 55432;
const DATABASE = "siakad";
const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, ".local", "pgdata");
const LOG_FILE = path.join(ROOT, ".local", "postgres.log");

function platformPackage() {
  const osName = process.platform === "win32" ? "windows" : process.platform;
  const key = `${osName}-${process.arch}`;
  const supported = new Set([
    "windows-x64",
    "darwin-x64",
    "darwin-arm64",
    "linux-x64",
    "linux-arm64",
    "linux-arm",
    "linux-ia32",
    "linux-ppc64",
  ]);

  if (!supported.has(key)) {
    throw new Error(`Platform ${key} tidak didukung embedded-postgres.`);
  }

  return key;
}

const BIN_DIR = path.join(
  ROOT,
  "node_modules",
  "@embedded-postgres",
  platformPackage(),
  "native",
  "bin",
);

function binary(name) {
  return path.join(BIN_DIR, process.platform === "win32" ? `${name}.exe` : name);
}

function run(name, args, options = {}) {
  const result = spawnSync(binary(name), args, {
    stdio: "inherit",
    ...options,
  });

  if (result.error) {
    throw result.error;
  }

  return result.status ?? 1;
}

function isInitialized() {
  return existsSync(path.join(DATA_DIR, "PG_VERSION"));
}

async function createDatabase() {
  const { default: pg } = await import("pg");
  const client = new pg.Client({
    host: "127.0.0.1",
    port: PORT,
    user: "postgres",
    password: "postgres",
    database: "postgres",
  });

  await client.connect();
  try {
    const existing = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [DATABASE],
    );
    if (existing.rowCount === 0) {
      await client.query(`CREATE DATABASE "${DATABASE}"`);
      console.log(`Database "${DATABASE}" dibuat.`);
    } else {
      console.log(`Database "${DATABASE}" sudah ada.`);
    }
  } finally {
    await client.end();
  }
}

async function start() {
  mkdirSync(path.dirname(DATA_DIR), { recursive: true });

  if (!isInitialized()) {
    console.log("Cluster belum ada. Menjalankan initdb…");
    const passwordFile = path.join(ROOT, ".local", "pg-password.tmp");
    writeFileSync(passwordFile, "postgres", "utf8");

    const initStatus = run("initdb", [
      "-D",
      DATA_DIR,
      "-U",
      "postgres",
      "--auth=password",
      `--pwfile=${passwordFile}`,
      "--lc-messages=C",
      "--encoding=UTF8",
    ]);

    rmSync(passwordFile, { force: true });

    if (initStatus !== 0) {
      throw new Error("initdb gagal.");
    }
  }

  const status = spawnSync(binary("pg_ctl"), ["-D", DATA_DIR, "status"], {
    stdio: "ignore",
  });

  if (status.status === 0) {
    console.log(`PostgreSQL sudah berjalan di port ${PORT}.`);
  } else {
    const startStatus = run("pg_ctl", [
      "-D",
      DATA_DIR,
      "-l",
      LOG_FILE,
      "-o",
      `-p ${PORT}`,
      "start",
    ]);

    if (startStatus !== 0) {
      throw new Error("PostgreSQL gagal dimulai. Periksa .local/postgres.log.");
    }
  }

  await createDatabase();

  console.log("\nDATABASE_URL untuk .env:");
  console.log(
    `postgresql://postgres:postgres@127.0.0.1:${PORT}/${DATABASE}?schema=public`,
  );
  console.log("\nJalankan: npx prisma migrate deploy && npm run db:seed");
}

function stop() {
  if (!isInitialized()) {
    console.log("Cluster lokal belum dibuat.");
    return;
  }

  const status = run("pg_ctl", ["-D", DATA_DIR, "stop", "-m", "fast"]);
  if (status === 0) {
    console.log("PostgreSQL lokal dihentikan.");
  }
}

function status() {
  if (!isInitialized()) {
    console.log("Cluster lokal belum dibuat. Jalankan: npm run db:local:up");
    process.exitCode = 1;
    return;
  }

  const result = run("pg_ctl", ["-D", DATA_DIR, "status"]);
  process.exitCode = result;
}

const command = process.argv[2] ?? "status";

try {
  if (command === "start") {
    await start();
  } else if (command === "stop") {
    stop();
  } else if (command === "status") {
    status();
  } else {
    console.error(`Perintah tidak dikenal: ${command}`);
    console.error("Gunakan: start | stop | status");
    process.exitCode = 1;
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
