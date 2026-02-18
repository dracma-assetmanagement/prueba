const express = require('express');
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../db/schema');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

const UPLOADS_DIR = path.join(__dirname, '..', '..', 'public', 'uploads');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const fs = require('fs');
    if (!fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, uuidv4() + ext);
  }
});

const fileFilter = (req, file, cb) => {
  const allowed = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Tipo de archivo no permitido. Solo imágenes.'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB
});

router.use(authMiddleware);

// Subir imagen
router.post('/:siteId/upload', upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No se recibió ningún archivo' });
  }

  const db = getDb();
  const site = db.prepare('SELECT * FROM sites WHERE id = ? AND user_id = ?').get(req.params.siteId, req.user.id);
  if (!site) {
    // Eliminar archivo subido si el sitio no pertenece al usuario
    const fs = require('fs');
    fs.unlinkSync(req.file.path);
    return res.status(404).json({ error: 'Sitio no encontrado' });
  }

  const url = '/uploads/' + req.file.filename;

  db.prepare(
    'INSERT INTO media (site_id, filename, original_name, mime_type, size, url) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(site.id, req.file.filename, req.file.originalname, req.file.mimetype, req.file.size, url);

  res.json({ url, filename: req.file.filename, original_name: req.file.originalname });
});

// Subir múltiples imágenes
router.post('/:siteId/upload-multiple', upload.array('images', 20), (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: 'No se recibieron archivos' });
  }

  const db = getDb();
  const site = db.prepare('SELECT * FROM sites WHERE id = ? AND user_id = ?').get(req.params.siteId, req.user.id);
  if (!site) {
    const fs = require('fs');
    req.files.forEach(f => fs.unlinkSync(f.path));
    return res.status(404).json({ error: 'Sitio no encontrado' });
  }

  const files = req.files.map(file => {
    const url = '/uploads/' + file.filename;
    db.prepare(
      'INSERT INTO media (site_id, filename, original_name, mime_type, size, url) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(site.id, file.filename, file.originalname, file.mimetype, file.size, url);
    return { url, filename: file.filename, original_name: file.originalname };
  });

  res.json({ files });
});

// Listar medios del sitio
router.get('/:siteId/media', (req, res) => {
  const db = getDb();
  const site = db.prepare('SELECT * FROM sites WHERE id = ? AND user_id = ?').get(req.params.siteId, req.user.id);
  if (!site) return res.status(404).json({ error: 'Sitio no encontrado' });

  const media = db.prepare('SELECT * FROM media WHERE site_id = ? ORDER BY created_at DESC').all(site.id);
  res.json({ media });
});

// Eliminar medio
router.delete('/:siteId/media/:mediaId', (req, res) => {
  const db = getDb();
  const site = db.prepare('SELECT * FROM sites WHERE id = ? AND user_id = ?').get(req.params.siteId, req.user.id);
  if (!site) return res.status(404).json({ error: 'Sitio no encontrado' });

  const media = db.prepare('SELECT * FROM media WHERE id = ? AND site_id = ?').get(req.params.mediaId, site.id);
  if (!media) return res.status(404).json({ error: 'Archivo no encontrado' });

  const fs = require('fs');
  const filePath = path.join(UPLOADS_DIR, media.filename);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

  db.prepare('DELETE FROM media WHERE id = ?').run(media.id);
  res.json({ ok: true });
});

module.exports = router;
