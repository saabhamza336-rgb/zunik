export default async () => Response.json({
  user: null,
  authenticated: false,
  setupRequired: true,
  message: "Account service will be enabled after the secure database connection is configured."
});