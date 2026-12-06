const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');
const bcrypt = require('bcryptjs');
const config = require('../config/env');

let db = null;

/**
 * Persists the in-memory SQLite database buffer to disk.
 */
function persistDatabase() {
  if (!db) return;
  const dir = path.dirname(config.dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const data = db.export();
  fs.writeFileSync(config.dbPath, Buffer.from(data));
}

/**
 * Creates relational tables if they do not already exist.
 */
function createSchema() {
  db.run(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'activa',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL,
      sku TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      price REAL NOT NULL DEFAULT 0,
      stock INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (category_id) REFERENCES categories(id) ON UPDATE CASCADE ON DELETE RESTRICT
    );
  `);
}

/**
 * Inserts default users, categories, and products when the database is empty.
 */
function seedInitialData() {
  const existingUsers = queryOne('SELECT COUNT(*) AS count FROM users');
  if (existingUsers && existingUsers.count === 0) {
    const adminHash = bcrypt.hashSync('admin123', 10);
    const viewerHash = bcrypt.hashSync('usuario123', 10);

    db.run(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      ['Administrador General', 'admin@catalogo.com', adminHash, 'admin']
    );
    db.run(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      ['Usuario Consulta', 'usuario@catalogo.com', viewerHash, 'viewer']
    );
  }

  const existingCategories = queryOne('SELECT COUNT(*) AS count FROM categories');
  if (existingCategories && existingCategories.count === 0) {
    const sampleCategories = [
      ['Electrónica', 'Dispositivos tecnológicos, computación y audio profesional', 'activa'],
      ['Hogar y Cocina', 'Electrodomésticos y artículos esenciales para el hogar', 'activa'],
      ['Oficina', 'Mobiliario ergonómico, papelería y accesorios de escritorio', 'activa'],
      ['Accesorios', 'Cables, adaptadores, fundas y periféricos complementarios', 'activa'],
    ];

    for (const [name, description, status] of sampleCategories) {
      db.run(
        'INSERT INTO categories (name, description, status) VALUES (?, ?, ?)',
        [name, description, status]
      );
    }

    const categories = queryAll('SELECT id, name FROM categories');
    const catMap = Object.fromEntries(categories.map((c) => [c.name, c.id]));

    const sampleProducts = [
      [catMap['Electrónica'], 'ELEC-001', 'Laptop Pro 14"', 'Computadora portátil 16GB RAM y SSD 512GB', 1150.00, 12],
      [catMap['Electrónica'], 'ELEC-002', 'Monitor IPS 27" 4K', 'Pantalla UHD con ajuste de altura y USB-C', 420.50, 8],
      [catMap['Electrónica'], 'ELEC-003', 'Auriculares Bluetooth ANC', 'Cancelación activa de ruido y batería de 30h', 149.90, 4],
      [catMap['Hogar y Cocina'], 'HOG-001', 'Cafetera Espresso Automática', 'Presión de 15 bares con espumador de leche', 289.00, 6],
      [catMap['Hogar y Cocina'], 'HOG-002', 'Licuadora Alta Potencia', 'Vaso de vidrio templado 1.5L y 6 cuchillas', 85.00, 15],
      [catMap['Oficina'], 'OFI-001', 'Silla Ergonómica Mesh', 'Soporte lumbar regulable y reposabrazos 3D', 210.00, 9],
      [catMap['Oficina'], 'OFI-002', 'Escritorio Elevable 140cm', 'Estructura metálica con memoria de altura', 360.00, 3],
      [catMap['Accesorios'], 'ACC-001', 'Hub USB-C 7 en 1', 'HDMI 4K, Ethernet Gigabit y carga rápida PD', 45.00, 25],
    ];

    for (const row of sampleProducts) {
      db.run(
        'INSERT INTO products (category_id, sku, name, description, price, stock) VALUES (?, ?, ?, ?, ?, ?)',
        row
      );
    }
  }

  persistDatabase();
}

/**
 * Initializes the SQLite database engine, loads persisted data, and ensures schema + seed exist.
 */
async function initDatabase() {
  if (db) return db;

  const SQL = await initSqlJs();
  if (fs.existsSync(config.dbPath)) {
    const fileBuffer = fs.readFileSync(config.dbPath);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  createSchema();
  seedInitialData();
  return db;
}

/**
 * Executes a SELECT statement and returns all matching rows as objects.
 */
function queryAll(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

/**
 * Executes a SELECT statement and returns the first matching row or null.
 */
function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

/**
 * Executes an INSERT, UPDATE, or DELETE statement and persists changes to disk.
 */
function execute(sql, params = []) {
  db.run('PRAGMA foreign_keys = ON;');
  db.run(sql, params);
  const changes = db.getRowsModified();
  const idRow = queryOne('SELECT last_insert_rowid() AS id');
  persistDatabase();
  return {
    lastInsertRowid: idRow ? idRow.id : null,
    changes,
  };
}

module.exports = {
  initDatabase,
  queryAll,
  queryOne,
  execute,
};
