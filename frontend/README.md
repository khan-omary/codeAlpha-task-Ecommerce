# Stride

A vanilla HTML, CSS and JavaScript storefront for the CodeAlpha Express backend.

Run npm run dev in the backend directory. From this directory run npx --yes serve -l 5173 and visit http://localhost:5173. Configure CLIENT_URL in the backend to allow http://localhost:5173 and allow the Idempotency-Key header. Keep secrets and .env files out of Git.

Use http://localhost:5173/?demo for the local sample catalog and temporary bag. Orders and user accounts require the API. The demo does not write to your database. Change the API URL and currency in config.js. Use HTTPS for deployment. The backend must enforce all permissions.

Sign in with an existing admin account to manage products, photos and orders. Save a product before editing its image. The checkout creates pending orders without collecting payment. Session tokens last in the current tab. Favorites are local to the browser.

## Photography

Sample photos from Unsplash, listed in asset order.

- https://images.unsplash.com/photo-1546435770-a3e426bf472b
- https://images.unsplash.com/photo-1546868871-7041f2a55e12
- https://images.unsplash.com/photo-1549298916-b41d501d3772
- https://images.unsplash.com/photo-1553062407-98eeb64c6a62
- https://images.unsplash.com/photo-1523275335684-37898b6baf30
- https://images.unsplash.com/photo-1572635196237-14b3f281503f
- https://images.unsplash.com/photo-1542291026-7eec264c27ff
