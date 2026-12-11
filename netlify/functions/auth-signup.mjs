export default async () => Response.json({
  error: "Sign-up is temporarily unavailable while secure account storage is being configured."
}, { status: 503 });