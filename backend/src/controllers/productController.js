const { queryAll, queryOne, execute } = require('../database/db');

/**
 * Lists all products with their category name, supporting search and categoryId filters.
 */
function listProducts(req, res) {
  const { categoryId, search } = req.query || {};
  const conditions = [];
  const params = [];

  if (categoryId) {
    const parsedCatId = Number(categoryId);
    if (Number.isInteger(parsedCatId) && parsedCatId > 0) {
      conditions.push('p.category_id = ?');
      params.push(parsedCatId);
    }
  }

  if (search && String(search).trim()) {
    const pattern = `%${String(search).trim().toLowerCase()}%`;
    conditions.push('(LOWER(p.name) LIKE ? OR LOWER(p.sku) LIKE ? OR LOWER(c.name) LIKE ?)');
    params.push(pattern, pattern, pattern);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const products = queryAll(
    `
    SELECT
      p.id,
      p.category_id,
      c.name AS category_name,
      p.sku,
      p.name,
      p.description,
      p.price,
      p.stock,
      p.created_at,
      p.updated_at
    FROM products p
    INNER JOIN categories c ON c.id = p.category_id
    ${whereClause}
    ORDER BY p.id DESC
    `,
    params
  );

  return res.json(products);
}

/**
 * Returns a single product by ID with its category details.
 */
function getProductById(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'ID de producto inválido.' });
  }

  const product = queryOne(
    `
    SELECT
      p.id,
      p.category_id,
      c.name AS category_name,
      p.sku,
      p.name,
      p.description,
      p.price,
      p.stock,
      p.created_at,
      p.updated_at
    FROM products p
    INNER JOIN categories c ON c.id = p.category_id
    WHERE p.id = ?
    `,
    [id]
  );

  if (!product) {
    return res.status(404).json({ message: 'Producto no encontrado.' });
  }

  return res.json(product);
}

/**
 * Validates and normalizes product input fields.
 */
function validateProductPayload(body) {
  const { category_id, sku, name, description = '', price, stock } = body || {};
  const categoryId = Number(category_id);
  const parsedPrice = Number(price);
  const parsedStock = Number(stock);

  if (!Number.isInteger(categoryId) || categoryId <= 0) {
    return { error: 'Debes seleccionar una categoría válida.' };
  }
  if (!sku || !String(sku).trim()) {
    return { error: 'El código SKU es obligatorio.' };
  }
  if (!name || !String(name).trim()) {
    return { error: 'El nombre del producto es obligatorio.' };
  }
  if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
    return { error: 'El precio debe ser un número mayor o igual a 0.' };
  }
  if (!Number.isInteger(parsedStock) || parsedStock < 0) {
    return { error: 'El stock debe ser un entero mayor o igual a 0.' };
  }

  return {
    data: {
      categoryId,
      sku: String(sku).trim().toUpperCase(),
      name: String(name).trim(),
      description: String(description).trim(),
      price: Number(parsedPrice.toFixed(2)),
      stock: parsedStock,
    },
  };
}

/**
 * Creates a new product linked to an existing category.
 */
function createProduct(req, res) {
  const { error, data } = validateProductPayload(req.body);
  if (error) {
    return res.status(400).json({ message: error });
  }

  const category = queryOne('SELECT id FROM categories WHERE id = ?', [data.categoryId]);
  if (!category) {
    return res.status(404).json({ message: 'La categoría seleccionada no existe.' });
  }

  const existingSku = queryOne('SELECT id FROM products WHERE UPPER(sku) = ?', [data.sku]);
  if (existingSku) {
    return res.status(409).json({ message: `Ya existe un producto con el SKU "${data.sku}".` });
  }

  const result = execute(
    `INSERT INTO products (category_id, sku, name, description, price, stock)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [data.categoryId, data.sku, data.name, data.description, data.price, data.stock]
  );

  const created = queryOne(
    `SELECT p.*, c.name AS category_name
     FROM products p
     INNER JOIN categories c ON c.id = p.category_id
     WHERE p.id = ?`,
    [result.lastInsertRowid]
  );

  return res.status(201).json(created);
}

/**
 * Updates an existing product by ID.
 */
function updateProduct(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'ID de producto inválido.' });
  }

  const existing = queryOne('SELECT * FROM products WHERE id = ?', [id]);
  if (!existing) {
    return res.status(404).json({ message: 'Producto no encontrado.' });
  }

  const merged = {
    category_id: req.body?.category_id ?? existing.category_id,
    sku: req.body?.sku ?? existing.sku,
    name: req.body?.name ?? existing.name,
    description: req.body?.description ?? existing.description,
    price: req.body?.price ?? existing.price,
    stock: req.body?.stock ?? existing.stock,
  };

  const { error, data } = validateProductPayload(merged);
  if (error) {
    return res.status(400).json({ message: error });
  }

  const category = queryOne('SELECT id FROM categories WHERE id = ?', [data.categoryId]);
  if (!category) {
    return res.status(404).json({ message: 'La categoría seleccionada no existe.' });
  }

  const duplicateSku = queryOne(
    'SELECT id FROM products WHERE UPPER(sku) = ? AND id != ?',
    [data.sku, id]
  );
  if (duplicateSku) {
    return res.status(409).json({ message: `Otro producto ya utiliza el SKU "${data.sku}".` });
  }

  execute(
    `UPDATE products
     SET category_id = ?, sku = ?, name = ?, description = ?, price = ?, stock = ?, updated_at = datetime('now')
     WHERE id = ?`,
    [data.categoryId, data.sku, data.name, data.description, data.price, data.stock, id]
  );

  const updated = queryOne(
    `SELECT p.*, c.name AS category_name
     FROM products p
     INNER JOIN categories c ON c.id = p.category_id
     WHERE p.id = ?`,
    [id]
  );

  return res.json(updated);
}

/**
 * Deletes a product by ID.
 */
function deleteProduct(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'ID de producto inválido.' });
  }

  const existing = queryOne('SELECT id, name FROM products WHERE id = ?', [id]);
  if (!existing) {
    return res.status(404).json({ message: 'Producto no encontrado.' });
  }

  execute('DELETE FROM products WHERE id = ?', [id]);
  return res.json({ message: 'Producto eliminado correctamente.', id });
}

module.exports = {
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
