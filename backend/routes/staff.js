const router = require('express').Router();
const db = require('../database');
const { auth } = require('./auth');

// GET /api/staff?tenant_id=xxx
router.get('/', (req, res) => {
  const { tenant_id } = req.query;
  if (!tenant_id) return res.status(400).json({ error: 'tenant_id requerido' });
  const list = db.prepare(`
    SELECT s.*, u.name, u.email, u.phone,
      GROUP_CONCAT(ss.service_id) as skill_ids
    FROM staff s
    JOIN users u ON s.user_id = u.id
    LEFT JOIN staff_services ss ON s.id = ss.staff_id
    WHERE s.tenant_id = ? AND s.active = 1
    GROUP BY s.id
  `).all(tenant_id);
  res.json(list.map(s => ({ ...s, skill_ids: s.skill_ids ? s.skill_ids.split(',') : [] })));
});

// PATCH /api/staff/:id/role
router.patch('/:id/role', auth, (req, res) => {
  const { role } = req.body;
  if (!['employee','sub_admin'].includes(role))
    return res.status(400).json({ error: 'Rol inválido. Usa: employee | sub_admin' });
  db.prepare('UPDATE staff SET role = ? WHERE id = ?').run(role, req.params.id);
  res.json({ ok: true });
});

// POST /api/staff/:id/skills
router.post('/:staffId/skills', auth, (req, res) => {
  const { service_ids } = req.body;
  db.prepare('DELETE FROM staff_services WHERE staff_id = ?').run(req.params.staffId);
  const ins = db.prepare('INSERT OR IGNORE INTO staff_services VALUES(?,?)');
  (service_ids || []).forEach(sid => ins.run(req.params.staffId, sid));
  res.json({ ok: true });
});

module.exports = router;
