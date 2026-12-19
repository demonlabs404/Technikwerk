import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import { Search, Zap, Cog, Upload, LogIn, LogOut, ShieldCheck, Download, X, Check, Trash2, Menu, ArrowUpRight, BookOpen, Clock3 } from 'lucide-react';
import './style.css';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = url && key ? createClient(url, key) : null;

function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [items, setItems] = useState([]);
  const [tab, setTab] = useState('library');
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [authMode, setAuthMode] = useState('login');

  async function loadProfile(user) {
    if (!user || !supabase) return setProfile(null);
    const { data } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
    setProfile(data || null);
  }
  async function loadItems() {
    if (!supabase) return;
    const { data, error } = await supabase.from('diagrams').select('*').eq('status','approved').order('created_at',{ascending:false});
    if (!error) setItems(data || []);
  }
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({data}) => { setSession(data.session); loadProfile(data.session?.user); });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, s) => { setSession(s); loadProfile(s?.user); });
    loadItems();
    return () => listener.subscription.unsubscribe();
  }, []);
  useEffect(() => { if (tab === 'admin' && profile?.is_admin) loadPending(); }, [tab, profile]);
  const [pending, setPending] = useState([]);
  async function loadPending() {
    const {data} = await supabase.from('diagrams').select('*').eq('status','pending').order('created_at',{ascending:false});
    setPending(data || []);
  }
  const filtered = useMemo(() => items.filter(x => (category==='All'||x.category===category) && (x.title+' '+(x.description||'')).toLowerCase().includes(search.toLowerCase())), [items,category,search]);
  async function authSubmit(e) {
    e.preventDefault(); setBusy(true); const fd = new FormData(e.currentTarget);
    const email=fd.get('email'), password=fd.get('password');
    const result = authMode==='signup' ? await supabase.auth.signUp({email,password}) : await supabase.auth.signInWithPassword({email,password});
    setBusy(false); setNotice(result.error?.message || (authMode==='signup'?'Check your email to confirm your account.':'Signed in successfully.'));
    if (!result.error) setModal('');
  }
  async function submitDiagram(e) {
    e.preventDefault(); if (!session) return setNotice('Please sign in first.');
    setBusy(true); const fd = new FormData(e.currentTarget), file = fd.get('file');
    const safeName = `${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`;
    const {error: uploadError} = await supabase.storage.from('diagrams').upload(safeName,file,{upsert:false});
    if (uploadError) { setBusy(false); setNotice(uploadError.message); return; }
    const {data: publicData} = supabase.storage.from('diagrams').getPublicUrl(safeName);
    const {error} = await supabase.from('diagrams').insert({title:fd.get('title'),description:fd.get('description'),category:fd.get('category'),file_url:publicData.publicUrl,file_path:safeName,submitted_by:session.user.id,status:'pending'});
    setBusy(false); if (error) setNotice(error.message); else {setNotice('Submitted! Your diagram is waiting for admin approval.');setModal('');}
  }
  async function approve(id) {
    const {error} = await supabase.from('diagrams').update({status:'approved'}).eq('id',id);
    if (!error) {loadPending();loadItems();}
  }
  async function reject(id) {
    const row = pending.find(x=>x.id===id);
    const {error} = await supabase.from('diagrams').delete().eq('id',id);
    if (!error) { if(row?.file_path) await supabase.storage.from('diagrams').remove([row.file_path]); loadPending(); }
  }
  async function signOut(){ await supabase.auth.signOut(); setTab('library'); }
  const configured = !!supabase;
  return <div className="app">
    <header className="topbar"><a className="brand" href="#"><span className="brandmark"><Cog size={23}/></span><span>TECHNIK<span className="brand-accent">WERK</span><small>ENGINEERING DIAGRAM LIBRARY</small></span></a>
      <nav><button className={tab==='library'?'nav-active':''} onClick={()=>setTab('library')}>Library</button>{profile?.is_admin&&<button className={tab==='admin'?'nav-active':''} onClick={()=>setTab('admin')}>Admin review {pending.length>0&&<b className="count">{pending.length}</b>}</button>}</nav>
      <div className="header-actions">{session?<><button className="user-pill" onClick={()=>setModal('upload')}><Upload size={16}/> Submit diagram</button><button className="icon-btn" title="Sign out" onClick={signOut}><LogOut size={18}/></button></>:<button className="user-pill" onClick={()=>setModal('auth')}><LogIn size={16}/> Sign in</button>}</div>
    </header>
    <main>
      {!configured&&<div className="setup-alert"><ShieldCheck size={19}/><div><b>Setup required before going live</b><span>Connect a Supabase project using the setup guide. The interface is ready; authentication, uploads and approvals activate after configuration.</span></div></div>}
      {notice&&<div className="notice" onClick={()=>setNotice('')}>{notice}<X size={15}/></div>}
      {tab==='library'?<>
        <section className="hero"><div className="eyebrow"><span/> OPEN ENGINEERING KNOWLEDGE</div><h1>Engineering, <em>clearly</em> drawn.</h1><p>A curated library of electrical schematics and mechanical drawings — shared by the community, reviewed by engineers.</p><div className="hero-actions"><button className="primary" onClick={()=>document.getElementById('library')?.scrollIntoView({behavior:'smooth'})}>Explore library <ArrowUpRight size={17}/></button><button className="secondary" onClick={()=>session?setModal('upload'):setModal('auth')}><Upload size={17}/> Submit a diagram</button></div><div className="hero-stats"><div><b>02</b><span>CORE DISCIPLINES</span></div><div><b>Community</b><span>CONTRIBUTED KNOWLEDGE</span></div><div><b>Reviewed</b><span>ADMIN APPROVAL</span></div></div></section>
        <section className="library" id="library"><div className="section-head"><div><div className="eyebrow dark">THE COLLECTION</div><h2>Browse diagrams</h2></div><div className="search"><Search size={18}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search diagrams..."/></div></div>
          <div className="filters"><button className={category==='All'?'selected':''} onClick={()=>setCategory('All')}>All diagrams</button><button className={category==='Electrical'?'selected':''} onClick={()=>setCategory('Electrical')}><Zap size={15}/> Electrical</button><button className={category==='Mechanical'?'selected':''} onClick={()=>setCategory('Mechanical')}><Cog size={15}/> Mechanical</button></div>
          {filtered.length===0?<div className="empty"><BookOpen size={30}/><h3>No approved diagrams yet</h3><p>Be the first to contribute a useful engineering drawing.</p><button className="primary" onClick={()=>session?setModal('upload'):setModal('auth')}>Submit a diagram</button></div>:<div className="cards">{filtered.map(x=><article className="diagram-card" key={x.id}><div className="diagram-preview">{x.category==='Electrical'?<Zap size={38}/>:<Cog size={42}/>}<span>{x.category.toUpperCase()}</span></div><div className="card-body"><div className="card-meta">{x.category} <span>·</span> APPROVED</div><h3>{x.title}</h3><p>{x.description||'Engineering reference drawing.'}</p><a className="download" href={x.file_url} target="_blank" rel="noreferrer" download><Download size={16}/> View / download <ArrowUpRight size={14}/></a></div></article>)}</div>}
        </section>
      </>:<section className="admin"><div className="eyebrow dark">CONTROL ROOM</div><h2>Submission review</h2><p>Approve a submission to publish it in the public library.</p>{pending.length===0?<div className="empty"><ShieldCheck size={30}/><h3>All caught up</h3><p>No diagrams are waiting for review.</p></div>:<div className="review-list">{pending.map(x=><div className="review" key={x.id}><div className="review-icon">{x.category==='Electrical'?<Zap/>:<Cog/>}</div><div className="review-info"><b>{x.title}</b><span>{x.category} · {x.description}</span><a href={x.file_url} target="_blank" rel="noreferrer">Open submitted file ↗</a></div><div className="review-actions"><button className="approve" onClick={()=>approve(x.id)}><Check size={16}/> Approve</button><button className="reject" onClick={()=>reject(x.id)}><Trash2 size={16}/> Reject</button></div></div>)}</div>}</section>}
    </main>
    <footer><a className="brand footer-brand" href="#"><span className="brandmark"><Cog size={20}/></span><span>TECHNIK<span className="brand-accent">WERK</span><small>ENGINEERING DIAGRAM LIBRARY</small></span></a><span>Built for curious minds and precise engineering.</span><span>© {new Date().getFullYear()} TechnikWerk</span></footer>
    {modal&&<div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&setModal('')}><div className="modal"><button className="close" onClick={()=>setModal('')}><X/></button>
      {modal==='auth'?<><div className="eyebrow dark">YOUR ACCOUNT</div><h2>{authMode==='login'?'Welcome back':'Create an account'}</h2><p>Sign in to submit engineering diagrams.</p><form onSubmit={authSubmit}><label>Email<input name="email" type="email" required placeholder="you@example.com"/></label><label>Password<input name="password" type="password" minLength="6" required placeholder="At least 6 characters"/></label><button className="primary full" disabled={busy}>{busy?'Please wait...':authMode==='login'?'Sign in':'Create account'}</button></form><button className="text-btn" onClick={()=>setAuthMode(authMode==='login'?'signup':'login')}>{authMode==='login'?'New here? Create an account':'Already registered? Sign in'}</button></>:<><div className="eyebrow dark">COMMUNITY CONTRIBUTION</div><h2>Submit a diagram</h2><p>Your upload will be reviewed by an admin before it appears publicly.</p><form onSubmit={submitDiagram}><label>Diagram title<input name="title" required maxLength="100" placeholder="e.g. Three-phase motor starter"/></label><label>Category<select name="category"><option>Electrical</option><option>Mechanical</option></select></label><label>Description<textarea name="description" rows="3" maxLength="500" placeholder="What does this diagram show?"/></label><label>Diagram file<input name="file" type="file" required accept=".png,.jpg,.jpeg,.webp,.pdf" /></label><small className="hint">Accepted: PNG, JPG, WEBP, PDF · Max 50 MB</small><button className="primary full" disabled={busy}>{busy?'Uploading...':'Submit for approval'}</button></form></>}
    </div></div>}
  </div>;
}
createRoot(document.getElementById('root')).render(<App/>);
