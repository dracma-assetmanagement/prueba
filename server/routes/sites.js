const express = require('express');
const { getDb } = require('../db/schema');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

// Listar sitios del usuario
router.get('/', (req, res) => {
  const db = getDb();
  const sites = db.prepare('SELECT * FROM sites WHERE user_id = ? ORDER BY updated_at DESC').all(req.user.id);
  res.json({ sites });
});

// Crear sitio
router.post('/', (req, res) => {
  const { name, slug, description } = req.body;
  if (!name || !slug) {
    return res.status(400).json({ error: 'Nombre y slug son requeridos' });
  }

  const cleanSlug = slug.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-');
  const db = getDb();

  const existing = db.prepare('SELECT id FROM sites WHERE slug = ?').get(cleanSlug);
  if (existing) {
    return res.status(400).json({ error: 'Ese slug ya está en uso' });
  }

  const result = db.prepare(
    'INSERT INTO sites (user_id, slug, name, description) VALUES (?, ?, ?, ?)'
  ).run(req.user.id, cleanSlug, name, description || '');

  // Crear página de inicio por defecto
  const siteId = result.lastInsertRowid;
  db.prepare(
    'INSERT INTO pages (site_id, slug, title, is_home, sort_order) VALUES (?, ?, ?, 1, 0)'
  ).run(siteId, 'inicio', 'Inicio');

  // Crear sección hero por defecto
  const page = db.prepare('SELECT id FROM pages WHERE site_id = ? AND is_home = 1').get(siteId);
  if (page) {
    db.prepare(
      'INSERT INTO sections (page_id, type, sort_order, config) VALUES (?, ?, 0, ?)'
    ).run(page.id, 'hero', JSON.stringify({
      title: name,
      subtitle: description || 'Bienvenido a nuestro sitio web',
      buttonText: 'Conoce más',
      buttonLink: '#',
      backgroundImage: '',
      overlay: true
    }));
  }

  const site = db.prepare('SELECT * FROM sites WHERE id = ?').get(siteId);
  res.json({ site });
});

// Obtener sitio
router.get('/:id', (req, res) => {
  const db = getDb();
  const site = db.prepare('SELECT * FROM sites WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!site) return res.status(404).json({ error: 'Sitio no encontrado' });
  res.json({ site });
});

// Actualizar sitio
router.put('/:id', (req, res) => {
  const db = getDb();
  const site = db.prepare('SELECT * FROM sites WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!site) return res.status(404).json({ error: 'Sitio no encontrado' });

  const { name, description, logo_url, primary_color, secondary_color, font_family, published } = req.body;

  db.prepare(`
    UPDATE sites SET
      name = COALESCE(?, name),
      description = COALESCE(?, description),
      logo_url = COALESCE(?, logo_url),
      primary_color = COALESCE(?, primary_color),
      secondary_color = COALESCE(?, secondary_color),
      font_family = COALESCE(?, font_family),
      published = COALESCE(?, published),
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(name, description, logo_url, primary_color, secondary_color, font_family, published, req.params.id);

  const updated = db.prepare('SELECT * FROM sites WHERE id = ?').get(req.params.id);
  res.json({ site: updated });
});

// Eliminar sitio
router.delete('/:id', (req, res) => {
  const db = getDb();
  const site = db.prepare('SELECT * FROM sites WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!site) return res.status(404).json({ error: 'Sitio no encontrado' });
  db.prepare('DELETE FROM sites WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
