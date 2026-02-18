const express = require('express');
const { getDb } = require('../db/schema');

const router = express.Router();

// Ver sitio público por slug
router.get('/:slug', (req, res) => {
  const db = getDb();
  const site = db.prepare('SELECT * FROM sites WHERE slug = ? AND published = 1').get(req.params.slug);
  if (!site) return res.status(404).json({ error: 'Sitio no encontrado' });

  const pages = db.prepare('SELECT id, slug, title, sort_order, is_home FROM pages WHERE site_id = ? ORDER BY sort_order').all(site.id);
  res.json({ site, pages });
});

// Ver página pública
router.get('/:slug/:pageSlug', (req, res) => {
  const db = getDb();
  const site = db.prepare('SELECT * FROM sites WHERE slug = ? AND published = 1').get(req.params.slug);
  if (!site) return res.status(404).json({ error: 'Sitio no encontrado' });

  const page = db.prepare('SELECT * FROM pages WHERE site_id = ? AND slug = ?').get(site.id, req.params.pageSlug);
  if (!page) return res.status(404).json({ error: 'Página no encontrada' });

  const sections = db.prepare('SELECT * FROM sections WHERE page_id = ? ORDER BY sort_order').all(page.id);
  page.sections = sections.map(s => ({ ...s, config: JSON.parse(s.config || '{}') }));

  const pages = db.prepare('SELECT id, slug, title, sort_order, is_home FROM pages WHERE site_id = ? ORDER BY sort_order').all(site.id);
  res.json({ site, page, pages });
});

// Catálogo público
router.get('/:slug/catalog/products', (req, res) => {
  const db = getDb();
  const site = db.prepare('SELECT * FROM sites WHERE slug = ? AND published = 1').get(req.params.slug);
  if (!site) return res.status(404).json({ error: 'Sitio no encontrado' });

  const categories = db.prepare('SELECT * FROM catalog_categories WHERE site_id = ? ORDER BY sort_order').all(site.id);
  let products = db.prepare('SELECT * FROM catalog_products WHERE site_id = ? AND available = 1 ORDER BY sort_order').all(site.id);
  products = products.map(p => ({ ...p, gallery: JSON.parse(p.gallery || '[]') }));

  res.json({ categories, products });
});

module.exports = router;
