import Fastify from "fastify";
import cors from "@fastify/cors";
import fastifyStatic from "@fastify/static";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = Fastify({ logger: true });
await app.register(cors, { origin: true });

const demo = [
  { id:"demo-1", title:"Golden hour in the mountains", creator:"Nature Frames", source:"Pexels demo", category:"Nature", url:"https://videos.pexels.com/video-files/3129671/3129671-hd_1080_1920_25fps.mp4", poster:"https://images.pexels.com/photos/1761279/pexels-photo-1761279.jpeg?auto=compress&cs=tinysrgb&w=800", credit:"https://www.pexels.com/" },
  { id:"demo-2", title:"A quiet city moment", creator:"Street Stories", source:"Pexels demo", category:"Travel", url:"https://videos.pexels.com/video-files/854443/854443-hd_1080_1920_25fps.mp4", poster:"https://images.pexels.com/photos/466685/pexels-photo-466685.jpeg?auto=compress&cs=tinysrgb&w=800", credit:"https://www.pexels.com/" },
  { id:"demo-3", title:"Ocean waves", creator:"Blue Planet", source:"Pexels demo", category:"Nature", url:"https://videos.pexels.com/video-files/856857/856857-hd_1080_1920_25fps.mp4", poster:"https://images.pexels.com/photos/457882/pexels-photo-457882.jpeg?auto=compress&cs=tinysrgb&w=800", credit:"https://www.pexels.com/" }
];

app.get("/api/health", async () => ({ ok:true, app:"ZUNIK", version:"0.1.0" }));
app.get("/api/feed", async (request) => {
  const query = String(request.query.q || "").toLowerCase();
  const category = String(request.query.category || "For You");
  let items = demo.filter(v => (!query || (v.title+" "+v.creator+" "+v.category).toLowerCase().includes(query)) && (category === "For You" || v.category === category));
  const key = process.env.PEXELS_API_KEY;
  if (key && category !== "For You") {
    try {
      const response = await fetch(`https://api.pexels.com/videos/search?query=${encodeURIComponent(category)}&orientation=portrait&per_page=12`, { headers:{ Authorization:key } });
      if (response.ok) {
        const data = await response.json();
        const live = (data.videos || []).map(v => {
          const file = (v.video_files || []).filter(f => f.file_type === "video/mp4").sort((a,b)=>(b.width||0)-(a.width||0))[0];
          return file ? { id:`pexels-${v.id}`, title:`Video by ${v.user?.name || "Pexels creator"}`, creator:v.user?.name || "Pexels creator", source:"Pexels", category, url:file.link, poster:v.image, credit:v.url } : null;
        }).filter(Boolean);
        if (live.length) items = live;
      }
    } catch (e) { request.log.warn(e, "Pexels feed unavailable; using demo feed"); }
  }
  return { items, demo: !key };
});
app.post("/api/report", async (request, reply) => {
  const { videoId, reason } = request.body || {};
  if (!videoId || !reason) return reply.code(400).send({ error:"videoId and reason are required" });
  request.log.warn({ videoId, reason }, "Report received (temporary log only; persistent moderation is not configured)");
  return { received:true, note:"This starter logs reports only. Persistent moderation storage is not configured." };
});

const distPath = path.resolve(__dirname, "../dist");
await app.register(fastifyStatic, { root: distPath, prefix: "/" });
app.setNotFoundHandler((request, reply) => {
  if (request.raw.url?.startsWith("/api/")) return reply.code(404).send({ error:"API route not found" });
  return reply.sendFile("index.html");
});
const port = Number(process.env.PORT || 3001);
await app.listen({ port, host:"0.0.0.0" });
