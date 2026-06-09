import { useState, useEffect, useMemo } from "react";
import {
  collection, addDoc, updateDoc, doc, onSnapshot
} from "firebase/firestore";
import { db } from "./firebase";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from "recharts";

// ──────────── CONSTANTES ────────────────────────────────────────────────────
const USERS = [
  { id:"sec1", u:"joseilson",   p:"sec2024",  name:"Joseilson",           role:"secretario",    init:"JO" },
  { id:"sec2", u:"murilo",      p:"sec2024",  name:"Murilo",              role:"secretario",    init:"MU" },
  { id:"log",  u:"logistica",   p:"log2024",  name:"Setor de Logística",  role:"logistica",     init:"LG" },
  { id:"ped",  u:"pedidos",     p:"ped2024",  name:"Resp. Pedidos Gerais",role:"pedidos_gerais",init:"PG" },
  { id:"g01",  u:"jardel",      p:"esc2024",  name:"Jardel Trindade",            role:"gestora", escola:"E.M. Professora Ester Silva de Oliveira",       init:"JT"  },
  { id:"g02",  u:"rayana",      p:"esc2024",  name:"Rayana Ferreira",            role:"gestora", escola:"E.M. Professora Maria Ferreira",                init:"RF"  },
  { id:"g03",  u:"gorete",      p:"esc2024",  name:"Gorete Paulino",             role:"gestora", escola:"E.M. Professora Ana Lúcia da Silva Fernandes",  init:"GP"  },
  { id:"g04",  u:"paula",       p:"esc2024",  name:"Paula Alves",                role:"gestora", escola:"E.M. Senador Humberto Lucena",                  init:"PA"  },
  { id:"g05",  u:"flavia",      p:"esc2024",  name:"Flávia Lourdes",             role:"gestora", escola:"E.M. Francisco Ferreira de Lima",               init:"FL"  },
  { id:"g06",  u:"telma",       p:"esc2024",  name:"Telma Moreira",              role:"gestora", escola:"E.M. Governador Antonio Mariz",                 init:"TM"  },
  { id:"g07",  u:"luciana",     p:"esc2024",  name:"Luciana Galvão",             role:"gestora", escola:"E.M. Professora Luquinha",                      init:"LGA" },
  { id:"g08",  u:"ruzia",       p:"esc2024",  name:"Rúzia Borges",               role:"gestora", escola:"E.M. Maria Eugênia",                            init:"RB"  },
  { id:"g09",  u:"joelma",      p:"esc2024",  name:"Joelma Ferreira",            role:"gestora", escola:"E.M. Luiza Teixeira da Costa",                  init:"JF"  },
  { id:"g10",  u:"gilvanise",   p:"esc2024",  name:"Gilvanise Eunice",           role:"gestora", escola:"E.M. Professora Maria da Paz",                  init:"GE"  },
];

const CAT_GERAIS    = ["Limpeza de Mato","Materiais de Construção","Manutenção Predial","Manutenção em Eletrônicos","Reforma","Pequenos Reparos"];
const CAT_LOGISTICA = ["Material de Limpeza","Gêneros Alimentícios","Materiais de Expediente"];
const ALL_CATS      = [...CAT_GERAIS, ...CAT_LOGISTICA];
const PRIORIDADES   = ["Baixa","Média","Alta","Urgente"];
const ESCOLAS       = [
  "E.M. Professora Ester Silva de Oliveira",
  "E.M. Professora Maria Ferreira",
  "E.M. Professora Ana Lúcia da Silva Fernandes",
  "E.M. Senador Humberto Lucena",
  "E.M. Francisco Ferreira de Lima",
  "E.M. Governador Antonio Mariz",
  "E.M. Professora Luquinha",
  "E.M. Maria Eugênia",
  "E.M. Luiza Teixeira da Costa",
  "E.M. Professora Maria da Paz",
];
const ROLE_LABEL = { secretario:"Secretário de Educação", logistica:"Setor de Logística", pedidos_gerais:"Pedidos Gerais", gestora:"Gestor(a) Escolar" };

// ──────────── HELPERS ──────────────────────────────────────────────────────
const genProtocolo = () => `PROT-${new Date().getFullYear()}-${String(Math.floor(Math.random()*9000)+1000)}`;
const tipoFromCat  = (cat) => CAT_LOGISTICA.includes(cat) ? "logistica" : "geral";
const fdate = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("pt-BR") + " " + d.toLocaleTimeString("pt-BR", { hour:"2-digit", minute:"2-digit" });
};

const STATUS_MAP = {
  aberto:       { label:"Aberto",       bg:"#fef3c7", color:"#92400e", bd:"#fcd34d", dot:"#d97706" },
  em_andamento: { label:"Em Andamento", bg:"#dbeafe", color:"#1e40af", bd:"#93c5fd", dot:"#3b82f6" },
  solucionado:  { label:"Solucionado",  bg:"#dcfce7", color:"#14532d", bd:"#86efac", dot:"#16a34a" },
};
const PRIO_MAP = {
  Urgente:{ bg:"#fee2e2", color:"#991b1b" },
  Alta:   { bg:"#ffedd5", color:"#9a3412" },
  Média:  { bg:"#fef9c3", color:"#854d0e" },
  Baixa:  { bg:"#f0fdf4", color:"#166534" },
};

// ──────────── ATOMS ────────────────────────────────────────────────────────
const Badge  = ({st}) => { const c=STATUS_MAP[st]||{}; return <span style={{background:c.bg,color:c.color,border:`1px solid ${c.bd}`,padding:"2px 10px",borderRadius:12,fontSize:11,fontWeight:700,whiteSpace:"nowrap"}}>{c.label}</span>; };
const PBadge = ({p})  => { const c=PRIO_MAP[p]||{};   return <span style={{background:c.bg,color:c.color,padding:"2px 8px",borderRadius:10,fontSize:11,fontWeight:700}}>{p}</span>; };
const Avatar = ({init,size=36,bg="#0c1e3d"}) => <div style={{width:size,height:size,borderRadius:"50%",background:bg,color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontSize:size*0.35,fontWeight:800,flexShrink:0}}>{init}</div>;
const Btn = ({children,onClick,variant="primary",disabled,small}) => {
  const styles = { primary:{background:"#0c1e3d",color:"#fff",border:"none"}, secondary:{background:"#fff",color:"#0c1e3d",border:"1.5px solid #c8d6e8"}, success:{background:"#16803d",color:"#fff",border:"none"}, danger:{background:"#b91c1c",color:"#fff",border:"none"}, gold:{background:"#e8a818",color:"#fff",border:"none"} };
  return <button onClick={onClick} disabled={disabled} style={{...styles[variant],padding:small?"6px 14px":"9px 20px",borderRadius:9,fontSize:small?12:14,fontWeight:700,cursor:disabled?"not-allowed":"pointer",opacity:disabled?.6:1,fontFamily:"inherit"}}>{children}</button>;
};

// ──────────── LOGIN ────────────────────────────────────────────────────────
function LoginPage({onLogin}) {
  const [u,setU]=useState(""); const [p,setP]=useState(""); const [err,setErr]=useState("");
  const go = () => { const usr=USERS.find(x=>x.u===u&&x.p===p); if(usr) onLogin(usr); else setErr("Usuário ou senha incorretos."); };
  const inp = {width:"100%",padding:"10px 14px",border:"1.5px solid #c8d6e8",borderRadius:10,fontSize:14,outline:"none",boxSizing:"border-box",fontFamily:"inherit",color:"#1a2744"};
  return (
    <div style={{minHeight:"100vh",background:"linear-gradient(150deg,#0c1e3d 0%,#1a3564 55%,#1e4a8a 100%)",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Nunito',sans-serif"}}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&display=swap'); *{box-sizing:border-box;margin:0;padding:0;}`}</style>
      <div style={{background:"#fff",borderRadius:20,padding:"40px 36px",width:400,boxShadow:"0 30px 80px rgba(0,0,0,.4)"}}>
        <div style={{textAlign:"center",marginBottom:28}}>
          <div style={{width:62,height:62,background:"#0c1e3d",borderRadius:16,margin:"0 auto 14px",display:"flex",alignItems:"center",justifyContent:"center",fontSize:28}}>🏫</div>
          <h1 style={{color:"#0c1e3d",fontSize:17,fontWeight:900,letterSpacing:".5px",textTransform:"uppercase",lineHeight:1.3}}>SISP — Secretaria Municipal<br/>de Educação de Dona Inês</h1>
          <p style={{color:"#5e7a9a",fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:1,marginTop:5}}>Sistema de Protocolos e Pedidos</p>
        </div>
        <div style={{marginBottom:14}}>
          <label style={{fontSize:11,fontWeight:800,color:"#5e7a9a",display:"block",marginBottom:5,textTransform:"uppercase",letterSpacing:.8}}>Usuário</label>
          <input value={u} onChange={e=>{setU(e.target.value);setErr("");}} placeholder="Digite seu usuário" style={inp}/>
        </div>
        <div style={{marginBottom:22}}>
          <label style={{fontSize:11,fontWeight:800,color:"#5e7a9a",display:"block",marginBottom:5,textTransform:"uppercase",letterSpacing:.8}}>Senha</label>
          <input type="password" value={p} onChange={e=>{setP(e.target.value);setErr("");}} onKeyDown={e=>e.key==="Enter"&&go()} placeholder="••••••••" style={inp}/>
        </div>
        {err && <p style={{color:"#b91c1c",fontSize:13,marginBottom:10,textAlign:"center",fontWeight:600}}>{err}</p>}
        <button onClick={go} style={{width:"100%",padding:12,background:"#0c1e3d",color:"#fff",border:"none",borderRadius:10,fontSize:15,fontWeight:800,cursor:"pointer",fontFamily:"inherit",letterSpacing:.5}}>Entrar →</button>
        <p style={{marginTop:18,textAlign:"center",fontSize:12,color:"#7a9cc0"}}>Em caso de dúvidas, entre em contato com a Secretaria de Educação.</p>
      </div>
    </div>
  );
}

// ──────────── SIDEBAR ──────────────────────────────────────────────────────
function Sidebar({user,page,setPage,onLogout}) {
  const navs = useMemo(() => {
    const base = [{ id:"dashboard", label:"Dashboard", icon:"📊" }];
    if(user.role==="gestora")        return [...base,{id:"nova",label:"Nova Solicitação",icon:"✍️"},{id:"minhas",label:"Minhas Solicitações",icon:"📋"}];
    if(user.role==="logistica")      return [...base,{id:"logistica",label:"Pedidos Logística",icon:"📦"}];
    if(user.role==="pedidos_gerais") return [...base,{id:"gerais",label:"Pedidos Gerais",icon:"🔧"}];
    if(user.role==="secretario")     return [...base,{id:"todos",label:"Todas Solicitações",icon:"🗂️"},{id:"gerais",label:"Pedidos Gerais",icon:"🔧"},{id:"logistica",label:"Pedidos Logística",icon:"📦"},{id:"metricas",label:"Métricas",icon:"📈"}];
    return base;
  }, [user.role]);

  return (
    <div style={{width:230,background:"#0c1e3d",color:"#fff",display:"flex",flexDirection:"column",minHeight:"100vh",flexShrink:0}}>
      <div style={{padding:"22px 18px 16px",borderBottom:"1px solid #1a3564"}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <div style={{fontSize:22}}>🏫</div>
          <div>
            <p style={{fontSize:11,fontWeight:900,color:"#e8a818",textTransform:"uppercase",letterSpacing:1}}>SISP</p>
            <p style={{fontSize:10,color:"#7a9cc0",fontWeight:600,lineHeight:1.3}}>Dona Inês — Educação</p>
          </div>
        </div>
      </div>
      <div style={{padding:"14px 12px",borderBottom:"1px solid #1a3564",display:"flex",alignItems:"center",gap:10}}>
        <Avatar init={user.init} size={34} bg="#1a3564"/>
        <div>
          <p style={{fontSize:12,fontWeight:800,color:"#fff",lineHeight:1.3}}>{user.name}</p>
          <p style={{fontSize:10,color:"#7a9cc0",fontWeight:600}}>{user.escola||ROLE_LABEL[user.role]}</p>
        </div>
      </div>
      <nav style={{flex:1,padding:"12px 10px"}}>
        {navs.map(n=>(
          <button key={n.id} onClick={()=>setPage(n.id)} style={{width:"100%",display:"flex",alignItems:"center",gap:10,padding:"10px 12px",borderRadius:9,background:page===n.id?"#1a3564":"transparent",color:page===n.id?"#e8a818":"#a0b8d4",border:"none",cursor:"pointer",fontSize:13,fontWeight:page===n.id?800:600,fontFamily:"inherit",marginBottom:2,textAlign:"left"}}>
            <span style={{fontSize:15}}>{n.icon}</span>{n.label}
          </button>
        ))}
      </nav>
      <div style={{padding:12,borderTop:"1px solid #1a3564"}}>
        <button onClick={onLogout} style={{width:"100%",padding:"9px 12px",background:"transparent",color:"#7a9cc0",border:"1px solid #2a4a6e",borderRadius:9,cursor:"pointer",fontSize:12,fontWeight:700,fontFamily:"inherit"}}>↩ Sair</button>
      </div>
    </div>
  );
}

// ──────────── DASHBOARD ────────────────────────────────────────────────────
function Dashboard({user,requests,setPage}) {
  let myReqs = requests;
  if(user.role==="gestora")        myReqs = requests.filter(r=>r.escola===user.escola);
  if(user.role==="logistica")      myReqs = requests.filter(r=>r.tipo==="logistica");
  if(user.role==="pedidos_gerais") myReqs = requests.filter(r=>r.tipo==="geral");

  const stats = { total:myReqs.length, aberto:myReqs.filter(r=>r.status==="aberto").length, andamento:myReqs.filter(r=>r.status==="em_andamento").length, solucionado:myReqs.filter(r=>r.status==="solucionado").length };
  const recentes = [...myReqs].sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).slice(0,5);

  const card = (label,val,color,bg,action) => (
    <div onClick={action} style={{background:bg,border:`1.5px solid ${color}20`,borderRadius:13,padding:"18px 20px",cursor:action?"pointer":"default"}}
      onMouseEnter={e=>action&&(e.currentTarget.style.transform="translateY(-2px)")}
      onMouseLeave={e=>e.currentTarget.style.transform="none"}>
      <p style={{fontSize:12,fontWeight:800,color,textTransform:"uppercase",letterSpacing:.8,marginBottom:6}}>{label}</p>
      <p style={{fontSize:32,fontWeight:900,color}}>{val}</p>
    </div>
  );

  return (
    <div>
      <div style={{marginBottom:24}}>
        <h2 style={{fontSize:22,fontWeight:900,color:"#0c1e3d",marginBottom:4}}>Olá, {user.name.split(" ")[0]}! 👋</h2>
        <p style={{color:"#5e7a9a",fontSize:14,fontWeight:600}}>{user.escola ? `Gestor(a) — ${user.escola}` : ROLE_LABEL[user.role]}</p>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14,marginBottom:28}}>
        {card("Total",stats.total,"#0c1e3d","#eef2f7")}
        {card("Em Aberto",stats.aberto,"#92400e","#fef3c7")}
        {card("Em Andamento",stats.andamento,"#1e40af","#dbeafe")}
        {card("Solucionados",stats.solucionado,"#14532d","#dcfce7")}
      </div>
      {user.role==="gestora" && (
        <div style={{background:"linear-gradient(135deg,#0c1e3d,#1a3564)",borderRadius:14,padding:"22px 24px",marginBottom:28,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div>
            <p style={{color:"#e8a818",fontSize:13,fontWeight:800,textTransform:"uppercase",letterSpacing:1,marginBottom:4}}>Nova Solicitação</p>
            <p style={{color:"#a0b8d4",fontSize:14}}>Envie um pedido para a secretaria</p>
          </div>
          <button onClick={()=>setPage("nova")} style={{background:"#e8a818",color:"#fff",border:"none",borderRadius:10,padding:"11px 22px",fontSize:14,fontWeight:800,cursor:"pointer",fontFamily:"inherit"}}>+ Novo Pedido</button>
        </div>
      )}
      <div style={{background:"#fff",borderRadius:14,border:"1.5px solid #e2eaf5",padding:"20px 22px"}}>
        <h3 style={{fontSize:15,fontWeight:800,color:"#0c1e3d",marginBottom:16}}>Últimas Solicitações</h3>
        {recentes.length===0
          ? <p style={{color:"#5e7a9a",textAlign:"center",padding:"20px 0",fontSize:14}}>Nenhuma solicitação encontrada.</p>
          : recentes.map(r=>(
            <div key={r.id} style={{display:"flex",alignItems:"center",gap:14,padding:"10px 0",borderBottom:"1px solid #f0f4f9"}}>
              <div style={{flex:1,minWidth:0}}>
                <p style={{fontWeight:700,fontSize:13,color:"#0c1e3d",marginBottom:2}}>{r.protocolo}</p>
                <p style={{fontSize:12,color:"#5e7a9a",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{r.categoria} · {r.escola}</p>
              </div>
              <PBadge p={r.prioridade}/>
              <Badge st={r.status}/>
              <p style={{fontSize:11,color:"#7a9cc0",minWidth:100,textAlign:"right"}}>{fdate(r.createdAt)}</p>
            </div>
          ))
        }
      </div>
    </div>
  );
}

// ──────────── NOVA SOLICITAÇÃO ────────────────────────────────────────────
function NovaSolicitacao({user,onSubmit,setPage}) {
  const [form,setForm]=useState({tipo:"geral",categoria:"",prioridade:"Média",escola:user.escola||"",descricao:"",quantidade:"",unidade:""});
  const [ok,setOk]=useState(false); const [loading,setLoading]=useState(false);
  const set = (k,v) => setForm(f=>({...f,[k]:v}));
  const cats = form.tipo==="geral" ? CAT_GERAIS : CAT_LOGISTICA;
  const submit = async () => {
    if(!form.categoria||!form.descricao||!form.escola) return alert("Preencha todos os campos obrigatórios.");
    setLoading(true);
    await onSubmit({...form, protocolo:genProtocolo(), solicitante:user.name, tipo:tipoFromCat(form.categoria)});
    setLoading(false); setOk(true);
  };
  if(ok) return (
    <div style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",minHeight:"60vh",textAlign:"center",gap:16}}>
      <div style={{fontSize:56}}>✅</div>
      <h2 style={{fontSize:22,fontWeight:900,color:"#0c1e3d"}}>Solicitação Enviada!</h2>
      <p style={{color:"#5e7a9a",fontSize:15}}>Seu pedido foi registrado e está em análise pela secretaria.</p>
      <div style={{display:"flex",gap:12}}>
        <Btn onClick={()=>{setOk(false);setForm({tipo:"geral",categoria:"",prioridade:"Média",escola:user.escola||"",descricao:"",quantidade:"",unidade:""});}}>+ Novo Pedido</Btn>
        <Btn variant="secondary" onClick={()=>setPage("minhas")}>Ver Minhas Solicitações</Btn>
      </div>
    </div>
  );

  const inp2 = {width:"100%",padding:"9px 12px",border:"1.5px solid #c8d6e8",borderRadius:9,fontSize:13,outline:"none",fontFamily:"inherit",color:"#1a2744",background:"#fff"};
  const label = (txt,req) => <label style={{fontSize:11,fontWeight:800,color:"#5e7a9a",display:"block",marginBottom:5,textTransform:"uppercase",letterSpacing:.7}}>{txt}{req&&<span style={{color:"#b91c1c"}}> *</span>}</label>;

  return (
    <div>
      <div style={{marginBottom:22}}>
        <h2 style={{fontSize:22,fontWeight:900,color:"#0c1e3d",marginBottom:4}}>Nova Solicitação</h2>
        <p style={{color:"#5e7a9a",fontSize:14}}>Preencha o formulário para enviar um pedido à secretaria.</p>
      </div>
      <div style={{background:"#fff",borderRadius:14,border:"1.5px solid #e2eaf5",padding:"28px 28px"}}>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:18,marginBottom:18}}>
          <div>
            {label("Tipo de Pedido",true)}
            <select value={form.tipo} onChange={e=>{set("tipo",e.target.value);set("categoria","");}} style={inp2}>
              <option value="geral">Pedidos Gerais</option>
              <option value="logistica">Pedidos de Logística</option>
            </select>
          </div>
          <div>
            {label("Categoria",true)}
            <select value={form.categoria} onChange={e=>set("categoria",e.target.value)} style={inp2}>
              <option value="">Selecione...</option>
              {cats.map(c=><option key={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:18,marginBottom:18}}>
          <div>
            {label("Prioridade",true)}
            <select value={form.prioridade} onChange={e=>set("prioridade",e.target.value)} style={inp2}>
              {PRIORIDADES.map(p=><option key={p}>{p}</option>)}
            </select>
          </div>
          <div>
            {label("Escola",true)}
            {user.escola
              ? <input value={form.escola} readOnly style={{...inp2,background:"#f5f7fa",color:"#5e7a9a"}}/>
              : <select value={form.escola} onChange={e=>set("escola",e.target.value)} style={inp2}>
                  <option value="">Selecione...</option>
                  {ESCOLAS.map(e=><option key={e}>{e}</option>)}
                </select>
            }
          </div>
        </div>
        {form.tipo==="logistica" && (
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:18,marginBottom:18}}>
            <div>
              {label("Quantidade")}
              <input value={form.quantidade} onChange={e=>set("quantidade",e.target.value)} placeholder="Ex: 10, 5 caixas..." style={inp2}/>
            </div>
            <div>
              {label("Unidade")}
              <input value={form.unidade} onChange={e=>set("unidade",e.target.value)} placeholder="Ex: litros, kg, unidades..." style={inp2}/>
            </div>
          </div>
        )}
        <div style={{marginBottom:22}}>
          {label("Descrição detalhada",true)}
          <textarea value={form.descricao} onChange={e=>set("descricao",e.target.value)} rows={4} placeholder="Descreva detalhadamente o pedido, localização, urgência..." style={{...inp2,resize:"vertical"}}/>
        </div>
        <div style={{display:"flex",gap:12}}>
          <Btn onClick={submit} disabled={loading}>{loading?"Enviando...":"Enviar Solicitação"}</Btn>
          <Btn variant="secondary" onClick={()=>setPage("dashboard")}>Cancelar</Btn>
        </div>
      </div>
    </div>
  );
}

// ──────────── LISTA PEDIDOS ────────────────────────────────────────────────
function ListaPedidos({title,requests,onSelect}) {
  const [search,setSearch]=useState(""); const [stFil,setStFil]=useState("todos"); const [prFil,setPrFil]=useState("todos"); const [catFil,setCatFil]=useState("todos");

  const filtered = useMemo(()=>{
    let list = [...requests];
    if(stFil!=="todos") list=list.filter(r=>r.status===stFil);
    if(prFil!=="todos") list=list.filter(r=>r.prioridade===prFil);
    if(catFil!=="todos") list=list.filter(r=>r.categoria===catFil);
    if(search) list=list.filter(r=>[r.protocolo,r.categoria,r.escola,r.descricao,r.solicitante].join(" ").toLowerCase().includes(search.toLowerCase()));
    return list.sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));
  },[requests,stFil,prFil,catFil,search]);

  const sel2 = {padding:"7px 10px",border:"1.5px solid #c8d6e8",borderRadius:8,fontSize:12,outline:"none",fontFamily:"inherit",color:"#1a2744",background:"#fff"};
  const totalCats = [...new Set(requests.map(r=>r.categoria))];

  return (
    <div>
      <div style={{marginBottom:20,display:"flex",justifyContent:"space-between",alignItems:"flex-start",flexWrap:"wrap",gap:12}}>
        <div>
          <h2 style={{fontSize:22,fontWeight:900,color:"#0c1e3d",marginBottom:4}}>{title}</h2>
          <p style={{color:"#5e7a9a",fontSize:13}}>{filtered.length} solicitação(ões) encontrada(s)</p>
        </div>
      </div>
      <div style={{background:"#fff",borderRadius:12,border:"1.5px solid #e2eaf5",padding:"16px 18px",marginBottom:18,display:"flex",flexWrap:"wrap",gap:10,alignItems:"center"}}>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 Buscar protocolo, escola, categoria..." style={{flex:1,minWidth:180,padding:"7px 12px",border:"1.5px solid #c8d6e8",borderRadius:8,fontSize:13,outline:"none",fontFamily:"inherit"}}/>
        <select value={stFil} onChange={e=>setStFil(e.target.value)} style={sel2}>
          <option value="todos">Todos os status</option>
          <option value="aberto">Aberto</option>
          <option value="em_andamento">Em Andamento</option>
          <option value="solucionado">Solucionado</option>
        </select>
        <select value={prFil} onChange={e=>setPrFil(e.target.value)} style={sel2}>
          <option value="todos">Todas prioridades</option>
          {PRIORIDADES.map(p=><option key={p}>{p}</option>)}
        </select>
        <select value={catFil} onChange={e=>setCatFil(e.target.value)} style={sel2}>
          <option value="todos">Todas categorias</option>
          {totalCats.map(c=><option key={c}>{c}</option>)}
        </select>
      </div>
      <div style={{background:"#fff",borderRadius:14,border:"1.5px solid #e2eaf5",overflow:"hidden"}}>
        <div style={{display:"grid",gridTemplateColumns:"130px 1fr 140px 90px 90px 110px 20px",padding:"10px 16px",background:"#f5f8fc",borderBottom:"1.5px solid #e2eaf5",gap:10}}>
          {["Protocolo","Escola / Categoria","Descrição","Prioridade","Status","Data",""].map((h,i)=>(
            <span key={i} style={{fontSize:10,fontWeight:800,color:"#5e7a9a",textTransform:"uppercase",letterSpacing:.7}}>{h}</span>
          ))}
        </div>
        {filtered.length===0
          ? <div style={{padding:"40px 0",textAlign:"center",color:"#5e7a9a"}}><div style={{fontSize:36,marginBottom:8}}>🔍</div><p style={{fontWeight:600}}>Nenhum pedido encontrado</p></div>
          : filtered.map(r=>(
            <div key={r.id} style={{display:"grid",gridTemplateColumns:"130px 1fr 140px 90px 90px 110px 20px",padding:"12px 16px",borderBottom:"1px solid #f0f4f9",gap:10,alignItems:"center",cursor:"pointer"}}
              onMouseEnter={e=>e.currentTarget.style.background="#f9fbfd"}
              onMouseLeave={e=>e.currentTarget.style.background=""}
              onClick={()=>onSelect(r)}>
              <div><p style={{fontSize:11,fontWeight:800,color:"#0c1e3d"}}>{r.protocolo}</p><p style={{fontSize:10,color:"#7a9cc0"}}>{r.tipo==="logistica"?"📦 Logística":"🔧 Geral"}</p></div>
              <div style={{overflow:"hidden"}}><p style={{fontSize:12,fontWeight:700,color:"#1a2744",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{r.escola}</p><p style={{fontSize:11,color:"#5e7a9a"}}>{r.categoria}</p></div>
              <p style={{fontSize:11,color:"#5e7a9a",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{r.descricao}</p>
              <PBadge p={r.prioridade}/>
              <Badge st={r.status}/>
              <p style={{fontSize:10,color:"#7a9cc0"}}>{fdate(r.createdAt)}</p>
              <span style={{color:"#7a9cc0",fontSize:16}}>›</span>
            </div>
          ))
        }
      </div>
    </div>
  );
}

// ──────────── MODAL ────────────────────────────────────────────────────────
function RequestModal({req,onClose,onUpdate,userRole}) {
  const [status,setStatus]=useState(req.status); const [obs,setObs]=useState(""); const [saving,setSaving]=useState(false);
  const canEdit = ["secretario","pedidos_gerais","logistica"].includes(userRole);
  const save = async () => {
    setSaving(true);
    const novas = obs.trim() ? [...(req.observacoes||[]),{texto:obs.trim(),autor:ROLE_LABEL[userRole]||userRole,data:new Date().toISOString()}] : (req.observacoes||[]);
    await onUpdate(req.id,{status,observacoes:novas});
    setSaving(false); onClose();
  };
  const row=(label,val)=>val?<div style={{marginBottom:10}}><p style={{fontSize:11,fontWeight:800,color:"#5e7a9a",textTransform:"uppercase",letterSpacing:.7,marginBottom:3}}>{label}</p><p style={{fontSize:13,color:"#1a2744",fontWeight:600}}>{val}</p></div>:null;
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(12,30,61,.5)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000,padding:20}} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{background:"#fff",borderRadius:18,width:"100%",maxWidth:580,maxHeight:"90vh",overflowY:"auto",boxShadow:"0 25px 60px rgba(0,0,0,.3)"}}>
        <div style={{padding:"22px 26px",borderBottom:"1.5px solid #e2eaf5",display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
          <div>
            <p style={{fontSize:12,fontWeight:800,color:"#5e7a9a",textTransform:"uppercase",letterSpacing:1,marginBottom:4}}>Detalhes do Protocolo</p>
            <h3 style={{fontSize:18,fontWeight:900,color:"#0c1e3d"}}>{req.protocolo}</h3>
          </div>
          <button onClick={onClose} style={{background:"#f0f4f8",border:"none",borderRadius:8,padding:"6px 10px",cursor:"pointer",fontSize:14,color:"#5e7a9a",fontFamily:"inherit"}}>✕ Fechar</button>
        </div>
        <div style={{padding:"22px 26px"}}>
          <div style={{display:"flex",gap:10,marginBottom:18,flexWrap:"wrap"}}><Badge st={req.status}/><PBadge p={req.prioridade}/><span style={{fontSize:12,color:"#5e7a9a",padding:"2px 8px",background:"#f0f4f8",borderRadius:8}}>{req.tipo==="logistica"?"📦 Logística":"🔧 Pedido Geral"}</span></div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:0}}>
            {row("Escola",req.escola)}{row("Categoria",req.categoria)}
            {row("Solicitante",req.solicitante)}{row("Data de Abertura",fdate(req.createdAt))}
            {req.quantidade&&row("Quantidade",req.quantidade+(req.unidade?" "+req.unidade:""))}
            {req.updatedAt&&row("Última Atualização",fdate(req.updatedAt))}
          </div>
          <div style={{marginBottom:16}}>
            <p style={{fontSize:11,fontWeight:800,color:"#5e7a9a",textTransform:"uppercase",letterSpacing:.7,marginBottom:5}}>Descrição</p>
            <p style={{fontSize:13,color:"#1a2744",lineHeight:1.6,background:"#f8fafc",padding:"12px 14px",borderRadius:9,border:"1px solid #e2eaf5"}}>{req.descricao}</p>
          </div>
          {req.observacoes?.length>0&&(
            <div style={{marginBottom:16}}>
              <p style={{fontSize:11,fontWeight:800,color:"#5e7a9a",textTransform:"uppercase",letterSpacing:.7,marginBottom:8}}>Histórico de Observações</p>
              {req.observacoes.map((o,i)=>(
                <div key={i} style={{background:"#f0f7ff",borderRadius:9,padding:"10px 14px",marginBottom:6,borderLeft:"3px solid #3b82f6"}}>
                  <p style={{fontSize:12,color:"#1e40af",fontWeight:700,marginBottom:3}}>{o.autor} · {fdate(o.data)}</p>
                  <p style={{fontSize:13,color:"#1a2744"}}>{o.texto}</p>
                </div>
              ))}
            </div>
          )}
          {canEdit&&(
            <>
              <div style={{marginBottom:14}}>
                <p style={{fontSize:11,fontWeight:800,color:"#5e7a9a",textTransform:"uppercase",letterSpacing:.7,marginBottom:6}}>Atualizar Status</p>
                <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                  {Object.entries(STATUS_MAP).map(([k,v])=>(
                    <button key={k} onClick={()=>setStatus(k)} style={{padding:"7px 14px",borderRadius:9,border:`1.5px solid ${status===k?v.dot:v.bd}`,background:status===k?v.bg:"#fff",color:v.color,fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>{v.label}</button>
                  ))}
                </div>
              </div>
              <div style={{marginBottom:18}}>
                <p style={{fontSize:11,fontWeight:800,color:"#5e7a9a",textTransform:"uppercase",letterSpacing:.7,marginBottom:6}}>Adicionar Observação</p>
                <textarea value={obs} onChange={e=>setObs(e.target.value)} rows={3} placeholder="Digite uma observação sobre este pedido..." style={{width:"100%",padding:"10px 12px",border:"1.5px solid #c8d6e8",borderRadius:9,fontSize:13,outline:"none",resize:"vertical",fontFamily:"inherit",color:"#1a2744"}}/>
              </div>
              <div style={{display:"flex",gap:10}}>
                <Btn onClick={save} disabled={saving}>{saving?"Salvando...":"Salvar Alterações"}</Btn>
                <Btn variant="secondary" onClick={onClose}>Cancelar</Btn>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ──────────── MÉTRICAS ─────────────────────────────────────────────────────
function Metricas({requests}) {
  const total=requests.length, aberto=requests.filter(r=>r.status==="aberto").length, andamento=requests.filter(r=>r.status==="em_andamento").length, solucionado=requests.filter(r=>r.status==="solucionado").length;
  const taxaResol = total>0 ? Math.round((solucionado/total)*100) : 0;
  const byCat = ALL_CATS.map(cat=>({ name:cat.length>18?cat.slice(0,17)+"…":cat, total:requests.filter(r=>r.categoria===cat).length, solucionado:requests.filter(r=>r.categoria===cat&&r.status==="solucionado").length })).filter(x=>x.total>0);
  const byEscola = ESCOLAS.map(e=>({ name:e.replace("E.M.","").replace("E.E.","").trim().split(" ").slice(0,2).join(" "), total:requests.filter(r=>r.escola===e).length })).filter(x=>x.total>0);
  const pieData = [{name:"Aberto",value:aberto},{name:"Em Andamento",value:andamento},{name:"Solucionado",value:solucionado}].filter(x=>x.value>0);
  const PIE_COLORS = ["#d97706","#3b82f6","#16a34a"];
  const mCard = (label,val,sub,color) => (
    <div style={{background:"#fff",borderRadius:12,border:"1.5px solid #e2eaf5",padding:"18px 20px"}}>
      <p style={{fontSize:11,fontWeight:800,color:"#5e7a9a",textTransform:"uppercase",letterSpacing:.7,marginBottom:6}}>{label}</p>
      <p style={{fontSize:32,fontWeight:900,color}}>{val}</p>
      {sub&&<p style={{fontSize:12,color:"#7a9cc0",marginTop:4,fontWeight:600}}>{sub}</p>}
    </div>
  );
  return (
    <div>
      <div style={{marginBottom:22}}>
        <h2 style={{fontSize:22,fontWeight:900,color:"#0c1e3d",marginBottom:4}}>📈 Painel de Métricas</h2>
        <p style={{color:"#5e7a9a",fontSize:14}}>Análise geral de todas as solicitações do sistema.</p>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:14,marginBottom:26}}>
        {mCard("Total",total,"","#0c1e3d")}
        {mCard("Em Aberto",aberto,`${total>0?Math.round(aberto/total*100):0}% do total`,"#92400e")}
        {mCard("Em Andamento",andamento,"","#1e40af")}
        {mCard("Solucionados",solucionado,"","#14532d")}
        {mCard("Taxa de Resolução",taxaResol+"%","","#7c3aed")}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 260px",gap:18,marginBottom:20}}>
        <div style={{background:"#fff",borderRadius:14,border:"1.5px solid #e2eaf5",padding:"20px 22px"}}>
          <h3 style={{fontSize:14,fontWeight:800,color:"#0c1e3d",marginBottom:18}}>Pedidos por Categoria</h3>
          {byCat.length===0?<p style={{color:"#5e7a9a",textAlign:"center",padding:20}}>Sem dados</p>
          :<ResponsiveContainer width="100%" height={220}><BarChart data={byCat} margin={{top:0,right:0,left:-20,bottom:0}}><CartesianGrid strokeDasharray="3 3" stroke="#f0f4f9"/><XAxis dataKey="name" tick={{fontSize:10,fill:"#5e7a9a"}}/><YAxis tick={{fontSize:11,fill:"#5e7a9a"}}/><Tooltip/><Bar dataKey="total" fill="#0c1e3d" radius={[4,4,0,0]}/><Bar dataKey="solucionado" fill="#e8a818" radius={[4,4,0,0]}/></BarChart></ResponsiveContainer>}
        </div>
        <div style={{background:"#fff",borderRadius:14,border:"1.5px solid #e2eaf5",padding:"20px 22px"}}>
          <h3 style={{fontSize:14,fontWeight:800,color:"#0c1e3d",marginBottom:18}}>Status Geral</h3>
          {pieData.length===0?<p style={{color:"#5e7a9a",textAlign:"center",padding:20}}>Sem dados</p>
          :<><ResponsiveContainer width="100%" height={160}><PieChart><Pie data={pieData} cx="50%" cy="50%" outerRadius={70} dataKey="value" label={({percent})=>percent>0?`${Math.round(percent*100)}%`:""} labelLine={false}>{pieData.map((_,i)=><Cell key={i} fill={PIE_COLORS[i]}/>)}</Pie></PieChart></ResponsiveContainer>
          <div style={{display:"flex",flexDirection:"column",gap:6,marginTop:8}}>{pieData.map((d,i)=>(<div key={i} style={{display:"flex",alignItems:"center",gap:8}}><div style={{width:10,height:10,borderRadius:"50%",background:PIE_COLORS[i],flexShrink:0}}/><span style={{fontSize:12,color:"#1a2744",fontWeight:600}}>{d.name}</span><span style={{fontSize:12,color:"#7a9cc0",marginLeft:"auto"}}>{d.value}</span></div>))}</div></>}
        </div>
      </div>
      {byEscola.length>0&&(
        <div style={{background:"#fff",borderRadius:14,border:"1.5px solid #e2eaf5",padding:"20px 22px",marginBottom:20}}>
          <h3 style={{fontSize:14,fontWeight:800,color:"#0c1e3d",marginBottom:18}}>Pedidos por Escola</h3>
          <ResponsiveContainer width="100%" height={180}><BarChart data={byEscola} margin={{top:0,right:0,left:-20,bottom:0}}><CartesianGrid strokeDasharray="3 3" stroke="#f0f4f9"/><XAxis dataKey="name" tick={{fontSize:10,fill:"#5e7a9a"}}/><YAxis tick={{fontSize:11,fill:"#5e7a9a"}} allowDecimals={false}/><Tooltip/><Bar dataKey="total" fill="#1a3564" radius={[4,4,0,0]}/></BarChart></ResponsiveContainer>
        </div>
      )}
      <div style={{background:"#fff",borderRadius:14,border:"1.5px solid #e2eaf5",padding:"20px 22px"}}>
        <h3 style={{fontSize:14,fontWeight:800,color:"#0c1e3d",marginBottom:14}}>Pedidos Urgentes / Alta Prioridade em Aberto</h3>
        {requests.filter(r=>r.status!=="solucionado"&&(r.prioridade==="Urgente"||r.prioridade==="Alta")).length===0
          ? <p style={{color:"#16803d",fontWeight:600,fontSize:13}}>✅ Nenhum pedido urgente em aberto!</p>
          : requests.filter(r=>r.status!=="solucionado"&&(r.prioridade==="Urgente"||r.prioridade==="Alta")).map(r=>(
            <div key={r.id} style={{display:"flex",gap:12,alignItems:"center",padding:"8px 0",borderBottom:"1px solid #f0f4f9"}}>
              <PBadge p={r.prioridade}/><Badge st={r.status}/>
              <span style={{fontSize:12,fontWeight:700,color:"#0c1e3d"}}>{r.protocolo}</span>
              <span style={{fontSize:12,color:"#5e7a9a"}}>{r.categoria}</span>
              <span style={{fontSize:12,color:"#7a9cc0",marginLeft:"auto"}}>{r.escola}</span>
            </div>
          ))
        }
      </div>
    </div>
  );
}

// ──────────── APP ROOT ─────────────────────────────────────────────────────
export default function App() {
  const [user,setUser]=useState(null);
  const [page,setPage]=useState("dashboard");
  const [requests,setRequests]=useState([]);
  const [modal,setModal]=useState(null);
  const [loading,setLoading]=useState(true);

  // Escuta em tempo real o Firestore
useEffect(()=>{
  const timeout = setTimeout(()=>setLoading(false), 5000);
  const unsub = onSnapshot(collection(db,"pedidos"),(snap)=>{
    clearTimeout(timeout);
    setRequests(snap.docs.map(d=>({id:d.id,...d.data()})));
    setLoading(false);
  },(err)=>{
    clearTimeout(timeout);
    console.error(err);
    setLoading(false);
  });
  return ()=>{ unsub(); clearTimeout(timeout); };
},[]);

  const addReq = async (req) => {
    await addDoc(collection(db,"pedidos"),{
      ...req, createdAt:new Date().toISOString(), status:"aberto", observacoes:[]
    });
  };

  const updateReq = async (id,patch) => {
    await updateDoc(doc(db,"pedidos",id),{...patch,updatedAt:new Date().toISOString()});
    setModal(prev=>prev&&prev.id===id?{...prev,...patch}:prev);
  };

  if(loading) return (
    <div style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",minHeight:"100vh",fontFamily:"'Nunito',sans-serif",gap:16,background:"#eef2f7"}}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Nunito:wght@700;900&display=swap')`}</style>
      <div style={{fontSize:40}}>🏫</div>
      <p style={{fontSize:16,fontWeight:700,color:"#5e7a9a"}}>Carregando SISP...</p>
    </div>
  );
  if(!user) return <LoginPage onLogin={u=>{setUser(u);setPage("dashboard");}}/>;

  const filterReqs = (pg) => {
    if(pg==="minhas")    return requests.filter(r=>r.escola===user.escola);
    if(pg==="gerais")    return requests.filter(r=>r.tipo==="geral");
    if(pg==="logistica") return requests.filter(r=>r.tipo==="logistica");
    return requests;
  };

  return (
    <div style={{display:"flex",minHeight:"100vh",fontFamily:"'Nunito',sans-serif",background:"#eef2f7"}}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&display=swap'); *{box-sizing:border-box;margin:0;padding:0;} ::-webkit-scrollbar{width:6px} ::-webkit-scrollbar-track{background:#f0f4f9} ::-webkit-scrollbar-thumb{background:#c8d6e8;border-radius:3px}`}</style>
      <Sidebar user={user} page={page} setPage={setPage} onLogout={()=>{setUser(null);setPage("dashboard");}}/>
      <div style={{flex:1,overflow:"auto",padding:"28px 32px",minWidth:0}}>
        {page==="dashboard" && <Dashboard user={user} requests={filterReqs("dashboard")} setPage={setPage}/>}
        {page==="nova"      && <NovaSolicitacao user={user} onSubmit={addReq} setPage={setPage}/>}
        {page==="minhas"    && <ListaPedidos title="Minhas Solicitações"    requests={filterReqs("minhas")}    onSelect={setModal}/>}
        {page==="gerais"    && <ListaPedidos title="Pedidos Gerais"         requests={filterReqs("gerais")}    onSelect={setModal}/>}
        {page==="logistica" && <ListaPedidos title="Pedidos de Logística"   requests={filterReqs("logistica")} onSelect={setModal}/>}
        {page==="todos"     && <ListaPedidos title="Todas as Solicitações"  requests={requests}                onSelect={setModal}/>}
        {page==="metricas"  && <Metricas requests={requests}/>}
      </div>
      {modal && <RequestModal req={modal} onClose={()=>setModal(null)} onUpdate={updateReq} userRole={user.role}/>}
    </div>
  );
}
