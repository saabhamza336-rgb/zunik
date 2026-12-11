export default async () => Response.json({
  error: "Sign-in is temporarily unavailable while secure account storage is being configured."
}, { status: 503 });