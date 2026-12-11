import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Heart, Share2, Volume2, VolumeX, Search, Plus, Home, Compass,
  UserRound, Flag, Play, Pause, X, Bookmark, MessageCircle
} from "lucide-react";

const categories = ["For You", "Nature", "Travel", "Food", "Sports", "Comedy", "Music"];

function readSaved(key) {
  try { return JSON.parse(localStorage.getItem(key) || "{}"); } catch { return {}; }
}

export default function App() {
  const [videos, setVideos] = useState([]);
  const [active, setActive] = useState(0);
  const [category, setCategory] = useState("For You");
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [muted, setMuted] = useState(true);
  const [liked, setLiked] = useState(() => readSaved("zunik-liked"));
  const [saved, setSaved] = useState(() => readSaved("zunik-saved"));
  const [paused, setPaused] = useState({});
  const [report, setReport] = useState(null);
  const [commentsFor, setCommentsFor] = useState(null);
  const [commentDraft, setCommentDraft] = useState("");
  const [comments, setComments] = useState(() => readSaved("zunik-comments"));
  const [watchHistory, setWatchHistory] = useState(() => readSaved("zunik-history"));
  const [followedCreators, setFollowedCreators] = useState(() => readSaved("zunik-following"));
  const [creatorOpen, setCreatorOpen] = useState(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadCategory, setUploadCategory] = useState("Comedy");
  const [profileOpen, setProfileOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState("signup");
  const [authUsername, setAuthUsername] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [account, setAccount] = useState(null);
  const [savedOnly, setSavedOnly] = useState(false);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const videoRefs = useRef([]);
  const feedRef = useRef(null);
  const visibleVideos = savedOnly ? videos.filter(video => saved[video.id]) : videos;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ category, q: query });
      const response = await fetch(`/api/feed?${params}`);
      if (!response.ok) throw new Error("Feed request failed");
      const data = await response.json();
      setVideos(data.items || []);
      setActive(0);
      if (feedRef.current) feedRef.current.scrollTo({ top: 0, behavior: "instant" });
    } catch {
      const fallback = [
        { id:"demo-1", title:"Golden hour in the mountains", creator:"Nature Frames", source:"Pexels demo", category:"Nature", url:"https://videos.pexels.com/video-files/3129671/3129671-hd_1080_1920_25fps.mp4", poster:"https://images.pexels.com/photos/1761279/pexels-photo-1761279.jpeg?auto=compress&cs=tinysrgb&w=800", credit:"https://www.pexels.com/" },
        { id:"demo-2", title:"A quiet city moment", creator:"Street Stories", source:"Pexels demo", category:"Travel", url:"https://videos.pexels.com/video-files/854443/854443-hd_1080_1920_25fps.mp4", poster:"https://images.pexels.com/photos/466685/pexels-photo-466685.jpeg?auto=compress&cs=tinysrgb&w=800", credit:"https://www.pexels.com/" },
        { id:"demo-3", title:"Ocean waves", creator:"Blue Planet", source:"Pexels demo", category:"Nature", url:"https://videos.pexels.com/video-files/856857/856857-hd_1080_1920_25fps.mp4", poster:"https://images.pexels.com/photos/457882/pexels-photo-457882.jpeg?auto=compress&cs=tinysrgb&w=800", credit:"https://www.pexels.com/" }
      ];
      const q = query.trim().toLowerCase();
      setVideos(fallback.filter(video =>
        (category === "For You" || video.category === category) &&
        (!q || (video.title + " " + video.creator + " " + video.category).toLowerCase().includes(q))
      ));
      setActive(0);
      setNotice("Showing sample videos while the feed service reconnects.");
    } finally { setLoading(false); }
  }, [category, query]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { fetch("/api/auth/me").then(r => r.ok ? r.json() : null).then(data => { if (data?.user) setAccount(data.user); }).catch(() => {}); }, []);
  useEffect(() => { localStorage.setItem("zunik-liked", JSON.stringify(liked)); }, [liked]);
  useEffect(() => { localStorage.setItem("zunik-saved", JSON.stringify(saved)); }, [saved]);
  useEffect(() => { localStorage.setItem("zunik-comments", JSON.stringify(comments)); }, [comments]);
  useEffect(() => { localStorage.setItem("zunik-history", JSON.stringify(watchHistory)); }, [watchHistory]);
  useEffect(() => { localStorage.setItem("zunik-following", JSON.stringify(followedCreators)); }, [followedCreators]);

  useEffect(() => {
    const root = feedRef.current;
    if (!root) return;
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.7) {
          setActive(Number(entry.target.dataset.index));
        }
      });
    }, { root, threshold: [0.7] });
    root.querySelectorAll(".video-card").forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, [visibleVideos]);

  useEffect(() => {
    videoRefs.current.forEach((video, index) => {
      if (!video) return;
      if (index === active && !paused[visibleVideos[index]?.id]) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
  }, [active, visibleVideos, paused]);

  const toggleLike = id => setLiked(current => ({ ...current, [id]: !current[id] }));
  const toggleSave = id => setSaved(current => ({ ...current, [id]: !current[id] }));
  const toggleFollow = creator => setFollowedCreators(current => ({ ...current, [creator]: !current[creator] }));
  const creatorVideos = creatorOpen ? videos.filter(video => video.creator === creatorOpen) : [];

  async function share(video) {
    const shareData = { title: "ZUNIK", text: video.title, url: video.credit };
    try {
      if (navigator.share) await navigator.share(shareData);
      else {
        await navigator.clipboard.writeText(video.credit);
        setNotice("Creator/source link copied.");
      }
    } catch { /* User cancelled the native share sheet. */ }
  }

  function publishLocalVideo() {
    if (!uploadFile) { setNotice("Pehle video file select karo."); return; }
    if (!uploadFile.type.startsWith("video/")) { setNotice("Sirf video file upload karo."); return; }
    if (uploadFile.size > 100 * 1024 * 1024) { setNotice("Preview upload limit 100 MB hai."); return; }
    const localVideo = { id: `local-${Date.now()}`, title: uploadTitle.trim() || (uploadFile.name.includes(".") ? uploadFile.name.split(".").slice(0, -1).join(".") : uploadFile.name), creator: "You", source: "Your device · Preview", category: uploadCategory, url: URL.createObjectURL(uploadFile), poster: "", credit: "#", local: true };
    setVideos(current => [localVideo, ...current]);
    setSavedOnly(false); setCategory("For You"); setQuery(""); setActive(0);
    setUploadFile(null); setUploadTitle(""); setUploadOpen(false);
    setNotice("Video feed mein add ho gayi. Ye sirf is device ke preview mein hai.");
    if (feedRef.current) feedRef.current.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submitAuth(event) {
    event.preventDefault();
    setAuthBusy(true);
    try {
      const response = await fetch(`/api/auth/${authMode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(authMode === "signup"
          ? { username: authUsername, email: authEmail, password: authPassword }
          : { email: authEmail, password: authPassword })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Account request failed.");
      setAccount(data.user);
      setAuthOpen(false);
      setProfileOpen(true);
      setAuthPassword("");
      setNotice(authMode === "signup" ? "ZUNIK account create ho gaya!" : "Welcome back to ZUNIK!");
    } catch (error) {
      setNotice(error.message || "Account request failed.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function signOut() {
    try { await fetch("/api/auth/logout", { method: "POST" }); } catch {}
    setAccount(null);
    setNotice("You are signed out.");
  }

  function addComment() {
    const message = commentDraft.trim();
    if (!message || !commentsFor) return;
    setComments(current => ({ ...current, [commentsFor.id]: [...(current[commentsFor.id] || []), { id: `${Date.now()}`, text: message, author: "Guest" }] }));
    setCommentDraft("");
  }

  async function sendReport(reason) {
    try {
      const response = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoId: report.id, reason })
      });
      if (!response.ok) throw new Error("Report failed");
      setNotice("Report receive ho gayi. Shukriya.");
    } catch { setNotice("Report send nahi ho saki."); }
    setReport(null);
  }

  function togglePlayback(video, index) {
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
      setPaused(current => ({ ...current, [visibleVideos[index].id]: false }));
    } else {
      video.pause();
      setPaused(current => ({ ...current, [visibleVideos[index].id]: true }));
    }
  }

  return <div className="app-shell">
    <aside className="desktop-rail">
      <a className="brand" href="#" aria-label="ZUNIK home"><span>Z</span>UNIK</a>
      <button className="rail-link selected"><Home/><b>Home</b></button>
      <button className="rail-link" onClick={() => { setSavedOnly(false); setSearchOpen(true); }}><Compass/><b>Explore</b></button>
      <button className="rail-link" onClick={() => setProfileOpen(true)}><UserRound/><b>Profile</b></button>
      <div className="rail-caption">Discover. Watch. Repeat.</div>
    </aside>

    <main className="main-area">
      <header className="topbar">
        <a className="mobile-logo" href="#">ZUNIK</a>
        <button className="search-trigger" onClick={() => setSearchOpen(value => !value)}>
          <Search size={18}/><span>{query || "Search videos and creators"}</span>
        </button>
        <button className="create-button" onClick={() => setUploadOpen(true)}>
          <Plus size={18}/><span>Create</span>
        </button>
      </header>

      {searchOpen && <div className="search-panel">
        <Search size={18}/>
        <input autoFocus value={query} onChange={event => setQuery(event.target.value)} onKeyDown={event => event.key === "Enter" && setSearchOpen(false)} placeholder="Search videos, topics, creators..."/>
        <button onClick={() => { setQuery(""); setSearchOpen(false); }} aria-label="Clear search"><X size={18}/></button>
      </div>}

      <nav className="category-strip" aria-label="Video categories">
        {categories.map(item => <button key={item} className={category === item ? "active" : ""} onClick={() => setCategory(item)}>{item}</button>)}
      </nav>

      <section className="feed-scroller" ref={feedRef} aria-label="Short video feed">
        {loading && <div className="feed-message">Loading ZUNIK feed...</div>}
        {!loading && visibleVideos.length === 0 && <div className="feed-message">{savedOnly ? "No saved videos yet. Tap Save on a video to keep it here." : "No videos found. Try another category or search."}</div>}
        {visibleVideos.map((video, index) => <article className="video-card" key={video.id} data-index={index}>
          <video
            ref={element => videoRefs.current[index] = element}
            src={video.url}
            poster={video.poster}
            muted={muted}
            loop
            playsInline
            preload={index < 2 ? "metadata" : "none"}
            onClick={() => togglePlayback(videoRefs.current[index], index)}
            onPlay={() => { setPaused(current => ({ ...current, [video.id]: false })); setWatchHistory(current => ({ ...current, [video.id]: Date.now() })); }}
            onPause={() => setPaused(current => ({ ...current, [video.id]: true }))}
          />
          <div className="video-gradient"/>
          <div className="video-copy">
            <button className="creator-line creator-open" onClick={() => setCreatorOpen(video.creator)}><span className="creator-avatar">{(video.creator || "Z").slice(0,1).toUpperCase()}</span><strong>@{video.creator}</strong><span className="source-pill">{video.source}</span></button>
            <p>{video.title}</p>
            <a href={video.credit} target="_blank" rel="noreferrer">Original creator / source ↗</a>
          </div>
          <div className="video-actions">
            <button className={liked[video.id] ? "liked" : ""} onClick={() => toggleLike(video.id)} aria-label="Like video"><Heart fill={liked[video.id] ? "currentColor" : "none"}/><small>{liked[video.id] ? "Liked" : "Like"}</small></button>
            <button className={saved[video.id] ? "saved" : ""} onClick={() => toggleSave(video.id)} aria-label="Save video"><Bookmark fill={saved[video.id] ? "currentColor" : "none"}/><small>{saved[video.id] ? "Saved" : "Save"}</small></button>
            <button onClick={() => setCommentsFor(video)} aria-label="Comments"><MessageCircle/><small>{(comments[video.id] || []).length} comments</small></button>
            <button onClick={() => share(video)} aria-label="Share video"><Share2/><small>Share</small></button>
            <button onClick={() => setMuted(value => !value)} aria-label="Toggle sound">{muted ? <VolumeX/> : <Volume2/>}<small>{muted ? "Sound off" : "Sound on"}</small></button>
            <button onClick={() => setReport(video)} aria-label="Report video"><Flag/><small>Report</small></button>
          </div>
          <button className="play-toggle" onClick={() => togglePlayback(videoRefs.current[index], index)} aria-label={paused[video.id] ? "Play video" : "Pause video"}>
            {paused[video.id] ? <Play size={20}/> : <Pause size={20}/>}
          </button>
        </article>)}
      </section>
    </main>

    <nav className="mobile-nav">
      <button className="active"><Home/><span>Home</span></button>
      <button onClick={() => { setSavedOnly(false); setSearchOpen(true); }}><Compass/><span>Explore</span></button>
      <button onClick={() => setUploadOpen(true)}><Plus/><span>Create</span></button>
      <button onClick={() => setSavedOnly(true)}><Bookmark/><span>Saved</span></button>
      <button onClick={() => setProfileOpen(true)}><UserRound/><span>Profile</span></button>
    </nav>

    {profileOpen && <div className="modal-backdrop" onClick={() => setProfileOpen(false)}><div className="profile-modal" onClick={event => event.stopPropagation()}>
      <button className="modal-close" onClick={() => setProfileOpen(false)} aria-label="Close"><X/></button>
      <div className="profile-avatar">{account ? (account.username || "Z").slice(0,1).toUpperCase() : "Z"}</div><h2>{account ? `@${account.username}` : "Your ZUNIK space"}</h2><p className="profile-subtitle">{account ? "Signed in · ZUNIK account" : "Guest profile · This device"}</p>
      <div className="profile-stats"><div><strong>{Object.values(liked).filter(Boolean).length}</strong><span>Liked</span></div><div><strong>{Object.values(saved).filter(Boolean).length}</strong><span>Saved</span></div><div><strong>{Object.keys(watchHistory).length}</strong><span>Watched</span></div><div><strong>{Object.values(followedCreators).filter(Boolean).length}</strong><span>Following</span></div></div>
      <div className="history-heading"><strong>Following</strong></div><div className="following-list">{Object.keys(followedCreators).filter(name => followedCreators[name]).map(name => <button key={name} onClick={() => { setProfileOpen(false); setCreatorOpen(name); }}>@{name}</button>)}{!Object.values(followedCreators).some(Boolean) && <p className="history-empty">Follow creators to see them here.</p>}</div>
      <div className="history-heading"><strong>Recently watched</strong><button onClick={() => setWatchHistory({})} disabled={!Object.keys(watchHistory).length}>Clear</button></div>
      <div className="history-list">{videos.filter(video => watchHistory[video.id]).sort((a,b) => watchHistory[b.id]-watchHistory[a.id]).slice(0,5).map(video => <div className="history-item" key={video.id}><img src={video.poster} alt="" /><div><strong>{video.title}</strong><span>@{video.creator}</span></div></div>)}{!Object.keys(watchHistory).length && <p className="history-empty">Videos you watch will appear here.</p>}</div>
      {account ? <button className="profile-done" onClick={signOut}>Sign out</button> : <button className="profile-done" onClick={() => { setProfileOpen(false); setAuthOpen(true); setAuthMode("signup"); }}>Create account / Sign in</button>}
      <p className="profile-note">{account ? "Your account is connected. Likes and uploads will be connected to your account in upcoming releases." : "Guest activity stays in this browser. Create an account to start your ZUNIK creator profile."}</p>
      <button className="profile-done" onClick={() => { setProfileOpen(false); setSavedOnly(true); }}>View saved videos</button>
    </div></div>}
    {authOpen && <div className="modal-backdrop" onClick={() => setAuthOpen(false)}><form className="upload-modal" onSubmit={submitAuth} onClick={event => event.stopPropagation()}><button type="button" className="modal-close" onClick={() => setAuthOpen(false)} aria-label="Close"><X/></button><h2>{authMode === "signup" ? "Join ZUNIK" : "Welcome back"}</h2><p className="profile-subtitle">{authMode === "signup" ? "Create your creator account." : "Sign in to your ZUNIK account."}</p>{authMode === "signup" && <label className="upload-field">Username<input value={authUsername} onChange={event => setAuthUsername(event.target.value)} minLength={3} maxLength={20} pattern="[A-Za-z0-9_]+" autoComplete="username" required placeholder="your_username"/></label>}<label className="upload-field">Email<input type="email" value={authEmail} onChange={event => setAuthEmail(event.target.value)} autoComplete="email" required placeholder="you@example.com"/></label><label className="upload-field">Password<input type="password" value={authPassword} onChange={event => setAuthPassword(event.target.value)} minLength={10} maxLength={128} autoComplete={authMode === "signup" ? "new-password" : "current-password"} required placeholder="At least 10 characters"/></label><button className="profile-done" type="submit" disabled={authBusy}>{authBusy ? "Please wait..." : authMode === "signup" ? "Create account" : "Sign in"}</button><button type="button" className="auth-switch" onClick={() => setAuthMode(authMode === "signup" ? "login" : "signup")}>{authMode === "signup" ? "Already have an account? Sign in" : "New to ZUNIK? Create account"}</button><p className="local-comments-note">Accounts need the Cloudflare D1 database to be connected first.</p></form></div>}
    {uploadOpen && <div className="modal-backdrop" onClick={() => setUploadOpen(false)}><div className="upload-modal" onClick={event => event.stopPropagation()}><button className="modal-close" onClick={() => setUploadOpen(false)} aria-label="Close"><X/></button><h2>Create a video</h2><p className="profile-subtitle">Choose a video from your device to preview it in your ZUNIK feed.</p><label className="upload-drop"><Plus size={25}/><strong>{uploadFile ? uploadFile.name : "Choose video file"}</strong><span>MP4, WebM or other browser-supported video · Max 100 MB</span><input type="file" accept="video/*" onChange={event => setUploadFile(event.target.files?.[0] || null)}/></label><label className="upload-field">Caption<input value={uploadTitle} onChange={event => setUploadTitle(event.target.value)} maxLength={90} placeholder="Write a short caption..."/></label><label className="upload-field">Category<select value={uploadCategory} onChange={event => setUploadCategory(event.target.value)}>{categories.filter(item => item !== "For You").map(item => <option key={item}>{item}</option>)}</select></label><button className="profile-done" onClick={publishLocalVideo} disabled={!uploadFile}>Add to preview feed</button><p className="local-comments-note">Preview only: video is not uploaded to a server and disappears when this page reloads.</p></div></div>}
    {creatorOpen && <div className="modal-backdrop" onClick={() => setCreatorOpen(null)}><div className="creator-modal" onClick={event => event.stopPropagation()}><button className="modal-close" onClick={() => setCreatorOpen(null)} aria-label="Close"><X/></button><div className="creator-avatar creator-avatar-large">{creatorOpen.slice(0,1).toUpperCase()}</div><h2>@{creatorOpen}</h2><p className="profile-subtitle">ZUNIK creator · Discovery feed</p><div className="profile-stats"><div><strong>{creatorVideos.length}</strong><span>Videos in feed</span></div><div><strong>{creatorVideos.filter(video => liked[video.id]).length}</strong><span>Liked by you</span></div></div><button className="profile-done" onClick={() => toggleFollow(creatorOpen)}>{followedCreators[creatorOpen] ? "Following · Unfollow" : "Follow creator"}</button><div className="creator-video-list">{creatorVideos.map(video => <div key={video.id}><img src={video.poster} alt=""/><span>{video.title}</span></div>)}</div><p className="local-comments-note">Following is saved on this device in this preview.</p></div></div>}
    {commentsFor && <div className="modal-backdrop" onClick={() => setCommentsFor(null)}><div className="comments-modal" onClick={event => event.stopPropagation()}>
      <button className="modal-close" onClick={() => setCommentsFor(null)} aria-label="Close"><X/></button>
      <h2>Comments</h2><p className="comments-video-title">{commentsFor.title}</p>
      <div className="comments-list">{(comments[commentsFor.id] || []).length === 0 ? <p className="empty-comments">No comments yet. Be the first to comment.</p> : (comments[commentsFor.id] || []).map(comment => <div className="comment-item" key={comment.id}><span className="comment-avatar">G</span><div><strong>{comment.author}</strong><p>{comment.text}</p></div></div>)}</div>
      <form className="comment-form" onSubmit={event => { event.preventDefault(); addComment(); }}><input value={commentDraft} onChange={event => setCommentDraft(event.target.value)} maxLength={300} placeholder="Write a comment..." /><button type="submit" disabled={!commentDraft.trim()}>Post</button></form>
      <p className="local-comments-note">Comments are saved on this device only in this preview.</p>
    </div></div>}
    {notice && <button className="toast" onClick={() => setNotice("")}>{notice}<X size={15}/></button>}
    {report && <div className="modal-backdrop" onClick={() => setReport(null)}><div className="report-modal" onClick={event => event.stopPropagation()}>
      <button className="modal-close" onClick={() => setReport(null)} aria-label="Close"><X/></button>
      <h2>Report video</h2><p>Why should this video be reviewed?</p>
      {["Inappropriate content", "Spam or misleading", "Copyright concern", "Other"].map(reason => <button className="report-reason" key={reason} onClick={() => sendReport(reason)}>{reason}</button>)}
    </div></div>}
  </div>;
}
