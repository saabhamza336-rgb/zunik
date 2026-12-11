const demo = [
  { id:"demo-1", title:"Golden hour in the mountains", creator:"Nature Frames", source:"Pexels demo", category:"Nature", url:"https://videos.pexels.com/video-files/3129671/3129671-hd_1080_1920_25fps.mp4", poster:"https://images.pexels.com/photos/1761279/pexels-photo-1761279.jpeg?auto=compress&cs=tinysrgb&w=800", credit:"https://www.pexels.com/" },
  { id:"demo-2", title:"A quiet city moment", creator:"Street Stories", source:"Pexels demo", category:"Travel", url:"https://videos.pexels.com/video-files/854443/854443-hd_1080_1920_25fps.mp4", poster:"https://images.pexels.com/photos/466685/pexels-photo-466685.jpeg?auto=compress&cs=tinysrgb&w=800", credit:"https://www.pexels.com/" },
  { id:"demo-3", title:"Ocean waves", creator:"Blue Planet", source:"Pexels demo", category:"Nature", url:"https://videos.pexels.com/video-files/856857/856857-hd_1080_1920_25fps.mp4", poster:"https://images.pexels.com/photos/457882/pexels-photo-457882.jpeg?auto=compress&cs=tinysrgb&w=800", credit:"https://www.pexels.com/" }
];

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
});

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      let database = false;
      if (env.DB) {
        try { await env.DB.prepare("SELECT 1 AS ok").first(); database = true; } catch {}
      }
      return json({ ok: true, app: "ZUNIK", version: "0.2.0", platform: "Cloudflare Workers", database });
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
            category: v.category, url: v.video_url, poster: v.poster_url || "",
            credit: "#"
          })).filter(v =>
            (!query || (v.title + " " + v.creator + " " + v.category).toLowerCase().includes(query)) &&
            (category === "For You" || v.category === category)
          );
          if (stored.length) return json({ items: stored, demo: false, source: "database" });
        } catch (error) {
          console.error("ZUNIK database feed unavailable", error);
        }
      }

      let items = demo.filter(v =>
        (!query || (v.title + " " + v.creator + " " + v.category).toLowerCase().includes(query)) &&
        (category === "For You" || v.category === category)
      );

      if (env.PEXELS_API_KEY && category !== "For You") {
        try {
          const response = await fetch(
            `https://api.pexels.com/videos/search?query=${encodeURIComponent(category)}&orientation=portrait&per_page=12`,
            { headers: { Authorization: env.PEXELS_API_KEY } }
          );
          if (response.ok) {
            const data = await response.json();
            const live = (data.videos || []).map(v => {
              const file = (v.video_files || [])
                .filter(f => f.file_type === "video/mp4")
                .sort((a, b) => (b.width || 0) - (a.width || 0))[0];
              return file ? {
                id: `pexels-${v.id}`, title: `Video by ${v.user?.name || "Pexels creator"}`,
                creator: v.user?.name || "Pexels creator", source: "Pexels",
                category, url: file.link, poster: v.image, credit: v.url
              } : null;
            }).filter(Boolean);
            if (live.length) items = live;
          }
        } catch {
          // Keep the bundled demo feed available if Pexels is temporarily unavailable.
        }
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
          await env.DB.prepare(
            "INSERT INTO reports (id, video_id, reason, details) VALUES (?, ?, ?, ?)"
          ).bind(crypto.randomUUID(), videoId, reason, details).run();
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
