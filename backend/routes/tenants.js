const router = require('express').Router();
const { v4 } = require('uuid');
const db = require('../database');
const { auth } = require('./auth');

// GET /api/tenants
router.get('/', (req, res) => {
  const { city, country = 'EC', q } = req.query;
  let sql = `
    SELECT t.*, u.name as owner_name
    FROM tenants t
    LEFT JOIN users u ON t.owner_id = u.id
    WHERE t.status IN ('active','trial')
  `;
  const params = [];
  if (city)    { sql += ' AND LOWER(t.city) LIKE ?';    params.push(`%${city.toLowerCase()}%`); }
  if (country) { sql += ' AND t.country = ?';           params.push(country); }
  if (q)       { sql += ' AND (LOWER(t.name) LIKE ? OR LOWER(t.description) LIKE ?)'; params.push(`%${q.toLowerCase()}%`, `%${q.toLowerCase()}%`); }
  sql += ' ORDER BY t.rating DESC';
  res.json(db.prepare(sql).all(...params));
});

// GET /api/tenants/:id
router.get('/:id', (req, res) => {
  const t = db.prepare('SELECT * FROM tenants WHERE id = ?').get(req.params.id);
  if (!t) return res.status(404).json({ error: 'Negocio no encontrado' });
  const services = db.prepare('SELECT * FROM services WHERE tenant_id = ? AND active = 1').all(req.params.id);
  const staff    = db.prepare(`
    SELECT s.*, u.name, u.email FROM staff s
    JOIN users u ON s.user_id = u.id
    WHERE s.tenant_id = ? AND s.active = 1
  `).all(req.params.id);
  res.json({
    ...t,
    services,
    staff,
    schedule:      JSON.parse(t.schedule      || '{}'),
    payment_links: JSON.parse(t.payment_links || '{}')
  });
});

// POST /api/tenants
router.post('/', auth, (req, res) => {
  const { name, city, address, phone, description, business_type, schedule, instagram } = req.body;
  if (!name) return res.status(400).json({ error: 'Nombre del negocio requerido' });
  const id = v4();
  db.prepare(`
    INSERT INTO tenants(id,name,owner_id,city,address,phone,description,business_type,schedule,instagram,status,plan,trial_start)
    VALUES(?,?,?,?,?,?,?,?,?,?,'pending','trial',datetime('now'))
  `).run(id, name, req.user.id, city||'Loja', address||'', phone||'', description||'',
    business_type||'Salón de belleza', JSON.stringify(schedule||{}), instagram||'');
  res.status(201).json({ id, status:'pending', message:'Solicitud enviada. El equipo GLOW-CITA revisará tu negocio en 24-48h.' });
});

// PATCH /api/tenants/:id
router.patch('/:id', auth, (req, res) => {
  const { name, address, phone, description, schedule, payment_links, instagram } = req.body;
  db.prepare(`
    UPDATE tenants SET
      name          = COALESCE(?, name),
      address       = COALESCE(?, address),
      phone         = COALESCE(?, phone),
      description   = COALESCE(?, description),
      schedule      = COALESCE(?, schedule),
      payment_links = COALESCE(?, payment_links),
      instagram     = COALESCE(?, instagram)
    WHERE id = ?
  `).run(
    name||null, address||null, phone||null, description||null,
    schedule      ? JSON.stringify(schedule)      : null,
    payment_links ? JSON.stringify(payment_links) : null,
    instagram||null,
    req.params.id
  );
  res.json({ ok: true });
});

module.exports = router;
