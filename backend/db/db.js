const Database = require('better-sqlite3');
let db;
function initDb(dbPath) {
  const dir = require('path').dirname(dbPath);
  require('fs').mkdirSync(dir, { recursive: true });
  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.prepare(`CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    role TEXT,
    content TEXT,
    type TEXT,
    created_at INTEGER
  )`).run();
}
function addMessage(role, content, type='text') {
  const stmt = db.prepare('INSERT INTO messages (role, content, type, created_at) VALUES (?, ?, ?, ?)');
  stmt.run(role, content, type, Date.now());
}
function getHistory(limit=200) {
  const rows = db.prepare('SELECT * FROM messages ORDER BY id ASC LIMIT ?').all(limit);
  return rows;
}
module.exports = { initDb, addMessage, getHistory };
