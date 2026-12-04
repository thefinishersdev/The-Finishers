/* The Finishers — site behaviour. No dependencies. */
{
  /* ------------------------------------------------------------------
     CONFIG
     endpoint: the contact-form handler in src/worker.js. It emails each
               message to the studio inbox through Cloudflare Email Routing.
               If it is unreachable, visitors are offered WhatsApp/email instead.
     email:    the public address (forwarded to Gmail by Email Routing).
               Used for the "open in your email app" fallback.
     ------------------------------------------------------------------ */
  const CONFIG = {
    endpoint: '/api/contact',
    email: 'hello@thefinishers.dev',
    whatsapp: '60122233514', // Abbirami — international format, digits only
  };

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js');
  $('#year').textContent = new Date().getFullYear();

  /* ---------- Header: scrolled state ---------- */
  const header = $('.site-header');
  const onScroll = () => header.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu + services dropdown ---------- */
  const nav = $('#nav');
  const burger = $('.burger');
  const menuItem = $('.has-menu');
  const menuBtn = $('.menu-btn');

  const setMenu = open => {
    menuItem.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
  };
  const setNav = open => {
    nav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (!open) setMenu(false);
  };

  burger.addEventListener('click', () => setNav(!nav.classList.contains('open')));
  menuBtn.addEventListener('click', e => { e.stopPropagation(); setMenu(!menuItem.classList.contains('open')); });

  // Desktop: open on hover too
  const hoverable = matchMedia('(hover: hover) and (min-width: 961px)');
  menuItem.addEventListener('mouseenter', () => hoverable.matches && setMenu(true));
  menuItem.addEventListener('mouseleave', () => hoverable.matches && setMenu(false));

  document.addEventListener('click', e => { if (!menuItem.contains(e.target)) setMenu(false); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (menuItem.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
    else if (nav.classList.contains('open')) { setNav(false); burger.focus(); }
  });
  // Any in-page link closes the menus
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', () => { setNav(false); setMenu(false); }));
  // Home and the logo always go to the very top, however many times they are clicked
  $$('a[href="#top"]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    history.replaceState(null, '', location.pathname + location.search);
    scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  }));

  /* ---------- Scroll spy ---------- */
  const spyLinks = $$('[data-spy]');
  const spyTargets = ['about', 'services', 'work', 'process', 'insights', 'contact']
    .map(id => document.getElementById(id)).filter(Boolean);
  const setActive = id => spyLinks.forEach(l => l.classList.toggle('active', l.dataset.spy === id));
  const spy = () => {
    const y = scrollY + innerHeight * 0.35;
    // The section reached furthest down the page wins. On wide screens About and
    // Our Process sit side by side in one row, so they tie: prefer the one the
    // visitor last clicked in the nav, otherwise the first in the row (About).
    let current = 'top', currentTop = -Infinity;
    for (const t of spyTargets) {
      const top = Math.round(t.getBoundingClientRect().top + scrollY);
      if (top > y) continue;
      const tie = Math.abs(top - currentTop) < 2;
      if ((!tie && top > currentTop) || (tie && location.hash === '#' + t.id)) { current = t.id; currentTop = top; }
    }
    if (innerHeight + scrollY >= document.body.scrollHeight - 4) current = 'contact';
    setActive(current);
  };
  addEventListener('scroll', spy, { passive: true });
  addEventListener('resize', spy);
  addEventListener('hashchange', spy);
  spy();

  /* ---------- Reveal on scroll ---------- */
  const revealObserver = 'IntersectionObserver' in window && !reduce
    ? new IntersectionObserver(entries => entries.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add('in'); revealObserver.unobserve(en.target); }
      }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 })
    : null;
  $$('.reveal').forEach(el => revealObserver ? revealObserver.observe(el) : el.classList.add('in'));
  // A hash link should never land on an invisible section
  addEventListener('hashchange', () => {
    const t = location.hash && document.getElementById(location.hash.slice(1));
    if (t) [t, ...$$('.reveal', t), t.closest('.reveal')].forEach(el => el && el.classList.add('in'));
  });

  /* ---------- Project galleries + lightbox ---------- */
  const lightbox = $('#lightbox');
  const lbImg = $('img', lightbox);
  const lbCap = $('.caption', lightbox);

  $$('[data-gallery]').forEach(g => {
    const main = $('[data-main]', g);
    const zoom = $('.zoom', g);
    const thumbs = $$('.thumbs button', g);
    thumbs.forEach(btn => btn.addEventListener('click', () => {
      thumbs.forEach(b => { b.classList.toggle('is-on', b === btn); b.setAttribute('aria-pressed', String(b === btn)); });
      main.style.opacity = '0';
      const img = new Image();
      img.onload = () => {
        main.src = btn.dataset.src;
        main.alt = btn.dataset.alt;
        zoom.classList.toggle('tall', 'tall' in btn.dataset);
        main.style.opacity = '1';
      };
      img.src = btn.dataset.src;
    }));
    // Arrow keys move between thumbnails
    g.addEventListener('keydown', e => {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key) || !e.target.closest('.thumbs')) return;
      const i = thumbs.indexOf(e.target.closest('button'));
      const next = thumbs[(i + (e.key === 'ArrowRight' ? 1 : -1) + thumbs.length) % thumbs.length];
      next.focus(); next.click();
    });
    zoom.addEventListener('click', () => {
      lbImg.src = main.src; lbImg.alt = main.alt; lbCap.textContent = main.alt;
      openDialog(lightbox);
    });
  });

  /* ---------- Dialog helpers ---------- */
  function openDialog(d) {
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
    document.body.style.overflow = 'hidden';
  }
  function closeDialog(d) {
    if (typeof d.close === 'function') d.close(); else d.removeAttribute('open');
  }
  $$('dialog').forEach(d => {
    d.addEventListener('close', () => { document.body.style.overflow = ''; });
    $('.close', d).addEventListener('click', () => closeDialog(d));
    d.addEventListener('click', e => { if (e.target === d) closeDialog(d); });
    $$('[data-close]', d).forEach(a => a.addEventListener('click', () => closeDialog(d)));
  });

  /* ---------- Process steps ---------- */
  const STEPS = [
    { title: 'Understand your needs', body: 'A call to understand what you are trying to achieve, who will use it and what already exists. We look at your current site, tools or data before suggesting anything.' },
    { title: 'Plan the solution', body: 'You get a written scope: pages or features, the technology we recommend and why, a fixed quote and a timeline. For design-led work, we agree a visual direction before any code is written.' },
    { title: 'Build with care', body: 'We build in stages on a private preview link you can open on your own phone and laptop. Short check-ins keep decisions moving, and nothing is a surprise at launch.' },
    { title: 'Launch & support', body: 'We set up hosting, domain, analytics and backups, then hand over logins and notes on how everything works. After launch we stay available for fixes, updates and the next phase.' },
  ];
  const tabs = $$('.steps [role="tab"]');
  const panel = $('#step-panel');
  const stepsList = $('.steps');
  const showStep = (i, focus) => {
    tabs.forEach((t, j) => {
      const on = i === j;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      t.classList.toggle('done', j < i);
    });
    stepsList.style.setProperty('--p', `${(i / (tabs.length - 1)) * 100}%`);
    $('[data-step-title]', panel).textContent = STEPS[i].title;
    $('[data-step-body]', panel).textContent = STEPS[i].body;
    panel.setAttribute('aria-labelledby', tabs[i].id);
    panel.classList.remove('swap'); void panel.offsetWidth; panel.classList.add('swap');
    if (focus) tabs[i].focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => showStep(i));
    t.addEventListener('keydown', e => {
      const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (k) { e.preventDefault(); showStep((i + k + tabs.length) % tabs.length, true); }
      if (e.key === 'Home') { e.preventDefault(); showStep(0, true); }
      if (e.key === 'End') { e.preventDefault(); showStep(tabs.length - 1, true); }
    });
  });

  /* ---------- Insights reader ---------- */
  const NOTES = [
    {
      meta: 'E-commerce · 4 min read',
      title: 'Put the filters in the URL',
      body: `
<p>When we built the catalogue for <b>KALAI House of Linen</b>, the filters — Women, Men, Sale, and the Work, Travel and Weekend collections — were written into the page address rather than held only in the browser’s memory.</p>
<p>It is a small decision with practical consequences:</p>
<ul>
<li><b>Links can be shared.</b> A customer can send a friend “the women’s sale items” on WhatsApp, and the friend sees exactly that view.</li>
<li><b>Marketing can link directly.</b> An Instagram post about travel pieces can point straight to the travel collection instead of the home page.</li>
<li><b>The back button works.</b> Customers who open a product and go back land on the same filtered list, not an unfiltered one.</li>
</ul>
<p>The cost is a little more care when the page loads: it has to read the address and rebuild the right view. For a catalogue where most visits begin from a shared link, that is a trade we would make every time.</p>`,
    },
    {
      meta: 'Design · 3 min read',
      title: 'One photograph, one accent colour',
      body: `
<p>For the <b>Shelvin Das</b> portfolio, the starting point was not a template but his portrait: low-key studio lighting, deep blacks and warm skin tones.</p>
<p>So the palette came from the photograph. The page is near-black so the image sits in it without a visible edge, and a single copper accent — taken from the warm highlights — marks the active navigation item, the section labels and the buttons. Everything else stays neutral.</p>
<p>Holding back to one accent does two jobs. It keeps attention on the person rather than the interface, and it makes the important actions — <b>Learn more</b> and <b>Get in touch</b> — easy to find without shouting.</p>
<p>For any portfolio, we suggest the same test: if the colours on the page would look strange next to the subject’s best photograph, they are the wrong colours.</p>`,
    },
    {
      meta: 'AI · 5 min read',
      title: 'Where AI actually helps a small business',
      body: `
<p>Language models are useful, but they are not the answer to every problem. When a client asks us about AI, we start by looking for repetitive work that involves reading or writing text.</p>
<p><b>Three jobs they handle well today:</b></p>
<ul>
<li><b>Answering from your own documents.</b> Staff or customers ask questions in plain language and get answers drawn from your policies, price lists or manuals, with the source shown.</li>
<li><b>Sorting and drafting.</b> Reading incoming enquiries, tagging them by type and urgency, and drafting a first reply for a person to check.</li>
<li><b>Pulling data out of documents.</b> Turning invoices, forms or PDFs into structured rows in a spreadsheet or database.</li>
</ul>
<p><b>Two we usually talk clients out of:</b></p>
<ul>
<li><b>Anything that must be exactly right every time</b> without a person reviewing it, such as pricing or legal wording sent straight to customers.</li>
<li><b>Problems a simple rule already solves.</b> If “send orders over RM 500 to a manager” covers it, a rule is cheaper, faster and easier to trust.</li>
</ul>
<p>Every AI feature we build has a way to measure whether it is working — usually a set of real examples it is checked against before and after launch.</p>`,
    },
  ];
  const reader = $('#reader');
  $$('[data-note]').forEach(btn => btn.addEventListener('click', () => {
    const n = NOTES[+btn.dataset.note];
    $('#reader-meta').textContent = n.meta;
    $('#reader-title').textContent = n.title;
    $('#reader-body').innerHTML = n.body; // static, authored content
    reader.scrollTop = 0;
    openDialog(reader);
  }));


  /* ---------- Services: accordion on phones ---------- */
  const phone = matchMedia('(max-width: 680px)');
  const services = $$('.service');
  const setService = (svc, open) => {
    svc.classList.toggle('open', open);
    $('.svc-toggle', svc).setAttribute('aria-expanded', String(open || !phone.matches));
  };
  const syncServices = () => services.forEach((svc, i) =>
    setService(svc, phone.matches ? svc.classList.contains('open') || (i === 0 && !services.some(x => x.classList.contains('open'))) : true));
  services.forEach(svc => $('.svc-toggle', svc).addEventListener('click', () => {
    if (!phone.matches) return;
    setService(svc, !svc.classList.contains('open'));
  }));
  const openServiceFromHash = () => {
    const t = location.hash && document.getElementById(location.hash.slice(1));
    if (t && t.classList.contains('service') && phone.matches) setService(t, true);
  };
  (phone.addEventListener ? phone.addEventListener('change', syncServices) : phone.addListener(syncServices));
  addEventListener('hashchange', openServiceFromHash);
  syncServices();
  openServiceFromHash();

  /* ---------- Contact details ---------- */
  const emailLink = $('[data-email-link]');
  if (CONFIG.email) {
    emailLink.closest('[data-email-row]').hidden = false;
    emailLink.href = `mailto:${CONFIG.email}`;
    emailLink.textContent = CONFIG.email;
  } else {
    emailLink.closest('[data-email-row]').hidden = true;
  }

  /* ---------- Contact form ---------- */
  const form = $('#contact-form');
  const status = $('#form-status');
  const submit = $('button[type="submit"]', form);
  const DRAFT_KEY = 'ww-contact-draft';

  const rules = {
    name: v => v.trim().length >= 2 || 'Please tell us your name.',
    email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'Please enter a valid email address.',
    message: v => v.trim().length >= 20 || 'A sentence or two (20+ characters) helps us reply properly.',
  };
  const check = field => {
    const rule = rules[field.name];
    if (!rule) return true;
    const res = rule(field.value);
    const err = $(`#e-${field.name}`);
    const ok = res === true;
    field.setAttribute('aria-invalid', String(!ok));
    if (ok) field.removeAttribute('aria-describedby'); else field.setAttribute('aria-describedby', err.id);
    err.textContent = ok ? '' : res;
    return ok;
  };
  $$('input, textarea', form).forEach(f => {
    f.addEventListener('blur', () => f.value && check(f));
    f.addEventListener('input', () => {
      if (f.getAttribute('aria-invalid') === 'true') check(f);
      saveDraft();
    });
  });

  // Keep an unsent draft in this browser only
  function saveDraft() {
    try {
      const d = Object.fromEntries(new FormData(form));
      delete d.website;
      localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
    } catch (_) {}
  }
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
    if (d) for (const [k, v] of Object.entries(d)) {
      const el = form.elements[k];
      if (!el) continue;
      if (el instanceof RadioNodeList) { const r = [...el].find(x => x.value === v); if (r) r.checked = true; }
      else el.value = v;
    }
  } catch (_) {}

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const showStatus = (html, isError) => {
    status.hidden = false;
    status.className = 'form-status' + (isError ? ' error' : '');
    status.innerHTML = html;
    status.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
  };
  const composed = d =>
    `Name: ${d.name}\nEmail: ${d.email}\nCompany: ${d.company || '—'}\nNeed: ${d.type}\n\n${d.message}`;

  const fallback = (d, lead) => {
    const subject = `Project enquiry: ${d.type} — ${d.name}`;
    const mail = CONFIG.email
      ? `mailto:${CONFIG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(composed(d))}`
      : '';
    const waText = encodeURIComponent(`Hi The Finishers team, this is ${d.name}.\n\n${composed(d)}`);
    const wa = `<a class="btn btn-wa" href="https://wa.me/${CONFIG.whatsapp}?text=${waText}" target="_blank" rel="noopener">Send on WhatsApp</a>`;
    showStatus(`
      <b>${esc(lead)}</b>
      Your message has not been sent yet. Send it on WhatsApp — it opens with your details already written${CONFIG.email ? `, or email it to <a href="mailto:${esc(CONFIG.email)}">${esc(CONFIG.email)}</a>` : ''}.
      <div class="row">
        ${wa}
        ${mail ? `<a class="btn btn-outline" href="${esc(mail)}">Open in email app</a>` : ''}
        <button class="btn btn-outline" type="button" data-copy>Copy message</button>
      </div>`);
    const copyBtn = $('[data-copy]', status);
    copyBtn.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(composed(d)); copyBtn.textContent = 'Copied'; }
      catch (_) { copyBtn.textContent = 'Copy failed — select the text manually'; }
    });
  };

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const fields = ['name', 'email', 'message'].map(n => form.elements[n]);
    const results = fields.map(check);
    if (results.includes(false)) { fields[results.indexOf(false)].focus(); return; }
    if (form.elements.website.value) return; // honeypot: likely a bot

    const d = Object.fromEntries(new FormData(form));
    delete d.website;

    if (!CONFIG.endpoint) {
      fallback(d, 'Almost there — choose how to send it.');
      return;
    }

    submit.disabled = true;
    const label = submit.innerHTML;
    submit.textContent = 'Sending…';
    try {
      const res = await fetch(CONFIG.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ...d, _subject: `Project enquiry: ${d.type} — ${d.name}` }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      form.reset();
      try { localStorage.removeItem(DRAFT_KEY); } catch (_) {}
      showStatus(`<b>Thanks, ${esc(d.name.split(' ')[0])} — your message has been sent.</b>We will reply to ${esc(d.email)}.`);
    } catch (_) {
      fallback(d, 'We could not send your message just now.');
    } finally {
      submit.disabled = false;
      submit.innerHTML = label;
    }
  });
}
