/* =============================================
   THE TABOR MARKET — main.js
   Performance-optimised animation suite
   ============================================= */

const $ = (s, ctx = document) => ctx.querySelector(s);
const $$ = (s, ctx = document) => [...ctx.querySelectorAll(s)];
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, min, max) => Math.min(Math.max(v, min), max);
const rand = (a, b) => Math.random() * (b - a) + a;
const randInt = (a, b) => Math.floor(rand(a, b));
const REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE_POINTER = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;


// ── 1. HERO PARTICLE / FOG CANVAS ─────────────
(function heroCanvas() {
  const canvas = document.getElementById('fog');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W, H, particles, bloodDrops, time = 0, animating = true;

  function resize() {
    W = canvas.width = canvas.offsetWidth;
    H = canvas.height = canvas.offsetHeight;
    initParticles();
  }

  function Particle() { this.reset(true); }
  Particle.prototype.reset = function (initial = false) {
    this.x = rand(0, W);
    this.y = initial ? rand(0, H) : rand(H * 0.6, H);
    this.r = rand(120, 280);
    this.alpha = rand(0.015, 0.05);
    this.vx = rand(-0.15, 0.15);
    this.vy = rand(-0.25, -0.06);
    this.life = initial ? randInt(0, 300) : 0;
    this.maxLife = randInt(350, 700);
    this.hue = rand(260, 300);
  };

  function BloodDrop() { this.reset(); }
  BloodDrop.prototype.reset = function () {
    this.x = rand(0, W);
    this.y = rand(-20, H * 0.3);
    this.vy = rand(0.4, 1.0);
    this.vx = rand(-0.15, 0.15);
    this.r = rand(2, 5);
    this.alpha = rand(0.3, 0.65);
    this.life = 0;
    this.maxLife = randInt(200, 500);
    this.trail = [];
  };

  function initParticles() {
    // Reduced from 28/12 to 18/7
    particles = Array.from({ length: 18 }, () => new Particle());
    bloodDrops = Array.from({ length: 7 }, () => new BloodDrop());
  }

  function draw() {
    if (!animating) return;
    time++;
    ctx.clearRect(0, 0, W, H);

    const bgPulse = Math.sin(time * 0.005) * 0.1 + 0.5;
    const bg = ctx.createRadialGradient(W * 0.5, H * bgPulse, 0, W * 0.5, H * 0.5, W * 0.9);
    bg.addColorStop(0, 'rgba(42, 24, 69, 0.5)');
    bg.addColorStop(0.5, 'rgba(26, 15, 46, 0.3)');
    bg.addColorStop(1, 'rgba(13, 8, 24, 0)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    particles.forEach(p => {
      p.life++;
      if (p.life > p.maxLife) { p.reset(); return; }
      const prog = p.life / p.maxLife;
      const ease = Math.sin(prog * Math.PI);
      const wobble = Math.sin(time * 0.008 + p.x) * 12;

      const g = ctx.createRadialGradient(p.x + wobble, p.y, 0, p.x + wobble, p.y, p.r);
      g.addColorStop(0, `hsla(${p.hue}, 60%, 40%, ${p.alpha * ease})`);
      g.addColorStop(0.5, `hsla(${p.hue}, 40%, 20%, ${p.alpha * ease * 0.4})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.beginPath();
      ctx.arc(p.x + wobble, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();

      p.x += p.vx;
      p.y += p.vy;
    });

    bloodDrops.forEach(d => {
      d.life++;
      if (d.life > d.maxLife) { d.reset(); return; }
      d.x += d.vx;
      d.y += d.vy;
      d.trail.push({ x: d.x, y: d.y, a: d.alpha });
      if (d.trail.length > 8) d.trail.shift();

      d.trail.forEach((pt, i) => {
        const ta = (i / d.trail.length) * d.alpha * 0.5;
        const tr = d.r * (i / d.trail.length) * 0.7;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, Math.max(tr, 0.5), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(139, 0, 0, ${ta})`;
        ctx.fill();
      });

      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(160, 0, 0, ${d.alpha})`;
      ctx.fill();
    });

    requestAnimationFrame(draw);
  }

  // Pause canvas when hero is off screen
  const heroObs = new IntersectionObserver(entries => {
    animating = entries[0].isIntersecting;
    if (animating) draw();
  }, { threshold: 0 });
  heroObs.observe(canvas);

  window.addEventListener('resize', resize, { passive: true });
  resize();
  if (REDUCED) { draw(); animating = false; }   // one still frame, no loop
  else draw();
})();


// ── 2. MOUSE PARALLAX ─────────────────────────
(function mouseParallax() {
  let mx = 0, my = 0, cx = 0, cy = 0, heroVisible = true;
  const hero = $('.hero-inner');
  const heroSection = $('.hero');
  if (!hero || !heroSection || REDUCED || !FINE_POINTER) return;

  const obs = new IntersectionObserver(entries => {
    heroVisible = entries[0].isIntersecting;
  }, { threshold: 0 });
  obs.observe(heroSection);

  document.addEventListener('mousemove', e => {
    if (!heroVisible) return;
    mx = (e.clientX / window.innerWidth - 0.5) * 2;
    my = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  function tick() {
    if (heroVisible) {
      cx = lerp(cx, mx, 0.06);
      cy = lerp(cy, my, 0.06);
      hero.style.transform = `translate(${cx * 18}px, ${cy * 10}px)`;
    }
    requestAnimationFrame(tick);
  }
  tick();
})();


// ── 3. MAGNETIC BUTTONS ────────────────────────
(function magneticButtons() {
  if (REDUCED || !FINE_POINTER) return;
  $$('.hero-btn, .nav-cta, .join-btn').forEach(btn => {
    let bx = 0, by = 0;
    btn.addEventListener('mousemove', e => {
      const rect = btn.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height / 2);
      bx = lerp(bx, dx * 0.28, 0.15);
      by = lerp(by, dy * 0.28, 0.15);
      btn.style.transform = `translate(${bx}px, ${by}px) scale(1.04)`;
    });
    btn.addEventListener('mouseleave', () => {
      bx = 0; by = 0;
      btn.style.transform = 'translate(0,0) scale(1)';
      btn.style.transition = 'transform 0.4s cubic-bezier(.23,1,.32,1)';
      setTimeout(() => btn.style.transition = '', 400);
    });
  });
})();


// ── 4/5. Glitch text + scroll reveal → now in enhance.js (GSAP / scramble)


// ── 6. LIVE MEMBER COUNT ──────────────────────
// Pulls the real member count from Discord's public invite endpoint and
// refreshes it while the page is open. If Discord can't be reached the
// last known value (or FALLBACK) is shown, so the stat never breaks.
(function memberCount() {
  const statRow = $('.hero-stat-row');
  if (!statRow) return;

  const INVITE_CODE = 'wPSBreufM5';          // discord.gg/wPSBreufM5
  const FALLBACK    = 12000;                 // shown if Discord is unreachable
  const REFRESH_MS  = 5 * 60 * 1000;         // re-check every 5 minutes
  const CACHE_KEY   = 'ttm_member_count';
  const CACHE_MS    = 5 * 60 * 1000;

  const countEl = document.createElement('span');
  countEl.className = 'stat stat--live';
  countEl.innerHTML = '<strong>Members</strong><span class="count-num" aria-live="off">0</span>+';
  statRow.appendChild(countEl);
  const numEl = countEl.querySelector('.count-num');

  let shown = 0;
  const fmt = n => Math.floor(n).toLocaleString();

  function animateTo(to, duration = 2200) {
    const from = shown;
    if (REDUCED || from === to) { shown = to; numEl.textContent = fmt(to); return; }
    let start = null;
    function step(ts) {
      if (!start) start = ts;
      const prog = Math.min((ts - start) / duration, 1);
      const eased = 1 - Math.pow(1 - prog, 3);
      shown = from + (to - from) * eased;
      numEl.textContent = fmt(shown);
      if (prog < 1) requestAnimationFrame(step); else shown = to;
    }
    requestAnimationFrame(step);
  }

  function readCache() {
    try {
      const c = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
      if (c && Date.now() - c.t < CACHE_MS && c.n > 0) return c.n;
    } catch (e) {}
    return null;
  }

  async function fetchCount() {
    const cached = readCache();
    if (cached) return cached;
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 6000);
      const res = await fetch('https://discord.com/api/v9/invites/' + INVITE_CODE + '?with_counts=true', { signal: ctrl.signal });
      clearTimeout(timer);
      if (!res.ok) return null;
      const data = await res.json();
      const n = Number(data.approximate_member_count);
      if (!Number.isFinite(n) || n <= 0) return null;
      try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ n, t: Date.now() })); } catch (e) {}
      return n;
    } catch (e) { return null; }
  }

  let latest = FALLBACK;
  const firstFetch = fetchCount().then(n => { if (n) latest = n; });

  // Count up the first time the stat row scrolls into view, using the real number.
  const obs = new IntersectionObserver(async entries => {
    if (!entries[0].isIntersecting) return;
    obs.disconnect();
    await Promise.race([firstFetch, new Promise(r => setTimeout(r, 1500))]);
    animateTo(latest);
  }, { threshold: 0.5 });
  obs.observe(statRow);

  // Keep it fresh while the tab is open and visible.
  setInterval(async () => {
    if (document.hidden) return;
    try { sessionStorage.removeItem(CACHE_KEY); } catch (e) {}
    const n = await fetchCount();
    if (n && n !== latest) { latest = n; animateTo(n, 1200); }
  }, REFRESH_MS);
})();


// ── 7. BLOOD SPLATTER ON CLICK ────────────────
(function bloodSplatter() {
  if (REDUCED) return;
  document.addEventListener('click', e => {
    const count = randInt(6, 12);
    for (let i = 0; i < count; i++) {
      const drop = document.createElement('div');
      drop.className = 'blood-splat';
      const size = rand(4, 18);
      const angle = rand(0, Math.PI * 2);
      const dist = rand(10, 60);
      drop.style.cssText = `
        left:${e.clientX + Math.cos(angle) * dist}px;
        top:${e.clientY + Math.sin(angle) * dist}px;
        width:${size}px; height:${size}px;
        animation-duration:${rand(0.4, 0.9)}s;
        animation-delay:${rand(0, 0.1)}s;
      `;
      document.body.appendChild(drop);
      drop.addEventListener('animationend', () => drop.remove());
    }
  });
})();


// ── 8–11. Lore marquee, card tilt, nav hide/show, section parallax → now in enhance.js (GSAP + Lenis)


// ── 12. TYPING EFFECT ON HERO EYEBROW ────────
(function typingEffect() {
  const el = $('.hero-eyebrow');
  if (!el || REDUCED) return;
  const text = el.textContent.trim();
  el.textContent = '';
  el.style.opacity = '1';
  el.style.animation = 'none';
  let i = 0;

  const cursor = document.createElement('span');
  cursor.className = 'type-cursor';
  cursor.textContent = '|';
  el.appendChild(cursor);

  setTimeout(() => {
    const interval = setInterval(() => {
      if (i < text.length) {
        el.insertBefore(document.createTextNode(text[i]), cursor);
        i++;
      } else {
        clearInterval(interval);
        setTimeout(() => cursor.remove(), 1200);
      }
    }, 45);
  }, 600);
})();


// ── 13. FACTION TAG PULSE GLOW (CSS-driven) ───
(function factionGlow() {
  const style = document.createElement('style');
  style.textContent = `
    @keyframes volkPulse   { 0%,100% { box-shadow: 0 0 6px rgba(192,57,43,0.4); } 50% { box-shadow: 0 0 20px rgba(192,57,43,0.9); } }
    @keyframes ghostsPulse { 0%,100% { box-shadow: 0 0 6px rgba(74,144,164,0.4); } 50% { box-shadow: 0 0 20px rgba(74,144,164,0.9); } }
    @keyframes fenixPulse  { 0%,100% { box-shadow: 0 0 6px rgba(212,160,23,0.4); } 50% { box-shadow: 0 0 20px rgba(212,160,23,0.9); } }
    @keyframes zfPulse     { 0%,100% { box-shadow: 0 0 6px rgba(180,180,180,0.3); } 50% { box-shadow: 0 0 16px rgba(180,180,180,0.7); } }
    .faction-tag.volk   { animation: volkPulse 2.5s ease-in-out infinite; }
    .faction-tag.ghosts { animation: ghostsPulse 2.5s ease-in-out infinite; }
    .faction-tag.fenix  { animation: fenixPulse 2.5s ease-in-out infinite; }
    .faction-tag:not(.volk):not(.ghosts):not(.fenix) { animation: zfPulse 2.5s ease-in-out infinite; }
  `;
  document.head.appendChild(style);
})();


// ── 14. SOCIAL CARD RIPPLE ────────────────────
(function ripple() {
  $$('.social-card').forEach(card => {
    card.addEventListener('click', e => {
      const r = document.createElement('span');
      r.className = 'ripple-ring';
      const rect = card.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 2;
      r.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - rect.left - size/2}px;top:${e.clientY - rect.top - size/2}px`;
      card.appendChild(r);
      r.addEventListener('animationend', () => r.remove());
    });
  });
})();


// ── KEYBOARD FOCUS ────────────────────────────
document.addEventListener('keydown', e => { if (e.key === 'Tab') document.body.classList.add('keyboard-nav'); });
document.addEventListener('mousedown', () => document.body.classList.remove('keyboard-nav'));


// ── 15. BAN APPEAL MODAL + SUBMISSION ─────────
(function banAppeal() {
  // ⚠️ CONFIG — REQUIRED BEFORE THIS GOES LIVE ────────────────────────────
  // This site is static (no backend), so appeals are delivered straight to
  // Discord via a channel webhook. To wire it up:
  //   1. In Discord, go to the target channel's settings → Integrations →
  //      Webhooks → New Webhook.
  //   2. Point that channel at 1396199501076758600 (or create the webhook
  //      directly in that channel).
  //   3. Copy the Webhook URL and paste it below.
  // Until this is filled in, the form will show an error instead of a
  // fake "success" message.
  const APPEAL_WEBHOOK_URL = 'https://discord.com/api/webhooks/1547793786015580261/8nAs6D1t1a0AdTWI9ii7wsycovREgTlgnDwqcZxdfV3p3rWGWaNaPuKxNzw209vrh-U8';
  const APPEAL_CHANNEL_ID = '1396199501076758600';

  // ── Discord login (required before an appeal can be submitted) ──────────
  // Uses Discord's OAuth2 implicit grant (response_type=token) so no
  // backend / client secret is needed — safe for a static Discloud site.
  // ⚠️ In the Discord Developer Portal, under this app's OAuth2 settings,
  // make sure the exact redirect URI below is added to "Redirects":
  //   https://thetabormarket.com/
  // (and https://thetabormarket.is-a.dev/ too, if that domain is used)
  const DISCORD_CLIENT_ID = '1538322792200536115';
  const DISCORD_REDIRECT_URI = window.location.origin + '/';
  const DISCORD_AUTH_URL =
    'https://discord.com/api/oauth2/authorize' +
    '?client_id=' + encodeURIComponent(DISCORD_CLIENT_ID) +
    '&redirect_uri=' + encodeURIComponent(DISCORD_REDIRECT_URI) +
    '&response_type=token&scope=identify&state=ban_appeal&prompt=none';

  const STORAGE_KEY = 'ttm_discord_user';
  const PENDING_KEY = 'ttm_appeal_login_pending';

  const openBtn   = $('#appealOpenBtn');
  const overlay   = $('#appealModalOverlay');
  const closeBtn  = $('#appealModalClose');
  const loginGate = $('#appealLoginGate');
  const loginBtn  = $('#discordLoginBtn');
  const loginErrorEl = $('#appealLoginError');
  const form      = $('#appealForm');
  const formView  = $('#appealModalForm');
  const successView = $('#appealSuccess');
  const successCloseBtn = $('#appealSuccessClose');
  const errorEl   = $('#appealError');
  const submitBtn = $('#appealSubmitBtn');
  const loggedInTag = $('#appealDiscordTag');
  const loggedInAvatar = $('#appealDiscordAvatar');
  const logoutBtn = $('#appealLogoutBtn');
  if (!openBtn || !overlay || !form || !loginGate) return;

  function getStoredUser() {
    try { return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || 'null'); }
    catch { return null; }
  }

  function setStoredUser(user) {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  }

  function clearStoredUser() {
    sessionStorage.removeItem(STORAGE_KEY);
  }

  // Config for the ban-status lookup API (see utils/appealApi.js on the bot).
  const APPEAL_API_BASE = 'https://ttmbot.discloud.app';
  const APPEAL_API_KEY  = '34sdsd3asddfwserffgsfgedffgqw34rftgAWWDRWgAWRFT';
  let knownBanInfo = null; // { found, type, bannedAt } | null while unknown

  async function lookupBanType(uid) {
    knownBanInfo = null;
    try {
      const res = await fetch(`${APPEAL_API_BASE}/appeal/ban-status?uid=${encodeURIComponent(uid)}`, {
        headers: { 'x-api-key': APPEAL_API_KEY },
      });
      if (!res.ok) return;
      knownBanInfo = await res.json();
    } catch (err) {
      console.warn('[Ban Appeal] Could not look up ban type:', err);
    }
  }

  function showLoginStep() {
    loginGate.hidden = false;
    formView.hidden = true;
    successView.hidden = true;
    if (loginErrorEl) loginErrorEl.hidden = true;
  }

  function showFormStep(user) {
    loginGate.hidden = true;
    formView.hidden = false;
    successView.hidden = true;
    errorEl.hidden = true;
    form.reset();
    $('#appealUid').value = user.id;
    if (loggedInTag) loggedInTag.textContent = user.username ? `@${user.username}` : user.id;
    if (loggedInAvatar) {
      loggedInAvatar.src = user.avatar
        ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=64`
        : `https://cdn.discordapp.com/embed/avatars/${Number(user.discriminator || 0) % 5}.png`;
    }
    lookupBanType(user.id); // fire-and-forget; falls back to "Unknown" if it fails
    $('#appealBannedWhen')?.focus();
  }

  function openModal() {
    overlay.hidden = false;
    document.body.style.overflow = 'hidden';
    const user = getStoredUser();
    if (user) showFormStep(user);
    else showLoginStep();
  }

  function closeModal() {
    overlay.hidden = true;
    document.body.style.overflow = '';
  }

  openBtn.addEventListener('click', openModal);
  closeBtn.addEventListener('click', closeModal);
  successCloseBtn.addEventListener('click', closeModal);
  overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !overlay.hidden) closeModal();
  });

  loginBtn?.addEventListener('click', () => {
    sessionStorage.setItem(PENDING_KEY, '1');
    window.location.href = DISCORD_AUTH_URL;
  });

  logoutBtn?.addEventListener('click', () => {
    clearStoredUser();
    showLoginStep();
  });

  // Handle the redirect back from Discord: the access token comes back in
  // the URL fragment (#access_token=...&token_type=...&state=ban_appeal)
  (async function handleDiscordRedirect() {
    if (!window.location.hash.includes('access_token')) return;

    const params = new URLSearchParams(window.location.hash.slice(1));
    const token = params.get('access_token');
    const state = params.get('state');
    if (!token || state !== 'ban_appeal') return;

    // Clean the token out of the URL immediately so it's not left visible
    // or bookmarked.
    history.replaceState(null, '', window.location.pathname + window.location.search);

    try {
      const res = await fetch('https://discord.com/api/users/@me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(`Discord API responded with ${res.status}`);
      const user = await res.json();
      setStoredUser(user);
      sessionStorage.removeItem(PENDING_KEY);
      openModal();
    } catch (err) {
      console.error('[Ban Appeal] Discord login failed:', err);
      openModal();
      if (loginErrorEl) {
        loginErrorEl.textContent = 'Discord login failed. Please try again.';
        loginErrorEl.hidden = false;
      }
    }
  })();

  function showError(msg) {
    errorEl.textContent = msg;
    errorEl.hidden = false;
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    errorEl.hidden = true;

    const uid        = $('#appealUid').value.trim();
    const bannedWhen = $('#appealBannedWhen').value.trim();
    const reason      = $('#appealReason').value.trim();
    const changed     = $('#appealChanged').value.trim();
    const extra       = $('#appealExtra').value.trim();

    if (!/^\d{15,25}$/.test(uid)) {
      return showError('That doesn\'t look like a valid Discord UID. It should be a long string of numbers — see the "Watch how here" link above.');
    }
    if (!bannedWhen || !reason || !changed) {
      return showError('Please fill out all required questions before submitting.');
    }

    if (!APPEAL_WEBHOOK_URL) {
      return showError('Appeal submissions aren\'t configured yet — please contact staff directly in Discord instead.');
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending…';

    // Same staff roles the bot pings for in-Discord appeals (Owner + Admin).
    // Update these if your role IDs change.
    const APPEAL_PING_ROLE_IDS = ['1392282307414589542', '1221553065509916835', '1512653634629009498'];

    const discordUser = getStoredUser();
    const avatarUrl = discordUser?.avatar
      ? `https://cdn.discordapp.com/avatars/${uid}/${discordUser.avatar}.png?size=128`
      : `https://cdn.discordapp.com/embed/avatars/${Number(uid.slice(-1)) % 5}.png`;

    const banTypeText = knownBanInfo?.found
      ? (knownBanInfo.type === 'soft' ? '🟡 Soft Ban' : '🔴 Hard Ban')
      : 'Unknown — no active ban record found for this UID';

    const payload = {
      content: APPEAL_PING_ROLE_IDS.map(id => `<@&${id}>`).join(' '),
      allowed_mentions: { parse: [], roles: APPEAL_PING_ROLE_IDS },
      embeds: [{
        title: `📋 Ban Appeal — ${discordUser?.username ? '@' + discordUser.username : uid}`,
        color: 0xF59E0B,
        thumbnail: { url: avatarUrl },
        fields: [
          { name: 'UID', value: `\`${uid}\` — <@${uid}>`, inline: false },
          { name: '✅ Identity', value: 'Verified via Discord login', inline: true },
          { name: '🔒 Ban Type', value: banTypeText, inline: true },
          { name: '📅 When were you banned?', value: bannedWhen.slice(0, 256), inline: true },
          { name: '📝 Original Reason', value: 'Unknown — see bot ban record for this UID', inline: false },
          { name: '❓ Why appeal?', value: reason.slice(0, 1024) },
          { name: '🔄 What has changed?', value: changed.slice(0, 1024) },
          { name: '📌 Additional info', value: extra ? extra.slice(0, 1024) : '*None provided*' },
          { name: '🛠️ Staff action', value: `Run \`/ban appeal action:Approve uid:${uid}\` or \`/ban appeal action:Deny uid:${uid} reason:<reason>\` to action this appeal.` },
        ],
        footer: { text: 'Submitted via thetabormarket.com' },
        timestamp: new Date().toISOString(),
      }],
    };

    try {
      const res = await fetch(APPEAL_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`Webhook responded with ${res.status}`);

      formView.hidden = true;
      successView.hidden = false;
    } catch (err) {
      console.error('[Ban Appeal] submission failed:', err);
      showError('Something went wrong sending your appeal. Please try again, or contact staff directly in Discord.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'Finalize &amp; Send Appeal <span class="btn-arrow">→</span>';
    }
  });
})();