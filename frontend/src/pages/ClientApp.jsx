import { useState, useEffect } from 'react';
import { useAuth } from '../App';
import { getTenants, getTenant, getServices, getStaff, getAvailability,
         createBooking, getBookings, updateBookingStatus, createReview,
         getNotifications, markNotifRead, getBeneficiaries, createBeneficiary } from '../api';

const DIAS = ['Lun','Mar','Mié','Jue','Vie','Sáb'];
const TABS = [
  { id:'discover', icon:'🔍', label:'Explorar' },
  { id:'book',     icon:'📅', label:'Reservar' },
  { id:'citas',    icon:'🗓️', label:'Mis Citas' },
  { id:'perfil',   icon:'👤', label:'Perfil' },
];

export default function ClientApp() {
  const { user, handleLogout } = useAuth();
  const [tab, setTab]   = useState('discover');
  const [selLocal, setSelLocal] = useState(null);
  const [notifs, setNotifs] = useState([]);

  useEffect(() => {
    getNotifications().then(r => setNotifs(r.data)).catch(() => {});
  }, []);

  const unread = notifs.filter(n => !n.read).length;

  const goBook = (local) => { setSelLocal(local); setTab('book'); };

  return (
    <div style={{ maxWidth:480, margin:'0 auto', background:'#111318', minHeight:'100vh', position:'relative' }}>
      {/* Contenido */}
      <div style={{ paddingBottom:72 }}>
        {tab==='discover' && <DiscoverTab onReservar={goBook} />}
        {tab==='book'     && <BookTab user={user} preLocal={selLocal} onDone={() => { setSelLocal(null); setTab('citas'); }} />}
        {tab==='citas'    && <CitasTab user={user} />}
        {tab==='perfil'   && <PerfilTab user={user} onLogout={handleLogout} notifs={notifs} onMarkRead={async()=>{ await markNotifRead(); setNotifs(p=>p.map(n=>({...n,read:1}))); }} />}
      </div>

      {/* Tab bar */}
      <div className="tabbar">
        {TABS.map(t => (
          <div key={t.id} className={`tab-item${tab===t.id?' active':''}`} onClick={() => setTab(t.id)}>
            <span>{t.icon}{t.id==='perfil'&&unread>0 ? <sup style={{color:'#F87171',fontSize:9}}>●</sup>:''}</span>
            <span className="tab-label">{t.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── DISCOVER ──────────────────────────────────────────────────────────────────
function DiscoverTab({ onReservar }) {
  const [locales, setLocales] = useState([]);
  const [q, setQ]             = useState('');
  const [filter, setFilter]   = useState('todos');
  const [mapMode, setMapMode] = useState(false);
  const [loading, setLoading] = useState(true);

  const FILTROS = ['todos','Peluquería','Barbería','Spa','Uñas','Facial'];

  useEffect(() => {
    getTenants({ country:'EC' }).then(r => setLocales(r.data)).catch(()=>{}).finally(()=>setLoading(false));
  }, []);

  const filtered = locales.filter(l => {
    const matchQ = !q || l.name.toLowerCase().includes(q.toLowerCase()) || l.city.toLowerCase().includes(q.toLowerCase());
    const matchF = filter==='todos' || l.business_type?.includes(filter);
    return matchQ && matchF;
  });

  return (
    <div style={{ padding:'20px 16px 0' }}>
      {/* Header */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
        <div>
          <div style={{ fontFamily:"serif", fontSize:26, color:'#C9A84C', fontWeight:700 }}>GLOW-CITA</div>
          <div style={{ color:'#8A8272', fontSize:12 }}>📍 Ecuador · {filtered.length} locales</div>
        </div>
        <button className="btn btn-outline btn-sm" onClick={() => setMapMode(!mapMode)}>
          {mapMode ? '📋 Lista' : '🗺️ Mapa'}
        </button>
      </div>

      {/* Buscador */}
      <div style={{ display:'flex', gap:10, alignItems:'center', background:'#1F1F1F', border:'1px solid #2A2A2A', borderRadius:12, padding:'10px 14px', marginBottom:10 }}>
        <span>🔍</span>
        <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Buscar local, ciudad, servicio..."
          style={{ background:'transparent', border:'none', padding:0, flex:1, color:'#F0EAD6', fontSize:14, outline:'none' }} />
        {q && <button onClick={()=>setQ('')} style={{ background:'none', border:'none', color:'#8A8272', cursor:'pointer', fontSize:16 }}>✕</button>}
      </div>

      {/* Chips ciudades */}
      {!q && (
        <div style={{ display:'flex', gap:6, marginBottom:10, flexWrap:'wrap' }}>
          {['🇪🇨 Loja','🇪🇨 Quito','🇪🇨 Guayaquil','🇨🇴 Bogotá','🇦🇷 Buenos Aires'].map(c=>(
            <button key={c} onClick={()=>setQ(c.split(' ')[1])}
              style={{ background:'#1F1F1F', border:'1px solid #2A2A2A', borderRadius:20, padding:'4px 11px', color:'#8A8272', fontSize:11, cursor:'pointer' }}>
              {c}
            </button>
          ))}
        </div>
      )}

      {/* Filtros */}
      <div style={{ display:'flex', gap:8, overflowX:'auto', paddingBottom:8, marginBottom:14, scrollbarWidth:'none' }}>
        {FILTROS.map(f => (
          <button key={f} onClick={()=>setFilter(f)}
            style={{ flexShrink:0, padding:'6px 14px', borderRadius:20, border:`1px solid ${filter===f?'#C9A84C':'#2A2A2A'}`,
              background:filter===f?'rgba(201,168,76,.12)':'#1F1F1F', color:filter===f?'#C9A84C':'#8A8272',
              fontSize:12, cursor:'pointer', fontWeight:filter===f?600:400 }}>
            {f}
          </button>
        ))}
      </div>

      {/* Mapa simulado */}
      {mapMode && (
        <div style={{ background:'#0d140d', border:'1px solid #2A2A2A', borderRadius:14, height:200, position:'relative', overflow:'hidden', marginBottom:14 }}>
          <div style={{ position:'absolute', inset:0, opacity:.15, backgroundImage:'radial-gradient(circle,#3a5a3a 1px,transparent 1px)', backgroundSize:'24px 24px' }} />
          <div style={{ position:'absolute', top:10, left:12, color:'#8A8272', fontSize:12 }}>🗺️ Vista Mapa · Ecuador</div>
          <div style={{ position:'absolute', top:10, right:12, padding:'5px 12px', background:'rgba(201,168,76,.1)', border:'1px solid rgba(201,168,76,.3)', borderRadius:10, color:'#C9A84C', fontSize:11, cursor:'pointer' }}>
            Buscar en esta zona
          </div>
          {filtered.map((l, i) => {
            const pos = [{top:'40%',left:'45%'},{top:'55%',left:'30%'},{top:'35%',left:'65%'},{top:'65%',left:'55%'}];
            const p = pos[i % pos.length];
            return (
              <div key={l.id} onClick={() => onReservar(l)} style={{ position:'absolute', ...p, transform:'translate(-50%,-50%)',
                background:'#1F1F1F', border:'1px solid #C9A84C', borderRadius:20, padding:'3px 8px',
                fontSize:11, cursor:'pointer', color:'#C9A84C', fontWeight:700 }}>
                ✂️ {l.rating || '★'}
              </div>
            );
          })}
        </div>
      )}

      {/* Lista */}
      {loading ? (
        <div style={{ textAlign:'center', padding:40, color:'#8A8272' }}>Cargando locales...</div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign:'center', padding:40, color:'#8A8272' }}>
          😕 Sin resultados para "{q}"<br/><span style={{fontSize:12}}>¡Pronto llegamos a más ciudades!</span>
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
          {filtered.map(l => <LocalCard key={l.id} local={l} onReservar={onReservar} />)}
        </div>
      )}
    </div>
  );
}

function LocalCard({ local:l, onReservar }) {
  const emojis = { 'Salón de belleza':'✂️', 'Barbería':'💈', 'Spa':'💆', 'Centro integral':'✨' };
  const ico = emojis[l.business_type] || '💇';
  return (
    <div className="card card-p" style={{ cursor:'pointer' }} onClick={() => onReservar(l)}>
      <div style={{ display:'flex', gap:12, alignItems:'flex-start' }}>
        <div style={{ width:52, height:52, background:'#2A2A2A', borderRadius:12, display:'flex', alignItems:'center', justifyContent:'center', fontSize:24, flexShrink:0 }}>{ico}</div>
        <div style={{ flex:1, minWidth:0 }}>
          <div style={{ display:'flex', justifyContent:'space-between', marginBottom:3 }}>
            <div style={{ color:'#F0EAD6', fontWeight:600, fontSize:15 }}>{l.name}</div>
            <div style={{ color:'#C9A84C', fontWeight:700, fontSize:13 }}>★ {l.rating || '—'}</div>
          </div>
          <div style={{ color:'#8A8272', fontSize:12, marginBottom:6 }}>📍 {l.city} · {l.address}</div>
          <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
            {l.status==='trial' && <span className="badge badge-blue">◎ Nuevo</span>}
            <span className="badge badge-green">⏰ Abierto</span>
            <span className="tag">{l.business_type}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── BOOK (WIZARD) ─────────────────────────────────────────────────────────────
function BookTab({ user, preLocal, onDone }) {
  const [step, setStep]     = useState(preLocal ? 1 : 0);
  const [local, setLocal]   = useState(preLocal || null);
  const [locales, setLocales] = useState([]);
  const [services, setServices] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [bens, setBens]     = useState([]);

  const [beneficiario, setBeneficiario] = useState(null);
  const [selSvcs, setSelSvcs] = useState([]);
  const [selStaff, setSelStaff] = useState(null);
  const [dia, setDia]       = useState(0);
  const [slots, setSlots]   = useState([]);
  const [selSlot, setSelSlot] = useState(null);
  const [obs, setObs]       = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState('');

  const today = new Date();
  const diasArr = Array.from({length:6},(_,i) => {
    const d = new Date(today); d.setDate(today.getDate()+i);
    return { label: DIAS[d.getDay()===0?6:d.getDay()-1], num: d.getDate(), date: d.toISOString().slice(0,10) };
  });

  useEffect(() => {
    if (!preLocal) getTenants({country:'EC'}).then(r=>setLocales(r.data)).catch(()=>{});
    if (preLocal) loadLocal(preLocal);
  }, []);

  const loadLocal = async (l) => {
    setLocal(l);
    try {
      const [s, st] = await Promise.all([getServices(l.id), getStaff(l.id)]);
      setServices(s.data); setStaffList(st.data);
    } catch {}
    try { const b = await getBeneficiaries(); setBens(b.data); } catch {}
  };

  useEffect(() => {
    if (!local || !diasArr[dia]) return;
    const dur = selSvcs.reduce((a,s) => a+s.duration, 0) || 30;
    getAvailability({ tenant_id: local.id, date: diasArr[dia].date, duration: dur })
      .then(r => setSlots(r.data.slots || []))
      .catch(() => setSlots([]));
  }, [local, dia, selSvcs]);

  const toggleSvc = (s) => {
    if (selSvcs.find(x=>x.id===s.id)) { setSelSvcs(p=>p.filter(x=>x.id!==s.id)); return; }
    if (selSvcs.length >= 2) return;
    setSelSvcs(p=>[...p,s]);
  };

  const totalPrice = selSvcs.reduce((a,s)=>a+s.price,0);
  const totalDur   = selSvcs.reduce((a,s)=>a+s.duration,0);

  const confirm = async () => {
    if (!selSlot) return;
    setLoading(true); setError('');
    try {
      await createBooking({
        tenant_id: local.id,
        beneficiary_id: beneficiario?.id || null,
        staff_id: selStaff==='any' ? null : selStaff?.id || null,
        service_ids: selSvcs.map(s=>s.id),
        start_utc: selSlot.start_utc,
        observations: obs || null,
      });
      onDone();
    } catch(e) { setError(e.response?.data?.error || 'Error al crear reserva'); }
    finally { setLoading(false); }
  };

  const STEPS = ['Local','Beneficiario','Servicios','Profesional','Fecha/Hora','Confirmar'];

  return (
    <div style={{ padding:'20px 16px 0' }}>
      {/* Header */}
      <div style={{ marginBottom:16 }}>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          {step>0 && <button onClick={()=>setStep(s=>s-1)} style={{ background:'none', border:'none', color:'#C9A84C', cursor:'pointer', fontSize:22 }}>‹</button>}
          <div>
            <div style={{ fontFamily:'serif', fontSize:22, color:'#F0EAD6', fontWeight:700 }}>
              {step===0 ? 'Elige un local' : local?.name}
            </div>
            <div style={{ color:'#8A8272', fontSize:12 }}>Paso {step+1}/{STEPS.length} · {STEPS[step]}</div>
          </div>
        </div>
        {/* Barra de progreso */}
        <div style={{ display:'flex', gap:4, marginTop:12 }}>
          {STEPS.map((_,i) => (
            <div key={i} style={{ flex:1, height:3, borderRadius:4, background:i<=step?'#C9A84C':'#2A2A2A', transition:'background .3s' }} />
          ))}
        </div>
      </div>

      {/* STEP 0: Elegir local */}
      {step===0 && (
        <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
          {locales.map(l => (
            <div key={l.id} className="card card-p" style={{ cursor:'pointer' }} onClick={()=>{ loadLocal(l); setStep(1); }}>
              <div style={{ color:'#F0EAD6', fontWeight:600 }}>{l.name}</div>
              <div style={{ color:'#8A8272', fontSize:12 }}>📍 {l.city} · ★ {l.rating||'—'}</div>
            </div>
          ))}
        </div>
      )}

      {/* STEP 1: Beneficiario */}
      {step===1 && (
        <div>
          <div className="section-title">¿Para quién es la cita?</div>
          <div style={{ display:'flex', flexDirection:'column', gap:8, marginBottom:16 }}>
            <div className={`card card-p${!beneficiario?' card-sel':''}`} style={{ cursor:'pointer' }} onClick={()=>setBeneficiario(null)}>
              <div style={{ display:'flex', gap:10, alignItems:'center' }}>
                <div style={{ width:40, height:40, borderRadius:'50%', background:'linear-gradient(135deg,#C9A84C,#8A6A2A)', display:'flex', alignItems:'center', justifyContent:'center', color:'#0D0D0D', fontWeight:700 }}>
                  {user?.name?.[0]?.toUpperCase()}
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ color:'#F0EAD6', fontWeight:600 }}>{user?.name} (Yo)</div>
                  <div style={{ color:'#8A8272', fontSize:12 }}>Titular · ★ {user?.glow_score || 5}</div>
                </div>
                {!beneficiario && <span style={{ color:'#C9A84C', fontWeight:700 }}>✓</span>}
              </div>
            </div>
            {bens.map(b => (
              <div key={b.id} className={`card card-p${beneficiario?.id===b.id?' card-sel':''}`} style={{ cursor:'pointer' }} onClick={()=>setBeneficiario(b)}>
                <div style={{ display:'flex', gap:10, alignItems:'center' }}>
                  <div style={{ width:40, height:40, borderRadius:'50%', background:'#2A2A2A', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, color:'#C9A84C' }}>{b.name[0]}</div>
                  <div style={{ flex:1 }}>
                    <div style={{ color:'#F0EAD6', fontWeight:600 }}>{b.name}</div>
                    <div style={{ color:'#8A8272', fontSize:12 }}>{b.relationship}</div>
                  </div>
                  {beneficiario?.id===b.id && <span style={{ color:'#C9A84C', fontWeight:700 }}>✓</span>}
                </div>
              </div>
            ))}
          </div>
          <button className="btn btn-gold btn-full" style={{ padding:13 }} onClick={()=>setStep(2)}>Continuar →</button>
        </div>
      )}

      {/* STEP 2: Servicios */}
      {step===2 && (
        <div>
          <div className="section-title">Selecciona hasta 2 servicios</div>
          <div style={{ display:'flex', flexDirection:'column', gap:8, marginBottom:16 }}>
            {services.map(s => {
              const sel = selSvcs.find(x=>x.id===s.id);
              const disabled = !sel && selSvcs.length>=2;
              return (
                <div key={s.id} className={`card card-p${sel?' card-sel':''}`}
                  style={{ cursor:disabled?'not-allowed':'pointer', opacity:disabled?.5:1 }}
                  onClick={()=>!disabled&&toggleSvc(s)}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                    <div>
                      <div style={{ display:'flex', gap:8, alignItems:'center', marginBottom:3 }}>
                        <span style={{ color:'#F0EAD6', fontWeight:500 }}>{s.name}</span>
                        <span className="tag">{s.tag}</span>
                      </div>
                      <div style={{ color:'#8A8272', fontSize:12 }}>⏱ {s.duration} min · {s.type}</div>
                    </div>
                    <div style={{ textAlign:'right' }}>
                      <div style={{ color:'#C9A84C', fontWeight:700 }}>${s.price}</div>
                      {sel && <div style={{ color:'#C9A84C' }}>✓</div>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div style={{ padding:10, background:'#1F1F1F', borderRadius:8, fontSize:12, color:'#8A8272', marginBottom:14 }}>
            💡 Si necesitas un 3er servicio, escríbelo en Observaciones al final
          </div>
          <button className="btn btn-gold btn-full" style={{ padding:13 }} onClick={()=>setStep(3)} disabled={selSvcs.length===0}>
            Continuar ({selSvcs.length}/2 seleccionados) →
          </button>
        </div>
      )}

      {/* STEP 3: Profesional */}
      {step===3 && (
        <div>
          <div className="section-title">Elige tu profesional</div>
          <div style={{ display:'flex', flexDirection:'column', gap:8, marginBottom:16 }}>
            <div className={`card card-p${selStaff==='any'?' card-sel':''}`} style={{ cursor:'pointer' }} onClick={()=>setSelStaff('any')}>
              <div style={{ display:'flex', gap:10, alignItems:'center' }}>
                <div style={{ width:42,height:42,borderRadius:'50%',background:'#2A2A2A',display:'flex',alignItems:'center',justifyContent:'center',fontSize:20 }}>🎲</div>
                <div style={{ flex:1 }}>
                  <div style={{ color:'#F0EAD6', fontWeight:600 }}>Cualquiera disponible</div>
                  <div style={{ color:'#8A8272', fontSize:12 }}>El mejor en tu horario</div>
                </div>
                {selStaff==='any' && <span style={{ color:'#C9A84C', fontWeight:700 }}>✓</span>}
              </div>
            </div>
            {staffList.map(s => (
              <div key={s.id} className={`card card-p${selStaff?.id===s.id?' card-sel':''}`} style={{ cursor:'pointer' }} onClick={()=>setSelStaff(s)}>
                <div style={{ display:'flex', gap:10, alignItems:'center' }}>
                  <div style={{ width:42,height:42,borderRadius:'50%',background:'#2A2A2A',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:700,color:'#C9A84C',fontSize:16 }}>{s.name?.[0]}</div>
                  <div style={{ flex:1 }}>
                    <div style={{ color:'#F0EAD6', fontWeight:600 }}>{s.name}</div>
                    <div style={{ color:'#8A8272', fontSize:12 }}>{s.specialty} · {s.role==='sub_admin'?'Sub-admin':'Empleado'}</div>
                  </div>
                  {selStaff?.id===s.id && <span style={{ color:'#C9A84C', fontWeight:700 }}>✓</span>}
                </div>
              </div>
            ))}
          </div>
          <button className="btn btn-gold btn-full" style={{ padding:13 }} onClick={()=>setStep(4)} disabled={!selStaff}>
            Continuar →
          </button>
        </div>
      )}

      {/* STEP 4: Fecha/Hora */}
      {step===4 && (
        <div>
          <div className="section-title">Selecciona día</div>
          <div style={{ display:'flex', gap:6, marginBottom:16 }}>
            {diasArr.map((d,i) => (
              <button key={i} className={`day-btn${dia===i?' active':''}`} onClick={()=>{ setDia(i); setSelSlot(null); }}>
                <div style={{ fontSize:10, marginBottom:2 }}>{d.label}</div>
                <div style={{ fontSize:14, fontWeight:700 }}>{d.num}</div>
              </button>
            ))}
          </div>
          <div className="section-title">Horarios disponibles</div>
          {slots.length===0 ? (
            <div style={{ color:'#8A8272', fontSize:13, padding:20, textAlign:'center' }}>No hay horarios disponibles este día</div>
          ) : (
            <div className="grid-4" style={{ marginBottom:16 }}>
              {slots.map((s,i) => (
                <div key={i} className={`slot${!s.available?' unavailable':''}${selSlot?.time===s.time&&s.available?' selected':''}`}
                  onClick={()=>s.available&&setSelSlot(s)}>
                  {s.time}
                </div>
              ))}
            </div>
          )}
          {selSlot && (
            <div style={{ padding:10, background:'#1F1F1F', borderRadius:8, fontSize:12, color:'#8A8272', marginBottom:14 }}>
              ⏱ Duración: <strong style={{ color:'#F0EAD6' }}>{totalDur} min</strong> · Termina aprox. {
                (() => { const [h,m]=selSlot.time.split(':').map(Number); const t=h*60+m+totalDur; return `${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`; })()
              }
            </div>
          )}
          <button className="btn btn-gold btn-full" style={{ padding:13 }} onClick={()=>setStep(5)} disabled={!selSlot}>
            Ver resumen →
          </button>
        </div>
      )}

      {/* STEP 5: Confirmar */}
      {step===5 && (
        <div>
          <div style={{ background:'#1F1F1F', borderRadius:14, padding:18, marginBottom:14 }}>
            <div className="section-title">Resumen de cita</div>
            <Row l="Local"       v={local?.name} />
            <Row l="Para"        v={beneficiario?.name || user?.name + ' (Yo)'} />
            <div className="divider" />
            <Row l="Servicio(s)" v={selSvcs.map(s=>s.name).join(' + ')} />
            <Row l="Duración"    v={`${totalDur} min`} />
            <div className="divider" />
            <Row l="Profesional" v={selStaff==='any'?'Cualquiera':selStaff?.name} />
            <Row l="Fecha"       v={`${diasArr[dia]?.label} ${diasArr[dia]?.num}`} />
            <Row l="Hora"        v={selSlot?.time} hi />
            <div className="divider" />
            <div style={{ display:'flex', justifyContent:'space-between' }}>
              <span style={{ color:'#8A8272', fontSize:13 }}>Total estimado</span>
              <span style={{ color:'#C9A84C', fontSize:22, fontWeight:700 }}>${totalPrice}</span>
            </div>
          </div>
          <div style={{ marginBottom:12 }}>
            <label>Observaciones (opcional)</label>
            <textarea rows={2} value={obs} onChange={e=>setObs(e.target.value)}
              placeholder="Ej: me gustaría un 3er servicio de cejas, alergia a..." style={{ resize:'none' }} />
          </div>
          <div style={{ padding:12, background:'rgba(201,168,76,.05)', border:'1px solid rgba(201,168,76,.15)', borderRadius:10, fontSize:12, color:'#8A8272', marginBottom:14 }}>
            🔔 Recibirás alertas <strong style={{ color:'#F0EAD6' }}>24h y 2h antes</strong> por app y correo. Una vez confirmada, la cita se gestiona vía WhatsApp.
          </div>
          {error && <div style={{ color:'#F87171', fontSize:13, marginBottom:10 }}>⚠ {error}</div>}
          <button className="btn btn-gold btn-full" style={{ padding:14, fontSize:16 }} onClick={confirm} disabled={loading}>
            {loading ? 'Confirmando...' : '✓ Confirmar Cita'}
          </button>
          <button className="btn btn-outline btn-full" style={{ padding:12, marginTop:8 }} onClick={()=>setStep(4)}>
            Modificar
          </button>
        </div>
      )}
    </div>
  );
}

// ── CITAS ─────────────────────────────────────────────────────────────────────
function CitasTab({ user }) {
  const [citas, setCitas]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState({});
  const [reviewed, setReviewed] = useState({});

  useEffect(() => {
    getBookings().then(r => setCitas(r.data)).catch(()=>{}).finally(()=>setLoading(false));
  }, []);

  const proximas = citas.filter(c => ['confirmed','in_progress'].includes(c.status));
  const pasadas  = citas.filter(c => ['completed','no_show','cancelled'].includes(c.status));

  const waMsg = c => encodeURIComponent(`Hola ${c.tenant_name}, soy ${user?.name}, quisiera solicitar un cambio para mi cita del ${c.local_display}. Quedo atento.`);

  const sendReview = async (c) => {
    if (!rating[c.id]) return;
    try {
      await createReview(c.id, { rating: rating[c.id], type:'client_to_tenant' });
      setReviewed(p=>({...p,[c.id]:true}));
    } catch {}
  };

  if (loading) return <div style={{ padding:40, textAlign:'center', color:'#8A8272' }}>Cargando citas...</div>;

  return (
    <div style={{ padding:'20px 16px 0' }}>
      <div className="page-header">
        <h2>Mis Citas</h2>
        <p>{proximas.length} próxima(s)</p>
      </div>

      {proximas.length === 0 && (
        <div style={{ textAlign:'center', padding:40, color:'#8A8272' }}>
          No tienes citas próximas<br/><span style={{ fontSize:12 }}>¡Reserva una nueva desde Explorar!</span>
        </div>
      )}

      {proximas.map(c => (
        <div key={c.id} style={{ background:'#1F1F1F', borderRadius:14, padding:16, marginBottom:12, border:'1px solid #2A2A2A' }}>
          <div style={{ display:'flex', justifyContent:'space-between', marginBottom:10 }}>
            <div>
              <div style={{ color:'#F0EAD6', fontWeight:600, fontSize:15 }}>{c.tenant_name}</div>
              <div style={{ color:'#8A8272', fontSize:12 }}>{c.local_display}</div>
              <div style={{ color:'#8A8272', fontSize:12 }}>{c.service_names}</div>
              <div style={{ color:'#8A8272', fontSize:12 }}>Para: <strong style={{ color:'#F0EAD6' }}>{c.beneficiary_name||c.client_name}</strong></div>
            </div>
            <div style={{ textAlign:'right' }}>
              <div style={{ display:'inline-flex', alignItems:'center', gap:6, padding:'4px 10px', background:'rgba(201,168,76,.1)', border:'1px solid rgba(201,168,76,.3)', borderRadius:20 }}>
                <span style={{ fontSize:12 }}>🔒</span>
                <span style={{ color:'#C9A84C', fontSize:11, fontWeight:700 }}>Confirmado</span>
              </div>
              <div style={{ color:'#C9A84C', fontWeight:700, marginTop:6 }}>${c.price_total}</div>
            </div>
          </div>
          <button className="btn btn-wa btn-full btn-sm" onClick={()=>window.open(`https://wa.me/?text=${waMsg(c)}`, '_blank')}>
            💬 Solicitar Cambio / Cancelación
          </button>
        </div>
      ))}

      {pasadas.length > 0 && (
        <div style={{ marginTop:16 }}>
          <div className="section-title">Historial</div>
          {pasadas.map(c => (
            <div key={c.id} style={{ background:'#1F1F1F', borderRadius:12, padding:14, marginBottom:10, border:'1px solid #2A2A2A' }}>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:8 }}>
                <div>
                  <div style={{ color:'#F0EAD6', fontSize:14, fontWeight:500 }}>{c.tenant_name}</div>
                  <div style={{ color:'#8A8272', fontSize:12 }}>{c.service_names} · {c.local_display}</div>
                </div>
                <span style={{ color:'#8A8272', fontSize:12 }}>${c.price_total}</span>
              </div>
              {c.status==='completed' && !reviewed[c.id] ? (
                <div>
                  <div style={{ color:'#8A8272', fontSize:12, marginBottom:6 }}>¿Cómo fue tu experiencia?</div>
                  <div style={{ display:'flex', gap:4, alignItems:'center' }}>
                    {[1,2,3,4,5].map(n => (
                      <span key={n} onClick={()=>setRating(p=>({...p,[c.id]:n}))}
                        style={{ fontSize:22, cursor:'pointer', color:rating[c.id]>=n?'#C9A84C':'#2A2A2A' }}>★</span>
                    ))}
                    {rating[c.id] && (
                      <button className="btn btn-gold btn-sm" style={{ marginLeft:8 }} onClick={()=>sendReview(c)}>Enviar</button>
                    )}
                  </div>
                </div>
              ) : reviewed[c.id] ? (
                <div style={{ color:'#4ADE80', fontSize:12 }}>✓ Calificado · {rating[c.id]} ★</div>
              ) : (
                <span className="badge badge-red">{c.status==='no_show'?'No se presentó':'Cancelada'}</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── PERFIL ────────────────────────────────────────────────────────────────────
function PerfilTab({ user, onLogout, notifs, onMarkRead }) {
  const [bens, setBens]     = useState([]);
  const [newBen, setNewBen] = useState(false);
  const [benForm, setBenForm] = useState({ name:'', relationship:'Hijo/a' });
  const [showNotifs, setShowNotifs] = useState(false);
  const score = user?.glow_score || 5.0;
  const pct   = `${((score/5)*100).toFixed(0)}%`;

  useEffect(() => { getBeneficiaries().then(r=>setBens(r.data)).catch(()=>{}); }, []);

  const addBen = async () => {
    if (!benForm.name.trim()) return;
    try {
      const r = await createBeneficiary(benForm);
      setBens(p=>[...p,r.data]); setNewBen(false); setBenForm({name:'',relationship:'Hijo/a'});
    } catch {}
  };

  return (
    <div style={{ padding:'20px 16px 0' }}>
      {/* Header con notificaciones */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:20 }}>
        <div style={{ fontFamily:'serif', fontSize:22, color:'#F0EAD6', fontWeight:700 }}>Mi Perfil</div>
        <button onClick={()=>{ setShowNotifs(!showNotifs); onMarkRead(); }}
          style={{ background:'#1F1F1F', border:'1px solid #2A2A2A', borderRadius:10, padding:'6px 12px', color:'#F0EAD6', cursor:'pointer', fontSize:14, position:'relative' }}>
          🔔 {notifs.filter(n=>!n.read).length>0 && <span style={{ color:'#F87171', fontSize:11, fontWeight:700 }}>●</span>}
        </button>
      </div>

      {/* Notificaciones */}
      {showNotifs && (
        <div style={{ background:'#1F1F1F', borderRadius:12, padding:14, marginBottom:16, border:'1px solid #2A2A2A' }}>
          <div style={{ color:'#C9A84C', fontSize:11, fontWeight:600, letterSpacing:1, textTransform:'uppercase', marginBottom:10 }}>Notificaciones</div>
          {notifs.length===0 ? <div style={{ color:'#8A8272', fontSize:13 }}>Sin notificaciones</div> :
            notifs.slice(0,5).map(n=>(
              <div key={n.id} style={{ padding:'8px 0', borderBottom:'1px solid #2A2A2A', fontSize:13, color:n.read?'#8A8272':'#F0EAD6' }}>
                {n.message}
                <div style={{ color:'#5A5248', fontSize:11, marginTop:2 }}>{new Date(n.created_at).toLocaleString('es-EC')}</div>
              </div>
            ))
          }
        </div>
      )}

      {/* Glow-Score card */}
      <div style={{ background:'#1F1F1F', borderRadius:16, padding:20, marginBottom:16, border:'1px solid #2A2A2A' }}>
        <div style={{ display:'flex', gap:16, alignItems:'center' }}>
          <div style={{ width:56, height:56, borderRadius:'50%', background:'linear-gradient(135deg,#C9A84C,#8A6A2A)', display:'flex', alignItems:'center', justifyContent:'center', color:'#0D0D0D', fontWeight:700, fontSize:22 }}>
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div style={{ flex:1 }}>
            <div style={{ color:'#F0EAD6', fontWeight:700, fontSize:17 }}>{user?.name}</div>
            <div style={{ color:'#8A8272', fontSize:12 }}>{user?.email}</div>
            <div style={{ color:'#8A8272', fontSize:12 }}>📍 {user?.city}, Ecuador</div>
          </div>
          {/* Score ring */}
          <div style={{ textAlign:'center' }}>
            <div style={{ width:52, height:52, borderRadius:'50%', background:`conic-gradient(#C9A84C ${pct},#2A2A2A 0)`, display:'flex', alignItems:'center', justifyContent:'center', position:'relative' }}>
              <div style={{ position:'absolute', width:38, height:38, borderRadius:'50%', background:'#1F1F1F' }} />
              <span style={{ position:'relative', zIndex:1, color:'#C9A84C', fontWeight:700, fontSize:13 }}>{score}</span>
            </div>
            <div style={{ color:'#8A8272', fontSize:10, marginTop:3 }}>Glow-Score</div>
          </div>
        </div>
        <div className="divider" />
        <div className="grid-3">
          {[['—','Citas'],['5.0','Rating'],['0','No-shows']].map(([v,l])=>(
            <div key={l} style={{ background:'#2A2A2A', borderRadius:10, padding:'8px 4px', textAlign:'center' }}>
              <div style={{ color:'#C9A84C', fontWeight:700, fontSize:16 }}>{v}</div>
              <div style={{ color:'#8A8272', fontSize:11 }}>{l}</div>
            </div>
          ))}
        </div>
        <div style={{ marginTop:12, padding:10, background:'rgba(201,168,76,.05)', borderRadius:8, fontSize:12, color:'#8A8272' }}>
          ✦ Tu Glow-Score es visible para los negocios. La puntualidad mantiene tu reputación alta.
        </div>
      </div>

      {/* Beneficiarios */}
      <div style={{ background:'#1F1F1F', borderRadius:14, padding:16, marginBottom:16, border:'1px solid #2A2A2A' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
          <div style={{ color:'#F0EAD6', fontWeight:600 }}>👨‍👩‍👦 Beneficiarios</div>
          <button className="btn btn-outline btn-sm" onClick={()=>setNewBen(!newBen)}>+ Agregar</button>
        </div>
        {bens.map(b => (
          <div key={b.id} style={{ display:'flex', gap:10, alignItems:'center', marginBottom:10 }}>
            <div style={{ width:38, height:38, borderRadius:'50%', background:'#2A2A2A', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, color:'#C9A84C', fontSize:15 }}>{b.name[0]}</div>
            <div style={{ flex:1 }}>
              <div style={{ color:'#F0EAD6', fontSize:14, fontWeight:500 }}>{b.name}</div>
              <div style={{ color:'#8A8272', fontSize:12 }}>{b.relationship}</div>
            </div>
          </div>
        ))}
        {bens.length===0 && !newBen && <div style={{ color:'#8A8272', fontSize:13 }}>Sin beneficiarios aún</div>}
        {newBen && (
          <div style={{ background:'#2A2A2A', borderRadius:10, padding:12, marginTop:8 }}>
            <div className="form-group"><label>Nombre</label><input value={benForm.name} onChange={e=>setBenForm(p=>({...p,name:e.target.value}))} placeholder="Ej: Lucas" /></div>
            <div className="form-group">
              <label>Relación</label>
              <select value={benForm.relationship} onChange={e=>setBenForm(p=>({...p,relationship:e.target.value}))}>
                {['Hijo/a','Pareja','Padre/Madre','Amigo/a','Otro'].map(r=><option key={r}>{r}</option>)}
              </select>
            </div>
            <div style={{ display:'flex', gap:8 }}>
              <button className="btn btn-gold" style={{ flex:1, padding:9 }} onClick={addBen}>Guardar</button>
              <button className="btn btn-outline" style={{ flex:1, padding:9 }} onClick={()=>setNewBen(false)}>Cancelar</button>
            </div>
          </div>
        )}
      </div>

      {/* Sincronización global */}
      <div style={{ padding:14, background:'#1F1F1F', borderRadius:12, border:'1px solid #2A2A2A', fontSize:12, color:'#8A8272', marginBottom:16 }}>
        🌎 <strong style={{ color:'#F0EAD6' }}>Perfil Global:</strong> tus datos son reconocidos en todos los locales GLOW-CITA de LATAM. Si un negocio solicita actualizar tu contacto, recibirás un aviso para aceptar.
      </div>

      <button className="btn btn-danger btn-full" style={{ padding:12 }} onClick={onLogout}>Cerrar sesión</button>
    </div>
  );
}

// ── HELPERS ───────────────────────────────────────────────────────────────────
function Row({ l, v, hi }) {
  return (
    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:8 }}>
      <span style={{ color:'#8A8272', fontSize:13 }}>{l}</span>
      <span style={{ color:hi?'#C9A84C':'#F0EAD6', fontSize:13, fontWeight:hi?700:400, textAlign:'right', maxWidth:'60%' }}>{v}</span>
    </div>
  );
}
