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
      return json({ ok: true, app: "ZUNIK", version: "0.1.0", platform: "Cloudflare Workers" });
    }

    if (url.pathname === "/api/feed" && request.method === "GET") {
      const query = (url.searchParams.get("q") || "").toLowerCase();
      const category = url.searchParams.get("category") || "For You";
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
                id: `pexels-${v.id}`,
                title: `Video by ${v.user?.name || "Pexels creator"}`,
                creator: v.user?.name || "Pexels creator",
                source: "Pexels",
                category,
                url: file.link,
                poster: v.image,
                credit: v.url
              } : null;
            }).filter(Boolean);
            if (live.length) items = live;
          }
        } catch {
          // Keep the bundled demo feed available if Pexels is temporarily unavailable.
        }
      }

      return json({ items, demo: !env.PEXELS_API_KEY });
    }

    if (url.pathname === "/api/report" && request.method === "POST") {
      let body;
      try { body = await request.json(); } catch { return json({ error: "Invalid JSON body" }, 400); }
      if (!body?.videoId || !body?.reason) {
        return json({ error: "videoId and reason are required" }, 400);
      }
      console.log("ZUNIK report received", { videoId: body.videoId, reason: body.reason });
      return json({ received: true, note: "Report received. Persistent moderation storage is not configured yet." });
    }

    if (url.pathname.startsWith("/api/")) return json({ error: "API route not found" }, 404);
    return env.ASSETS.fetch(request);
  }
};
