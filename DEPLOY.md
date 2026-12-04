# Going live: GitHub → Cloudflare → thefinishers.dev

The site is hosted as a **Cloudflare Worker with static assets**:

- Everything in `site/` is served directly by Cloudflare's edge (fast, free tier is plenty).
- `src/worker.js` runs only for `/api/contact`, the contact form. It emails each enquiry to
  **thefinishers.dev@gmail.com** through **Cloudflare Email Routing**: no third-party form service and no API keys.
- Every push to GitHub redeploys the site automatically.

Do the steps in this order. Steps 2–3 must be done before step 4, or the first deploy fails.

---

## 1. Put the code on GitHub

1. Sign in to GitHub with **thefinishers.dev@gmail.com** and create a new repository,
   for example `thefinishers.dev` (private is fine). Don't add a README, .gitignore or licence. The project already has them.
2. In this folder, run (replace `YOUR-USERNAME`):

```powershell
git add -A
```
```powershell
git commit -m "Website ready for Cloudflare"
```
```powershell
git remote add origin https://github.com/YOUR-USERNAME/thefinishers.dev.git
```
```powershell
git push -u origin main
```

## 2. Add the domain to Cloudflare

Skip this if `thefinishers.dev` already shows as **Active** in your Cloudflare dashboard.

1. Cloudflare dashboard → **Add a domain** → `thefinishers.dev` → Free plan.
2. At the registrar where you bought the domain, replace the nameservers with the two Cloudflare gives you.
3. Wait until Cloudflare shows the domain as **Active** (usually minutes, up to 24 h).
4. If the apex `thefinishers.dev` already has an **A**, **AAAA** or **CNAME** record (for example a registrar parking page),
   delete it. The Worker adds its own record in step 4.

> `.dev` domains only work over HTTPS. Cloudflare issues and renews the certificate automatically.

## 3. Email Routing (forward hello@ to Gmail, and let the form send mail)

1. Cloudflare → `thefinishers.dev` → **Email** → **Email Routing** → **Get started / Enable**.
   Let Cloudflare **add the DNS records** it proposes (MX, SPF TXT and DKIM TXT).
2. **Destination addresses** → add **thefinishers.dev@gmail.com** → open the verification email in Gmail and click the link.
   *The contact form cannot send until this address is verified.*
3. **Routing rules** → **Create address**:
   - `hello` → *Send to an email* → `thefinishers.dev@gmail.com`
   - Optional: turn on **Catch-all** → send to the same Gmail, so `anything@thefinishers.dev` also arrives.

`website@thefinishers.dev` is only used as the *sender* of form emails. It needs no routing rule.

## 4. Deploy the site from GitHub

1. Cloudflare → **Workers & Pages** → **Create** → **Import a repository** → connect GitHub → pick the repo.
2. Settings on the import screen:
   - **Project name:** `thefinishers` (must match `name` in `wrangler.jsonc`)
   - **Build command:** *(leave empty)*
   - **Deploy command:** `npx wrangler deploy` *(the default)*
   - **Root directory:** `/`
3. **Deploy**. `wrangler.jsonc` attaches the custom domain **thefinishers.dev** automatically.
   After a minute or two, https://thefinishers.dev is live.

From now on, every `git push` to `main` redeploys the site.

## 5. Send www.thefinishers.dev to thefinishers.dev

1. **DNS** → **Add record**: type `AAAA`, name `www`, IPv6 `100::`, **Proxied** (orange cloud).
2. **Rules** → **Redirect Rules** → **Create from template** → **Redirect from WWW to root** → Deploy.

Search engines then see a single address for the site.

## 6. Check it works

- Open https://thefinishers.dev and https://www.thefinishers.dev (should redirect).
- Send a test message through the contact form. It arrives in Gmail from *The Finishers website*.
  Pressing **Reply** in Gmail answers the visitor directly.
  If the first one lands in Spam, mark it **Not spam** once.
- Send an email to hello@thefinishers.dev from another account. It should arrive in Gmail.
- If the form fails: Cloudflare → Workers & Pages → `thefinishers` → **Logs** shows the error.
  The usual cause is that the Gmail destination address isn't verified yet (step 3.2).
  While the form is down, visitors are offered WhatsApp and email instead, so no enquiry is lost.

## 7. Reply as hello@thefinishers.dev from Gmail (optional)

Without this you can still receive at hello@, but replies go out from the gmail.com address.

1. Turn on **2-Step Verification** for the Google account, then create an **App password**
   at https://myaccount.google.com/apppasswords (name it "Gmail send-as").
2. Gmail → ⚙ **See all settings** → **Accounts and Import** → **Send mail as** → **Add another email address**
   - Name: `The Finishers` · Email: `hello@thefinishers.dev` · *untick* "Treat as an alias"
   - SMTP server `smtp.gmail.com`, port `587`, username `thefinishers.dev@gmail.com`,
     password = the app password, **TLS**.
3. Gmail sends a code to hello@thefinishers.dev. It arrives in the same inbox through Email Routing. Enter it.
4. In the same settings section choose **Reply from the same address the message was sent to**.

## 8. Email authentication DNS (SPF and DMARC)

Cloudflare → **DNS** → **Records**:

| Type | Name | Content |
|---|---|---|
| TXT | `thefinishers.dev` (`@`) | `v=spf1 include:_spf.mx.cloudflare.net include:_spf.google.com ~all` |
| TXT | `_dmarc` | `v=DMARC1; p=none;` |

- **SPF:** edit the SPF record Email Routing created. Don't add a second one, because a domain may only have one `v=spf1` record.
  The `include:_spf.google.com` part is only needed if you did step 7.
- **DMARC:** easier still, open **Email → DMARC Management** and let Cloudflare create the record. It also gives you reports.
  Keep `p=none` for now.
- **DKIM:** Email Routing adds its own DKIM record automatically.

> **Limitation:** a free Gmail account can't sign mail with your domain's DKIM key, so mail *sent* as hello@ from Gmail
> can occasionally land in a recipient's spam. Receiving and the contact form are unaffected.
> If that becomes a problem, move hello@ to a mailbox provider that supports custom domains (Google Workspace, Zoho Mail).
> That provider then replaces steps 3 and 7.

## 9. Search engines and social previews (after launch)

1. **Google Search Console:** https://search.google.com/search-console → **Add property** → **Domain** → `thefinishers.dev`.
   Verify through Cloudflare (Google offers a one-click Cloudflare option) or by adding the TXT record it shows.
   Then **Sitemaps** → submit `sitemap.xml`, and use **URL inspection** → **Request indexing** for the home page.
2. **Bing Webmaster Tools:** https://www.bing.com/webmasters → **Import from Google Search Console**.
   This also covers DuckDuckGo and Yahoo.
3. **Google Business Profile:** https://business.google.com. Create the business as a *service-area business* in Malaysia
   with the website, phone and hours. This is the biggest single boost for local searches like "web developer Malaysia".
4. Check the share preview: https://www.linkedin.com/post-inspector/ and https://developers.facebook.com/tools/debug/
   (paste `https://thefinishers.dev`).
5. Check the structured data: https://search.google.com/test/rich-results.
6. Optional: Cloudflare → **Web Analytics** → add the site for privacy-friendly visitor stats
   (the site's security policy already allows its script).

**Avoid:** Cloudflare **Rocket Loader** (Speed settings). It rewrites scripts and isn't needed here.

## What's already done in the code

- Title, description, canonical URL, robots meta
- Open Graph and Twitter card tags, with a 1200×630 share image (`site/assets/og-image.jpg`)
- Structured data (schema.org `ProfessionalService` and `WebSite`): services, founders, email, phone, LinkedIn
- `robots.txt`, `sitemap.xml`, `site.webmanifest`, `favicon.ico` and app icons
- Branded `404.html`, served with a real 404 status
- Security headers (CSP, HSTS, X-Frame-Options and others) and caching rules, in `site/_headers`
- Contact form handler with validation, a spam trap and same-site checks (`src/worker.js`)

## Day-to-day

- **Edit and publish:** change files in `site/`, then `git commit` and `git push`. Cloudflare redeploys in about a minute.
- **Changed `styles.css` or `main.js`?** Bump the `?v=20261204` number where they're linked in `index.html` and `404.html`,
  so returning visitors get the new version.
- **Big content change?** Update `<lastmod>` in `site/sitemap.xml`.
- **Run locally with the contact form working:** `npm install` once, then `npm run dev` and open http://localhost:8787.
  Form emails are written to `.wrangler/tmp/…` instead of being sent.
