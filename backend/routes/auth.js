const router  = require('express').Router();
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const { v4 }  = require('uuid');
const db      = require('../database');

const SECRET = process.env.JWT_SECRET || 'glowcita_secret_2026';

// ── MIDDLEWARE auth (exportado para otras rutas) ───────────────────────────────
const auth = (req, res, next) => {
  const h = req.headers.authorization;
  if (!h) return res.status(401).json({ error: 'Token requerido' });
  try {
    req.user = jwt.verify(h.replace('Bearer ', ''), SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Token inválido o expirado' });
  }
};

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: 'Email y contraseña requeridos' });

  const user = db.prepare('SELECT * FROM users WHERE email = ? AND active = 1')
    .get(email.toLowerCase().trim());
  if (!user) return res.status(401).json({ error: 'Credenciales incorrectas' });

  const ok = bcrypt.compareSync(password, user.password || '');
  if (!ok) return res.status(401).json({ error: 'Credenciales incorrectas' });

  // Buscar tenant asociado (admin/staff)
  let tenantId = null;
  if (['staff','admin'].includes(user.role)) {
    const s = db.prepare('SELECT tenant_id FROM staff WHERE user_id = ? AND active = 1').get(user.id);
    if (s) tenantId = s.tenant_id;
  }
  if (!tenantId) {
    const t = db.prepare('SELECT id FROM tenants WHERE owner_id = ?').get(user.id);
    if (t) tenantId = t.id;
  }

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role, tenantId },
    SECRET,
    { expiresIn: '7d' }
  );

  const { password: _, ...safe } = user;
  res.json({ token, user: { ...safe, tenantId } });
});

// POST /api/auth/register
router.post('/register', (req, res) => {
  const { name, email, password, phone, city } = req.body;
  if (!name || !email || !password)
    return res.status(400).json({ error: 'Nombre, email y contraseña requeridos' });

  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
  if (exists) return res.status(409).json({ error: 'El email ya está registrado' });

  const id   = v4();
  const hash = bcrypt.hashSync(password, 10);
  db.prepare('INSERT INTO users(id,name,email,password,phone,city,role) VALUES(?,?,?,?,?,?,?)')
    .run(id, name.trim(), email.toLowerCase().trim(), hash, phone||null, city||'Loja', 'client');

  const token = jwt.sign({ id, email: email.toLowerCase(), role:'client', tenantId:null }, SECRET, { expiresIn:'7d' });
  const user  = db.prepare('SELECT id,name,email,phone,role,city,glow_score,created_at FROM users WHERE id=?').get(id);
  res.status(201).json({ token, user });
});

// GET /api/auth/me
router.get('/me', auth, (req, res) => {
  const user = db.prepare('SELECT id,name,email,phone,role,city,glow_score,country,created_at FROM users WHERE id=?')
    .get(req.user.id);
  if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

  const beneficiaries = db.prepare('SELECT * FROM beneficiaries WHERE owner_id=?').all(req.user.id);
  const notifs        = db.prepare('SELECT COUNT(*) as n FROM notifications WHERE user_id=? AND read=0').get(req.user.id);

  res.json({ ...user, tenantId: req.user.tenantId, beneficiaries, unread: notifs.n });
});

// ── EXPORTS ───────────────────────────────────────────────────────────────────
// IMPORTANTE: exportar tanto el router como el middleware auth por separado
router.auth = auth;          // acceso como require('./auth').auth
module.exports = router;     // acceso como require('./auth') para app.use()
module.exports.auth = auth;  // acceso como require('./auth').auth
