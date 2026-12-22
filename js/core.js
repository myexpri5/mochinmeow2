/* ============================================================
   mochi n meow · staff portal — shared core
   Settings, storage, auth, attendance helpers, UI + motion
   ============================================================ */
(function () {
  'use strict';

  /* ---------- 1. SETTINGS (edit these) ---------- */
  const CONFIG = {
    shop: {
      name: 'mochi n meow',
      tagline: 'Healthy paws and happy hearts',
      address: 'Rangoli Hall, B-9/1, I.T.I. More, Block B, Kalyani',
      phone: '9830156503'
    },
    // Leave requests are emailed here
    ownerEmail: 'themochinmeow@gmail.com',
    // Admin panel login (change these!)
    admin: { user: 'admin', pass: 'admin' },
    // Your existing Google Sheet (Apps Script) — every check-in / check-out is also sent here
    sheetUrl: 'https://script.google.com/macros/s/AKfycbyQ6XPkHXgEHmuSkc1lIY0FUGGamJoce5Js--r5ECHYgsooLVGQKkQgrBc0aSo387gpsQ/exec',
    shiftStart: '10:00',   // 24h format (duty start)
    shiftEnd: '19:00',     // 24h format (duty end)
    graceMinutes: 15,      // check-in after shiftStart + grace = "Late"
    weeklyOff: [0],        // 0 = Sunday, 1 = Monday ... 6 = Saturday
    sessionHours: 12       // auto sign-out after this many hours
  };

  /* ---------- 2. STORAGE (localStorage with safe fallback) ---------- */
  const mem = {};
  const LS = {
    get(k, d) {
      try { const v = localStorage.getItem(k); if (v !== null) return JSON.parse(v); } catch (e) {}
      return k in mem ? mem[k] : d;
    },
    set(k, v) { mem[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k) { delete mem[k]; try { localStorage.removeItem(k); } catch (e) {} }
  };

  // Duty timing saved from the admin panel overrides the defaults above
  CONFIG.defaults = { shiftStart: CONFIG.shiftStart, shiftEnd: CONFIG.shiftEnd, graceMinutes: CONFIG.graceMinutes, weeklyOff: CONFIG.weeklyOff.slice() };
  (function () { const o = LS.get('mnm_settings', null); if (!o || typeof o !== 'object') return;
    if (/^\d{2}:\d{2}$/.test(o.shiftStart)) CONFIG.shiftStart = o.shiftStart;
    if (/^\d{2}:\d{2}$/.test(o.shiftEnd)) CONFIG.shiftEnd = o.shiftEnd;
    if (Number.isInteger(o.graceMinutes) && o.graceMinutes >= 0 && o.graceMinutes <= 180) CONFIG.graceMinutes = o.graceMinutes;
    if (Array.isArray(o.weeklyOff) && o.weeklyOff.every(n => Number.isInteger(n) && n >= 0 && n <= 6)) CONFIG.weeklyOff = o.weeklyOff; })();

  /* ---------- 3. DATE HELPERS ---------- */
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fromYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const startOfDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const fmtTime = iso => iso ? new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }) : '—';
  const fmtDate = (d, o) => (typeof d === 'string' ? fromYmd(d) : d).toLocaleDateString('en-IN', o || { day: 'numeric', month: 'short', year: 'numeric' });
  const fmtDur = ms => { const m = Math.max(0, Math.floor(ms / 60000)); return `${Math.floor(m / 60)}h ${pad(m % 60)}m`; };
  const isOff = d => CONFIG.weeklyOff.includes(d.getDay());
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  /* ---------- 4. ICONS ---------- */
  const P = {
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
    cal: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 10h18M9 16l2 2 4-4"/>',
    plane: '<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/>',
    out: '<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M3 3l18 18"/><path d="M10.6 10.6a3 3 0 004.2 4.2M9.9 5.2A9.8 9.8 0 0112 5c6 0 10 7 10 7a17 17 0 01-3.2 4M6.1 6.1A17 17 0 002 12s4 7 10 7a9.7 9.7 0 004-.9"/>',
    paw: '<circle cx="5.5" cy="10" r="1.9"/><circle cx="9.5" cy="5.5" r="1.9"/><circle cx="14.5" cy="5.5" r="1.9"/><circle cx="18.5" cy="10" r="1.9"/><path d="M12 11c-3.2 0-5.5 3-5.5 5.4 0 2 1.7 2.6 3 2.6 1 0 1.6-.4 2.5-.4s1.5.4 2.5.4c1.3 0 3-.6 3-2.6C17.5 14 15.2 11 12 11z"/>',
    chevL: '<path d="M15 18l-6-6 6-6"/>',
    chevR: '<path d="M9 18l6-6-6-6"/>',
    down: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 7l9 6 9-6"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 018 0v3"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    users: '<path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
    x: '<path d="M18 6L6 18M6 6l12 12"/>',
    inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13L22 12v6a2 2 0 01-2 2H4a2 2 0 01-2-2v-6z"/>'
  };
  const icon = (n, cls) => `<svg class="${cls || 'ico'}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;

  /* ---------- 5. AUTH ---------- */
  const rnd = (n = 16) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a, b => b.toString(16).padStart(2, '0')).join(''); };
  async function hash(pw, salt) {
    try {
      if (window.crypto && crypto.subtle) {
        const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
        const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations: 60000, hash: 'SHA-256' }, key, 256);
        return Array.from(new Uint8Array(bits), b => b.toString(16).padStart(2, '0')).join('');
      }
    } catch (e) {}
    let h = 5381; const s = salt + pw; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return 'x' + (h >>> 0).toString(16);
  }
  const users = () => LS.get('mnm_users', []);
  const current = () => {
    const s = LS.get('mnm_session', null);
    if (!s) return null;
    if (Date.now() - s.t > CONFIG.sessionHours * 3600 * 1000) { LS.del('mnm_session'); return null; }
    if (s.admin) return null;
    return users().find(u => u.id === s.id) || null;
  };
  const isAdmin = () => { const s = LS.get('mnm_session', null); return !!(s && s.admin && Date.now() - s.t <= CONFIG.sessionHours * 3600 * 1000); };
  async function register({ name, email, phone, role, password }) {
    email = email.trim().toLowerCase();
    if (users().some(u => u.email === email)) throw new Error('This email is already registered. Please log in instead.');
    const salt = rnd();
    const u = { id: 'u' + Date.now().toString(36) + rnd(3), name: name.trim(), email, phone: phone.trim(), role: (role || '').trim(), joined: ymd(new Date()), salt, hash: await hash(password, salt) };
    LS.set('mnm_users', users().concat(u));
    LS.set('mnm_returning', 1);
    LS.set('mnm_last_email', email);
    return u;
  }
  async function login(email, password) {
    email = email.trim().toLowerCase();
    if (email === String(CONFIG.admin.user).toLowerCase()) {
      if (password !== CONFIG.admin.pass) throw new Error('Incorrect username or password.');
      LS.set('mnm_session', { admin: true, t: Date.now() });
      return { admin: true };
    }
    const u = users().find(x => x.email === email);
    if (!u || (await hash(password, u.salt)) !== u.hash) throw new Error('Incorrect email or password.');
    LS.set('mnm_session', { id: u.id, t: Date.now() });
    LS.set('mnm_returning', 1);
    LS.set('mnm_last_email', email);
    return u;
  }
  async function setPassword(id, password) {
    const salt = rnd(); const hs = await hash(password, salt);
    LS.set('mnm_users', users().map(u => u.id === id ? Object.assign({}, u, { salt, hash: hs }) : u));
  }
  function removeUser(id) {
    LS.set('mnm_users', users().filter(u => u.id !== id));
    const a = LS.get('mnm_att', {}); delete a[id]; LS.set('mnm_att', a);
    LS.set('mnm_leaves', LS.get('mnm_leaves', []).filter(l => l.userId !== id));
  }
  const logout = () => { LS.del('mnm_session'); go('login.html'); };
  const isReturning = () => !!LS.get('mnm_returning', 0) || users().length > 0;
  function guard() { const u = current(); if (!u) { location.replace('login.html'); return null; } return u; }

  /* ---------- 6. ATTENDANCE ---------- */
  const attMap = uid => (LS.get('mnm_att', {})[uid]) || {};
  function saveAtt(uid, map) { const all = LS.get('mnm_att', {}); all[uid] = map; LS.set('mnm_att', all); }
  const leaves = uid => LS.get('mnm_leaves', []).filter(l => l.userId === uid);
  function saveLeaves(list) { LS.set('mnm_leaves', list); }
  const allLeaves = () => LS.get('mnm_leaves', []);

  async function syncSheet(name, action) {
    try {
      const fd = new FormData(); fd.append('EmployeeName', name); fd.append('Action', action);
      const r = await fetch(CONFIG.sheetUrl, { method: 'POST', body: fd });
      const j = await r.json();
      return j && j.result === 'success';
    } catch (e) { return false; }
  }
  async function punch(user, kind) {
    const map = attMap(user.id), k = ymd(new Date()), now = new Date().toISOString();
    if (kind === 'in') {
      if (map[k] && map[k].in) throw new Error('You have already checked in today.');
      map[k] = { in: now, out: null, sync: {} };
    } else {
      if (!map[k] || !map[k].in) throw new Error('Please check in first.');
      if (map[k].out) throw new Error('You have already checked out today.');
      map[k].out = now;
    }
    saveAtt(user.id, map);
    const ok = await syncSheet(user.name, kind === 'in' ? 'Login' : 'Logout');
    const m2 = attMap(user.id); m2[k].sync = m2[k].sync || {}; m2[k].sync[kind] = ok; saveAtt(user.id, m2);
    return { rec: m2[k], synced: ok };
  }
  function shiftLimit(d) { const [h, m] = CONFIG.shiftStart.split(':').map(Number); const x = new Date(d); x.setHours(h, m + CONFIG.graceMinutes, 0, 0); return x; }
  function leaveOn(uid, d) {
    const k = ymd(d);
    return leaves(uid).find(l => l.status !== 'Cancelled' && l.status !== 'Rejected' && l.from <= k && k <= l.to) || null;
  }
  function dayInfo(user, d) {
    const k = ymd(d), today = startOfDay(new Date()), rec = attMap(user.id)[k] || null, lv = leaveOn(user.id, d);
    let status;
    if (rec && rec.in) status = new Date(rec.in) > shiftLimit(new Date(rec.in)) ? 'late' : 'present';
    else if (d > today) status = 'future';
    else if (lv) status = 'leave';
    else if (isOff(d)) status = 'off';
    else if (k < user.joined) status = 'na';
    else if (+d === +today) status = 'pending';
    else status = 'absent';
    const ms = rec && rec.in ? (rec.out ? new Date(rec.out) - new Date(rec.in) : (k === ymd(new Date()) ? Date.now() - new Date(rec.in) : 0)) : 0;
    return { date: d, key: k, status, rec, leave: lv, ms };
  }
  function monthInfo(user, y, m) {
    const n = new Date(y, m + 1, 0).getDate(), days = [];
    for (let i = 1; i <= n; i++) days.push(dayInfo(user, new Date(y, m, i)));
    const c = s => days.filter(d => d.status === s).length;
    const present = c('present'), late = c('late'), leave = c('leave'), absent = c('absent');
    const attended = present + late, expected = attended + absent;
    const ms = days.reduce((a, d) => a + d.ms, 0);
    const ins = days.filter(d => d.rec && d.rec.in).map(d => { const t = new Date(d.rec.in); return t.getHours() * 60 + t.getMinutes(); });
    const avgIn = ins.length ? Math.round(ins.reduce((a, b) => a + b, 0) / ins.length) : null;
    return { days, present, late, leave, absent, attended, pct: expected ? Math.round(attended / expected * 100) : (attended ? 100 : 0), ms, avgIn };
  }
  const fmtMin = m => { const h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? 'PM' : 'AM'; return `${pad(h % 12 || 12)}:${pad(mm)} ${ap}`; };

  /* ---------- 7. UI: theme, toast, nav ---------- */
  function setTheme(t) { document.documentElement.dataset.theme = t; LS.set('mnm_theme', t); $$('[data-theme-btn]').forEach(b => { b.innerHTML = icon(t === 'dark' ? 'sun' : 'moon'); b.setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'); }); }
  function themeBtn() { const b = document.createElement('button'); b.className = 'icon-btn'; b.setAttribute('data-theme-btn', ''); b.onclick = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); return b; }

  function toast(msg, type) {
    let box = $('.toasts'); if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    const t = document.createElement('div'); t.className = 'toast glass ' + (type || ''); t.innerHTML = `<i></i><span>${esc(msg)}</span>`; box.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, 4200);
  }
  function go(url) { document.body.classList.add('leaving'); setTimeout(() => { location.href = url; }, 200); }
  function wireLinks() {
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href]'); if (!a) return;
      const h = a.getAttribute('href');
      if (e.metaKey || e.ctrlKey || e.shiftKey || a.target || !h || h.startsWith('#') || h.startsWith('mailto:') || /^https?:/.test(h)) return;
      e.preventDefault(); go(h);
    });
  }

  function shell(active) {
    const u = guard(); if (!u) return null;
    const items = [['dashboard.html', 'home', 'Dashboard', 'dashboard'], ['attendance.html', 'cal', 'Attendance', 'attendance'], ['leave.html', 'plane', 'Apply leave', 'leave']];
    const ini = u.name.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
    const side = $('#side');
    side.className = 'side glass';
    side.innerHTML = `
      <a class="brand" href="dashboard.html"><img src="assets/logo.png" alt=""><div><b>${esc(CONFIG.shop.name)}</b><small>Staff portal</small></div></a>
      <nav aria-label="Main">${items.map(i => `<a href="${i[0]}" class="${i[3] === active ? 'active' : ''}" ${i[3] === active ? 'aria-current="page"' : ''}>${icon(i[1])}<span>${i[2]}</span></a>`).join('')}</nav>
      <div class="side-foot">
        <div class="me"><span class="avatar">${esc(ini)}</span><div><b>${esc(u.name)}</b><small>${esc(u.role || 'Team member')}</small></div></div>
        <div class="side-actions"><span id="themeSlot"></span><button class="btn btn-ghost btn-sm" id="logoutBtn">${icon('out')} Logout</button></div>
      </div>`;
    const ts = $('#themeSlot'); const tb = themeBtn(); ts.replaceWith(tb);
    $('#logoutBtn').onclick = logout;
    // mobile top bar
    const main = $('.main');
    const top = document.createElement('div'); top.className = 'topbar glass';
    top.innerHTML = `<a class="brand" href="dashboard.html"><img src="assets/logo.png" alt=""><div><b>${esc(CONFIG.shop.name)}</b><small>Hi, ${esc(u.name.split(' ')[0])}</small></div></a><div class="acts"><span id="themeSlot2"></span><button class="icon-btn" id="logoutBtn2" aria-label="Logout">${icon('out')}</button></div>`;
    main.prepend(top);
    $('#themeSlot2').replaceWith(themeBtn()); $('#logoutBtn2').onclick = logout;
    setTheme(document.documentElement.dataset.theme || 'dark');
    return u;
  }

  function adminShell(tabs) {
    if (!isAdmin()) { location.replace('login.html'); return false; }
    const side = $('#side'); side.className = 'side glass';
    side.innerHTML = `
      <a class="brand" href="admin.html"><img src="assets/logo.png" alt=""><div><b>${esc(CONFIG.shop.name)}</b><small>Admin panel</small></div></a>
      <nav aria-label="Admin">${tabs.map(t => `<a href="#${t.id}" data-tab="${t.id}">${icon(t.icon)}<span>${t.label}</span><em class="badge" data-badge="${t.id}" hidden></em></a>`).join('')}</nav>
      <div class="side-foot">
        <div class="me"><span class="avatar">${icon('shield')}</span><div><b>Administrator</b><small>Owner access</small></div></div>
        <div class="side-actions"><span id="themeSlot"></span><button class="btn btn-ghost btn-sm" id="logoutBtn">${icon('out')} Logout</button></div>
      </div>`;
    $('#themeSlot').replaceWith(themeBtn()); $('#logoutBtn').onclick = logout;
    const top = document.createElement('div'); top.className = 'topbar glass';
    top.innerHTML = `<a class="brand" href="admin.html"><img src="assets/logo.png" alt=""><div><b>${esc(CONFIG.shop.name)}</b><small>Admin panel</small></div></a><div class="acts"><span id="themeSlot2"></span><button class="icon-btn" id="logoutBtn2" aria-label="Logout">${icon('out')}</button></div>`;
    $('.main').prepend(top); $('#themeSlot2').replaceWith(themeBtn()); $('#logoutBtn2').onclick = logout;
    setTheme(document.documentElement.dataset.theme || 'dark');
    return true;
  }

  /* ---------- 8. MOTION ---------- */
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function background() {
    const bg = document.createElement('div'); bg.className = 'bg'; bg.innerHTML = '<div class="blob b1"></div><div class="blob b2"></div><div class="blob b3"></div>';
    document.body.prepend(bg);
    if (reduce) return;
    const c = document.createElement('canvas'); c.className = 'paws'; document.body.prepend(c);
    const x = c.getContext('2d'); let w, h, dpr, mx = 0, my = 0; const list = [];
    const size = () => { dpr = Math.min(devicePixelRatio || 1, 2); w = innerWidth; h = innerHeight; c.width = w * dpr; c.height = h * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const mk = (init) => ({ x: Math.random() * w, y: init ? Math.random() * h : h + 60, s: 14 + Math.random() * 30, r: Math.random() * 6.28, vr: (Math.random() - .5) * .006, vy: .15 + Math.random() * .4, vx: (Math.random() - .5) * .2, a: .05 + Math.random() * .1, pk: Math.random() < .4, z: .3 + Math.random() * .7 });
    size(); const n = Math.min(26, Math.floor(innerWidth / 55)); for (let i = 0; i < n; i++) list.push(mk(true));
    addEventListener('resize', size);
    addEventListener('mousemove', e => { mx = (e.clientX / innerWidth - .5); my = (e.clientY / innerHeight - .5); }, { passive: true });
    const el = (cx, cy, rx, ry) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 6.2832); x.fill(); };
    function draw(p) {
      x.save(); x.translate(p.x + mx * 40 * p.z, p.y + my * 40 * p.z); x.rotate(p.r); x.globalAlpha = p.a;
      const light = document.documentElement.dataset.theme === 'light';
      x.fillStyle = p.pk ? (light ? '#e0348a' : '#ff7ab8') : (light ? '#7a3fd1' : '#b583ff');
      const s = p.s; el(0, s * .32, s * .46, s * .36); el(-s * .5, -s * .08, s * .15, s * .21); el(-s * .19, -s * .42, s * .15, s * .21); el(s * .19, -s * .42, s * .15, s * .21); el(s * .5, -s * .08, s * .15, s * .21);
      x.restore();
    }
    (function loop() {
      x.clearRect(0, 0, w, h);
      list.forEach((p, i) => { p.y -= p.vy; p.x += p.vx; p.r += p.vr; if (p.y < -70) list[i] = mk(false); draw(p); });
      requestAnimationFrame(loop);
    })();
  }

  function reveal() {
    const els = $$('[data-reveal]'); if (!els.length) return;
    if (reduce || !('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
    els.forEach(e => io.observe(e));
  }
  function countUp(el, to, dur, fmt) {
    to = Number(to) || 0; fmt = fmt || (v => Math.round(v));
    if (reduce) { el.textContent = fmt(to); return; }
    const t0 = performance.now(); dur = dur || 1100;
    (function f(t) { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = fmt(to * e); if (p < 1) requestAnimationFrame(f); })(t0);
  }
  function tilt() {
    if (reduce) return;
    $$('[data-tilt]').forEach(el => {
      el.addEventListener('mousemove', e => { const r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5; el.style.transform = `perspective(800px) rotateX(${(-py * 7).toFixed(2)}deg) rotateY(${(px * 9).toFixed(2)}deg) translateY(-4px)`; });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; });
    });
  }
  function setRing(el, pct) { const fg = $('.fg', el); if (fg) requestAnimationFrame(() => requestAnimationFrame(() => { fg.style.strokeDashoffset = 326.7 * (1 - Math.max(0, Math.min(100, pct)) / 100); })); }

  function boot() {
    setTheme(document.documentElement.dataset.theme || 'dark');
    background(); reveal(); tilt(); wireLinks();
    $$('[data-theme-slot]').forEach(s => s.replaceWith(themeBtn()));
    setTheme(document.documentElement.dataset.theme || 'dark');
  }

  window.MNM = { CONFIG, LS, $, $$, esc, icon, pad, ymd, fromYmd, startOfDay, fmtTime, fmtDate, fmtDur, fmtMin, isOff,
    users, current, register, login, logout, isReturning, guard, shell, go, isAdmin, adminShell, setPassword, removeUser,
    allAtt: () => LS.get('mnm_att', {}),
    attMap, punch, dayInfo, monthInfo, leaves, allLeaves, saveLeaves, leaveOn, syncSheet,
    toast, countUp, setRing, setTheme, themeBtn, boot, reduce };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
