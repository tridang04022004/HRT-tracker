// Uses Node.js 22+ built-in sqlite (no native compilation needed)
import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, '..', 'hrt.db');

const db = new DatabaseSync(DB_PATH);

// Enable foreign key enforcement
db.exec('PRAGMA foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS doses (
    id         TEXT PRIMARY KEY,
    category   TEXT NOT NULL DEFAULT 'estradiol',
    route      TEXT NOT NULL,
    compound   TEXT NOT NULL,
    dose_mg    REAL NOT NULL,
    time_h     REAL NOT NULL,
    extras     TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
  );

  CREATE TABLE IF NOT EXISTS settings (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  INSERT OR IGNORE INTO settings (key, value) VALUES ('bodyWeightKG', '70');
  INSERT OR IGNORE INTO settings (key, value) VALUES ('preferredUnit', 'pgPerML');

  CREATE TABLE IF NOT EXISTS collections (
    id         TEXT PRIMARY KEY,
    name       TEXT NOT NULL,
    icon       TEXT DEFAULT 'Clipboard',
    schema     TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
  );

  CREATE TABLE IF NOT EXISTS collection_rows (
    id            TEXT PRIMARY KEY,
    collection_id TEXT NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
    data          TEXT NOT NULL DEFAULT '{}',
    created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
  );
`);

export default db;
