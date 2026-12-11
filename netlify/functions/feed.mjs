const demo = [
  { id:"demo-1", title:"Golden hour in the mountains", creator:"Nature Frames", source:"Pexels demo", category:"Nature", url:"https://videos.pexels.com/video-files/3129671/3129671-hd_1080_1920_25fps.mp4", poster:"https://images.pexels.com/photos/1761279/pexels-photo-1761279.jpeg?auto=compress&cs=tinysrgb&w=800", credit:"https://www.pexels.com/" },
  { id:"demo-2", title:"A quiet city moment", creator:"Street Stories", source:"Pexels demo", category:"Travel", url:"https://videos.pexels.com/video-files/854443/854443-hd_1080_1920_25fps.mp4", poster:"https://images.pexels.com/photos/466685/pexels-photo-466685.jpeg?auto=compress&cs=tinysrgb&w=800", credit:"https://www.pexels.com/" },
  { id:"demo-3", title:"Ocean waves", creator:"Blue Planet", source:"Pexels demo", category:"Nature", url:"https://videos.pexels.com/video-files/856857/856857-hd_1080_1920_25fps.mp4", poster:"https://images.pexels.com/photos/457882/pexels-photo-457882.jpeg?auto=compress&cs=tinysrgb&w=800", credit:"https://www.pexels.com/" }
];

export default async (request) => {
  const url = new URL(request.url);
  const query = (url.searchParams.get("q") || "").trim().toLowerCase();
  const category = url.searchParams.get("category") || "For You";
  const items = demo.filter(video =>
    (category === "For You" || video.category === category) &&
    (!query || `${video.title} ${video.creator} ${video.category}`.toLowerCase().includes(query))
  );
  return Response.json({ items, demo: true, storage: "sample-feed" });
};