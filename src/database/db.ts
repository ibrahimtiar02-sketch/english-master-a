import * as SQLite from 'expo-sqlite';
import { DB_NAME } from '@/constants/app';

const MIGRATIONS: string[] = [
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
   CREATE TABLE IF NOT EXISTS daily_activity (
     date TEXT PRIMARY KEY NOT NULL,
     xp INTEGER NOT NULL DEFAULT 0,
     minutes INTEGER NOT NULL DEFAULT 0,
     lessons INTEGER NOT NULL DEFAULT 0
   );`,
  `CREATE TABLE IF NOT EXISTS learning_preferences (
     id INTEGER PRIMARY KEY NOT NULL CHECK (id = 1),
     display_name TEXT NOT NULL,
     level TEXT NOT NULL,
     goal TEXT NOT NULL,
     daily_minutes INTEGER NOT NULL,
     focus TEXT NOT NULL,
     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL
   );
   CREATE TABLE IF NOT EXISTS learning_plans (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     created_at TEXT NOT NULL,
     level TEXT NOT NULL,
     goal TEXT NOT NULL,
     daily_minutes INTEGER NOT NULL,
     plan_json TEXT NOT NULL,
     active INTEGER NOT NULL DEFAULT 1
   );
   CREATE INDEX IF NOT EXISTS idx_learning_plans_active ON learning_plans (active, id);`,
  `CREATE TABLE IF NOT EXISTS vocab_progress (
     word_id TEXT PRIMARY KEY NOT NULL,
     repetitions INTEGER NOT NULL DEFAULT 0,
     interval_days INTEGER NOT NULL DEFAULT 0,
     ease_factor REAL NOT NULL DEFAULT 2.5,
     due_date TEXT NOT NULL,
     last_reviewed_at TEXT,
     total_reviews INTEGER NOT NULL DEFAULT 0,
     correct_reviews INTEGER NOT NULL DEFAULT 0
   );
   CREATE INDEX IF NOT EXISTS idx_vocab_progress_due ON vocab_progress (due_date);`,
  `CREATE TABLE IF NOT EXISTS grammar_progress (
     lesson_id TEXT PRIMARY KEY NOT NULL,
     completed INTEGER NOT NULL DEFAULT 0,
     best_score INTEGER NOT NULL DEFAULT 0,
     attempts INTEGER NOT NULL DEFAULT 0,
     completed_at TEXT
   );
   CREATE TABLE IF NOT EXISTS quiz_attempts (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     topic TEXT NOT NULL,
     level TEXT NOT NULL,
     correct INTEGER NOT NULL,
     total INTEGER NOT NULL,
     xp_earned INTEGER NOT NULL,
     created_at TEXT NOT NULL
   );`,
  `CREATE TABLE IF NOT EXISTS teacher_messages (
     id TEXT PRIMARY KEY NOT NULL,
     role TEXT NOT NULL,
     content TEXT NOT NULL,
     mode TEXT NOT NULL,
     is_demo INTEGER NOT NULL DEFAULT 1,
     created_at TEXT NOT NULL
   );`,
  `CREATE TABLE IF NOT EXISTS practice_progress (
     item_id TEXT PRIMARY KEY NOT NULL,
     area TEXT NOT NULL,
     completed INTEGER NOT NULL DEFAULT 1,
     score INTEGER NOT NULL DEFAULT 100,
     updated_at TEXT NOT NULL
   );
   CREATE TABLE IF NOT EXISTS writing_submissions (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     prompt_id TEXT NOT NULL,
     content TEXT NOT NULL,
     word_count INTEGER NOT NULL,
     score INTEGER NOT NULL,
     created_at TEXT NOT NULL
   );`,
  `CREATE TABLE IF NOT EXISTS saved_words (
     word_id TEXT PRIMARY KEY NOT NULL,
     saved_at TEXT NOT NULL
   );`,
];

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function open(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DB_NAME);
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  while (version < MIGRATIONS.length) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(MIGRATIONS[version]);
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
    version += 1;
  }
  return db;
}

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = open().catch((e) => { dbPromise = null; throw e; });
  }
  return dbPromise;
}
