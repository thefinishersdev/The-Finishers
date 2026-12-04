/*
  The Finishers — Cloudflare Worker.

  Static files in /site are served by Cloudflare directly (see wrangler.jsonc).
  This script only runs for /api/* and handles the contact form:
  POST /api/contact  →  validates the message and emails it to the studio inbox
  through Cloudflare Email Routing (the SEND_EMAIL binding).
*/
import { EmailMessage } from 'cloudflare:email';

const LIMITS = { name: 100, email: 160, company: 120, type: 40, message: 4000 };
const TYPES = ['Website', 'Software', 'AI solution', 'Not sure yet'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/contact') return contact(request, env, url);
    if (url.pathname.startsWith('/api/')) return json({ ok: false, error: 'Not found' }, 404);
    return env.ASSETS.fetch(request);
  },
};

async function contact(request, env, url) {
  if (request.method !== 'POST') {
    return json({ ok: false, error: 'Method not allowed' }, 405, { Allow: 'POST' });
  }

  // Only accept submissions from this site's own pages.
  const origin = request.headers.get('Origin');
  if (origin && new URL(origin).host !== url.host) {
    return json({ ok: false, error: 'Forbidden' }, 403);
  }

  if (!(request.headers.get('Content-Type') || '').includes('application/json')) {
    return json({ ok: false, error: 'Expected JSON' }, 415);
  }

  let data;
  try {
    const raw = await request.text();
    if (raw.length > 20000) return json({ ok: false, error: 'Message too long' }, 413);
    data = JSON.parse(raw);
  } catch {
    return json({ ok: false, error: 'Invalid JSON' }, 400);
  }

  // Honeypot field: real visitors never fill it. Pretend success so bots move on.
  if (data.website) return json({ ok: true });

  const clean = (v, max) => String(v ?? '').replace(/\r\n?/g, '\n').trim().slice(0, max);
  const d = {
    name: clean(data.name, LIMITS.name).replace(/\s+/g, ' '),
    email: clean(data.email, LIMITS.email),
    company: clean(data.company, LIMITS.company).replace(/\s+/g, ' '),
    type: TYPES.includes(data.type) ? data.type : 'Not sure yet',
    message: clean(data.message, LIMITS.message),
  };

  const errors = {};
  if (d.name.length < 2) errors.name = 'Please tell us your name.';
  if (!EMAIL_RE.test(d.email)) errors.email = 'Please enter a valid email address.';
  if (d.message.length < 20) errors.message = 'A sentence or two (20+ characters) helps us reply properly.';
  if (Object.keys(errors).length) return json({ ok: false, errors }, 422);

  const from = env.CONTACT_FROM;
  const to = env.CONTACT_TO;
  if (!env.SEND_EMAIL || !from || !to) {
    console.error('Contact form is not configured: SEND_EMAIL, CONTACT_FROM or CONTACT_TO missing');
    return json({ ok: false, error: 'Not configured' }, 503);
  }

  const subject = `Project enquiry: ${d.type} — ${d.name}`;
  const body = [
    `Name:    ${d.name}`,
    `Email:   ${d.email}`,
    `Company: ${d.company || '—'}`,
    `Need:    ${d.type}`,
    '',
    d.message,
    '',
    '—',
    `Sent from the contact form on ${url.host}. Reply to this email to answer ${d.name} directly.`,
  ].join('\n');

  const raw = mime({
    from: { name: 'The Finishers website', address: from },
    to,
    replyTo: { name: d.name, address: d.email },
    subject,
    body,
    domain: from.split('@')[1],
  });

  try {
    await env.SEND_EMAIL.send(new EmailMessage(from, to, raw));
  } catch (err) {
    console.error('Sending contact email failed:', err && err.message);
    return json({ ok: false, error: 'Send failed' }, 502);
  }
  return json({ ok: true });
}

/* ---------- helpers ---------- */

function json(obj, status = 200, headers = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...headers,
    },
  });
}

const b64 = str => {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
};
// RFC 2047 encoded-word, so names and subjects in any language survive mail headers
const word = s => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${b64(s)}?=`);
const noBreaks = s => String(s).replace(/[\r\n]+/g, ' ');
const mailbox = ({ name, address }) => {
  const n = noBreaks(name).replace(/["\\]/g, '');
  return `${/^[\x20-\x7e]*$/.test(n) ? `"${n}"` : word(n)} <${noBreaks(address)}>`;
};

function mime({ from, to, replyTo, subject, body, domain }) {
  const encoded = b64(body.replace(/\n/g, '\r\n')).replace(/.{1,76}/g, '$&\r\n');
  return [
    `From: ${mailbox(from)}`,
    `To: <${noBreaks(to)}>`,
    `Reply-To: ${mailbox(replyTo)}`,
    `Subject: ${word(noBreaks(subject))}`,
    `Date: ${new Date().toUTCString().replace('GMT', '+0000')}`,
    `Message-ID: <${crypto.randomUUID()}@${domain}>`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    encoded,
  ].join('\r\n');
}
