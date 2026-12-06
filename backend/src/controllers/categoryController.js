const { queryAll, queryOne, execute } = require('../database/db');

/**
 * Lists all categories along with their product count and optional search filter.
 */
function listCategories(req, res) {
  const search = req.query.search ? String(req.query.search).trim() : '';
  let sql = `
    SELECT
      c.id,
      c.name,
      c.description,
      c.status,
      c.created_at,
      c.updated_at,
      COUNT(p.id) AS product_count
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.id
  `;
  const params = [];

  if (search) {
    sql += ' WHERE LOWER(c.name) LIKE ? OR LOWER(c.description) LIKE ?';
    const pattern = `%${search.toLowerCase()}%`;
    params.push(pattern, pattern);
  }

  sql += ' GROUP BY c.id ORDER BY c.id DESC';

  const categories = queryAll(sql, params);
  return res.json(categories);
}

/**
 * Returns a single category by ID along with its related products.
 */
function getCategoryById(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'ID de categoría inválido.' });
  }

  const category = queryOne(
    `
    SELECT
      c.id,
      c.name,
      c.description,
      c.status,
      c.created_at,
      c.updated_at,
      COUNT(p.id) AS product_count
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.id
    WHERE c.id = ?
    GROUP BY c.id
    `,
    [id]
  );

  if (!category) {
    return res.status(404).json({ message: 'Categoría no encontrada.' });
  }

  const products = queryAll(
    'SELECT id, sku, name, price, stock FROM products WHERE category_id = ? ORDER BY name ASC',
    [id]
  );

  return res.json({ ...category, products });
}

/**
 * Creates a new category.
 */
function createCategory(req, res) {
  const { name, description = '', status = 'activa' } = req.body || {};

  if (!name || !String(name).trim()) {
    return res.status(400).json({ message: 'El nombre de la categoría es obligatorio.' });
  }

  const cleanName = String(name).trim();
  const cleanStatus = status === 'inactiva' ? 'inactiva' : 'activa';

  const duplicate = queryOne('SELECT id FROM categories WHERE LOWER(name) = ?', [
    cleanName.toLowerCase(),
  ]);
  if (duplicate) {
    return res.status(409).json({ message: 'Ya existe una categoría con ese nombre.' });
  }

  const result = execute(
    'INSERT INTO categories (name, description, status) VALUES (?, ?, ?)',
    [cleanName, String(description).trim(), cleanStatus]
  );

  const created = queryOne('SELECT * FROM categories WHERE id = ?', [result.lastInsertRowid]);
  return res.status(201).json(created);
}

/**
 * Updates an existing category by ID.
 */
function updateCategory(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'ID de categoría inválido.' });
  }

  const existing = queryOne('SELECT * FROM categories WHERE id = ?', [id]);
  if (!existing) {
    return res.status(404).json({ message: 'Categoría no encontrada.' });
  }

  const { name, description, status } = req.body || {};
  const cleanName = name !== undefined ? String(name).trim() : existing.name;

  if (!cleanName) {
    return res.status(400).json({ message: 'El nombre de la categoría no puede estar vacío.' });
  }

  const duplicate = queryOne(
    'SELECT id FROM categories WHERE LOWER(name) = ? AND id != ?',
    [cleanName.toLowerCase(), id]
  );
  if (duplicate) {
    return res.status(409).json({ message: 'Ya existe otra categoría con ese nombre.' });
  }

  const cleanDescription =
    description !== undefined ? String(description).trim() : existing.description;
  const cleanStatus =
    status !== undefined ? (status === 'inactiva' ? 'inactiva' : 'activa') : existing.status;

  execute(
    `UPDATE categories
     SET name = ?, description = ?, status = ?, updated_at = datetime('now')
     WHERE id = ?`,
    [cleanName, cleanDescription, cleanStatus, id]
  );

  const updated = queryOne('SELECT * FROM categories WHERE id = ?', [id]);
  return res.json(updated);
}

/**
 * Deletes a category if it has no associated products.
 */
function deleteCategory(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'ID de categoría inválido.' });
  }

  const existing = queryOne('SELECT * FROM categories WHERE id = ?', [id]);
  if (!existing) {
    return res.status(404).json({ message: 'Categoría no encontrada.' });
  }

  const productCount = queryOne(
    'SELECT COUNT(*) AS count FROM products WHERE category_id = ?',
    [id]
  );
  if (productCount && productCount.count > 0) {
    return res.status(409).json({
      message: `No se puede eliminar la categoría "${existing.name}" porque tiene ${productCount.count} producto(s) asociado(s).`,
    });
  }

  execute('DELETE FROM categories WHERE id = ?', [id]);
  return res.json({ message: 'Categoría eliminada correctamente.', id });
}

module.exports = {
  listCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
};
