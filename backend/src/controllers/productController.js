const { queryAll, queryOne, execute } = require('../database/db');

/**
 * Lists all products with their category name, supporting search and categoryId filters.
 */
async function listProducts(req, res) {
  const { categoryId, search } = req.query || {};
  const conditions = [];
  const params = [];

  if (categoryId) {
    const parsedCatId = Number(categoryId);
    if (Number.isInteger(parsedCatId) && parsedCatId > 0) {
      params.push(parsedCatId);
      conditions.push(`p.category_id = $${params.length}`);
    }
  }

  if (search && String(search).trim()) {
    params.push(`%${String(search).trim().toLowerCase()}%`);
    const idx = params.length;
    conditions.push(
      `(LOWER(p.name) LIKE $${idx} OR LOWER(p.sku) LIKE $${idx} OR LOWER(c.name) LIKE $${idx})`
    );
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const products = await queryAll(
    `
    SELECT
      p.id,
      p.category_id,
      c.name AS category_name,
      p.sku,
      p.name,
      p.description,
      p.price::float AS price,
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
async function getProductById(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'ID de producto inválido.' });
  }

  const product = await queryOne(
    `
    SELECT
      p.id,
      p.category_id,
      c.name AS category_name,
      p.sku,
      p.name,
      p.description,
      p.price::float AS price,
      p.stock,
      p.created_at,
      p.updated_at
    FROM products p
    INNER JOIN categories c ON c.id = p.category_id
    WHERE p.id = $1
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
async function createProduct(req, res) {
  const { error, data } = validateProductPayload(req.body);
  if (error) {
    return res.status(400).json({ message: error });
  }

  const category = await queryOne('SELECT id FROM categories WHERE id = $1', [data.categoryId]);
  if (!category) {
    return res.status(404).json({ message: 'La categoría seleccionada no existe.' });
  }

  const existingSku = await queryOne('SELECT id FROM products WHERE UPPER(sku) = $1', [data.sku]);
  if (existingSku) {
    return res.status(409).json({ message: `Ya existe un producto con el SKU "${data.sku}".` });
  }

  const inserted = await execute(
    `INSERT INTO products (category_id, sku, name, description, price, stock)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [data.categoryId, data.sku, data.name, data.description, data.price, data.stock]
  );

  const created = await queryOne(
    `SELECT p.id, p.category_id, c.name AS category_name, p.sku, p.name, p.description,
            p.price::float AS price, p.stock, p.created_at, p.updated_at
     FROM products p
     INNER JOIN categories c ON c.id = p.category_id
     WHERE p.id = $1`,
    [inserted.rows[0].id]
  );

  return res.status(201).json(created);
}

/**
 * Updates an existing product by ID.
 */
async function updateProduct(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'ID de producto inválido.' });
  }

  const existing = await queryOne('SELECT * FROM products WHERE id = $1', [id]);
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

  const category = await queryOne('SELECT id FROM categories WHERE id = $1', [data.categoryId]);
  if (!category) {
    return res.status(404).json({ message: 'La categoría seleccionada no existe.' });
  }

  const duplicateSku = await queryOne(
    'SELECT id FROM products WHERE UPPER(sku) = $1 AND id != $2',
    [data.sku, id]
  );
  if (duplicateSku) {
    return res.status(409).json({ message: `Otro producto ya utiliza el SKU "${data.sku}".` });
  }

  await execute(
    `UPDATE products
     SET category_id = $1, sku = $2, name = $3, description = $4, price = $5, stock = $6, updated_at = NOW()
     WHERE id = $7`,
    [data.categoryId, data.sku, data.name, data.description, data.price, data.stock, id]
  );

  const updated = await queryOne(
    `SELECT p.id, p.category_id, c.name AS category_name, p.sku, p.name, p.description,
            p.price::float AS price, p.stock, p.created_at, p.updated_at
     FROM products p
     INNER JOIN categories c ON c.id = p.category_id
     WHERE p.id = $1`,
    [id]
  );

  return res.json(updated);
}

/**
 * Deletes a product by ID.
 */
async function deleteProduct(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'ID de producto inválido.' });
  }

  const existing = await queryOne('SELECT id, name FROM products WHERE id = $1', [id]);
  if (!existing) {
    return res.status(404).json({ message: 'Producto no encontrado.' });
  }

  await execute('DELETE FROM products WHERE id = $1', [id]);
  return res.json({ message: 'Producto eliminado correctamente.', id });
}

module.exports = {
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
