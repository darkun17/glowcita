import { useState, useEffect } from 'react';
import { useAuth } from '../App';
import { getMasterStats, getPendingTenants, getAllTenants,
         approveTenant, rejectTenant, suspendTenant,
         getMasterUsers, getAuditLog } from '../api';

const NAV = [
  { id:'overview',   icon:'📊', label:'Overview',    badge:null },
  { id:'approvals',  icon:'✅', label:'Aprobaciones', badge:'pending' },
  { id:'negocios',   icon:'🏪', label:'Negocios',    badge:null },
  { id:'expansion',  icon:'🌎', label:'Expansión',   badge:null },
  { id:'usuarios',   icon:'👥', label:'Usuarios',    badge:null },
  { id:'audit',      icon:'🛡️', label:'Auditoría',   badge:null },
];

export default function MasterApp() {
  const { user, handleLogout } = useAuth();
  const [page, setPage] = useState('overview');
  const [stats, setStats] = useState(null);

  useEffect(() => {
    getMasterStats().then(r => setStats(r.data)).catch(() => {});
  }, []);

  return (
    <div style={{ display:'flex', minHeight:'100vh', background:'#16191E' }} className="dark-mode">
      {/* Sidebar */}
      <div style={{ width:200, background:'#0E0E0E', borderRight:'1px solid #1E1E1E', minHeight:'100vh', padding:'20px 0', position:'fixed', left:0, top:0, display:'flex', flexDirection:'column' }}>
        <div style={{ padding:'0 18px 18px' }}>
          <div style={{ fontFamily:'serif', fontSize:18, color:'#C9A84C', fontWeight:700 }}>GLOW-CITA</div>
          <div style={{ color:'#8A8272', fontSize:10, marginTop:1 }}>Master Console</div>
          <div style={{ marginTop:10, padding:'5px 10px', background:'rgba(248,113,113,.06)', border:'1px solid rgba(248,113,113,.15)', borderRadius:6, fontSize:10, color:'#F87171' }}>
            🔒 Acceso restringido
          </div>
        </div>
        {NAV.map(n => (
          <div key={n.id} className={`nav-item${page===n.id?' active':''}`} onClick={() => setPage(n.id)}>
            <span style={{ fontSize:15 }}>{n.icon}</span>
            <span style={{ flex:1 }}>{n.label}</span>
            {n.badge==='pending' && stats?.pendingCount > 0 && (
              <span style={{ background:'#F87171', color:'white', borderRadius:10, padding:'1px 6px', fontSize:10, fontWeight:700 }}>
                {stats.pendingCount}
              </span>
            )}
          </div>
        ))}
        <div style={{ marginTop:'auto', padding:'0 14px 20px' }}>
          <div style={{ padding:'10px 12px', background:'#1E1E1E', borderRadius:8, marginBottom:8 }}>
            <div style={{ color:'#8A8272', fontSize:11 }}>Master Admin</div>
            <div style={{ color:'#F0EAD6', fontWeight:600, fontSize:13 }}>{user?.name}</div>
            <div style={{ color:'#4ADE80', fontSize:10, marginTop:2 }}>● Sesión activa · 2FA ✓</div>
          </div>
          <button onClick={handleLogout} style={{ width:'100%', padding:'7px', background:'transparent', border:'1px solid #333', borderRadius:8, color:'#8A8272', cursor:'pointer', fontSize:12 }}>
            Cerrar sesión
          </button>
        </div>
      </div>

      {/* Main */}
      <div style={{ marginLeft:200, flex:1, padding:'28px 32px', minHeight:'100vh', overflowY:'auto' }}>
        {page==='overview'  && <OverviewPage stats={stats} />}
        {page==='approvals' && <ApprovalsPage onRefreshStats={()=>getMasterStats().then(r=>setStats(r.data)).catch(()=>{})} />}
        {page==='negocios'  && <NegociosPage />}
        {page==='expansion' && <ExpansionPage />}
        {page==='usuarios'  && <UsuariosPage />}
        {page==='audit'     && <AuditPage />}
      </div>
    </div>
  );
}

// ── OVERVIEW ──────────────────────────────────────────────────────────────────
function OverviewPage({ stats }) {
  const paises = [
    { flag:'🇪🇨', name:'Ecuador',       negocios:4, citas:890,  color:'#C9A84C' },
    { flag:'🇦🇷', name:'Argentina',     negocios:2, citas:620,  color:'#60A5FA' },
    { flag:'🇨🇴', name:'Colombia',      negocios:3, citas:445,  color:'#4ADE80' },
    { flag:'🇵🇪', name:'Perú',          negocios:1, citas:210,  color:'#C084FC' },
    { flag:'🇲🇽', name:'México',        negocios:2, citas:380,  color:'#FB923C' },
    { flag:'🇨🇱', name:'Chile',         negocios:1, citas:180,  color:'#F87171' },
  ];
  const maxCitas = Math.max(...paises.map(p=>p.citas));

  return (
    <div>
      <div style={{ marginBottom:24 }}>
        <div style={{ fontFamily:'serif', fontSize:28, color:'#F0EAD6', fontWeight:700 }}>Overview Global</div>
        <div style={{ color:'#8A8272', fontSize:13 }}>Plataforma GLOW-CITA · LATAM · {new Date().toLocaleString('es-EC')}</div>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:14, marginBottom:28 }}>
        {[
          { ic:'🏪', v:stats?.tenantCount||'—',  l:'Negocios activos',    sub:`+${stats?.pendingCount||0} pendientes`, c:'#C9A84C' },
          { ic:'📅', v:stats?.bookingCount||'—', l:'Citas totales',        sub:'Historial completo',   c:'#4ADE80' },
          { ic:'👥', v:stats?.userCount||'—',    l:'Usuarios registrados', sub:'Plataforma global',    c:'#60A5FA' },
          { ic:'💰', v:'$'+(stats?.monthlyRevenue||0).toFixed(0), l:'Ingresos del mes', sub:'USD · estimado', c:'#C084FC' },
        ].map(k => (
          <div className="kpi" key={k.l}>
            <div style={{ fontSize:22, marginBottom:8 }}>{k.ic}</div>
            <div style={{ color:k.c, fontWeight:700, fontSize:26, marginBottom:2 }}>{k.v}</div>
            <div style={{ color:'#F0EAD6', fontSize:13, fontWeight:500 }}>{k.l}</div>
            <div style={{ color:'#8A8272', fontSize:11, marginTop:3 }}>{k.sub}</div>
          </div>
        ))}
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:20 }}>
        {/* Por país */}
        <div className="card card-p">
          <div style={{ color:'#F0EAD6', fontWeight:600, marginBottom:14 }}>Actividad por país</div>
          {paises.map(p => (
            <div key={p.name} style={{ marginBottom:12 }}>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
                <span style={{ color:'#F0EAD6', fontSize:13 }}>{p.flag} {p.name}</span>
                <span style={{ color:'#8A8272', fontSize:12 }}>{p.citas} citas · {p.negocios} neg.</span>
              </div>
              <div className="progress-bar"><div className="progress-fill" style={{ width:`${(p.citas/maxCitas)*100}%`, background:p.color }} /></div>
            </div>
          ))}
        </div>
        {/* Suscripciones */}
        <div className="card card-p">
          <div style={{ color:'#F0EAD6', fontWeight:600, marginBottom:14 }}>Estado de suscripciones</div>
          {[['Plan Pro',6,'#C9A84C',46],['Trial 30d',4,'#60A5FA',31],['Emprendedor',2,'#4ADE80',15],['Suspendidos',1,'#F87171',8]].map(([l,c,col,p])=>(
            <div key={l} style={{ display:'flex', gap:10, alignItems:'center', marginBottom:12 }}>
              <div style={{ width:10, height:10, borderRadius:'50%', background:col, flexShrink:0 }} />
              <div style={{ flex:1 }}>
                <div style={{ display:'flex', justifyContent:'space-between', marginBottom:3 }}>
                  <span style={{ color:'#F0EAD6', fontSize:13 }}>{l}</span>
                  <span style={{ color:'#8A8272', fontSize:12 }}>{c} ({p}%)</span>
                </div>
                <div className="progress-bar"><div className="progress-fill" style={{ width:`${p}%`, background:col }} /></div>
              </div>
            </div>
          ))}
          <div style={{ marginTop:12, padding:'10px 12px', background:'#272727', borderRadius:8 }}>
            <div style={{ color:'#8A8272', fontSize:11 }}>Conversión trial → pago</div>
            <div style={{ color:'#4ADE80', fontWeight:700, fontSize:18 }}>68%</div>
          </div>
        </div>
      </div>

      {/* Alertas */}
      <div className="card card-p">
        <div style={{ color:'#F0EAD6', fontWeight:600, marginBottom:12 }}>🔔 Alertas del sistema</div>
        {[
          { t:'warning', m:`${stats?.pendingCount||0} negocio(s) pendientes de aprobación`, a:'Revisar' },
          { t:'info',    m:"Trial de 'Barbería Noir' vence en 2 días → posible conversión", a:'Ver' },
          { t:'success', m:'412 búsquedas sin oferta detectadas en Miami, USA', a:'Ver mapa' },
          { t:'error',   m:"1 negocio suspendido por falta de pago", a:'Gestionar' },
        ].map((a,i) => {
          const cfg = { warning:{c:'#FB923C',bg:'rgba(251,146,60,.06)'}, info:{c:'#60A5FA',bg:'rgba(96,165,250,.06)'}, success:{c:'#4ADE80',bg:'rgba(74,222,128,.06)'}, error:{c:'#F87171',bg:'rgba(248,113,113,.06)'} };
          return (
            <div key={i} style={{ display:'flex', gap:10, alignItems:'center', padding:'10px 12px', background:cfg[a.t].bg, borderRadius:8, marginBottom:8, border:`1px solid ${cfg[a.t].c}28` }}>
              <div style={{ width:4, height:32, background:cfg[a.t].c, borderRadius:2, flexShrink:0 }} />
              <div style={{ flex:1, color:'#F0EAD6', fontSize:13 }}>{a.m}</div>
              <button className="btn btn-outline btn-sm" style={{ flexShrink:0 }}>{a.a}</button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── APROBACIONES ──────────────────────────────────────────────────────────────
function ApprovalsPage({ onRefreshStats }) {
  const [list, setList] = useState([]);
  const [sel, setSel]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState('');

  const load = () => getPendingTenants().then(r=>setList(r.data)).catch(()=>{}).finally(()=>setLoading(false));
  useEffect(()=>{ load(); },[]);

  const approve = async (id) => {
    try { await approveTenant(id); load(); onRefreshStats(); setSel(null); } catch(e){ alert(e.response?.data?.error||'Error'); }
  };
  const reject = async (id) => {
    try { await rejectTenant(id, note||'Sin motivo'); load(); onRefreshStats(); setSel(null); } catch(e){ alert(e.response?.data?.error||'Error'); }
  };

  const estColor = { pending:'#FB923C', approved:'#4ADE80', rejected:'#F87171', suspended:'#F87171' };
  const estLabel = { pending:'⏳ Pendiente', approved:'✓ Aprobado', rejected:'✕ Rechazado', suspended:'Suspendido' };

  return (
    <div>
      <div style={{ fontFamily:'serif', fontSize:26, color:'#F0EAD6', fontWeight:700, marginBottom:4 }}>Aprobaciones</div>
      <div style={{ color:'#8A8272', fontSize:13, marginBottom:20 }}>
        {list.length} negocio(s) esperando revisión · Master aprueba → inicia trial 30 días
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
        {/* Lista */}
        <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
          {loading ? <div style={{color:'#8A8272'}}>Cargando...</div> : list.length===0 ? (
            <div style={{ color:'#8A8272', padding:20, textAlign:'center' }}>✓ Sin solicitudes pendientes</div>
          ) : list.map(n => (
            <div key={n.id} className={`card card-p${sel?.id===n.id?' card-sel':''}`} style={{ cursor:'pointer' }} onClick={()=>setSel(n)}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:8 }}>
                <div>
                  <div style={{ color:'#F0EAD6', fontWeight:600, fontSize:15 }}>{n.name}</div>
                  <div style={{ color:'#8A8272', fontSize:12 }}>{n.city} · {n.business_type}</div>
                  <div style={{ color:'#8A8272', fontSize:11 }}>Prop: {n.owner_name} · {new Date(n.created_at).toLocaleDateString('es-EC')}</div>
                </div>
                <span style={{ fontSize:11, color:estColor[n.status], fontWeight:600 }}>{estLabel[n.status]}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Panel revisión */}
        {sel ? (
          <div className="card card-p">
            <div className="section-title">Revisión detallada</div>
            <div style={{ color:'#F0EAD6', fontWeight:700, fontSize:18, marginBottom:4 }}>{sel.name}</div>
            <div style={{ color:'#8A8272', fontSize:13, marginBottom:14 }}>{sel.city} · {sel.business_type}</div>
            <div style={{ marginBottom:16 }}>
              {[['Nombre del negocio',true],['Propietario identificado',!!sel.owner_name],['Ubicación',!!sel.city],['Contacto',!!sel.phone],['Descripción',!!sel.description]].map(([l,ok])=>(
                <div key={l} style={{ display:'flex', gap:8, alignItems:'center', padding:'6px 0', borderBottom:'1px solid #272727' }}>
                  <span style={{ color:ok?'#4ADE80':'#F87171', fontSize:14 }}>{ok?'✓':'✕'}</span>
                  <span style={{ color:ok?'#F0EAD6':'#8A8272', fontSize:13 }}>{l}</span>
                </div>
              ))}
            </div>
            <div style={{ padding:12, background:'rgba(201,168,76,.05)', border:'1px solid rgba(201,168,76,.15)', borderRadius:10, marginBottom:14 }}>
              <div style={{ color:'#F0EAD6', fontWeight:600, marginBottom:4 }}>🔍 Proceso de aprobación</div>
              <div style={{ color:'#8A8272', fontSize:12, lineHeight:1.6 }}>
                Al aprobar, el negocio inicia <strong style={{color:'#F0EAD6'}}>30 días de trial gratuito</strong> y aparece en el mapa de GLOW-CITA.
              </div>
            </div>
            <div className="form-group" style={{ marginBottom:14 }}>
              <label>Nota interna (opcional)</label>
              <input value={note} onChange={e=>setNote(e.target.value)} placeholder="Ej: Todo en orden, local verificado..." />
            </div>
            {sel.status==='pending' && (
              <div style={{ display:'flex', gap:8 }}>
                <button className="btn btn-gold" style={{ flex:2, padding:'10px' }} onClick={()=>approve(sel.id)}>✓ Aprobar · Iniciar trial</button>
                <button className="btn btn-danger" style={{ flex:1, padding:'10px' }} onClick={()=>reject(sel.id)}>✕ Rechazar</button>
              </div>
            )}
            {sel.status==='approved' && <div style={{ padding:12, background:'rgba(74,222,128,.08)', borderRadius:8, color:'#4ADE80', textAlign:'center' }}>✓ Aprobado · Trial activo</div>}
            {sel.status==='rejected' && <div style={{ padding:12, background:'rgba(248,113,113,.08)', borderRadius:8, color:'#F87171', textAlign:'center' }}>✕ Rechazado · Notificado</div>}
          </div>
        ) : (
          <div className="card card-p" style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:200 }}>
            <div style={{ textAlign:'center', color:'#8A8272' }}><div style={{fontSize:32,marginBottom:8}}>👈</div>Selecciona un negocio</div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── NEGOCIOS ──────────────────────────────────────────────────────────────────
function NegociosPage() {
  const [list, setList]   = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(()=>{ getAllTenants().then(r=>setList(r.data)).catch(()=>{}).finally(()=>setLoading(false)); },[]);

  const filtered = list.filter(n => !search || n.name.toLowerCase().includes(search.toLowerCase()) || n.city?.toLowerCase().includes(search.toLowerCase()));

  const suspend = async (id) => {
    if (!window.confirm('¿Suspender este negocio?')) return;
    try { await suspendTenant(id); setList(p=>p.map(n=>n.id===id?{...n,status:'suspended'}:n)); } catch {}
  };

  const estStyle = { active:{c:'#4ADE80',l:'● Activo'}, trial:{c:'#60A5FA',l:'◎ Trial'}, suspended:{c:'#F87171',l:'○ Suspendido'}, pending:{c:'#FB923C',l:'⏳ Pendiente'} };

  return (
    <div>
      <div style={{ fontFamily:'serif', fontSize:26, color:'#F0EAD6', fontWeight:700, marginBottom:4 }}>Negocios</div>
      <div style={{ color:'#8A8272', fontSize:13, marginBottom:16 }}>{list.length} negocios en plataforma</div>
      <div style={{ display:'flex', gap:10, marginBottom:16 }}>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar por nombre o ciudad..." style={{ maxWidth:320 }} />
      </div>
      <div className="card" style={{ overflowX:'auto' }}>
        <table>
          <thead><tr><th>Negocio</th><th>Ciudad</th><th>Plan</th><th>Rating</th><th>Estado</th><th>Creado</th><th>Acciones</th></tr></thead>
          <tbody>
            {loading ? <tr><td colSpan={7} style={{textAlign:'center',color:'#8A8272',padding:24}}>Cargando...</td></tr> :
            filtered.map(n=>(
              <tr key={n.id}>
                <td><div style={{fontWeight:500}}>{n.name}</div><div style={{color:'#8A8272',fontSize:11}}>{n.owner_name}</div></td>
                <td style={{color:'#8A8272'}}>{n.city}</td>
                <td><span className="badge badge-gold">{n.plan||'trial'}</span></td>
                <td style={{color:'#C9A84C'}}>★ {n.rating||'—'}</td>
                <td><span style={{color:estStyle[n.status]?.c||'#8A8272',fontSize:12,fontWeight:600}}>{estStyle[n.status]?.l||n.status}</span></td>
                <td style={{color:'#8A8272',fontSize:12}}>{new Date(n.created_at).toLocaleDateString('es-EC')}</td>
                <td>
                  <div style={{display:'flex',gap:6}}>
                    {n.status!=='suspended' && <button className="btn btn-danger btn-sm" onClick={()=>suspend(n.id)}>Suspender</button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── EXPANSIÓN ─────────────────────────────────────────────────────────────────
function ExpansionPage() {
  const opps = [
    { ciudad:'Miami, USA (hispanos)',  busquedas:412, servicio:'Peluquería',    pot:'muy alto', c:'#F87171' },
    { ciudad:'Medellín, Colombia',     busquedas:234, servicio:'Barbería',      pot:'alto',     c:'#FB923C' },
    { ciudad:'Monterrey, México',      busquedas:189, servicio:'Spa & Uñas',    pot:'alto',     c:'#FB923C' },
    { ciudad:'Córdoba, Argentina',     busquedas:156, servicio:'Colorimetría',  pot:'medio',    c:'#60A5FA' },
    { ciudad:'Arequipa, Perú',         busquedas:98,  servicio:'Barbería',      pot:'medio',    c:'#60A5FA' },
  ];
  const max = Math.max(...opps.map(o=>o.busquedas));

  return (
    <div>
      <div style={{ fontFamily:'serif', fontSize:26, color:'#F0EAD6', fontWeight:700, marginBottom:4 }}>Mapa de Expansión LATAM</div>
      <div style={{ color:'#8A8272', fontSize:13, marginBottom:20 }}>Ciudades con demanda sin oferta → oportunidades de venta</div>

      {/* Mapa simulado */}
      <div style={{ background:'#0d140d', border:'1px solid #272727', borderRadius:14, height:200, position:'relative', overflow:'hidden', marginBottom:20 }}>
        <div style={{ position:'absolute', inset:0, opacity:.12, backgroundImage:'radial-gradient(circle,#3a5a3a 1px,transparent 1px)', backgroundSize:'22px 22px' }} />
        <div style={{ position:'absolute', top:10, left:12, color:'#8A8272', fontSize:12 }}>🌎 LATAM · Heatmap de búsquedas sin oferta</div>
        {[
          { l:'Miami 🔴', t:'18%', lft:'22%', s:20, c:'#F87171' },
          { l:'Medellín 🟠', t:'45%', lft:'28%', s:16, c:'#FB923C' },
          { l:'Monterrey 🟠', t:'30%', lft:'15%', s:14, c:'#FB923C' },
          { l:'Córdoba 🔵', t:'72%', lft:'32%', s:12, c:'#60A5FA' },
        ].map(p => (
          <div key={p.l} style={{ position:'absolute', top:p.t, left:p.lft, transform:'translate(-50%,-50%)' }}>
            <div style={{ width:p.s, height:p.s, borderRadius:'50%', background:p.c, opacity:.7 }} />
            <div style={{ position:'absolute', top:'100%', left:'50%', transform:'translateX(-50%)', marginTop:3, fontSize:9, color:'#F0EAD6', whiteSpace:'nowrap', background:'rgba(0,0,0,.7)', padding:'1px 5px', borderRadius:3 }}>{p.l}</div>
          </div>
        ))}
      </div>

      <div className="card card-p">
        <div style={{ color:'#F0EAD6', fontWeight:600, marginBottom:14 }}>Top oportunidades · Búsquedas sin resultado</div>
        {opps.map((o,i) => (
          <div key={i} style={{ marginBottom:14 }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:4 }}>
              <div>
                <span style={{ color:'#F0EAD6', fontSize:13, fontWeight:500 }}>{o.ciudad}</span>
                <span style={{ color:'#8A8272', fontSize:12, marginLeft:8 }}>{o.servicio}</span>
              </div>
              <div style={{ display:'flex', gap:8, alignItems:'center' }}>
                <span style={{ color:'#8A8272', fontSize:12 }}>{o.busquedas} búsq.</span>
                <span style={{ padding:'2px 9px', borderRadius:20, fontSize:10, fontWeight:600, background:`${o.c}18`, color:o.c }}>{o.pot}</span>
              </div>
            </div>
            <div className="progress-bar"><div className="progress-fill" style={{ width:`${(o.busquedas/max)*100}%`, background:o.c }} /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── USUARIOS ──────────────────────────────────────────────────────────────────
function UsuariosPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { getMasterUsers().then(r=>setUsers(r.data)).catch(()=>{}).finally(()=>setLoading(false)); }, []);

  const scoreColor = s => s>=4.8?'#4ADE80':s>=4.0?'#C9A84C':'#F87171';

  return (
    <div>
      <div style={{ fontFamily:'serif', fontSize:26, color:'#F0EAD6', fontWeight:700, marginBottom:4 }}>Usuarios Globales</div>
      <div style={{ color:'#8A8272', fontSize:13, marginBottom:20 }}>Perfiles sincronizados · Glow-Score · Auditoría</div>
      <div className="card" style={{ overflowX:'auto' }}>
        <table>
          <thead><tr><th>Usuario</th><th>Email</th><th>Rol</th><th>Ciudad</th><th>Glow-Score</th><th>Estado</th><th>Registro</th></tr></thead>
          <tbody>
            {loading ? <tr><td colSpan={7} style={{textAlign:'center',color:'#8A8272',padding:24}}>Cargando...</td></tr> :
            users.map(u=>(
              <tr key={u.id}>
                <td style={{fontWeight:500}}>{u.name}</td>
                <td style={{color:'#8A8272',fontSize:12}}>{u.email}</td>
                <td><span className={`badge ${u.role==='master'?'badge-red':u.role==='admin'?'badge-gold':u.role==='staff'?'badge-blue':'badge-green'}`}>{u.role}</span></td>
                <td style={{color:'#8A8272'}}>{u.city}</td>
                <td><span style={{color:scoreColor(u.glow_score),fontWeight:600}}>★ {u.glow_score}</span></td>
                <td><span style={{color:u.active?'#4ADE80':'#F87171',fontSize:12}}>{u.active?'● Activo':'Inactivo'}</span></td>
                <td style={{color:'#8A8272',fontSize:12}}>{new Date(u.created_at).toLocaleDateString('es-EC')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── AUDITORÍA ─────────────────────────────────────────────────────────────────
function AuditPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { getAuditLog().then(r=>setLogs(r.data)).catch(()=>{}).finally(()=>setLoading(false)); }, []);

  const actionColor = { approved:'#4ADE80', rejected:'#F87171', suspended:'#F87171', status_change:'#60A5FA' };

  return (
    <div>
      <div style={{ fontFamily:'serif', fontSize:26, color:'#F0EAD6', fontWeight:700, marginBottom:4 }}>Auditoría del Sistema</div>
      <div style={{ color:'#8A8272', fontSize:13, marginBottom:20 }}>Registro de todos los cambios críticos</div>
      <div className="card" style={{ overflowX:'auto' }}>
        <table>
          <thead><tr><th>Fecha</th><th>Acción</th><th>Tabla</th><th>Valor anterior</th><th>Valor nuevo</th><th>Usuario</th></tr></thead>
          <tbody>
            {loading ? <tr><td colSpan={6} style={{textAlign:'center',color:'#8A8272',padding:24}}>Cargando...</td></tr> :
            logs.length===0 ? <tr><td colSpan={6} style={{textAlign:'center',color:'#8A8272',padding:24}}>Sin registros aún</td></tr> :
            logs.map(l=>(
              <tr key={l.id}>
                <td style={{color:'#8A8272',fontSize:12,whiteSpace:'nowrap'}}>{new Date(l.created_at).toLocaleString('es-EC')}</td>
                <td><span style={{color:actionColor[l.action]||'#8A8272',fontWeight:600,fontSize:12}}>{l.action}</span></td>
                <td style={{color:'#8A8272',fontSize:12}}>{l.table_name}</td>
                <td style={{color:'#8A8272',fontSize:12}}>{l.old_value||'—'}</td>
                <td style={{color:'#F0EAD6',fontSize:12}}>{l.new_value||'—'}</td>
                <td style={{color:'#8A8272',fontSize:12}}>{l.user_name||'sistema'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
