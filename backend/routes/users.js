const router = require('express').Router();
const { v4 } = require('uuid');
const db = require('../database');
const { auth } = require('./auth');

router.use(auth);

// GET /api/users/beneficiaries
router.get('/beneficiaries', (req, res) => {
  res.json(db.prepare('SELECT * FROM beneficiaries WHERE owner_id = ?').all(req.user.id));
});

// POST /api/users/beneficiaries
router.post('/beneficiaries', (req, res) => {
  const { name, relationship } = req.body;
  if (!name) return res.status(400).json({ error: 'Nombre requerido' });
  const id = v4();
  db.prepare('INSERT INTO beneficiaries(id, owner_id, name, relationship) VALUES(?,?,?,?)').run(
    id, req.user.id, name.trim(), relationship || 'Otro'
  );
  res.status(201).json({ id, name, relationship });
});

// DELETE /api/users/beneficiaries/:id
router.delete('/beneficiaries/:id', (req, res) => {
  db.prepare('DELETE FROM beneficiaries WHERE id = ? AND owner_id = ?').run(req.params.id, req.user.id);
  res.json({ ok: true });
});

module.exports = router;
