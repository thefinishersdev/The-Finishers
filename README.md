# thefinishers.dev

Website for **The Finishers**, a web, software and AI studio based in Malaysia.

- `site/`: the website (plain HTML, CSS and JS, no build step)
- `src/worker.js`: Cloudflare Worker that handles the contact form at `/api/contact`
- `wrangler.jsonc`: Cloudflare config (static assets, custom domain, email binding)
- `brand/`: original logo files (not deployed)

Hosting, email and SEO setup: see **[DEPLOY.md](DEPLOY.md)**.

```powershell
npm install
```
```powershell
npm run dev
```
