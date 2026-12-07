const { queryAll, queryOne, execute } = require('../database/db');

/**
 * Lists all categories along with their product count and optional search filter.
 */
async function listCategories(req, res) {
  const search = req.query.search ? String(req.query.search).trim() : '';
  let sql = `
    SELECT
      c.id,
      c.name,
      c.description,
      c.status,
      c.created_at,
      c.updated_at,
      COUNT(p.id)::int AS product_count
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.id
  `;
  const params = [];

  if (search) {
    sql += ' WHERE LOWER(c.name) LIKE $1 OR LOWER(c.description) LIKE $1';
    params.push(`%${search.toLowerCase()}%`);
  }

  sql += ' GROUP BY c.id ORDER BY c.id DESC';

  const categories = await queryAll(sql, params);
  return res.json(categories);
}

/**
 * Returns a single category by ID along with its related products.
 */
async function getCategoryById(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'ID de categoría inválido.' });
  }

  const category = await queryOne(
    `
    SELECT
      c.id,
      c.name,
      c.description,
      c.status,
      c.created_at,
      c.updated_at,
      COUNT(p.id)::int AS product_count
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.id
    WHERE c.id = $1
    GROUP BY c.id
    `,
    [id]
  );

  if (!category) {
    return res.status(404).json({ message: 'Categoría no encontrada.' });
  }

  const products = await queryAll(
    'SELECT id, sku, name, price::float AS price, stock FROM products WHERE category_id = $1 ORDER BY name ASC',
    [id]
  );

  return res.json({ ...category, products });
}

/**
 * Creates a new category.
 */
async function createCategory(req, res) {
  const { name, description = '', status = 'activa' } = req.body || {};

  if (!name || !String(name).trim()) {
    return res.status(400).json({ message: 'El nombre de la categoría es obligatorio.' });
  }

  const cleanName = String(name).trim();
  const cleanStatus = status === 'inactiva' ? 'inactiva' : 'activa';

  const duplicate = await queryOne(
    'SELECT id FROM categories WHERE LOWER(name) = $1',
    [cleanName.toLowerCase()]
  );
  if (duplicate) {
    return res.status(409).json({ message: 'Ya existe una categoría con ese nombre.' });
  }

  const result = await execute(
    'INSERT INTO categories (name, description, status) VALUES ($1, $2, $3) RETURNING *',
    [cleanName, String(description).trim(), cleanStatus]
  );

  return res.status(201).json(result.rows[0]);
}

/**
 * Updates an existing category by ID.
 */
async function updateCategory(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'ID de categoría inválido.' });
  }

  const existing = await queryOne('SELECT * FROM categories WHERE id = $1', [id]);
  if (!existing) {
    return res.status(404).json({ message: 'Categoría no encontrada.' });
  }

  const { name, description, status } = req.body || {};
  const cleanName = name !== undefined ? String(name).trim() : existing.name;

  if (!cleanName) {
    return res.status(400).json({ message: 'El nombre de la categoría no puede estar vacío.' });
  }

  const duplicate = await queryOne(
    'SELECT id FROM categories WHERE LOWER(name) = $1 AND id != $2',
    [cleanName.toLowerCase(), id]
  );
  if (duplicate) {
    return res.status(409).json({ message: 'Ya existe otra categoría con ese nombre.' });
  }

  const cleanDescription =
    description !== undefined ? String(description).trim() : existing.description;
  const cleanStatus =
    status !== undefined ? (status === 'inactiva' ? 'inactiva' : 'activa') : existing.status;

  const result = await execute(
    `UPDATE categories
     SET name = $1, description = $2, status = $3, updated_at = NOW()
     WHERE id = $4
     RETURNING *`,
    [cleanName, cleanDescription, cleanStatus, id]
  );

  return res.json(result.rows[0]);
}

/**
 * Deletes a category if it has no associated products.
 */
async function deleteCategory(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'ID de categoría inválido.' });
  }

  const existing = await queryOne('SELECT * FROM categories WHERE id = $1', [id]);
  if (!existing) {
    return res.status(404).json({ message: 'Categoría no encontrada.' });
  }

  const productCount = await queryOne(
    'SELECT COUNT(*)::int AS count FROM products WHERE category_id = $1',
    [id]
  );
  if (productCount && productCount.count > 0) {
    return res.status(409).json({
      message: `No se puede eliminar la categoría "${existing.name}" porque tiene ${productCount.count} producto(s) asociado(s).`,
    });
  }

  await execute('DELETE FROM categories WHERE id = $1', [id]);
  return res.json({ message: 'Categoría eliminada correctamente.', id });
}

module.exports = {
  listCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
};
