<div align="center">

# ✦ GLOW-CITA

### Concierge de Belleza Inteligente · LATAM

**Plataforma SaaS Multi-Tenant de reservas para salones de belleza, barberías y spas**

[![Node.js](https://img.shields.io/badge/Node.js-22.x-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-18.x-61DAFB?style=flat-square&logo=react&logoColor=black)](https://reactjs.org)
[![SQLite](https://img.shields.io/badge/SQLite-3-003B57?style=flat-square&logo=sqlite&logoColor=white)](https://sqlite.org)
[![Express](https://img.shields.io/badge/Express-4.x-000000?style=flat-square&logo=express&logoColor=white)](https://expressjs.com)
[![Vite](https://img.shields.io/badge/Vite-5.x-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev)
[![License](https://img.shields.io/badge/License-MIT-C9A84C?style=flat-square)](LICENSE)

[Demo en vivo](#) · [Documentación](#arquitectura) · [Reportar un bug](issues) · [Contribuir](#contribuir)

---

> GLOW-CITA no es una agenda — es un **Concierge de Belleza Inteligente** que conecta clientes con los mejores salones, barberías y spas de LATAM en segundos.

</div>

---

## 📋 Tabla de contenidos

- [Descripción](#descripción)
- [Características principales](#características-principales)
- [Los 3 portales](#los-3-portales)
- [Stack tecnológico](#stack-tecnológico)
- [Arquitectura del proyecto](#arquitectura-del-proyecto)
- [Instalación y ejecución](#instalación-y-ejecución)
- [Variables de entorno](#variables-de-entorno)
- [Credenciales demo](#credenciales-demo)
- [API Reference](#api-reference)
- [Modelo de datos](#modelo-de-datos)
- [Roadmap](#roadmap)
- [Contribuir](#contribuir)
- [Licencia](#licencia)

---

## Descripción

GLOW-CITA es una plataforma web **Multi-Tenant, Multi-Country** para reservas en el sector de belleza y bienestar. Desarrollada con un stack moderno (React + Node.js + SQLite), permite a clientes explorar y reservar servicios, a negocios gestionar su agenda en tiempo real, y al equipo interno administrar la expansión desde un panel ejecutivo.

### ¿Para quién es?

| Usuario | Descripción |
|---------|-------------|
| 👤 **Cliente final** | Reserva citas en salones cercanos, gestiona beneficiarios (familia) y califica servicios |
| 🏪 **Dueño de negocio** | Administra agenda, catálogo de servicios, staff y reputación |
| 👥 **Empleado / Sub-admin** | Ve su agenda personal, confirma llegadas y finaliza servicios |
| ⬡ **Master (equipo GLOW-CITA)** | Aprueba negocios, monitorea la plataforma y analiza expansión LATAM |

---

## Características principales

### App Cliente
- 🔍 **Discovery inteligente** — Mapa + Lista con filtros por servicio, ciudad o país
- 📅 **Wizard de reserva Tri-Path** — Por local, por servicio o por disponibilidad
- 👨‍👩‍👦 **Reserva familiar** — Agenda citas simultáneas para varios beneficiarios
- 🔒 **Anti doble-reserva** — Validación transaccional en tiempo real
- 💬 **Solicitud de cambios vía WhatsApp** — Con mensaje prellenado automático
- ⭐ **Glow-Score** — Sistema de reputación bidireccional (cliente ↔ profesional)
- 🔔 **Notificaciones** — Alertas 24h y 2h antes de cada cita
- 🌎 **Multi-timezone** — UI en hora local del negocio, almacenamiento en UTC

### Business Dashboard
- 📋 **Agenda timeline** — Vista diaria con estados en tiempo real
- ✂️ **Catálogo dinámico** — Servicios, combos, precios, duración y tags
- 👥 **Gestión de roles** — Admin, Sub-admin y Empleado con permisos diferenciados
- ⭐ **Gestión de reputación** — Responder reseñas y solicitar eliminación con evidencia
- 💰 **Dashboard financiero** — Ingresos proyectados y servicios más solicitados
- ⚙️ **Configuración** — Horarios, feriados y links de pago

### Master Console
- ✅ **Aprobación de negocios** — Checklist de validación antes de activar trial
- 🌎 **Mapa de expansión LATAM** — Heatmap de búsquedas sin oferta
- 📊 **Analytics global** — KPIs por país, conversión trial→pago, auditoría
- 🛡️ **Moderación** — Gestión de disputas con evidencia

---

## Los 3 portales

```
app.glowcita.com/         →  App Cliente  (React PWA)
app.glowcita.com/business →  Business Dashboard (Admin/Staff)
app.glowcita.com/master   →  Master Console (Equipo interno)
```

El enrutamiento entre portales se realiza automáticamente según el **rol del usuario** en el JWT.

---

## Stack tecnológico

### Frontend
```
React 18          →  UI components y estado
Vite 5            →  Build tool y dev server
Axios             →  Cliente HTTP con interceptores JWT
CSS Variables     →  Design system con dark mode nativo
Google Fonts      →  Cormorant Garamond + Inter
```

### Backend
```
Node.js 22        →  Runtime
Express 4         →  Framework HTTP
better-sqlite3    →  Base de datos embebida (sin servidor)
bcryptjs          →  Hash de contraseñas
jsonwebtoken      →  Autenticación JWT (7 días)
nodemon           →  Hot reload en desarrollo
dotenv            →  Variables de entorno
uuid              →  Generación de IDs únicos
```

### Base de datos
```
SQLite 3 (via better-sqlite3)
  ├── WAL mode habilitado para mejor concurrencia
  ├── Foreign keys habilitadas
  └── Índices en campos de búsqueda frecuente
```

---

## Arquitectura del proyecto

```
Glowcita/
├── backend/
│   ├── routes/
│   │   ├── auth.js          # Login, registro, JWT middleware
│   │   ├── bookings.js      # Reservas, disponibilidad, reseñas
│   │   ├── tenants.js       # Negocios (CRUD)
│   │   ├── services.js      # Catálogo de servicios
│   │   ├── staff.js         # Empleados y roles
│   │   ├── master.js        # Panel master (protegido)
│   │   └── users.js         # Perfil y beneficiarios
│   ├── database.js          # Schema SQLite + seed de datos demo
│   ├── server.js            # Entry point Express
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx      # Autenticación + demo rápido
│   │   │   ├── ClientApp.jsx      # App cliente (Explorar/Reservar/Citas/Perfil)
│   │   │   ├── BusinessApp.jsx    # Dashboard negocio
│   │   │   └── MasterApp.jsx      # Consola master
│   │   ├── App.jsx                # Router por roles
│   │   ├── api.js                 # Todas las llamadas a la API
│   │   ├── main.jsx               # Entry point React
│   │   └── index.css              # Design system completo
│   ├── index.html
│   ├── vite.config.js             # Proxy /api → localhost:4000
│   └── package.json
│
└── README.md
```

---

## Instalación y ejecución

### Requisitos previos

- **Node.js** v18 o superior → [descargar](https://nodejs.org)
- **npm** v9 o superior (incluido con Node.js)
- **Git**

### 1. Clonar el repositorio

```bash
git clone https://github.com/tu-usuario/glowcita.git
cd glowcita
```

### 2. Instalar y levantar el Backend

```bash
cd backend
npm install
npm run dev
```

✅ Debes ver:
```
  ✦  GLOW-CITA API corriendo
  →  http://localhost:4000/api/health

✅ Base de datos inicializada: ./glowcita.db
🌱 Datos demo insertados
   master@glowcita.com / master123
   admin@glowstudio.com / admin123
   cliente@gmail.com / cliente123
```

### 3. Instalar y levantar el Frontend (nueva terminal)

```bash
cd frontend
npm install
npm run dev
```

✅ Debes ver:
```
  VITE v5.x  ready in ~300ms
  ➜  Local:   http://localhost:5173/
```

### 4. Abrir la aplicación

```
http://localhost:5173
```

> ⚠️ **Importante:** Necesitas 2 terminales abiertas simultáneamente — una para el backend (puerto 4000) y otra para el frontend (puerto 5173).

---

## Variables de entorno

Crea un archivo `.env` dentro de `backend/`:

```env
# backend/.env

PORT=4000
JWT_SECRET=tu_clave_secreta_muy_larga_y_segura_aqui
NODE_ENV=development
```

> Si no existe el archivo `.env`, el sistema usa los valores por defecto (válido solo para desarrollo local).

---

## Credenciales demo

El sistema auto-inserta datos de prueba la primera vez que se ejecuta el backend.

| Rol | Email | Contraseña | Accede a |
|-----|-------|-----------|---------|
| ⬡ **Master** | master@glowcita.com | master123 | Master Console |
| 🏪 **Admin negocio** | admin@glowstudio.com | admin123 | Business Dashboard |
| 👤 **Cliente** | cliente@gmail.com | cliente123 | App Cliente |
| 👥 **Staff** | valentina@glowstudio.com | staff123 | Vista empleado |

---

## API Reference

### Autenticación

| Método | Endpoint | Descripción | Auth |
|--------|----------|-------------|------|
| `POST` | `/api/auth/login` | Login con email + password | ❌ |
| `POST` | `/api/auth/register` | Registro de nuevo cliente | ❌ |
| `GET`  | `/api/auth/me` | Perfil del usuario actual | ✅ |

### Negocios (Tenants)

| Método | Endpoint | Descripción | Auth |
|--------|----------|-------------|------|
| `GET`  | `/api/tenants` | Listar negocios activos | ❌ |
| `GET`  | `/api/tenants/:id` | Detalle de un negocio | ❌ |
| `POST` | `/api/tenants` | Registrar nuevo negocio | ✅ |
| `PATCH`| `/api/tenants/:id` | Actualizar negocio | ✅ |

### Reservas

| Método | Endpoint | Descripción | Auth |
|--------|----------|-------------|------|
| `GET`  | `/api/bookings/availability` | Slots disponibles por día | ❌ |
| `GET`  | `/api/bookings` | Mis reservas | ✅ |
| `POST` | `/api/bookings` | Crear reserva | ✅ |
| `PATCH`| `/api/bookings/:id/status` | Cambiar estado | ✅ |
| `POST` | `/api/bookings/:id/review` | Calificar servicio | ✅ |
| `GET`  | `/api/bookings/notifications/mine` | Mis notificaciones | ✅ |

### Servicios

| Método | Endpoint | Descripción | Auth |
|--------|----------|-------------|------|
| `GET`  | `/api/services?tenant_id=` | Servicios de un negocio | ❌ |
| `POST` | `/api/services` | Crear servicio | ✅ |
| `PATCH`| `/api/services/:id` | Actualizar servicio | ✅ |
| `DELETE`| `/api/services/:id` | Desactivar servicio | ✅ |

### Master (requiere rol `master`)

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| `GET`  | `/api/master/stats` | KPIs globales |
| `GET`  | `/api/master/tenants/pending` | Negocios pendientes |
| `PATCH`| `/api/master/tenants/:id/approve` | Aprobar negocio |
| `PATCH`| `/api/master/tenants/:id/reject` | Rechazar negocio |
| `GET`  | `/api/master/users` | Todos los usuarios |
| `GET`  | `/api/master/audit` | Log de auditoría |

### Health Check

```bash
GET /api/health
# → {"status":"ok","app":"GLOW-CITA API","version":"1.0.0"}
```

---

## Modelo de datos

```sql
users           -- Clientes, staff y masters (perfil global)
beneficiaries   -- Terceros que un cliente puede agendar (hijos, pareja)
tenants         -- Negocios registrados (multi-tenant)
staff           -- Empleados vinculados a un tenant
services        -- Catálogo de servicios por tenant
staff_services  -- Compatibilidad staff ↔ servicio (N:M)
bookings        -- Reservas (start_utc/end_utc en UTC)
booking_services-- Servicios incluidos en una reserva (N:M)
reviews         -- Calificaciones bidireccionales
notifications   -- Alertas in-app
audit_log       -- Historial de cambios críticos
```

> **Anti doble-reserva:** Al crear una reserva se valida que el staff y el beneficiario no tengan solapamiento temporal antes de insertar.

---

## Despliegue en producción

### Backend — Railway.app

```bash
npm install -g @railway/cli
railway login
cd backend
railway init
railway up
```

### Frontend — Vercel

```bash
npm install -g vercel
cd frontend
vercel
```

Configura la variable de entorno en Vercel:
```
VITE_API_URL=https://tu-backend.railway.app
```

Y actualiza `vite.config.js` en producción para usar `VITE_API_URL`.

---

## Solución de problemas frecuentes

| Error | Causa | Solución |
|-------|-------|----------|
| `ECONNREFUSED :4000` | Backend no está corriendo | Ejecuta `npm run dev` en `/backend` |
| `Cannot find module './routes/auth'` | Falta el archivo de rutas | Verifica que `backend/routes/` tenga los 6 archivos |
| `better-sqlite3` no compila | Falta build tools en Windows | Ejecuta `npm install -g windows-build-tools` |
| Puerto 4000 ocupado | Otro proceso usa el puerto | Cambia `PORT=4001` en `.env` y actualiza el proxy en `vite.config.js` |
| Token JWT expirado | Sesión vencida (7 días) | Cierra sesión e inicia nuevamente |

---

## Roadmap

### Fase 1 — MVP Ecuador ✅ (actual)
- [x] App Cliente completa (Discovery, Reserva, Citas, Perfil)
- [x] Business Dashboard (Agenda, Servicios, Staff, Reputación, Finanzas)
- [x] Master Console (Aprobaciones, Analytics, Expansión)
- [x] Sistema de roles y RBAC con JWT
- [x] Base de datos SQLite con schema completo
- [x] Design system dark premium con coral/dorado

### Fase 2 — Crecimiento (próximos 6 meses)
- [ ] Notificaciones push reales (FCM)
- [ ] WhatsApp automatizado (Twilio / Meta Cloud API)
- [ ] Pasarelas de pago por país (PayPhone EC, MercadoPago COL/AR)
- [ ] App móvil iOS + Android (Capacitor)
- [ ] Expansión Colombia y Argentina
- [ ] Sistema de suscripciones y facturación

### Fase 3 — Escala (12+ meses)
- [ ] Migración a PostgreSQL con PostGIS
- [ ] Microservicios para notificaciones y pagos
- [ ] IA para recomendaciones de servicios
- [ ] Portugués (Brasil)
- [ ] Programa white-label para cadenas

---

## Contribuir

¡Las contribuciones son bienvenidas! Sigue estos pasos:

```bash
# 1. Fork del repositorio
# 2. Crea tu feature branch
git checkout -b feature/nueva-funcionalidad

# 3. Commitea tus cambios
git commit -m "feat: agrega sistema de cupones"

# 4. Push al branch
git push origin feature/nueva-funcionalidad

# 5. Abre un Pull Request
```

### Convención de commits

```
feat:     nueva funcionalidad
fix:      corrección de bug
docs:     cambios en documentación
style:    cambios de formato (no afectan lógica)
refactor: refactorización de código
test:     agregar o corregir tests
chore:    tareas de mantenimiento
```

---

## Licencia

Este proyecto está bajo la licencia **MIT**. Ver [LICENSE](LICENSE) para más detalles.

---

<div align="center">

Hecho con ✦ para LATAM

**[⬆ Volver arriba](#-glow-cita)**

</div>
