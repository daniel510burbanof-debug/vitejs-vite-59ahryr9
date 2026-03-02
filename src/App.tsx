import { useState, useMemo, useEffect, useCallback } from "react";

const SUPABASE_URL = "https://wlisbvcqqjlgzfvbnscp.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndsaXNidmNxcWpsZ3pmdmJuc2NwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI0Njg5MDIsImV4cCI6MjA4ODA0NDkwMn0.66Ly-QcVzj0rM5DyH6o3NDE-jfPSlPgRuJYyTDMlW4g";

const sb = {
  async get() {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/reservations?select=*&order=created_at.asc`, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
    });
    if (!res.ok) throw new Error("Error al cargar");
    return res.json();
  },
  async insert(row) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/reservations`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify(row),
    });
    if (!res.ok) throw new Error("Error al guardar");
    return (await res.json())[0];
  },
  async del(id) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/reservations?id=eq.${id}`, {
      method: "DELETE",
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
    });
    if (!res.ok) throw new Error("Error al eliminar");
  }
};

const PROGRAMS = {
  "Química":     { color:"#F472B6", bg:"rgba(244,114,182,0.2)", border:"#F472B6" },
  "Biología":    { color:"#4ADE80", bg:"rgba(74,222,128,0.2)",  border:"#4ADE80" },
  "Física":      { color:"#60A5FA", bg:"rgba(96,165,250,0.2)",  border:"#60A5FA" },
  "Matemáticas": { color:"#FB923C", bg:"rgba(251,146,60,0.2)",  border:"#FB923C" },
};
const ROOMS = [
  "AUDITORIO","1001","1002 Sala Sis","1003 Sala Sis","1004","1005","1006","1007",
  "1008","1009","1010 Sala Sis","1101","1102 Sala Sis","1103 Sala Sis","1104",
  "1105","1106","1107","1108","1109","1110 Sala Sis","SALA ESP. (PISO 4)",
];
const DAYS  = ["Lunes","Martes","Miércoles","Jueves","Viernes","Sábado"];
const HOURS = Array.from({length:10},(_,i)=>`${String(i+6).padStart(2,"0")}:00`);
const EMPTY = {program:"",subject:"",teacher:"",day:"Lunes",hour:"",room:""};

const C = {
  page:    {minHeight:"100vh",background:"#060818",fontFamily:"'Inter',system-ui,sans-serif",color:"#e2e8f0"},
  hdr:     {background:"#0f1629",borderBottom:"1px solid #1e2d4a",padding:"12px 20px",display:"flex",alignItems:"center",justifyContent:"space-between",position:"sticky",top:0,zIndex:50},
  icon:    {width:38,height:38,borderRadius:10,background:"linear-gradient(135deg,#6366f1,#8b5cf6)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,marginRight:12,flexShrink:0},
  addBtn:  {background:"linear-gradient(135deg,#6366f1,#8b5cf6)",color:"#fff",border:"none",borderRadius:8,padding:"8px 16px",fontSize:13,fontWeight:600,cursor:"pointer",display:"flex",alignItems:"center",gap:6},
  sCard:   {background:"#0f1629",borderRadius:12,border:"1px solid #1e2d4a",padding:"14px 18px",display:"flex",alignItems:"center",gap:12},
  grid:    {background:"#0f1629",borderRadius:12,border:"1px solid #1e2d4a",overflow:"hidden"},
  th:      {color:"#64748b",fontWeight:500,padding:"7px 6px",borderRight:"1px solid #1a2540",borderBottom:"1px solid #1a2540",textAlign:"center",fontSize:10,minWidth:98},
  hourTd:  {position:"sticky",left:0,zIndex:10,background:"#0f1629",color:"#94a3b8",fontFamily:"monospace",fontWeight:700,padding:"4px 10px",borderRight:"1px solid #1a2540",borderBottom:"1px solid #1a2540",textAlign:"center",fontSize:11,width:58},
  cell:    {borderRight:"1px solid #1a2540",borderBottom:"1px solid #1a2540",padding:2,height:54,verticalAlign:"top"},
  overlay: {position:"fixed",inset:0,zIndex:100,display:"flex",alignItems:"center",justifyContent:"center",padding:16,background:"rgba(0,0,0,0.78)",backdropFilter:"blur(4px)"},
  mBox:    {background:"#0f1629",borderRadius:16,border:"1px solid #2d3f6b",width:"100%",maxWidth:440,boxShadow:"0 30px 60px rgba(0,0,0,0.7)"},
  inp:     {width:"100%",background:"#1a2540",border:"1px solid #2d3f6b",color:"#e2e8f0",borderRadius:8,padding:"9px 12px",fontSize:13,outline:"none",boxSizing:"border-box"},
  sel:     {width:"100%",background:"#1a2540",border:"1px solid #2d3f6b",color:"#e2e8f0",borderRadius:8,padding:"9px 12px",fontSize:13,outline:"none"},
  lbl:     {display:"block",fontSize:11,fontWeight:500,color:"#64748b",marginBottom:5},
  saveBtn: {flex:1,padding:"10px",borderRadius:8,border:"none",color:"#fff",background:"linear-gradient(135deg,#6366f1,#8b5cf6)",fontSize:13,fontWeight:600,cursor:"pointer"},
  cancelBtn:{flex:1,padding:"10px",borderRadius:8,border:"1px solid #2d3f6b",color:"#94a3b8",background:"transparent",fontSize:13,fontWeight:500,cursor:"pointer"},
  dayBtn:  (a)=>({padding:"7px 14px",borderRadius:8,fontSize:12,fontWeight:500,cursor:"pointer",border:a?"none":"1px solid #1e2d4a",background:a?"linear-gradient(135deg,#6366f1,#8b5cf6)":"#0f1629",color:a?"#fff":"#94a3b8",transition:"all .15s"}),
};

export default function App() {
  const [reservations, setReservations] = useState([]);
  const [selDay,  setSelDay]  = useState("Lunes");
  const [modal,   setModal]   = useState(false);
  const [form,    setForm]    = useState(EMPTY);
  const [err,     setErr]     = useState("");
  const [toast,   setToast]   = useState({msg:"",type:"ok"});
  const [hovered, setHovered] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving,  setSaving]  = useState(false);
  const [dbError, setDbError] = useState(false);

  const showToast = (msg, type="ok") => {
    setToast({msg,type});
    setTimeout(()=>setToast({msg:"",type:"ok"}),3000);
  };

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setDbError(false);
      const data = await sb.get();
      setReservations(data);
    } catch {
      setDbError(true);
      showToast("Error al conectar con Supabase","err");
    } finally {
      setLoading(false);
    }
  },[]);

  useEffect(()=>{ load(); },[load]);

  const resMap = useMemo(()=>{
    const m={};
    reservations.forEach(r=>{ m[`${r.day}|${r.hour}|${r.room}`]=r; });
    return m;
  },[reservations]);

  const openModal = (room="",hour="") => {
    setForm({...EMPTY,day:selDay,room,hour});
    setErr("");
    setModal(true);
  };
  const closeModal = () => { setModal(false); setErr(""); };
  const upd = p => setForm(f=>({...f,...p}));

  const save = async () => {
    const {program,subject,teacher,day,hour,room} = form;
    if(!program||!subject||!teacher||!hour||!room){ setErr("Todos los campos son obligatorios."); return; }
    if(resMap[`${day}|${hour}|${room}`]){ setErr(`El salón "${room}" ya está ocupado el ${day} a las ${hour}.`); return; }
    const clash = reservations.find(r=>r.day===day&&r.hour===hour&&r.teacher.trim().toLowerCase()===teacher.trim().toLowerCase());
    if(clash){ setErr(`"${teacher}" ya tiene clase en ${clash.room} a las ${hour}.`); return; }
    try {
      setSaving(true);
      const saved = await sb.insert({program,subject,teacher,day,hour,room});
      setReservations(p=>[...p,saved]);
      showToast("✓ Reserva guardada y sincronizada");
      closeModal();
    } catch { setErr("Error al guardar. Verifica tu conexión."); }
    finally { setSaving(false); }
  };

  const del = async (id) => {
    try {
      await sb.del(id);
      setReservations(p=>p.filter(r=>r.id!==id));
      showToast("Reserva eliminada","warn");
    } catch { showToast("Error al eliminar","err"); }
  };

  return (
    <div style={C.page}>
      {/* HEADER */}
      <header style={C.hdr}>
        <div style={{display:"flex",alignItems:"center"}}>
          <div style={C.icon}>🏛️</div>
          <div>
            <div style={{fontSize:15,fontWeight:700,color:"#f1f5f9"}}>Gestión de Espacios Universitarios</div>
            <div style={{fontSize:11,color:"#475569"}}>Sistema de Reservas · Supabase Cloud</div>
          </div>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:12}}>
          <div style={{display:"flex",alignItems:"center",gap:6,fontSize:11,color:loading?"#f59e0b":dbError?"#f87171":"#4ade80"}}>
            <span style={{width:7,height:7,borderRadius:"50%",display:"inline-block",background:loading?"#f59e0b":dbError?"#f87171":"#4ade80",boxShadow:`0 0 6px ${loading?"#f59e0b":dbError?"#f87171":"#4ade80"}`}}/>
            {loading?"Sincronizando…":dbError?"Sin conexión":"Conectado"}
          </div>
          {toast.msg&&(
            <span style={{fontSize:12,padding:"6px 12px",borderRadius:8,
              color:toast.type==="err"?"#f87171":toast.type==="warn"?"#fb923c":"#4ade80",
              background:toast.type==="err"?"rgba(248,113,113,0.1)":toast.type==="warn"?"rgba(251,146,60,0.1)":"rgba(74,222,128,0.1)",
              border:`1px solid ${toast.type==="err"?"rgba(248,113,113,0.25)":toast.type==="warn"?"rgba(251,146,60,0.25)":"rgba(74,222,128,0.25)"}`}}>
              {toast.msg}
            </span>
          )}
          {dbError&&<button onClick={load} style={{...C.addBtn,background:"#1e2d4a",fontSize:12}}>↻ Reintentar</button>}
          <button style={{...C.addBtn,opacity:loading?.6:1}} onClick={()=>!loading&&openModal()}>
            <span style={{fontSize:16,lineHeight:1}}>＋</span> Nueva Reserva
          </button>
        </div>
      </header>

      <div style={{padding:20}}>
        {/* STATS */}
        <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12,marginBottom:20}}>
          {Object.entries(PROGRAMS).map(([prog,{color}])=>{
            const n=reservations.filter(r=>r.program===prog).length;
            return(
              <div key={prog} style={C.sCard}>
                <div style={{width:12,height:12,borderRadius:"50%",background:color,flexShrink:0}}/>
                <div>
                  <div style={{fontSize:11,color:"#475569"}}>{prog}</div>
                  <div style={{fontSize:24,fontWeight:700,color:"#f1f5f9",lineHeight:1.1}}>{n}</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* DAY TABS */}
        <div style={{display:"flex",gap:8,marginBottom:16,flexWrap:"wrap"}}>
          {DAYS.map(d=>{
            const n=reservations.filter(r=>r.day===d).length;
            return(
              <button key={d} style={C.dayBtn(selDay===d)} onClick={()=>setSelDay(d)}>
                {d}{n>0&&<span style={{marginLeft:5,fontSize:10,background:"rgba(255,255,255,0.2)",borderRadius:99,padding:"1px 5px"}}>{n}</span>}
              </button>
            );
          })}
        </div>

        {/* GRID */}
        {loading?(
          <div style={{...C.grid,padding:60,textAlign:"center"}}>
            <div style={{fontSize:32,marginBottom:12}}>⏳</div>
            <div style={{color:"#64748b",fontSize:14}}>Cargando reservas desde Supabase…</div>
          </div>
        ):(
          <div style={C.grid}>
            <div style={{padding:"12px 18px",borderBottom:"1px solid #1a2540",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
              <div>
                <div style={{fontSize:13,fontWeight:600,color:"#f1f5f9"}}>{selDay} — 06:00 a 16:00</div>
                <div style={{fontSize:11,color:"#475569",marginTop:2}}>
                  {reservations.filter(r=>r.day===selDay).length} reserva(s) · Clic en celda vacía · Hover para eliminar
                </div>
              </div>
              <div style={{display:"flex",gap:14,flexWrap:"wrap"}}>
                {Object.entries(PROGRAMS).map(([prog,{color}])=>(
                  <span key={prog} style={{display:"flex",alignItems:"center",gap:4,fontSize:11,color:"#64748b"}}>
                    <span style={{width:8,height:8,borderRadius:"50%",background:color,display:"inline-block"}}/>{prog}
                  </span>
                ))}
              </div>
            </div>
            <div style={{overflowX:"auto"}}>
              <table style={{borderCollapse:"collapse",minWidth:ROOMS.length*100+70}}>
                <thead>
                  <tr style={{background:"#060818"}}>
                    <th style={{...C.th,position:"sticky",left:0,zIndex:10,background:"#060818",textAlign:"left",paddingLeft:10,width:58}}>Hora</th>
                    {ROOMS.map(room=>(
                      <th key={room} style={C.th}>
                        <span style={{display:"block",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",maxWidth:90}} title={room}>{room}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {HOURS.map(hour=>(
                    <tr key={hour}>
                      <td style={C.hourTd}>{hour}</td>
                      {ROOMS.map(room=>{
                        const res=resMap[`${selDay}|${hour}|${room}`];
                        const prog=res?PROGRAMS[res.program]:null;
                        return(
                          <td key={room} style={C.cell}>
                            {res?(
                              <div
                                onMouseEnter={()=>setHovered(res.id)}
                                onMouseLeave={()=>setHovered(null)}
                                style={{height:"100%",borderRadius:5,padding:"3px 6px",display:"flex",flexDirection:"column",justifyContent:"space-between",background:prog.bg,borderLeft:`3px solid ${prog.border}`,position:"relative",cursor:"default"}}>
                                <div style={{fontWeight:600,fontSize:10,color:"#f1f5f9",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}} title={res.subject}>{res.subject}</div>
                                <div style={{fontSize:10,color:"#cbd5e1",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}} title={res.teacher}>{res.teacher}</div>
                                {hovered===res.id&&(
                                  <button onClick={()=>del(res.id)}
                                    style={{position:"absolute",top:2,right:2,color:"#f87171",background:"rgba(6,8,24,0.9)",border:"none",borderRadius:4,padding:"0 4px",fontSize:10,fontWeight:700,cursor:"pointer",lineHeight:"16px"}}
                                    title="Eliminar">✕</button>
                                )}
                              </div>
                            ):(
                              <div onClick={()=>openModal(room,hour)}
                                style={{height:"100%",borderRadius:5,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",transition:"background .15s"}}
                                onMouseEnter={e=>{e.currentTarget.style.background="rgba(99,102,241,0.15)";e.currentTarget.style.outline="1px dashed rgba(99,102,241,0.5)";}}
                                onMouseLeave={e=>{e.currentTarget.style.background="transparent";e.currentTarget.style.outline="none";}}>
                                <span style={{color:"rgba(99,102,241,0.3)",fontSize:18}}>+</span>
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* MODAL */}
      {modal&&(
        <div style={C.overlay} onClick={e=>{if(e.target===e.currentTarget)closeModal();}}>
          <div style={C.mBox}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"16px 22px",borderBottom:"1px solid #1e2d4a"}}>
              <div>
                <div style={{fontSize:15,fontWeight:700,color:"#f1f5f9"}}>Nueva Reserva</div>
                {form.room&&form.hour&&<div style={{fontSize:11,color:"#818cf8",marginTop:2}}>{form.room} · {form.hour}</div>}
              </div>
              <button onClick={closeModal} style={{background:"transparent",border:"none",color:"#64748b",fontSize:20,cursor:"pointer"}}>✕</button>
            </div>
            <div style={{padding:22,display:"flex",flexDirection:"column",gap:14}}>
              <div>
                <label style={C.lbl}>Programa Académico *</label>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                  {Object.entries(PROGRAMS).map(([prog,{color,bg}])=>{
                    const active=form.program===prog;
                    return(
                      <button key={prog} type="button" onClick={()=>upd({program:prog})}
                        style={{display:"flex",alignItems:"center",gap:8,padding:"8px 12px",borderRadius:8,border:`1px solid ${active?color:"#2d3f6b"}`,background:active?bg:"transparent",color:active?color:"#64748b",fontSize:13,fontWeight:500,cursor:"pointer",transition:"all .15s"}}>
                        <span style={{width:10,height:10,borderRadius:"50%",background:color,flexShrink:0}}/>{prog}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label style={C.lbl}>Asignatura *</label>
                <input style={C.inp} type="text" value={form.subject} placeholder="Ej: Cálculo Diferencial" onChange={e=>upd({subject:e.target.value})}/>
              </div>
              <div>
                <label style={C.lbl}>Docente *</label>
                <input style={C.inp} type="text" value={form.teacher} placeholder="Nombre completo del docente" onChange={e=>upd({teacher:e.target.value})}/>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                <div>
                  <label style={C.lbl}>Día *</label>
                  <select style={C.sel} value={form.day} onChange={e=>upd({day:e.target.value})}>
                    {DAYS.map(d=><option key={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label style={C.lbl}>Hora *</label>
                  <select style={C.sel} value={form.hour} onChange={e=>upd({hour:e.target.value})}>
                    <option value="">Seleccionar</option>
                    {HOURS.map(h=><option key={h}>{h}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label style={C.lbl}>Salón *</label>
                <select style={C.sel} value={form.room} onChange={e=>upd({room:e.target.value})}>
                  <option value="">Seleccionar salón</option>
                  {ROOMS.map(r=><option key={r}>{r}</option>)}
                </select>
              </div>
              {err&&(
                <div style={{background:"rgba(239,68,68,0.1)",border:"1px solid rgba(239,68,68,0.35)",color:"#f87171",fontSize:13,padding:"10px 12px",borderRadius:8,display:"flex",gap:8}}>
                  <span>⚠</span><span>{err}</span>
                </div>
              )}
            </div>
            <div style={{padding:"0 22px 22px",display:"flex",gap:10}}>
              <button style={C.cancelBtn} onClick={closeModal} disabled={saving}>Cancelar</button>
              <button style={{...C.saveBtn,opacity:saving?.7:1}} onClick={save} disabled={saving}>
                {saving?"Guardando…":"Guardar Reserva"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}