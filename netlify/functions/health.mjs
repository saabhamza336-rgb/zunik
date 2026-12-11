export default async () => Response.json({
  ok: true,
  app: "ZUNIK",
  hosting: "Netlify",
  database: false,
  authentication: false,
  uploads: false,
  version: "0.5.0"
});