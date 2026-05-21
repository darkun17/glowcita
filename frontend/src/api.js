import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

// Adjuntar token automáticamente
api.interceptors.request.use(cfg => {
  const t = localStorage.getItem('glow_token');
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

// Manejo global de 401
api.interceptors.response.use(
  r => r,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('glow_token');
      localStorage.removeItem('glow_user');
      window.location.href = '/';
    }
    return Promise.reject(err);
  }
);

export default api;

// ── AUTH ──────────────────────────────────────────────────────────────────────
export const login    = (email, password) => api.post('/auth/login', { email, password });
export const register = (data) => api.post('/auth/register', data);
export const getMe    = () => api.get('/auth/me');

// ── TENANTS ───────────────────────────────────────────────────────────────────
export const getTenants   = (params) => api.get('/tenants', { params });
export const getTenant    = (id)     => api.get(`/tenants/${id}`);
export const createTenant = (data)   => api.post('/tenants', data);
export const updateTenant = (id, d)  => api.patch(`/tenants/${id}`, d);

// ── SERVICIOS ─────────────────────────────────────────────────────────────────
export const getServices   = (tid)      => api.get('/services', { params: { tenant_id: tid } });
export const createService = (data)     => api.post('/services', data);
export const updateService = (id, data) => api.patch(`/services/${id}`, data);
export const deleteService = (id)       => api.delete(`/services/${id}`);

// ── STAFF ─────────────────────────────────────────────────────────────────────
export const getStaff      = (tid)      => api.get('/staff', { params: { tenant_id: tid } });
export const updateStaffRole   = (id, role) => api.patch(`/staff/${id}/role`, { role });
export const updateStaffSkills = (id, sids) => api.post(`/staff/${id}/skills`, { service_ids: sids });

// ── BOOKINGS ──────────────────────────────────────────────────────────────────
export const getBookings      = (params) => api.get('/bookings', { params });
export const createBooking    = (data)   => api.post('/bookings', data);
export const updateBookingStatus = (id, status) => api.patch(`/bookings/${id}/status`, { status });
export const createReview     = (id, data) => api.post(`/bookings/${id}/review`, data);
export const getAvailability  = (p)      => api.get('/bookings/availability', { params: p });
export const getNotifications = ()       => api.get('/bookings/notifications/mine');
export const markNotifRead    = ()       => api.patch('/bookings/notifications/read');

// ── BENEFICIARIOS ─────────────────────────────────────────────────────────────
export const getBeneficiaries    = ()     => api.get('/users/beneficiaries');
export const createBeneficiary   = (data) => api.post('/users/beneficiaries', data);
export const deleteBeneficiary   = (id)   => api.delete(`/users/beneficiaries/${id}`);

// ── MASTER ────────────────────────────────────────────────────────────────────
export const getMasterStats   = ()   => api.get('/master/stats');
export const getPendingTenants= ()   => api.get('/master/tenants/pending');
export const getAllTenants     = ()   => api.get('/master/tenants');
export const approveTenant    = (id) => api.patch(`/master/tenants/${id}/approve`);
export const rejectTenant     = (id, reason) => api.patch(`/master/tenants/${id}/reject`, { reason });
export const suspendTenant    = (id) => api.patch(`/master/tenants/${id}/suspend`);
export const getMasterUsers   = ()   => api.get('/master/users');
export const getAuditLog      = ()   => api.get('/master/audit');
