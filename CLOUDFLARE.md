# Cloudflare Pages

This config deploys the Vite/React frontend as a static Cloudflare Pages site.
The Node.js services in `server/` and `backend/` are separate and are not
deployed by Pages.

Cloudflare installs dependencies with npm using `package-lock.json`. The stale
Bun lockfile was removed so Pages does not select Bun's frozen install.

## Git integration

1. Import the repository as a Cloudflare Pages project.
2. Set the build command to `npm run build` and output directory to `dist`.
   These settings are also recorded in `wrangler.toml`.
3. Configure the required `VITE_*` build variables from `.env.example` in the
   Pages project settings. To use streaming, set `VITE_STREAM_SERVER_URL` to
   the public URL of a separately deployed streaming backend.

The `public/_redirects` and `public/_headers` files enable React Router deep
links and preserve the Content Security Policy configured for Vercel.

## Wrangler CLI

Authenticate with `npx wrangler login`, create the Pages project once with
`npx wrangler pages project create bnkhub --production-branch main`, then run:

```sh
npm run cloudflare:deploy
```
