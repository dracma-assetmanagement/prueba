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

// Listar páginas de un sitio
router.get('/:siteId/pages', (req, res) => {
  if (!verifySiteOwner(req, res)) return;
  const db = getDb();
  const pages = db.prepare('SELECT * FROM pages WHERE site_id = ? ORDER BY sort_order').all(req.params.siteId);
  res.json({ pages });
});

// Crear página
router.post('/:siteId/pages', (req, res) => {
  if (!verifySiteOwner(req, res)) return;
  const { title, slug } = req.body;
  if (!title || !slug) return res.status(400).json({ error: 'Título y slug son requeridos' });

  const cleanSlug = slug.toLowerCase().replace(/[^a-z0-9-]/g, '-');
  const db = getDb();

  const existing = db.prepare('SELECT id FROM pages WHERE site_id = ? AND slug = ?').get(req.params.siteId, cleanSlug);
  if (existing) return res.status(400).json({ error: 'Slug ya existe en este sitio' });

  const maxOrder = db.prepare('SELECT MAX(sort_order) as m FROM pages WHERE site_id = ?').get(req.params.siteId);
  const result = db.prepare(
    'INSERT INTO pages (site_id, slug, title, sort_order) VALUES (?, ?, ?, ?)'
  ).run(req.params.siteId, cleanSlug, title, (maxOrder?.m || 0) + 1);

  const page = db.prepare('SELECT * FROM pages WHERE id = ?').get(result.lastInsertRowid);
  res.json({ page });
});

// Obtener página con secciones
router.get('/:siteId/pages/:pageId', (req, res) => {
  if (!verifySiteOwner(req, res)) return;
  const db = getDb();
  const page = db.prepare('SELECT * FROM pages WHERE id = ? AND site_id = ?').get(req.params.pageId, req.params.siteId);
  if (!page) return res.status(404).json({ error: 'Página no encontrada' });

  const sections = db.prepare('SELECT * FROM sections WHERE page_id = ? ORDER BY sort_order').all(page.id);
  page.sections = sections.map(s => ({ ...s, config: JSON.parse(s.config || '{}') }));
  res.json({ page });
});

// Actualizar página
router.put('/:siteId/pages/:pageId', (req, res) => {
  if (!verifySiteOwner(req, res)) return;
  const db = getDb();
  const { title, sort_order } = req.body;
  db.prepare('UPDATE pages SET title = COALESCE(?, title), sort_order = COALESCE(?, sort_order) WHERE id = ? AND site_id = ?')
    .run(title, sort_order, req.params.pageId, req.params.siteId);
  const page = db.prepare('SELECT * FROM pages WHERE id = ?').get(req.params.pageId);
  res.json({ page });
});

// Eliminar página
router.delete('/:siteId/pages/:pageId', (req, res) => {
  if (!verifySiteOwner(req, res)) return;
  const db = getDb();
  const page = db.prepare('SELECT * FROM pages WHERE id = ? AND site_id = ?').get(req.params.pageId, req.params.siteId);
  if (!page) return res.status(404).json({ error: 'Página no encontrada' });
  if (page.is_home) return res.status(400).json({ error: 'No se puede eliminar la página de inicio' });
  db.prepare('DELETE FROM pages WHERE id = ?').run(req.params.pageId);
  res.json({ ok: true });
});

// --- SECCIONES ---

// Agregar sección a página
router.post('/:siteId/pages/:pageId/sections', (req, res) => {
  if (!verifySiteOwner(req, res)) return;
  const { type, config } = req.body;
  if (!type) return res.status(400).json({ error: 'Tipo de sección requerido' });

  const db = getDb();
  const maxOrder = db.prepare('SELECT MAX(sort_order) as m FROM sections WHERE page_id = ?').get(req.params.pageId);
  const result = db.prepare(
    'INSERT INTO sections (page_id, type, sort_order, config) VALUES (?, ?, ?, ?)'
  ).run(req.params.pageId, type, (maxOrder?.m || 0) + 1, JSON.stringify(config || {}));

  const section = db.prepare('SELECT * FROM sections WHERE id = ?').get(result.lastInsertRowid);
  section.config = JSON.parse(section.config);
  res.json({ section });
});

// Actualizar sección
router.put('/:siteId/sections/:sectionId', (req, res) => {
  if (!verifySiteOwner(req, res)) return;
  const { config, sort_order } = req.body;
  const db = getDb();

  if (config !== undefined) {
    db.prepare('UPDATE sections SET config = ? WHERE id = ?').run(JSON.stringify(config), req.params.sectionId);
  }
  if (sort_order !== undefined) {
    db.prepare('UPDATE sections SET sort_order = ? WHERE id = ?').run(sort_order, req.params.sectionId);
  }

  const section = db.prepare('SELECT * FROM sections WHERE id = ?').get(req.params.sectionId);
  if (section) section.config = JSON.parse(section.config);
  res.json({ section });
});

// Eliminar sección
router.delete('/:siteId/sections/:sectionId', (req, res) => {
  if (!verifySiteOwner(req, res)) return;
  const db = getDb();
  db.prepare('DELETE FROM sections WHERE id = ?').run(req.params.sectionId);
  res.json({ ok: true });
});

// Reordenar secciones
router.put('/:siteId/pages/:pageId/sections/reorder', (req, res) => {
  if (!verifySiteOwner(req, res)) return;
  const { order } = req.body; // array de IDs en nuevo orden
  if (!Array.isArray(order)) return res.status(400).json({ error: 'Se requiere array de IDs' });

  const db = getDb();
  const stmt = db.prepare('UPDATE sections SET sort_order = ? WHERE id = ? AND page_id = ?');
  const updateAll = db.transaction(() => {
    order.forEach((id, index) => {
      stmt.run(index, id, req.params.pageId);
    });
  });
  updateAll();
  res.json({ ok: true });
});

module.exports = router;
