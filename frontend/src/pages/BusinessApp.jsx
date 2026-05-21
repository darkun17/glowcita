import { useState, useEffect } from 'react';
import { useAuth } from '../App';
import { getTenant, getBookings, updateBookingStatus, getServices,
         createService, updateService, deleteService,
         getStaff, updateStaffRole, updateTenant } from '../api';

const NAV = [
  { id:'agenda',     icon:'📋', label:'Agenda' },
  { id:'servicios',  icon:'✂️', label:'Servicios' },
  { id:'staff',      icon:'👥', label:'Staff' },
  { id:'reputacion', icon:'⭐', label:'Reputación' },
  { id:'finanzas',   icon:'💰', label:'Finanzas' },
  { id:'config',     icon:'⚙️', label:'Configuración' },
];

export default function BusinessApp() {
  const { user, handleLogout } = useAuth();
  const [page, setPage] = useState('agenda');
  const [tenant, setTenant] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.tenantId) {
      getTenant(user.tenantId)
        .then(r => setTenant(r.data))
        .catch(() => {})
        .finally(() => setLoading(false));
    } else setLoading(false);
  }, [user]);

  if (loading) return <Loader />;

  // Si no tiene tenant todavía → onboarding
  if (!tenant) return <OnboardingBiz user={user} onDone={t => setTenant(t)} />;

  return (
    <div style={{ display:'flex', minHeight:'100vh', background:'#16191E' }} className="dark-mode">
      <Sidebar page={page} setPage={setPage} tenant={tenant} onLogout={handleLogout} />
      <div className="sidebar-main page-wide" style={{ overflowY:'auto' }}>
        {page==='agenda'     && <AgendaPage tenant={tenant} user={user} />}
        {page==='servicios'  && <ServiciosPage tenant={tenant} />}
        {page==='staff'      && <StaffPage tenant={tenant} />}
        {page==='reputacion' && <ReputacionPage tenant={tenant} />}
        {page==='finanzas'   && <FinanzasPage tenant={tenant} />}
        {page==='config'     && <ConfigPage tenant={tenant} setTenant={setTenant} />}
      </div>
    </div>
  );
}

// ── SIDEBAR ───────────────────────────────────────────────────────────────────
function Sidebar({ page, setPage, tenant, onLogout }) {
  return (
    <div className="sidebar">
      <div style={{ padding:'0 18px 18px' }}>
        <div style={{ fontFamily:'serif', fontSize:20, color:'#C9A84C', fontWeight:700, marginBottom:2 }}>GLOW-CITA</div>
        <div style={{ color:'#8A8272', fontSize:11 }}>Business Dashboard</div>
        <div style={{ marginTop:12, padding:'10px 12px', background:'#1F1F1F', borderRadius:8, border:'1px solid #2A2A2A' }}>
          <div style={{ color:'#F0EAD6', fontSize:13, fontWeight:600, marginBottom:4 }}>{tenant?.name}</div>
          <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
            <span className="badge badge-green">● Activo</span>
            <span className="badge badge-gold">{tenant?.plan || 'Trial'}</span>
          </div>
          <div style={{ color:'#8A8272', fontSize:11, marginTop:6 }}>📍 {tenant?.city}, {tenant?.country}</div>
        </div>
      </div>
      {NAV.map(n => (
        <div key={n.id} className={`nav-item${page===n.id?' active':''}`} onClick={() => setPage(n.id)}>
          <span style={{ fontSize:16 }}>{n.icon}</span>
          <span>{n.label}</span>
        </div>
      ))}
      <div style={{ position:'absolute', bottom:16, left:0, right:0, padding:'0 16px' }}>
        <button onClick={onLogout} style={{ width:'100%', padding:'8px', background:'transparent', border:'1px solid #333', borderRadius:8, color:'#8A8272', cursor:'pointer', fontSize:12 }}>
          Cerrar sesión
        </button>
      </div>
    </div>
  );
}

// ── AGENDA ────────────────────────────────────────────────────────────────────
function AgendaPage({ tenant, user }) {
  const [citas, setCitas] = useState([]);
  const [filter, setFilter] = useState('todos');
  const [loading, setLoading] = useState(true);

  const load = () => {
    getBookings({ tenant_id: tenant.id })
      .then(r => setCitas(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const filtered = filter==='todos' ? citas : citas.filter(c=>c.status===filter);
  const ingresos = citas.filter(c=>c.status==='completed').reduce((a,c)=>a+c.price_total,0);

  const cambiar = async (id, status) => {
    try { await updateBookingStatus(id, status); load(); } catch(e) { alert(e.response?.data?.error || 'Error'); }
  };

  const estadoColor = { confirmed:'#8A8272', in_progress:'#4ADE80', completed:'#5A5248', no_show:'#F87171', cancelled:'#5A5248' };
  const estadoLabel = { confirmed:'✓ Confirmada', in_progress:'⚡ En curso', completed:'✓ Completada', no_show:'✕ No-Show', cancelled:'Cancelada' };

  return (
    <div>
      <div className="page-header flex-between">
        <div><h2>Agenda del Día</h2><p>{new Date().toLocaleDateString('es-EC',{weekday:'long',day:'2-digit',month:'long',year:'numeric'})}</p></div>
      </div>

      {/* KPIs */}
      <div className="grid-4" style={{ marginBottom:24 }}>
        {[['📋',citas.length,'Total'],['⚡',citas.filter(c=>c.status==='in_progress').length,'En curso'],['✅',citas.filter(c=>c.status==='completed').length,'Completadas'],['💰','$'+ingresos.toFixed(0),'Cobrado']].map(([ic,v,l])=>(
          <div className="kpi" key={l}><div style={{fontSize:20,marginBottom:6}}>{ic}</div><div className="kpi-val">{v}</div><div className="kpi-label">{l}</div></div>
        ))}
      </div>

      {/* Filtros */}
      <div style={{ display:'flex', gap:8, marginBottom:16, flexWrap:'wrap' }}>
        {[['todos','Todas'],['confirmed','Confirmadas'],['in_progress','En curso'],['completed','Completadas'],['no_show','No-Show']].map(([v,l])=>(
          <button key={v} onClick={()=>setFilter(v)}
            style={{ padding:'6px 14px', borderRadius:8, border:`1px solid ${filter===v?'#C9A84C':'#333'}`,
              background:filter===v?'rgba(201,168,76,.1)':'#1F1F1F', color:filter===v?'#C9A84C':'#8A8272',
              fontSize:12, cursor:'pointer', fontWeight:filter===v?600:400 }}>
            {l}
          </button>
        ))}
      </div>

      {loading ? <Loader /> : (
        <div className="timeline">
          {filtered.length===0 && <div style={{ color:'#8A8272', fontSize:14, padding:20 }}>No hay citas con este filtro</div>}
          {filtered.map(c => (
            <div key={c.id} className="timeline-item">
              <div className="timeline-dot" style={{ background:estadoColor[c.status]||'#8A8272' }} />
              <div className="card card-p">
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:10 }}>
                  <div>
                    <div style={{ display:'flex', gap:8, alignItems:'center', marginBottom:4, flexWrap:'wrap' }}>
                      <span style={{ color:'#C9A84C', fontWeight:700, fontSize:15 }}>{c.local_display?.split(' ').slice(-2).join(' ') || '—'}</span>
                      <span style={{ color:'#F0EAD6', fontWeight:600, fontSize:15 }}>{c.client_name}</span>
                    </div>
                    <div style={{ color:'#8A8272', fontSize:12 }}>{c.service_names}</div>
                    <div style={{ color:'#8A8272', fontSize:12 }}>👤 Prof: {c.staff_name || 'Sin asignar'}</div>
                    {c.beneficiary_name && <div style={{ color:'#8A8272', fontSize:12 }}>Para: <strong style={{color:'#F0EAD6'}}>{c.beneficiary_name}</strong></div>}
                    {c.observations && <div style={{ color:'#C9A84C', fontSize:12, marginTop:3 }}>📝 {c.observations}</div>}
                  </div>
                  <div style={{ textAlign:'right', flexShrink:0, marginLeft:12 }}>
                    <div style={{ color:'#C9A84C', fontWeight:700, fontSize:16 }}>${c.price_total}</div>
                    <span style={{ fontSize:11, color:estadoColor[c.status], fontWeight:600 }}>{estadoLabel[c.status]}</span>
                  </div>
                </div>
                <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
                  {c.status==='confirmed' && <>
                    <button className="btn btn-gold btn-sm" onClick={()=>cambiar(c.id,'in_progress')}>⚡ Confirmar llegada</button>
                    <button className="btn btn-danger btn-sm" onClick={()=>cambiar(c.id,'no_show')}>✕ No-Show</button>
                  </>}
                  {c.status==='in_progress' && (
                    <button className="btn btn-gold btn-sm" onClick={()=>cambiar(c.id,'completed')}>✓ Finalizar + enviar cobro</button>
                  )}
                  {c.status==='completed' && <span style={{ color:'#4ADE80', fontSize:12 }}>✓ Servicio completado · Cobro enviado</span>}
                  {c.client_phone && (
                    <button className="btn btn-sm" style={{ background:'#25D366', color:'white', border:'none', borderRadius:20, cursor:'pointer' }}
                      onClick={()=>window.open(`https://wa.me/${c.client_phone?.replace(/\D/g,'')}`, '_blank')}>
                      💬 WA
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── SERVICIOS ─────────────────────────────────────────────────────────────────
function ServiciosPage({ tenant }) {
  const [svcs, setSvcs]   = useState([]);
  const [form, setForm]   = useState({ name:'', type:'Peluquería', duration:30, price:'', tag:'#Express' });
  const [show, setShow]   = useState(false);
  const TIPOS = ['Peluquería','Barbería','Cejas & Pestañas','Uñas','Facial','Spa','Depilación','Combo VIP'];
  const TAGS  = ['#Express','#Premium','#Relax','#Organic','#Trend'];

  const load = () => getServices(tenant.id).then(r=>setSvcs(r.data)).catch(()=>{});
  useEffect(() => { load(); }, []);

  const add = async () => {
    if (!form.name.trim()) return;
    try { await createService({ ...form, tenant_id: tenant.id, price: parseFloat(form.price)||0 }); load(); setShow(false); setForm({name:'',type:'Peluquería',duration:30,price:'',tag:'#Express'}); }
    catch(e) { alert(e.response?.data?.error||'Error'); }
  };
  const toggle = async (s) => { try { await updateService(s.id, { active: s.active?0:1 }); load(); } catch {} };
  const del    = async (id) => { try { await deleteService(id); load(); } catch {} };

  return (
    <div>
      <div className="page-header flex-between">
        <div><h2>Catálogo de Servicios</h2><p>{svcs.length} servicios activos</p></div>
        <button className="btn btn-gold btn-sm" onClick={()=>setShow(!show)}>+ Agregar</button>
      </div>

      {show && (
        <div style={{ background:'#1F1F1F', borderRadius:14, padding:20, marginBottom:20, border:'1px solid #2A2A2A' }}>
          <div className="section-title">Nuevo servicio</div>
          <div className="form-row form-row-2">
            <div className="form-group"><label>Nombre *</label><input value={form.name} onChange={e=>setForm(p=>({...p,name:e.target.value}))} placeholder="Ej: Corte Dama" /></div>
            <div className="form-group"><label>Tipo</label><select value={form.type} onChange={e=>setForm(p=>({...p,type:e.target.value}))}>{TIPOS.map(t=><option key={t}>{t}</option>)}</select></div>
            <div className="form-group"><label>Duración (min)</label><input type="number" value={form.duration} onChange={e=>setForm(p=>({...p,duration:Number(e.target.value)}))} /></div>
            <div className="form-group"><label>Precio (USD)</label><input type="number" value={form.price} onChange={e=>setForm(p=>({...p,price:e.target.value}))} placeholder="0.00" /></div>
          </div>
          <div style={{ display:'flex', gap:8, marginBottom:14, flexWrap:'wrap' }}>
            {TAGS.map(t=>(
              <button key={t} onClick={()=>setForm(p=>({...p,tag:t}))}
                style={{ padding:'4px 12px', borderRadius:20, border:`1px solid ${form.tag===t?'#C9A84C':'#333'}`, background:form.tag===t?'rgba(201,168,76,.12)':'transparent', color:form.tag===t?'#C9A84C':'#8A8272', fontSize:12, cursor:'pointer' }}>
                {t}
              </button>
            ))}
          </div>
          <div style={{ display:'flex', gap:8 }}>
            <button className="btn btn-gold" style={{ padding:'9px 20px' }} onClick={add}>Guardar</button>
            <button className="btn btn-outline" style={{ padding:'9px 16px' }} onClick={()=>setShow(false)}>Cancelar</button>
          </div>
        </div>
      )}

      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(260px,1fr))', gap:12 }}>
        {svcs.map(s => (
          <div key={s.id} className="card card-p">
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:8 }}>
              <span className="tag">{s.tag}</span>
              <span style={{ color:s.active?'#4ADE80':'#8A8272', fontSize:11, fontWeight:600 }}>{s.active?'● Activo':'○ Inactivo'}</span>
            </div>
            <div style={{ color:'#F0EAD6', fontWeight:600, fontSize:15, marginBottom:4 }}>{s.name}</div>
            <div style={{ color:'#8A8272', fontSize:13, marginBottom:10 }}>{s.type} · ⏱ {s.duration} min</div>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
              <span style={{ color:'#C9A84C', fontWeight:700, fontSize:18 }}>${s.price}</span>
              <div style={{ display:'flex', gap:6 }}>
                <button className="btn btn-outline btn-sm" onClick={()=>toggle(s)}>{s.active?'Pausar':'Activar'}</button>
                <button className="btn btn-danger btn-sm" onClick={()=>del(s.id)}>✕</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── STAFF ─────────────────────────────────────────────────────────────────────
function StaffPage({ tenant }) {
  const [staff, setStaff] = useState([]);
  const load = () => getStaff(tenant.id).then(r=>setStaff(r.data)).catch(()=>{});
  useEffect(()=>{ load(); },[]);

  const changeRole = async (id, role) => {
    try { await updateStaffRole(id, role); load(); } catch {}
  };

  const rolColor = { admin:'#C9A84C', sub_admin:'#60A5FA', employee:'#8A8272' };
  const rolLabel = { admin:'Admin', sub_admin:'Sub-admin', employee:'Empleado' };

  return (
    <div>
      <div className="page-header"><h2>Staff & Roles</h2><p>{staff.length} miembros activos</p></div>
      <div style={{ display:'flex', flexDirection:'column', gap:12, marginBottom:20 }}>
        {staff.map(s => (
          <div key={s.id} className="card card-p" style={{ display:'flex', gap:14, alignItems:'center' }}>
            <div style={{ width:46,height:46,borderRadius:'50%',background:'#2A2A2A',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:700,color:'#C9A84C',fontSize:18 }}>{s.name?.[0]}</div>
            <div style={{ flex:1 }}>
              <div style={{ display:'flex', gap:8, alignItems:'center', marginBottom:3 }}>
                <span style={{ color:'#F0EAD6', fontWeight:600 }}>{s.name}</span>
                <span style={{ padding:'2px 9px', borderRadius:20, fontSize:11, fontWeight:600, background:`${rolColor[s.role]}18`, color:rolColor[s.role] }}>{rolLabel[s.role]}</span>
              </div>
              <div style={{ color:'#8A8272', fontSize:12 }}>{s.specialty} · {s.email}</div>
            </div>
            {s.role !== 'admin' && (
              <select value={s.role} onChange={e=>changeRole(s.id,e.target.value)}
                style={{ width:'auto', padding:'5px 10px', fontSize:12 }}>
                <option value="employee">Empleado</option>
                <option value="sub_admin">Sub-admin</option>
              </select>
            )}
          </div>
        ))}
      </div>
      <div className="info-box">
        💡 Para agregar nuevos empleados, usa el <strong style={{color:'#F0EAD6'}}>Módulo de Configuración → Invitar empleado</strong>
      </div>
    </div>
  );
}

// ── REPUTACIÓN ─────────────────────────────────────────────────────────────────
function ReputacionPage({ tenant }) {
  const reviews = [
    { id:1, client:'María G.', rating:5, comment:'Valentina es increíble, quedé fascinada.', date:'22 Feb', responded:false },
    { id:2, client:'Carlos M.', rating:2, comment:'Tuve que esperar 30 minutos más de lo acordado.', date:'20 Feb', responded:false },
    { id:3, client:'Ana P.', rating:5, comment:'Ambiente precioso y muy profesionales.', date:'18 Feb', responded:true },
  ];
  return (
    <div>
      <div className="page-header"><h2>Gestión de Reputación</h2><p>Rating promedio: ★ {tenant?.rating || '—'} · {tenant?.total_reviews || 0} reseñas</p></div>
      <div className="grid-3" style={{ marginBottom:24 }}>
        {[['★ '+(tenant?.rating||'—'),'Rating promedio'],[tenant?.total_reviews||0,'Reseñas totales'],['94%','Satisfacción']].map(([v,l])=>(
          <div className="kpi" key={l}><div className="kpi-val" style={{fontSize:20}}>{v}</div><div className="kpi-label">{l}</div></div>
        ))}
      </div>
      <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
        {reviews.map(r => (
          <div key={r.id} className="card card-p">
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:8 }}>
              <div style={{ display:'flex', gap:8, alignItems:'center' }}>
                <div style={{ width:34,height:34,borderRadius:'50%',background:'#2A2A2A',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:700,color:'#C9A84C',fontSize:14 }}>{r.client[0]}</div>
                <div><div style={{color:'#F0EAD6',fontWeight:500}}>{r.client}</div><div style={{color:'#8A8272',fontSize:11}}>{r.date}</div></div>
              </div>
              <div style={{ display:'flex', gap:2 }}>{[1,2,3,4,5].map(n=><span key={n} style={{color:r.rating>=n?'#C9A84C':'#2A2A2A',fontSize:14}}>★</span>)}</div>
            </div>
            <div style={{ color:'#8A8272', fontSize:13, marginBottom:10, fontStyle:'italic' }}>"{r.comment}"</div>
            {r.rating<=3 && !r.responded && (
              <div style={{ display:'flex', gap:8 }}>
                <button className="btn btn-outline btn-sm">Responder</button>
                <button className="btn btn-danger btn-sm">Solicitar eliminación + evidencia</button>
              </div>
            )}
            {r.responded && <span style={{ color:'#4ADE80', fontSize:12 }}>✓ Respondida</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── FINANZAS ──────────────────────────────────────────────────────────────────
function FinanzasPage({ tenant }) {
  const data = [
    {dia:'Lun',val:120},{dia:'Mar',val:85},{dia:'Mié',val:160},
    {dia:'Jue',val:95},{dia:'Vie',val:210},{dia:'Sáb',val:280},{dia:'Dom',val:0}
  ];
  const max = Math.max(...data.map(d=>d.val));
  return (
    <div>
      <div className="page-header"><h2>Finanzas</h2><p>Moneda: {tenant?.currency || 'USD'}</p></div>
      <div className="grid-3" style={{ marginBottom:24 }}>
        {[['$950','Esta semana'],['$147','Hoy (proy.)'],['$3,820','Este mes']].map(([v,l])=>(
          <div className="kpi" key={l}><div className="kpi-val">{v}</div><div className="kpi-label">{l}</div></div>
        ))}
      </div>
      <div className="card card-p" style={{ marginBottom:16 }}>
        <div style={{ color:'#F0EAD6', fontWeight:600, marginBottom:16 }}>Ingresos diarios (esta semana)</div>
        <div style={{ display:'flex', gap:8, alignItems:'flex-end', height:100 }}>
          {data.map(d => (
            <div key={d.dia} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:4 }}>
              <div style={{ color:'#C9A84C', fontSize:10, fontWeight:600 }}>{d.val?`$${d.val}`:''}</div>
              <div style={{ width:'100%', height:`${d.val?Math.max((d.val/max)*80,4):4}px`, background:d.val?'linear-gradient(180deg,#E8C96D,#C9A84C)':'#2A2A2A', borderRadius:'4px 4px 0 0', transition:'height .3s' }} />
              <div style={{ color:'#8A8272', fontSize:11 }}>{d.dia}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="card card-p">
        <div style={{ color:'#F0EAD6', fontWeight:600, marginBottom:12 }}>Servicios más solicitados</div>
        {[['Corte de Cabello',45],['Barba Completa',28],['Manicura Spa',15],['Color + Corte',12]].map(([n,p])=>(
          <div key={n} style={{ marginBottom:10 }}>
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
              <span style={{ color:'#F0EAD6', fontSize:13 }}>{n}</span>
              <span style={{ color:'#C9A84C', fontSize:13, fontWeight:600 }}>{p}%</span>
            </div>
            <div className="progress-bar"><div className="progress-fill" style={{ width:`${p}%`, background:'linear-gradient(90deg,#C9A84C,#E8C96D)' }} /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── CONFIG ────────────────────────────────────────────────────────────────────
function ConfigPage({ tenant, setTenant }) {
  const [sch, setSch] = useState(tenant?.schedule || {});
  const [links, setLinks] = useState(tenant?.payment_links || {});
  const [saved, setSaved] = useState(false);
  const DIAS = ['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
  const updH = (d,k,v) => setSch(p=>({...p,[d]:{...p[d],[k]:v}}));
  const save = async () => {
    try { await updateTenant(tenant.id, { schedule:sch, payment_links:links }); setSaved(true); setTimeout(()=>setSaved(false),2000); } catch {}
  };
  return (
    <div>
      <div className="page-header"><h2>Configuración</h2><p>Ajusta tu negocio</p></div>
      <div className="card card-p" style={{ marginBottom:16 }}>
        <div style={{ color:'#F0EAD6', fontWeight:600, marginBottom:12 }}>⏰ Horarios de atención</div>
        {DIAS.map(dia => {
          const h = sch[dia] || { open:false, desde:'09:00', hasta:'19:00' };
          return (
            <div key={dia} style={{ display:'flex', gap:10, alignItems:'center', marginBottom:8, padding:'8px 12px', background:'#2A2A2A', borderRadius:8 }}>
              <button className={`toggle${h.open?' on':''}`} onClick={()=>updH(dia,'open',!h.open)} />
              <div style={{ width:85, color:h.open?'#F0EAD6':'#8A8272', fontSize:13, fontWeight:h.open?600:400 }}>{dia}</div>
              {h.open ? (
                <div style={{ display:'flex', gap:8, alignItems:'center' }}>
                  <input type="time" value={h.desde||'09:00'} onChange={e=>updH(dia,'desde',e.target.value)} style={{ width:100 }} />
                  <span style={{color:'#8A8272'}}>—</span>
                  <input type="time" value={h.hasta||'19:00'} onChange={e=>updH(dia,'hasta',e.target.value)} style={{ width:100 }} />
                </div>
              ) : <span style={{color:'#8A8272',fontSize:12}}>Cerrado</span>}
            </div>
          );
        })}
      </div>
      <div className="card card-p" style={{ marginBottom:16 }}>
        <div style={{ color:'#F0EAD6', fontWeight:600, marginBottom:12 }}>💳 Links de pago</div>
        {[['banco','Transferencia bancaria','Banco / Nro. cuenta / Titular'],['payphone','PayPhone','Link de cobro PayPhone'],['mercadopago','MercadoPago','Link de tu cuenta MP']].map(([k,l,ph])=>(
          <div className="form-group" key={k}>
            <label>{l}</label>
            <input value={links[k]||''} onChange={e=>setLinks(p=>({...p,[k]:e.target.value}))} placeholder={ph} />
          </div>
        ))}
      </div>
      <button className="btn btn-gold" style={{ padding:'12px 28px', fontSize:15 }} onClick={save}>
        {saved ? '✓ Guardado' : 'Guardar cambios'}
      </button>
    </div>
  );
}

// ── ONBOARDING INICIAL ─────────────────────────────────────────────────────────
function OnboardingBiz({ user, onDone }) {
  return (
    <div style={{ minHeight:'100vh', background:'#0D0D0D', display:'flex', alignItems:'center', justifyContent:'center', padding:24 }}>
      <div style={{ maxWidth:420, width:'100%', textAlign:'center' }}>
        <div style={{ fontSize:40, marginBottom:12 }}>🏪</div>
        <div style={{ fontFamily:'serif', fontSize:28, color:'#C9A84C', fontWeight:700, marginBottom:8 }}>Registra tu negocio</div>
        <div style={{ color:'#8A8272', fontSize:14, marginBottom:24 }}>
          Aún no tienes un negocio asociado a tu cuenta.<br/>Completa el registro para aparecer en GLOW-CITA.
        </div>
        <div className="info-box" style={{ textAlign:'left', marginBottom:20 }}>
          💡 El proceso toma ~5 minutos. Una vez enviado, el equipo GLOW-CITA revisará tu solicitud en 24-48 horas.
        </div>
        <button className="btn btn-gold btn-full" style={{ padding:14, fontSize:15 }}
          onClick={() => window.open('mailto:negocios@glowcita.com?subject=Registro negocio GLOW-CITA','_blank')}>
          Contactar para registro →
        </button>
      </div>
    </div>
  );
}

function Loader() {
  return <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'60vh', color:'#C9A84C', fontSize:22 }}>✦ Cargando...</div>;
}
