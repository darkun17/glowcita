const router = require('express').Router();
const { v4 } = require('uuid');
const db = require('../database');
const { auth } = require('./auth');

// Middleware: solo master
const requireMaster = (req, res, next) => {
  if (req.user?.role !== 'master')
    return res.status(403).json({ error: 'Acceso restringido al equipo Master' });
  next();
};
router.use(auth, requireMaster);

// GET /api/master/stats
router.get('/stats', (req, res) => {
  const tenantCount  = db.prepare("SELECT COUNT(*) as n FROM tenants WHERE status IN ('active','trial')").get().n;
  const pendingCount = db.prepare("SELECT COUNT(*) as n FROM tenants WHERE status = 'pending'").get().n;
  const userCount    = db.prepare("SELECT COUNT(*) as n FROM users WHERE role = 'client'").get().n;
  const bookingCount = db.prepare("SELECT COUNT(*) as n FROM bookings WHERE status NOT IN ('cancelled')").get().n;
  const monthlyRevenue = db.prepare(`
    SELECT COALESCE(SUM(price_total), 0) as t FROM bookings
    WHERE status = 'completed' AND start_utc >= date('now','start of month')
  `).get().t;
  res.json({ tenantCount, pendingCount, userCount, bookingCount, monthlyRevenue });
});

// GET /api/master/tenants/pending
router.get('/tenants/pending', (req, res) => {
  res.json(db.prepare(`
    SELECT t.*, u.name as owner_name, u.email as owner_email
    FROM tenants t LEFT JOIN users u ON t.owner_id = u.id
    WHERE t.status = 'pending'
    ORDER BY t.created_at DESC
  `).all());
});

// GET /api/master/tenants
router.get('/tenants', (req, res) => {
  res.json(db.prepare(`
    SELECT t.*, u.name as owner_name
    FROM tenants t LEFT JOIN users u ON t.owner_id = u.id
    ORDER BY t.created_at DESC
  `).all());
});

// PATCH /api/master/tenants/:id/approve
router.patch('/tenants/:id/approve', (req, res) => {
  db.prepare("UPDATE tenants SET status = 'trial', trial_start = datetime('now') WHERE id = ?").run(req.params.id);
  db.prepare(`INSERT INTO audit_log(id,table_name,record_id,action,new_value,user_id) VALUES(?,?,?,?,?,?)`).run(
    v4(), 'tenants', req.params.id, 'approved', 'trial', req.user.id
  );
  res.json({ ok: true, message: 'Negocio aprobado. Trial de 30 días iniciado.' });
});

// PATCH /api/master/tenants/:id/reject
router.patch('/tenants/:id/reject', (req, res) => {
  const { reason } = req.body;
  db.prepare("UPDATE tenants SET status = 'suspended' WHERE id = ?").run(req.params.id);
  db.prepare(`INSERT INTO audit_log(id,table_name,record_id,action,new_value,user_id) VALUES(?,?,?,?,?,?)`).run(
    v4(), 'tenants', req.params.id, 'rejected', reason || 'Sin motivo', req.user.id
  );
  res.json({ ok: true });
});

// PATCH /api/master/tenants/:id/suspend
router.patch('/tenants/:id/suspend', (req, res) => {
  db.prepare("UPDATE tenants SET status = 'suspended' WHERE id = ?").run(req.params.id);
  db.prepare(`INSERT INTO audit_log(id,table_name,record_id,action,new_value,user_id) VALUES(?,?,?,?,?,?)`).run(
    v4(), 'tenants', req.params.id, 'suspended', 'suspended', req.user.id
  );
  res.json({ ok: true });
});

// GET /api/master/users
router.get('/users', (req, res) => {
  res.json(db.prepare(`
    SELECT id, name, email, role, city, glow_score, active, created_at
    FROM users ORDER BY created_at DESC LIMIT 100
  `).all());
});

// GET /api/master/audit
router.get('/audit', (req, res) => {
  res.json(db.prepare(`
    SELECT a.*, u.name as user_name
    FROM audit_log a LEFT JOIN users u ON a.user_id = u.id
    ORDER BY a.created_at DESC LIMIT 50
  `).all());
});

module.exports = router;
