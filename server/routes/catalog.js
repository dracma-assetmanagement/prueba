const express = require('express');
const { getDb } = require('../db/schema');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

function verifySiteOwner(req, res) {
  const db = getDb();
  const site = db.prepare('SELECT * FROM sites WHERE id = ? AND user_id = ?').get(req.params.siteId, req.user.id);
  if (!site) {
    res.status(404).json({ error: 'Sitio no encontrado' });
    return null;
  }
  return site;
}

// --- CATEGORÍAS ---

router.get('/:siteId/categories', (req, res) => {
  if (!verifySiteOwner(req, res)) return;
  const db = getDb();
  const categories = db.prepare('SELECT * FROM catalog_categories WHERE site_id = ? ORDER BY sort_order').all(req.params.siteId);
  res.json({ categories });
});

router.post('/:siteId/categories', (req, res) => {
  if (!verifySiteOwner(req, res)) return;
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Nombre requerido' });

  const db = getDb();
  const maxOrder = db.prepare('SELECT MAX(sort_order) as m FROM catalog_categories WHERE site_id = ?').get(req.params.siteId);
  const result = db.prepare('INSERT INTO catalog_categories (site_id, name, sort_order) VALUES (?, ?, ?)')
    .run(req.params.siteId, name, (maxOrder?.m || 0) + 1);

  const category = db.prepare('SELECT * FROM catalog_categories WHERE id = ?').get(result.lastInsertRowid);
  res.json({ category });
});

router.put('/:siteId/categories/:catId', (req, res) => {
  if (!verifySiteOwner(req, res)) return;
  const { name, sort_order } = req.body;
  const db = getDb();
  db.prepare('UPDATE catalog_categories SET name = COALESCE(?, name), sort_order = COALESCE(?, sort_order) WHERE id = ? AND site_id = ?')
    .run(name, sort_order, req.params.catId, req.params.siteId);
  const category = db.prepare('SELECT * FROM catalog_categories WHERE id = ?').get(req.params.catId);
  res.json({ category });
});

router.delete('/:siteId/categories/:catId', (req, res) => {
  if (!verifySiteOwner(req, res)) return;
  const db = getDb();
  db.prepare('DELETE FROM catalog_categories WHERE id = ? AND site_id = ?').run(req.params.catId, req.params.siteId);
  res.json({ ok: true });
});

// --- PRODUCTOS ---

router.get('/:siteId/products', (req, res) => {
  if (!verifySiteOwner(req, res)) return;
  const db = getDb();
  const { category_id } = req.query;
  let products;
  if (category_id) {
    products = db.prepare('SELECT * FROM catalog_products WHERE site_id = ? AND category_id = ? ORDER BY sort_order').all(req.params.siteId, category_id);
  } else {
    products = db.prepare('SELECT * FROM catalog_products WHERE site_id = ? ORDER BY sort_order').all(req.params.siteId);
  }
  products = products.map(p => ({ ...p, gallery: JSON.parse(p.gallery || '[]') }));
  res.json({ products });
});

router.post('/:siteId/products', (req, res) => {
  if (!verifySiteOwner(req, res)) return;
  const { name, description, price, currency, category_id, image_url, gallery, available } = req.body;
  if (!name) return res.status(400).json({ error: 'Nombre del producto requerido' });

  const db = getDb();
  const maxOrder = db.prepare('SELECT MAX(sort_order) as m FROM catalog_products WHERE site_id = ?').get(req.params.siteId);

  const result = db.prepare(`
    INSERT INTO catalog_products (site_id, category_id, name, description, price, currency, image_url, gallery, available, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    req.params.siteId,
    category_id || null,
    name,
    description || '',
    price || 0,
    currency || 'USD',
    image_url || '',
    JSON.stringify(gallery || []),
    available !== undefined ? available : 1,
    (maxOrder?.m || 0) + 1
  );

  const product = db.prepare('SELECT * FROM catalog_products WHERE id = ?').get(result.lastInsertRowid);
  product.gallery = JSON.parse(product.gallery);
  res.json({ product });
});

router.put('/:siteId/products/:prodId', (req, res) => {
  if (!verifySiteOwner(req, res)) return;
  const { name, description, price, currency, category_id, image_url, gallery, available, sort_order } = req.body;
  const db = getDb();

  db.prepare(`
    UPDATE catalog_products SET
      name = COALESCE(?, name),
      description = COALESCE(?, description),
      price = COALESCE(?, price),
      currency = COALESCE(?, currency),
      category_id = COALESCE(?, category_id),
      image_url = COALESCE(?, image_url),
      gallery = COALESCE(?, gallery),
      available = COALESCE(?, available),
      sort_order = COALESCE(?, sort_order)
    WHERE id = ? AND site_id = ?
  `).run(
    name, description, price, currency, category_id, image_url,
    gallery ? JSON.stringify(gallery) : null,
    available, sort_order, req.params.prodId, req.params.siteId
  );

  const product = db.prepare('SELECT * FROM catalog_products WHERE id = ?').get(req.params.prodId);
  if (product) product.gallery = JSON.parse(product.gallery);
  res.json({ product });
});

router.delete('/:siteId/products/:prodId', (req, res) => {
  if (!verifySiteOwner(req, res)) return;
  const db = getDb();
  db.prepare('DELETE FROM catalog_products WHERE id = ? AND site_id = ?').run(req.params.prodId, req.params.siteId);
  res.json({ ok: true });
});

module.exports = router;
