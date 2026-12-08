# Cloudflare Workers

This config deploys the Vite/React frontend as static assets on the Cloudflare
Worker `bnkhyub`.
The Node.js services in `server/` and `backend/` are separate and are not
deployed by this Worker.

## Git-connected Worker build

The repository is connected to the `bnkhyub` Worker. Use `/` as the root
directory, `npm run build` as the build command, and `npx wrangler deploy` as
the deploy command. `wrangler.toml` publishes `dist` as static assets and
routes unknown paths to the SPA entry point.

Configure the required `VITE_*` build variables from `.env.example` in the
Worker build settings. To use streaming, set `VITE_STREAM_SERVER_URL` to
the public URL of a separately deployed streaming backend.

## Wrangler CLI

Authenticate with `npx wrangler login`, then run:

```sh
npm run cloudflare:deploy
```
