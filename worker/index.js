const demo = [
  { id:"demo-1", title:"Golden hour in the mountains", creator:"Nature Frames", source:"Pexels demo", category:"Nature", url:"https://videos.pexels.com/video-files/3129671/3129671-hd_1080_1920_25fps.mp4", poster:"https://images.pexels.com/photos/1761279/pexels-photo-1761279.jpeg?auto=compress&cs=tinysrgb&w=800", credit:"https://www.pexels.com/" },
  { id:"demo-2", title:"A quiet city moment", creator:"Street Stories", source:"Pexels demo", category:"Travel", url:"https://videos.pexels.com/video-files/854443/854443-hd_1080_1920_25fps.mp4", poster:"https://images.pexels.com/photos/466685/pexels-photo-466685.jpeg?auto=compress&cs=tinysrgb&w=800", credit:"https://www.pexels.com/" },
  { id:"demo-3", title:"Ocean waves", creator:"Blue Planet", source:"Pexels demo", category:"Nature", url:"https://videos.pexels.com/video-files/856857/856857-hd_1080_1920_25fps.mp4", poster:"https://images.pexels.com/photos/457882/457882.jpeg?auto=compress&cs=tinysrgb&w=800", credit:"https://www.pexels.com/" }
];

const json = (data, status = 200, extraHeaders = {}) => new Response(JSON.stringify(data), {
  status,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extraHeaders }
});
const cookie = (token, maxAge) => `zunik_session=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
const bytesToBase64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const base64Url = bytesToBase64;
const randomToken = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return base64Url(bytes).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
};
const sha256 = async value => bytesToBase64(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
const passwordHash = async password => {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 120000, hash: "SHA-256" }, key, 256);
  return `pbkdf2_sha256$120000$${bytesToBase64(salt)}$${bytesToBase64(bits)}`;
};
const verifyPassword = async (password, stored) => {
  try {
    const [scheme, iterations, salt64, hash64] = stored.split("$");
    if (scheme !== "pbkdf2_sha256" || Number(iterations) !== 120000) return false;
    const salt = Uint8Array.from(atob(salt64), c => c.charCodeAt(0));
    const expected = Uint8Array.from(atob(hash64), c => c.charCodeAt(0));
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
    const actual = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 120000, hash: "SHA-256" }, key, 256));
    return actual.length === expected.length && actual.every((v, i) => v === expected[i]);
  } catch { return false; }
};
const getCookie = (request, name) => {
  const raw = request.headers.get("Cookie") || "";
  const match = raw.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`));
  return match ? match[1] : "";
};
const publicUser = user => ({ id: user.id, username: user.username, displayName: user.display_name || user.username, bio: user.bio || "", avatarUrl: user.avatar_url || null, createdAt: user.created_at });
async function currentUser(request, env) {
  if (!env.DB) return null;
  const token = getCookie(request, "zunik_session");
  if (!token) return null;
  const tokenHash = await sha256(token);
  const row = await env.DB.prepare(
    "SELECT users.id, users.username, users.display_name, users.bio, users.avatar_url, users.created_at FROM sessions JOIN users ON users.id = sessions.user_id WHERE sessions.token_hash = ? AND sessions.expires_at > ? LIMIT 1"
  ).bind(tokenHash, new Date().toISOString()).first();
  return row || null;
}
async function createSession(userId, env) {
  const token = randomToken();
  const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  await env.DB.prepare("INSERT INTO sessions (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)")
    .bind(crypto.randomUUID(), userId, await sha256(token), expires).run();
  return token;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/health") {
      let database = false;
      let schemaReady = false;
      if (env.DB) {
        try {
          await env.DB.prepare("SELECT 1 AS ok").first();
          database = true;
          await env.DB.prepare("SELECT id FROM sessions LIMIT 1").first();
          await env.DB.prepare("SELECT id FROM users LIMIT 1").first();
          await env.DB.prepare("SELECT id FROM videos LIMIT 1").first();
          schemaReady = true;
        } catch {}
      }
      return json({
        ok: true,
        app: "ZUNIK",
        version: "0.4.0",
        platform: "Cloudflare Workers",
        database,
        schemaReady,
        authentication: schemaReady
      });
    }

    if (url.pathname === "/api/auth/signup" && request.method === "POST") {
      if (!env.DB) return json({ error: "Accounts are not enabled yet. Database setup is required." }, 503);
      let body;
      try { body = await request.json(); } catch { return json({ error: "Invalid request." }, 400); }
      const username = String(body?.username || "").trim().toLowerCase();
      const email = String(body?.email || "").trim().toLowerCase();
      const password = String(body?.password || "");
      if (!/^[a-z0-9_]{3,20}$/.test(username)) return json({ error: "Username must be 3–20 characters (letters, numbers, underscore)." }, 400);
      if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Enter a valid email address." }, 400);
      if (password.length < 10 || password.length > 128) return json({ error: "Password must be 10–128 characters." }, 400);
      try {
        const id = crypto.randomUUID();
        const hash = await passwordHash(password);
        await env.DB.prepare("INSERT INTO users (id, username, email, password_hash, display_name) VALUES (?, ?, ?, ?, ?)")
          .bind(id, username, email, hash, username).run();
        const token = await createSession(id, env);
        const user = await env.DB.prepare("SELECT id, username, display_name, bio, avatar_url, created_at FROM users WHERE id = ?").bind(id).first();
        return json({ user: publicUser(user) }, 201, { "Set-Cookie": cookie(token, 30 * 24 * 60 * 60) });
      } catch (error) {
        const message = String(error?.message || "");
        if (message.includes("UNIQUE")) return json({ error: "That username or email is already registered." }, 409);
        console.error("ZUNIK signup failed", error);
        return json({ error: "Could not create account. Please try again." }, 500);
      }
    }

    if (url.pathname === "/api/auth/login" && request.method === "POST") {
      if (!env.DB) return json({ error: "Accounts are not enabled yet. Database setup is required." }, 503);
      let body;
      try { body = await request.json(); } catch { return json({ error: "Invalid request." }, 400); }
      const email = String(body?.email || "").trim().toLowerCase();
      const password = String(body?.password || "");
      if (!email || !password || password.length > 128) return json({ error: "Enter your email and password." }, 400);
      try {
        const user = await env.DB.prepare("SELECT * FROM users WHERE email = ? LIMIT 1").bind(email).first();
        if (!user || !(await verifyPassword(password, user.password_hash))) return json({ error: "Email or password is incorrect." }, 401);
        const token = await createSession(user.id, env);
        return json({ user: publicUser(user) }, 200, { "Set-Cookie": cookie(token, 30 * 24 * 60 * 60) });
      } catch (error) {
        console.error("ZUNIK login failed", error);
        return json({ error: "Login is temporarily unavailable." }, 500);
      }
    }

    if (url.pathname === "/api/auth/me" && request.method === "GET") {
      if (!env.DB) return json({ error: "Database is not connected." }, 503);
      try {
        const user = await currentUser(request, env);
        return user ? json({ user: publicUser(user) }) : json({ error: "Not signed in." }, 401);
      } catch { return json({ error: "Could not check session." }, 500); }
    }

    if (url.pathname === "/api/auth/logout" && request.method === "POST") {
      const token = getCookie(request, "zunik_session");
      if (env.DB && token) {
        try { await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256(token)).run(); } catch {}
      }
      return json({ ok: true }, 200, { "Set-Cookie": cookie("", 0) });
    }

    if (url.pathname === "/api/feed" && request.method === "GET") {
      const query = (url.searchParams.get("q") || "").toLowerCase();
      const category = url.searchParams.get("category") || "For You";
      if (env.DB) {
        try {
          const result = await env.DB.prepare(
            "SELECT videos.id, videos.title, videos.category, videos.video_url, videos.poster_url, users.username AS creator FROM videos JOIN users ON users.id = videos.user_id WHERE videos.status = 'published' AND videos.visibility = 'public' ORDER BY videos.created_at DESC LIMIT 60"
          ).all();
          const stored = (result.results || []).map(v => ({
            id: v.id, title: v.title, creator: v.creator, source: "ZUNIK creator",
            category: v.category, url: v.video_url, poster: v.poster_url || "", credit: "#"
          })).filter(v =>
            (!query || (v.title + " " + v.creator + " " + v.category).toLowerCase().includes(query)) &&
            (category === "For You" || v.category === category)
          );
          if (stored.length) return json({ items: stored, demo: false, source: "database" });
        } catch (error) { console.error("ZUNIK database feed unavailable", error); }
      }
      let items = demo.filter(v =>
        (!query || (v.title + " " + v.creator + " " + v.category).toLowerCase().includes(query)) &&
        (category === "For You" || v.category === category)
      );
      if (env.PEXELS_API_KEY && category !== "For You") {
        try {
          const response = await fetch(`https://api.pexels.com/videos/search?query=${encodeURIComponent(category)}&orientation=portrait&per_page=12`, { headers: { Authorization: env.PEXELS_API_KEY } });
          if (response.ok) {
            const data = await response.json();
            const live = (data.videos || []).map(v => {
              const file = (v.video_files || []).filter(f => f.file_type === "video/mp4").sort((a,b) => (b.width || 0) - (a.width || 0))[0];
              return file ? { id:`pexels-${v.id}`, title:`Video by ${v.user?.name || "Pexels creator"}`, creator:v.user?.name || "Pexels creator", source:"Pexels", category, url:file.link, poster:v.image, credit:v.url } : null;
            }).filter(Boolean);
            if (live.length) items = live;
          }
        } catch {}
      }
      return json({ items, demo: !env.PEXELS_API_KEY, source: "demo" });
    }

    if (url.pathname === "/api/report" && request.method === "POST") {
      let body;
      try { body = await request.json(); } catch { return json({ error: "Invalid JSON body" }, 400); }
      const videoId = String(body?.videoId || "").trim().slice(0, 120);
      const reason = String(body?.reason || "").trim().slice(0, 120);
      const details = String(body?.details || "").trim().slice(0, 1000);
      if (!videoId || !reason) return json({ error: "videoId and reason are required" }, 400);
      if (env.DB) {
        try {
          await env.DB.prepare("INSERT INTO reports (id, video_id, reason, details) VALUES (?, ?, ?, ?)")
            .bind(crypto.randomUUID(), videoId, reason, details).run();
          return json({ received: true, stored: true });
        } catch (error) {
          console.error("ZUNIK report storage failed", error);
          return json({ error: "Report storage is not ready. Please try again later." }, 503);
        }
      }
      console.log("ZUNIK report received", { videoId, reason });
      return json({ received: true, stored: false, note: "Database is not connected yet." });
    }
    if (url.pathname.startsWith("/api/")) return json({ error: "API route not found" }, 404);
    return env.ASSETS.fetch(request);
  }
};
