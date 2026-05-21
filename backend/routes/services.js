const router = require('express').Router();
const { v4 } = require('uuid');
const db = require('../database');
const { auth } = require('./auth');

// GET /api/services?tenant_id=xxx
router.get('/', (req, res) => {
  const { tenant_id } = req.query;
  if (!tenant_id) return res.status(400).json({ error: 'tenant_id requerido' });
  res.json(db.prepare('SELECT * FROM services WHERE tenant_id = ? AND active = 1 ORDER BY type, name').all(tenant_id));
});

// POST /api/services
router.post('/', auth, (req, res) => {
  const { tenant_id, name, type, duration, price, tag } = req.body;
  if (!tenant_id || !name) return res.status(400).json({ error: 'tenant_id y name requeridos' });
  const id = v4();
  db.prepare(`
    INSERT INTO services(id, tenant_id, name, type, duration, price, price_usd, tag)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, tenant_id, name, type||'Peluquería', parseInt(duration)||30,
    parseFloat(price)||0, parseFloat(price)||0, tag||'#Express');
  res.status(201).json({ id, name, type, duration, price, tag, active: 1 });
});

// PATCH /api/services/:id
router.patch('/:id', auth, (req, res) => {
  const { name, type, duration, price, tag, active } = req.body;
  db.prepare(`
    UPDATE services SET
      name     = COALESCE(?, name),
      type     = COALESCE(?, type),
      duration = COALESCE(?, duration),
      price    = COALESCE(?, price),
      tag      = COALESCE(?, tag),
      active   = COALESCE(?, active)
    WHERE id = ?
  `).run(name||null, type||null, duration||null, price||null, tag||null,
    active != null ? active : null, req.params.id);
  res.json({ ok: true });
});

// DELETE /api/services/:id  (soft delete)
router.delete('/:id', auth, (req, res) => {
  db.prepare('UPDATE services SET active = 0 WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
