const Database = require('better-sqlite3')
const path     = require('path')

const db = new Database(path.join(__dirname, 'pinnacle.db'))

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    email        TEXT    UNIQUE NOT NULL,
    password_hash TEXT   NOT NULL,
    created_at   TEXT   DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS app_data (
    user_id    INTEGER PRIMARY KEY,
    data_json  TEXT    NOT NULL,
    updated_at TEXT    DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
`)

module.exports = db
