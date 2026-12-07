const { Client, Pool } = require('pg');
const bcrypt = require('bcryptjs');
const config = require('../config/env');

let pool = null;

/**
 * Ensures the target PostgreSQL database exists when using host/port/user/password settings.
 */
async function ensureDatabaseExists() {
  if (config.pg.connectionString) return;

  const dbName = config.pg.database;
  if (!/^[a-zA-Z0-9_]+$/.test(dbName)) {
    throw new Error(`Nombre de base de datos PostgreSQL inválido: ${dbName}`);
  }

  const adminClient = new Client({
    host: config.pg.host,
    port: config.pg.port,
    user: config.pg.user,
    password: config.pg.password,
    database: 'postgres',
  });

  await adminClient.connect();
  try {
    const checkRes = await adminClient.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [dbName]
    );
    if (checkRes.rowCount === 0) {
      await adminClient.query(`CREATE DATABASE "${dbName}"`);
      console.log(`Base de datos PostgreSQL "${dbName}" creada automáticamente.`);
    }
  } finally {
    await adminClient.end();
  }
}

/**
 * Creates relational tables if they do not already exist.
 */
async function createSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS categories (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'activa',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS products (
      id SERIAL PRIMARY KEY,
      category_id INTEGER NOT NULL REFERENCES categories(id) ON UPDATE CASCADE ON DELETE RESTRICT,
      sku TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      price NUMERIC(10, 2) NOT NULL DEFAULT 0,
      stock INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

/**
 * Inserts default users, categories, and products when the database is empty.
 */
async function seedInitialData() {
  const existingUsers = await queryOne('SELECT COUNT(*)::int AS count FROM users');
  if (existingUsers && existingUsers.count === 0) {
    const adminHash = bcrypt.hashSync('admin123', 10);
    const viewerHash = bcrypt.hashSync('usuario123', 10);

    await pool.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4)',
      ['Administrador General', 'admin@catalogo.com', adminHash, 'admin']
    );
    await pool.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4)',
      ['Usuario Consulta', 'usuario@catalogo.com', viewerHash, 'viewer']
    );
  }

  const existingCategories = await queryOne('SELECT COUNT(*)::int AS count FROM categories');
  if (existingCategories && existingCategories.count === 0) {
    const sampleCategories = [
      ['Electrónica', 'Dispositivos tecnológicos, computación y audio profesional', 'activa'],
      ['Hogar y Cocina', 'Electrodomésticos y artículos esenciales para el hogar', 'activa'],
      ['Oficina', 'Mobiliario ergonómico, papelería y accesorios de escritorio', 'activa'],
      ['Accesorios', 'Cables, adaptadores, fundas y periféricos complementarios', 'activa'],
    ];

    for (const [name, description, status] of sampleCategories) {
      await pool.query(
        'INSERT INTO categories (name, description, status) VALUES ($1, $2, $3)',
        [name, description, status]
      );
    }

    const categories = await queryAll('SELECT id, name FROM categories');
    const catMap = Object.fromEntries(categories.map((c) => [c.name, c.id]));

    const sampleProducts = [
      [catMap['Electrónica'], 'ELEC-001', 'Laptop Pro 14"', 'Computadora portátil 16GB RAM y SSD 512GB', 1150.0, 12],
      [catMap['Electrónica'], 'ELEC-002', 'Monitor IPS 27" 4K', 'Pantalla UHD con ajuste de altura y USB-C', 420.5, 8],
      [catMap['Electrónica'], 'ELEC-003', 'Auriculares Bluetooth ANC', 'Cancelación activa de ruido y batería de 30h', 149.9, 4],
      [catMap['Hogar y Cocina'], 'HOG-001', 'Cafetera Espresso Automática', 'Presión de 15 bares con espumador de leche', 289.0, 6],
      [catMap['Hogar y Cocina'], 'HOG-002', 'Licuadora Alta Potencia', 'Vaso de vidrio templado 1.5L y 6 cuchillas', 85.0, 15],
      [catMap['Oficina'], 'OFI-001', 'Silla Ergonómica Mesh', 'Soporte lumbar regulable y reposabrazos 3D', 210.0, 9],
      [catMap['Oficina'], 'OFI-002', 'Escritorio Elevable 140cm', 'Estructura metálica con memoria de altura', 360.0, 3],
      [catMap['Accesorios'], 'ACC-001', 'Hub USB-C 7 en 1', 'HDMI 4K, Ethernet Gigabit y carga rápida PD', 45.0, 25],
    ];

    for (const row of sampleProducts) {
      await pool.query(
        'INSERT INTO products (category_id, sku, name, description, price, stock) VALUES ($1, $2, $3, $4, $5, $6)',
        row
      );
    }
  }
}

/**
 * Initializes the PostgreSQL connection pool, schema, and seed data.
 */
async function initDatabase() {
  if (pool) return pool;

  await ensureDatabaseExists();

  pool = new Pool(
    config.pg.connectionString
      ? { connectionString: config.pg.connectionString }
      : {
          host: config.pg.host,
          port: config.pg.port,
          user: config.pg.user,
          password: config.pg.password,
          database: config.pg.database,
        }
  );

  await pool.query('SELECT 1');
  await createSchema();
  await seedInitialData();
  return pool;
}

/**
 * Executes a SELECT statement and returns all matching rows.
 */
async function queryAll(sql, params = []) {
  const result = await pool.query(sql, params);
  return result.rows;
}

/**
 * Executes a SELECT statement and returns the first matching row or null.
 */
async function queryOne(sql, params = []) {
  const result = await pool.query(sql, params);
  return result.rows.length > 0 ? result.rows[0] : null;
}

/**
 * Executes an INSERT, UPDATE, or DELETE statement.
 */
async function execute(sql, params = []) {
  const result = await pool.query(sql, params);
  return {
    rows: result.rows,
    rowCount: result.rowCount,
  };
}

/**
 * Closes the PostgreSQL pool cleanly (used by tests or shutdown hooks).
 */
async function closeDatabase() {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

module.exports = {
  initDatabase,
  queryAll,
  queryOne,
  execute,
  closeDatabase,
};
