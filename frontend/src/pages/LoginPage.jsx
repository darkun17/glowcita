import { useState } from 'react';
import { login, register } from '../api';

export default function LoginPage({ onLogin }) {
  const [mode, setMode]       = useState('login');
  const [form, setForm]       = useState({ name:'', email:'', password:'', city:'Loja' });
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  const upd = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const handleSubmit = async () => {
    setError(''); setLoading(true);
    try {
      if (mode === 'login') {
        await onLogin(form.email, form.password);
      } else {
        const r = await register({ name:form.name, email:form.email, password:form.password, city:form.city });
        localStorage.setItem('glow_token', r.data.token);
        window.location.reload();
      }
    } catch (e) {
      setError(e.response?.data?.error || 'Error al iniciar sesión');
    } finally { setLoading(false); }
  };

  // Estilos inline para el campo oscuro sobre hero oscuro
  const inputStyle = {
    background: 'rgba(255,255,255,.06)',
    border: '1.5px solid rgba(201,168,76,.2)',
    borderRadius: 10,
    color: '#F0EAD6',
    padding: '11px 14px',
    fontSize: 14,
    outline: 'none',
    width: '100%',
    fontFamily: 'Inter, sans-serif',
    transition: 'border .2s',
  };
  const labelStyle = {
    color: '#8A8A9A', fontSize: 11, fontWeight: 600,
    display: 'block', marginBottom: 5,
    letterSpacing: '.5px', textTransform: 'uppercase',
  };

  return (
    <div className="hero-bg" style={{ minHeight:'100vh', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:24 }}>

      {/* ── Logo ── */}
      <div style={{ textAlign:'center', marginBottom:36 }}>
        <div style={{ fontSize:52, marginBottom:8, filter:'drop-shadow(0 4px 20px rgba(201,168,76,.55))' }}>✦</div>
        <div className="glow-text serif" style={{ fontSize:52, fontWeight:700, letterSpacing:4 }}>GLOW-CITA</div>
        <div style={{ color:'#8A7A6A', fontSize:12, marginTop:6, letterSpacing:3, textTransform:'uppercase' }}>
          Concierge de Belleza · LATAM
        </div>
        <div style={{ display:'inline-block', marginTop:14, padding:'4px 16px', background:'rgba(201,168,76,.1)', border:'1px solid rgba(201,168,76,.25)', borderRadius:20, fontSize:11, color:'#C9A84C', letterSpacing:1 }}>
          ✦ Ecuador · Loja
        </div>
      </div>

      {/* ── Card ── */}
      <div style={{
        width:'100%', maxWidth:390,
        background:'rgba(28,31,38,.85)',
        backdropFilter:'blur(20px)', WebkitBackdropFilter:'blur(20px)',
        borderRadius:20, padding:32,
        border:'1px solid rgba(201,168,76,.18)',
        boxShadow:'0 24px 64px rgba(0,0,0,.6)',
      }}>
        {/* Tabs */}
        <div style={{ display:'flex', gap:4, background:'rgba(255,255,255,.06)', borderRadius:12, padding:4, marginBottom:24 }}>
          {[['login','Iniciar sesión'],['register','Registrarse']].map(([v,l]) => (
            <button key={v} onClick={() => { setMode(v); setError(''); }}
              style={{
                flex:1, padding:'9px', borderRadius:9, border:'none', cursor:'pointer',
                fontWeight:600, fontSize:13, fontFamily:'Inter,sans-serif', transition:'all .2s',
                background: mode===v ? '#E07055' : 'transparent',
                color:      mode===v ? '#fff'    : '#8A8A9A',
                boxShadow:  mode===v ? '0 2px 12px rgba(224,112,85,.4)' : 'none',
              }}>
              {l}
            </button>
          ))}
        </div>

        {/* Campos */}
        {mode==='register' && (
          <div style={{ marginBottom:14 }}>
            <label style={labelStyle}>Nombre completo</label>
            <input value={form.name} onChange={e=>upd('name',e.target.value)} placeholder="Juan Pérez" style={inputStyle} />
          </div>
        )}
        {[
          ['email','Correo electrónico','email','tu@correo.com'],
          ['password','Contraseña','password','••••••••'],
        ].map(([k,l,t,ph]) => (
          <div key={k} style={{ marginBottom:14 }}>
            <label style={labelStyle}>{l}</label>
            <input type={t} value={form[k]} onChange={e=>upd(k,e.target.value)} placeholder={ph}
              style={inputStyle} onKeyDown={e=>e.key==='Enter'&&handleSubmit()} />
          </div>
        ))}
        {mode==='register' && (
          <div style={{ marginBottom:14 }}>
            <label style={labelStyle}>Ciudad</label>
            <input value={form.city} onChange={e=>upd('city',e.target.value)} placeholder="Loja" style={inputStyle} />
          </div>
        )}

        {error && (
          <div style={{ padding:'10px 14px', background:'rgba(224,85,85,.1)', border:'1px solid rgba(224,85,85,.25)', borderRadius:10, color:'#F08070', fontSize:13, marginBottom:16 }}>
            ⚠ {error}
          </div>
        )}

        {/* CTA principal — coral para máximo CTR */}
        <button className="btn btn-primary btn-full" style={{ padding:14, fontSize:15, marginBottom:16, borderRadius:12 }}
          onClick={handleSubmit} disabled={loading}>
          {loading ? '⏳ Cargando...' : mode==='login' ? '✦ Ingresar' : '✦ Crear cuenta'}
        </button>

        {/* Demo rápido */}
        <div style={{ borderTop:'1px solid rgba(255,255,255,.07)', paddingTop:16 }}>
          <div style={{ color:'#4A4A5A', fontSize:11, marginBottom:10, textAlign:'center', letterSpacing:1, textTransform:'uppercase' }}>
            Acceso demo rápido
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:7 }}>
            {[
              { label:'👤 Cliente',       email:'cliente@gmail.com',    pass:'cliente123', bg:'rgba(61,190,130,.1)', border:'rgba(61,190,130,.25)', tx:'#3DBE82' },
              { label:'🏪 Admin Negocio', email:'admin@glowstudio.com', pass:'admin123',   bg:'rgba(201,168,76,.1)', border:'rgba(201,168,76,.25)', tx:'#C9A84C' },
              { label:'⬡ Master',         email:'master@glowcita.com',  pass:'master123',  bg:'rgba(90,156,245,.1)', border:'rgba(90,156,245,.25)', tx:'#5A9CF5' },
            ].map(d => (
              <button key={d.email}
                onClick={() => { upd('email',d.email); upd('password',d.pass); setMode('login'); }}
                style={{
                  padding:'9px 14px', background:d.bg, border:`1px solid ${d.border}`,
                  borderRadius:10, color:d.tx, fontSize:12, cursor:'pointer',
                  textAlign:'left', fontWeight:500, fontFamily:'Inter,sans-serif', transition:'all .15s',
                }}>
                {d.label} — {d.email}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ color:'#3A3A4A', fontSize:11, marginTop:20, letterSpacing:.5 }}>
        🔒 Datos protegidos · Zona horaria: ECT (UTC-5)
      </div>
    </div>
  );
}
