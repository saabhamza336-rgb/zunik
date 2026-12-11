export default async (request) => {
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }
  let body;
  try { body = await request.json(); } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (!body?.videoId || !body?.reason) {
    return Response.json({ error: "videoId and reason are required" }, { status: 400 });
  }
  return Response.json({
    received: false,
    error: "Report storage is not configured yet. No report was saved."
  }, { status: 503 });
};