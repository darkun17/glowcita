const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');

const DB_PATH = path.join(__dirname, 'glowcita.db');
const db = new Database(DB_PATH);

// Habilitar WAL para mejor performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function initDB() {
  db.exec(`
    -- USUARIOS (clientes, staff, master)
    CREATE TABLE IF NOT EXISTS users (
      id          TEXT PRIMARY KEY,
      name        TEXT NOT NULL,
      email       TEXT UNIQUE NOT NULL,
      password    TEXT,
      phone       TEXT,
      dni         TEXT,
      role        TEXT NOT NULL DEFAULT 'client', -- client | staff | admin | master
      glow_score  REAL DEFAULT 5.0,
      country     TEXT DEFAULT 'EC',
      city        TEXT DEFAULT 'Loja',
      active      INTEGER DEFAULT 1,
      created_at  TEXT DEFAULT (datetime('now')),
      updated_at  TEXT DEFAULT (datetime('now'))
    );

    -- BENEFICIARIOS (terceros de un usuario)
    CREATE TABLE IF NOT EXISTS beneficiaries (
      id          TEXT PRIMARY KEY,
      owner_id    TEXT NOT NULL REFERENCES users(id),
      name        TEXT NOT NULL,
      relationship TEXT NOT NULL DEFAULT 'Otro',
      created_at  TEXT DEFAULT (datetime('now'))
    );

    -- NEGOCIOS (tenants)
    CREATE TABLE IF NOT EXISTS tenants (
      id            TEXT PRIMARY KEY,
      name          TEXT NOT NULL,
      owner_id      TEXT REFERENCES users(id),
      country       TEXT DEFAULT 'EC',
      city          TEXT DEFAULT 'Loja',
      address       TEXT,
      lat           REAL,
      lon           REAL,
      timezone      TEXT DEFAULT 'America/Guayaquil',
      currency      TEXT DEFAULT 'USD',
      phone         TEXT,
      instagram     TEXT,
      description   TEXT,
      business_type TEXT DEFAULT 'Salón de belleza',
      status        TEXT DEFAULT 'pending', -- pending | trial | active | suspended
      plan          TEXT DEFAULT 'trial',   -- trial | emprendedor | pro | premium
      trial_start   TEXT,
      rating        REAL DEFAULT 0,
      total_reviews INTEGER DEFAULT 0,
      payment_links TEXT DEFAULT '{}',      -- JSON
      schedule      TEXT DEFAULT '{}',      -- JSON horarios
      created_at    TEXT DEFAULT (datetime('now'))
    );

    -- STAFF de un negocio
    CREATE TABLE IF NOT EXISTS staff (
      id          TEXT PRIMARY KEY,
      tenant_id   TEXT NOT NULL REFERENCES tenants(id),
      user_id     TEXT NOT NULL REFERENCES users(id),
      role        TEXT DEFAULT 'employee',  -- employee | sub_admin
      specialty   TEXT,
      active      INTEGER DEFAULT 1,
      created_at  TEXT DEFAULT (datetime('now'))
    );

    -- SERVICIOS de un negocio
    CREATE TABLE IF NOT EXISTS services (
      id          TEXT PRIMARY KEY,
      tenant_id   TEXT NOT NULL REFERENCES tenants(id),
      name        TEXT NOT NULL,
      type        TEXT DEFAULT 'Peluquería',
      duration    INTEGER DEFAULT 30,       -- minutos
      price       REAL DEFAULT 0,
      price_usd   REAL DEFAULT 0,
      tag         TEXT DEFAULT '#Express',
      active      INTEGER DEFAULT 1,
      created_at  TEXT DEFAULT (datetime('now'))
    );

    -- COMPATIBILIDAD staff-servicio
    CREATE TABLE IF NOT EXISTS staff_services (
      staff_id    TEXT REFERENCES staff(id),
      service_id  TEXT REFERENCES services(id),
      PRIMARY KEY (staff_id, service_id)
    );

    -- RESERVAS
    CREATE TABLE IF NOT EXISTS bookings (
      id              TEXT PRIMARY KEY,
      tenant_id       TEXT NOT NULL REFERENCES tenants(id),
      booked_by       TEXT NOT NULL REFERENCES users(id),
      beneficiary_id  TEXT REFERENCES beneficiaries(id),
      staff_id        TEXT REFERENCES staff(id),
      start_utc       TEXT NOT NULL,
      end_utc         TEXT NOT NULL,
      local_display   TEXT,
      status          TEXT DEFAULT 'confirmed', -- confirmed | in_progress | completed | no_show | cancelled
      observations    TEXT,
      price_total     REAL DEFAULT 0,
      payment_sent    INTEGER DEFAULT 0,
      is_family_booking INTEGER DEFAULT 0,
      linked_booking_id TEXT,
      created_at      TEXT DEFAULT (datetime('now')),
      updated_at      TEXT DEFAULT (datetime('now'))
    );

    -- SERVICIOS de una reserva (N:M)
    CREATE TABLE IF NOT EXISTS booking_services (
      booking_id  TEXT REFERENCES bookings(id),
      service_id  TEXT REFERENCES services(id),
      PRIMARY KEY (booking_id, service_id)
    );

    -- CALIFICACIONES
    CREATE TABLE IF NOT EXISTS reviews (
      id              TEXT PRIMARY KEY,
      booking_id      TEXT REFERENCES bookings(id),
      reviewer_id     TEXT REFERENCES users(id),
      tenant_id       TEXT REFERENCES tenants(id),
      staff_id        TEXT REFERENCES staff(id),
      rating          INTEGER CHECK(rating BETWEEN 1 AND 5),
      comment         TEXT,
      type            TEXT DEFAULT 'client_to_tenant', -- client_to_tenant | staff_to_client
      created_at      TEXT DEFAULT (datetime('now'))
    );

    -- AUDIT LOG
    CREATE TABLE IF NOT EXISTS audit_log (
      id          TEXT PRIMARY KEY,
      table_name  TEXT,
      record_id   TEXT,
      action      TEXT,
      old_value   TEXT,
      new_value   TEXT,
      user_id     TEXT,
      created_at  TEXT DEFAULT (datetime('now'))
    );

    -- NOTIFICACIONES
    CREATE TABLE IF NOT EXISTS notifications (
      id          TEXT PRIMARY KEY,
      user_id     TEXT REFERENCES users(id),
      type        TEXT,  -- booking_confirmed | reminder_24h | reminder_2h | service_done
      message     TEXT,
      booking_id  TEXT,
      read        INTEGER DEFAULT 0,
      created_at  TEXT DEFAULT (datetime('now'))
    );

    -- Índices para performance
    CREATE INDEX IF NOT EXISTS idx_bookings_tenant    ON bookings(tenant_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_user      ON bookings(booked_by);
    CREATE INDEX IF NOT EXISTS idx_bookings_staff     ON bookings(staff_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_start     ON bookings(start_utc);
    CREATE INDEX IF NOT EXISTS idx_bookings_status    ON bookings(status);
    CREATE INDEX IF NOT EXISTS idx_services_tenant    ON services(tenant_id);
    CREATE INDEX IF NOT EXISTS idx_staff_tenant       ON staff(tenant_id);
    CREATE INDEX IF NOT EXISTS idx_reviews_tenant     ON reviews(tenant_id);
    CREATE INDEX IF NOT EXISTS idx_notif_user         ON notifications(user_id);
  `);

  seedDemo();
  console.log('✅ Base de datos inicializada:', DB_PATH);
}

function seedDemo() {
  const count = db.prepare('SELECT COUNT(*) as n FROM users').get();
  if (count.n > 0) return;

  const { v4: uuidv4 } = require('uuid');
  const hash = (p) => bcrypt.hashSync(p, 10);

  // Usuarios demo
  const masterId  = uuidv4();
  const adminId   = uuidv4();
  const clientId  = uuidv4();
  const staffId1  = uuidv4();
  const staffId2  = uuidv4();
  const tenantId  = uuidv4();
  const svcId1    = uuidv4();
  const svcId2    = uuidv4();
  const svcId3    = uuidv4();
  const staffRecId1 = uuidv4();
  const staffRecId2 = uuidv4();
  const benId     = uuidv4();

  db.prepare(`INSERT INTO users(id,name,email,password,role,city) VALUES(?,?,?,?,?,?)`).run(
    masterId,'Master Admin','master@glowcita.com',hash('master123'),'master','Loja'
  );
  db.prepare(`INSERT INTO users(id,name,email,password,phone,role,city) VALUES(?,?,?,?,?,?,?)`).run(
    adminId,'María Fernanda López','admin@glowstudio.com',hash('admin123'),'+593987654321','admin','Loja'
  );
  db.prepare(`INSERT INTO users(id,name,email,password,role,city) VALUES(?,?,?,?,?,?)`).run(
    clientId,'Juan Pérez','cliente@gmail.com',hash('cliente123'),'client','Loja'
  );
  db.prepare(`INSERT INTO users(id,name,email,password,role,city) VALUES(?,?,?,?,?,?)`).run(
    staffId1,'Valentina Rodríguez','valentina@glowstudio.com',hash('staff123'),'staff','Loja'
  );
  db.prepare(`INSERT INTO users(id,name,email,password,role,city) VALUES(?,?,?,?,?,?)`).run(
    staffId2,'Diego Mendoza','diego@glowstudio.com',hash('staff123'),'staff','Loja'
  );

  // Beneficiario demo
  db.prepare(`INSERT INTO beneficiaries(id,owner_id,name,relationship) VALUES(?,?,?,?)`).run(
    benId, clientId, 'Lucas (hijo)', 'Hijo/a'
  );

  // Negocio demo
  const schedule = JSON.stringify({
    Lunes:{open:true,desde:'09:00',hasta:'19:00'},
    Martes:{open:true,desde:'09:00',hasta:'19:00'},
    Miércoles:{open:true,desde:'09:00',hasta:'19:00'},
    Jueves:{open:true,desde:'09:00',hasta:'19:00'},
    Viernes:{open:true,desde:'09:00',hasta:'19:00'},
    Sábado:{open:true,desde:'09:00',hasta:'18:00'},
    Domingo:{open:false,desde:'',hasta:''}
  });
  const payLinks = JSON.stringify({
    banco:'Banco Pichincha · Cta 2200001234 · María F. López',
    payphone:'https://pay.payphone.com/glowstudio'
  });

  db.prepare(`
    INSERT INTO tenants(id,name,owner_id,city,address,lat,lon,phone,description,business_type,status,plan,trial_start,rating,total_reviews,schedule,payment_links)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
  `).run(
    tenantId,'GLOW Studio Centro',adminId,'Loja','Av. Principal 204',-3.9985,-79.2023,
    '+593987654321','Salón de belleza premium en el corazón de Loja. Especialistas en color, corte y barbería.',
    'Salón integral','active','pro',new Date().toISOString(),4.9,128,schedule,payLinks
  );

  // Servicios demo
  const svcData = [
    [svcId1,tenantId,'Corte de Cabello','Peluquería',30,12,12,'#Express'],
    [svcId2,tenantId,'Barba Completa + Ritual','Barbería',45,18,18,'#Premium'],
    [svcId3,tenantId,'Servicio VIP (Cabello+Facial+Bebida)','Combo',90,45,45,'#Premium'],
    [uuidv4(),tenantId,'Manicura Spa','Uñas',60,22,22,'#Relax'],
    [uuidv4(),tenantId,'Limpieza Facial Profunda','Facial',60,30,30,'#Organic'],
    [uuidv4(),tenantId,'Tinturado + Corte','Peluquería',120,55,55,'#Trend'],
  ];
  const insertSvc = db.prepare('INSERT INTO services(id,tenant_id,name,type,duration,price,price_usd,tag) VALUES(?,?,?,?,?,?,?,?)');
  svcData.forEach(s => insertSvc.run(...s));

  // Staff demo
  db.prepare(`INSERT INTO staff(id,tenant_id,user_id,role,specialty) VALUES(?,?,?,?,?)`).run(
    staffRecId1, tenantId, staffId1, 'sub_admin', 'Colorimetría'
  );
  db.prepare(`INSERT INTO staff(id,tenant_id,user_id,role,specialty) VALUES(?,?,?,?,?)`).run(
    staffRecId2, tenantId, staffId2, 'employee', 'Barba & Corte'
  );

  // Compatibilidades
  db.prepare('INSERT INTO staff_services VALUES(?,?)').run(staffRecId1, svcId1);
  db.prepare('INSERT INTO staff_services VALUES(?,?)').run(staffRecId1, svcId3);
  db.prepare('INSERT INTO staff_services VALUES(?,?)').run(staffRecId2, svcId1);
  db.prepare('INSERT INTO staff_services VALUES(?,?)').run(staffRecId2, svcId2);

  // Reserva demo
  const bkId = uuidv4();
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate()+1); tomorrow.setHours(10,0,0,0);
  const tomorrowEnd = new Date(tomorrow); tomorrowEnd.setMinutes(tomorrowEnd.getMinutes()+30);
  db.prepare(`
    INSERT INTO bookings(id,tenant_id,booked_by,beneficiary_id,staff_id,start_utc,end_utc,local_display,status,price_total)
    VALUES(?,?,?,?,?,?,?,?,?,?)
  `).run(bkId,tenantId,clientId,null,staffRecId1,
    tomorrow.toISOString(), tomorrowEnd.toISOString(),
    'Mañana 10:00 AM ECT', 'confirmed', 12
  );
  db.prepare('INSERT INTO booking_services VALUES(?,?)').run(bkId, svcId1);

  console.log('🌱 Datos demo insertados');
  console.log('   master@glowcita.com / master123');
  console.log('   admin@glowstudio.com / admin123');
  console.log('   cliente@gmail.com / cliente123');
}

initDB();
module.exports = db;
