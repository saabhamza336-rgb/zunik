import React, { useEffect, useRef, useState } from "react";
import { Heart, Share2, Volume2, VolumeX, Search, Plus, Home, Compass, UserRound, Flag, Play, X } from "lucide-react";

const categories = ["For You","Nature","Travel","Food","Sports","Comedy","Music"];
export default function App() {
  const [videos,setVideos] = useState([]);
  const [active,setActive] = useState(0);
  const [category,setCategory] = useState("For You");
  const [query,setQuery] = useState("");
  const [muted,setMuted] = useState(true);
  const [liked,setLiked] = useState({});
  const [report,setReport] = useState(null);
  const [notice,setNotice] = useState("");
  const refs = useRef([]);
  async function load() {
    try {
      const p = new URLSearchParams({category,q:query});
      const r = await fetch(`/api/feed?${p}`);
      const data = await r.json();
      setVideos(data.items || []); setActive(0);
    } catch { setNotice("Could not connect to the feed API."); }
  }
  useEffect(()=>{ load(); },[category]);
  useEffect(()=>{ const t=setTimeout(load,250); return ()=>clearTimeout(t); },[query]);
  useEffect(()=>{
    const observer = new IntersectionObserver(entries=>{
      entries.forEach(e=>{ if(e.isIntersecting && e.intersectionRatio>.65){ const i=Number(e.target.dataset.index); setActive(i); }});
    },{threshold:[.65]});
    refs.current.forEach(el=>el && observer.observe(el));
    return ()=>observer.disconnect();
  },[videos]);
  useEffect(()=>{ refs.current.forEach((v,i)=>{ if(!v)return; if(i===active) v.play().catch(()=>{}); else v.pause(); }); },[active,videos]);
  function toggleLike(id){setLiked(s=>({...s,[id]:!s[id]}));}
  async function share(v){try{await navigator.share({title:"ZUNIK",text:v.title,url:v.credit});}catch{try{await navigator.clipboard.writeText(v.credit);setNotice("Creator/source link copied.");}catch{setNotice("Share is not available in this browser.");}}}
  async function sendReport(reason){
    try{await fetch("/api/report",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({videoId:report.id,reason})});setNotice("Report received.");}
    catch{setNotice("Could not send report.");}
    setReport(null);
  }
  return <div className="shell">
    <aside className="rail"><div className="brand"><span>Z</span>UNIK</div><button className="nav active"><Home/> <b>Home</b></button><button className="nav"><Compass/> <b>Explore</b></button><button className="nav"><UserRound/> <b>Profile</b></button><div className="rail-foot">Made for discovery</div></aside>
    <main className="main">
      <header><div className="mobile-brand">ZUNIK</div><div className="search"><Search size={18}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search videos and creators"/></div><button className="upload" onClick={()=>setNotice("Video upload is coming in a later phase.")}><Plus size={17}/> Create</button></header>
      <div className="category-row">{categories.map(c=><button key={c} className={category===c?"chosen":""} onClick={()=>setCategory(c)}>{c}</button>)}</div>
      <section className="feed">
        {videos.length ? videos.map((v,i)=><article className="video-card" key={v.id} data-index={i} ref={el=>refs.current[i]=el}>
          <video src={v.url} poster={v.poster} muted={muted} loop playsInline preload={i<2?"metadata":"none"} onClick={e=>e.currentTarget.paused?e.currentTarget.play():e.currentTarget.pause()}/>
          <div className="shade"></div><div className="video-info"><div className="creator">@{v.creator}</div><div>{v.title}</div><a href={v.credit} target="_blank" rel="noreferrer">Source: {v.source} · Creator credit ↗</a></div>
          <div className="actions"><button onClick={()=>toggleLike(v.id)} className={liked[v.id]?"liked":""}><Heart fill={liked[v.id]?"currentColor":"none"}/><small>{liked[v.id]?"Liked":"Like"}</small></button><button onClick={()=>share(v)}><Share2/><small>Share</small></button><button onClick={()=>setMuted(m=>!m)}>{muted?<VolumeX/>:<Volume2/>}<small>{muted?"Muted":"Sound"}</small></button><button onClick={()=>setReport(v)}><Flag/><small>Report</small></button></div>
          <button className="play-hint" onClick={e=>{const el=refs.current[i]; if(el?.paused)el.play();else el?.pause();}}><Play size={18}/></button>
        </article>) : <div className="empty">No videos found. Try another category or search.</div>}
      </section>
    </main>
    {notice && <div className="toast" onClick={()=>setNotice("")}>{notice} <X size={14}/></div>}
    {report && <div className="modal-backdrop"><div className="modal"><button className="close" onClick={()=>setReport(null)}><X/></button><h2>Report video</h2><p>Tell us why this video should be reviewed.</p>{["Inappropriate content","Spam or misleading","Copyright concern","Other"].map(r=><button className="reason" key={r} onClick={()=>sendReport(r)}>{r}</button>)}</div></div>}
  </div>;
}