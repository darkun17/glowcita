const router = require('express').Router();
const { v4 } = require('uuid');
const db = require('../database');
const { auth } = require('./auth');

// GET /api/bookings/availability?tenant_id=&date=YYYY-MM-DD&duration=30
router.get('/availability', (req, res) => {
  const { tenant_id, date, duration = 30 } = req.query;
  if (!tenant_id || !date) return res.status(400).json({ error: 'tenant_id y date requeridos' });

  const dur = parseInt(duration);
  const dayStart = `${date}T00:00:00.000Z`;
  const dayEnd   = `${date}T23:59:59.000Z`;

  // Reservas del día para ese tenant
  const booked = db.prepare(`
    SELECT b.start_utc, b.end_utc, b.staff_id
    FROM bookings b
    WHERE b.tenant_id = ? AND b.start_utc >= ? AND b.start_utc <= ?
      AND b.status NOT IN ('cancelled','no_show')
  `).all(tenant_id, dayStart, dayEnd);

  // Horario del negocio
  const tenant = db.prepare('SELECT schedule FROM tenants WHERE id = ?').get(tenant_id);
  if (!tenant) return res.status(404).json({ error: 'Negocio no encontrado' });

  const schedule = JSON.parse(tenant.schedule || '{}');
  const dayName = new Date(date + 'T12:00:00Z').toLocaleDateString('es-ES', { weekday: 'long', timeZone: 'UTC' });
  const dayKey = dayName.charAt(0).toUpperCase() + dayName.slice(1);
  const daySchedule = schedule[dayKey];

  if (!daySchedule || !daySchedule.open) return res.json({ slots: [], message: 'Negocio cerrado ese día' });

  // Generar slots cada 30 minutos
  const slots = [];
  const [openH, openM] = (daySchedule.desde || '09:00').split(':').map(Number);
  const [closeH, closeM] = (daySchedule.hasta || '19:00').split(':').map(Number);
  let cur = openH * 60 + openM;
  const end = closeH * 60 + closeM;

  while (cur + dur <= end) {
    const h = String(Math.floor(cur / 60)).padStart(2, '0');
    const m = String(cur % 60).padStart(2, '0');
    const slotStart = new Date(`${date}T${h}:${m}:00-05:00`); // ECT = UTC-5
    const slotEnd = new Date(slotStart.getTime() + dur * 60000);

    // Verificar si está ocupado
    const occupied = booked.some(bk => {
      const bStart = new Date(bk.start_utc);
      const bEnd = new Date(bk.end_utc);
      return slotStart < bEnd && slotEnd > bStart;
    });

    slots.push({ time: `${h}:${m}`, available: !occupied, start_utc: slotStart.toISOString() });
    cur += 30;
  }

  res.json({ slots, day: dayKey, schedule: daySchedule });
});

// GET /api/bookings - mis reservas
router.get('/', auth, (req, res) => {
  const { tenant_id, status, limit = 50 } = req.query;

  let q = `
    SELECT b.*, 
      u.name as client_name, u.email as client_email, u.phone as client_phone,
      s.name as staff_name,
      t.name as tenant_name,
      ben.name as beneficiary_name,
      GROUP_CONCAT(sv.name, ', ') as service_names
    FROM bookings b
    LEFT JOIN users u ON b.booked_by = u.id
    LEFT JOIN staff st ON b.staff_id = st.id
    LEFT JOIN users s ON st.user_id = s.id
    LEFT JOIN tenants t ON b.tenant_id = t.id
    LEFT JOIN beneficiaries ben ON b.beneficiary_id = ben.id
    LEFT JOIN booking_services bs ON b.id = bs.booking_id
    LEFT JOIN services sv ON bs.service_id = sv.id
    WHERE 1=1
  `;
  const params = [];

  if (req.user.role === 'client') {
    q += ' AND b.booked_by = ?'; params.push(req.user.id);
  } else if (['admin','staff'].includes(req.user.role)) {
    const tid = tenant_id || req.user.tenantId;
    if (tid) { q += ' AND b.tenant_id = ?'; params.push(tid); }
  }
  if (status) { q += ' AND b.status = ?'; params.push(status); }
  q += ' GROUP BY b.id ORDER BY b.start_utc ASC LIMIT ?';
  params.push(parseInt(limit));

  res.json(db.prepare(q).all(...params));
});

// POST /api/bookings - crear reserva
router.post('/', auth, (req, res) => {
  const { tenant_id, beneficiary_id, staff_id, service_ids, start_utc, observations, is_family } = req.body;
  if (!tenant_id || !service_ids?.length || !start_utc) {
    return res.status(400).json({ error: 'tenant_id, service_ids y start_utc son requeridos' });
  }

  // Calcular duración total
  const svcs = db.prepare(`SELECT * FROM services WHERE id IN (${service_ids.map(()=>'?').join(',')}) AND active = 1`).all(...service_ids);
  if (!svcs.length) return res.status(400).json({ error: 'Servicios no encontrados' });
  const totalDur = svcs.reduce((a, s) => a + s.duration, 0);
  const totalPrice = svcs.reduce((a, s) => a + s.price, 0);

  const start = new Date(start_utc);
  const end = new Date(start.getTime() + totalDur * 60000);

  // Anti doble-reserva: verificar staff y beneficiario
  if (staff_id) {
    const conflict = db.prepare(`
      SELECT id FROM bookings
      WHERE staff_id = ? AND status NOT IN ('cancelled','no_show')
        AND start_utc < ? AND end_utc > ?
    `).get(staff_id, end.toISOString(), start.toISOString());
    if (conflict) return res.status(409).json({ error: 'El profesional ya tiene una cita en ese horario' });
  }

  if (beneficiary_id) {
    const benConflict = db.prepare(`
      SELECT id FROM bookings
      WHERE beneficiary_id = ? AND status NOT IN ('cancelled','no_show')
        AND start_utc < ? AND end_utc > ?
    `).get(beneficiary_id, end.toISOString(), start.toISOString());
    if (benConflict) return res.status(409).json({ error: 'Este beneficiario ya tiene una cita en ese horario' });
  }

  // Formato local display (ECT = UTC-5)
  const localStart = new Date(start.getTime() - 5 * 3600000);
  const localDisplay = localStart.toLocaleString('es-EC', { weekday:'short', day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' }) + ' ECT';

  // Insertar en transacción
  const bkId = v4();
  const insertBooking = db.transaction(() => {
    db.prepare(`
      INSERT INTO bookings(id,tenant_id,booked_by,beneficiary_id,staff_id,start_utc,end_utc,local_display,observations,price_total,is_family_booking)
      VALUES(?,?,?,?,?,?,?,?,?,?,?)
    `).run(bkId, tenant_id, req.user.id, beneficiary_id || null, staff_id || null,
      start.toISOString(), end.toISOString(), localDisplay, observations || null, totalPrice, is_family ? 1 : 0);

    const ins = db.prepare('INSERT INTO booking_services VALUES(?,?)');
    service_ids.forEach(sid => ins.run(bkId, sid));

    // Notificación al cliente
    db.prepare('INSERT INTO notifications(id,user_id,type,message,booking_id) VALUES(?,?,?,?,?)').run(
      v4(), req.user.id, 'booking_confirmed',
      `✓ Cita confirmada para ${localDisplay}`, bkId
    );
  });

  insertBooking();

  // Actualizar rating del tenant (recalcular)
  const booking = db.prepare(`
    SELECT b.*, GROUP_CONCAT(sv.name,', ') as service_names
    FROM bookings b
    LEFT JOIN booking_services bs ON b.id = bs.booking_id
    LEFT JOIN services sv ON bs.service_id = sv.id
    WHERE b.id = ? GROUP BY b.id
  `).get(bkId);

  res.status(201).json(booking);
});

// PATCH /api/bookings/:id/status
router.patch('/:id/status', auth, (req, res) => {
  const { status, note } = req.body;
  const validStatuses = ['confirmed','in_progress','completed','no_show','cancelled'];
  if (!validStatuses.includes(status)) return res.status(400).json({ error: 'Estado inválido' });

  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
  if (!booking) return res.status(404).json({ error: 'Reserva no encontrada' });

  db.prepare('UPDATE bookings SET status = ?, updated_at = datetime("now") WHERE id = ?').run(status, req.params.id);

  // Audit log
  db.prepare('INSERT INTO audit_log(id,table_name,record_id,action,old_value,new_value,user_id) VALUES(?,?,?,?,?,?,?)').run(
    v4(), 'bookings', req.params.id, 'status_change', booking.status, status, req.user.id
  );

  // Si completado, notificar al cliente con links de pago
  if (status === 'completed') {
    const tenant = db.prepare('SELECT payment_links,name FROM tenants WHERE id = ?').get(booking.tenant_id);
    const links = JSON.parse(tenant?.payment_links || '{}');
    const msg = `Tu servicio en ${tenant?.name} ha finalizado. Total: $${booking.price_total}. ${links.banco ? 'Pago: ' + links.banco : ''}`;
    db.prepare('INSERT INTO notifications(id,user_id,type,message,booking_id) VALUES(?,?,?,?,?)').run(
      v4(), booking.booked_by, 'service_done', msg, req.params.id
    );
    db.prepare('UPDATE bookings SET payment_sent = 1, updated_at = datetime("now") WHERE id = ?').run(req.params.id);
  }

  // No-Show baja el Glow-Score
  if (status === 'no_show') {
    db.prepare('UPDATE users SET glow_score = MAX(1.0, glow_score - 0.5) WHERE id = ?').run(booking.booked_by);
  }

  res.json({ id: req.params.id, status, updated: true });
});

// POST /api/bookings/:id/review
router.post('/:id/review', auth, (req, res) => {
  const { rating, comment, type = 'client_to_tenant', staff_id } = req.body;
  if (!rating || rating < 1 || rating > 5) return res.status(400).json({ error: 'Rating 1-5 requerido' });

  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
  if (!booking) return res.status(404).json({ error: 'Reserva no encontrada' });

  const revId = v4();
  db.prepare(`
    INSERT INTO reviews(id,booking_id,reviewer_id,tenant_id,staff_id,rating,comment,type)
    VALUES(?,?,?,?,?,?,?,?)
  `).run(revId, req.params.id, req.user.id, booking.tenant_id, staff_id || booking.staff_id, rating, comment || null, type);

  // Recalcular rating del tenant
  const avg = db.prepare('SELECT AVG(rating) as avg, COUNT(*) as cnt FROM reviews WHERE tenant_id = ? AND type = "client_to_tenant"').get(booking.tenant_id);
  db.prepare('UPDATE tenants SET rating = ?, total_reviews = ? WHERE id = ?').run(
    Math.round(avg.avg * 10) / 10, avg.cnt, booking.tenant_id
  );

  res.status(201).json({ id: revId, rating, comment });
});

// GET /api/bookings/notifications
router.get('/notifications/mine', auth, (req, res) => {
  const notifs = db.prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 20').all(req.user.id);
  res.json(notifs);
});

// PATCH /api/bookings/notifications/read
router.patch('/notifications/read', auth, (req, res) => {
  db.prepare('UPDATE notifications SET read = 1 WHERE user_id = ?').run(req.user.id);
  res.json({ ok: true });
});

module.exports = router;
