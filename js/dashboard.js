(function () {
  const M = MNM, { $, esc, icon, pad, fmtTime, fmtDur, fmtMin, fmtDate, ymd, CONFIG } = M;
  const u = M.shell('dashboard'); if (!u) return;

  // ---- header + live clock ----
  const hr = new Date().getHours();
  const greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  $('#hello').innerHTML = `${greet}, <span class="grad">${esc(u.name.split(' ')[0])}</span> 🐾`;
  $('#today').textContent = fmtDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const [sh, sm] = CONFIG.shiftStart.split(':').map(Number); $('#shift').textContent = fmtMin(sh * 60 + sm);
  const tick = () => { const n = new Date(); $('#clock').textContent = n.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }); $('#clockDate').textContent = n.toLocaleDateString('en-IN', { weekday: 'short' }); };
  tick(); setInterval(tick, 1000);

  // ---- punch card ----
  const btn = $('#punch'); let timerId = null;
  function renderPunch() {
    const info = M.dayInfo(u, new Date()), rec = info.rec;
    clearInterval(timerId);
    const state = !rec ? 'none' : rec.out ? 'done' : 'in';
    btn.className = 'punch-btn' + (state === 'in' ? ' out' : state === 'done' ? ' done' : '');
    btn.disabled = false;
    const off = M.isOff(new Date());
    if (state === 'none') {
      btn.innerHTML = `${icon('clock')}Check in`;
      $('#pstate').className = 'chip mute'; $('#pstate').textContent = off ? 'Weekly off' : 'Not checked in';
      $('#ptitle').textContent = 'Ready to start your day?';
      $('#pdesc').textContent = off ? 'Today is your weekly off, but you can still check in if you are working.' : `Tap the button when you arrive. Shift starts at ${fmtMin(sh * 60 + sm)}.`;
      $('#timer').textContent = '00:00:00';
    } else if (state === 'in') {
      btn.innerHTML = `${icon('out')}Check out`;
      $('#pstate').className = 'chip ' + (info.status === 'late' ? 'warn' : 'good'); $('#pstate').textContent = info.status === 'late' ? 'Working · checked in late' : 'Working · on time';
      $('#ptitle').textContent = 'You are checked in';
      $('#pdesc').textContent = 'Have a great shift! Don\'t forget to check out when you finish.';
      const t = () => { const s = Math.floor((Date.now() - new Date(rec.in)) / 1000); $('#timer').textContent = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s % 3600 / 60))}:${pad(s % 60)}`; };
      t(); timerId = setInterval(t, 1000);
    } else {
      btn.innerHTML = `${icon('check')}All done`;
      $('#pstate').className = 'chip good'; $('#pstate').textContent = 'Day complete';
      $('#ptitle').textContent = 'Great work today!';
      $('#pdesc').textContent = 'You have checked out. See you tomorrow 💜';
      const s = Math.floor((new Date(rec.out) - new Date(rec.in)) / 1000);
      $('#timer').textContent = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s % 3600 / 60))}:${pad(s % 60)}`;
    }
    $('#tin').textContent = rec ? fmtTime(rec.in) : '—';
    $('#tout').textContent = rec && rec.out ? fmtTime(rec.out) : '—';
    const sy = rec && rec.sync ? (state === 'done' ? rec.sync.out : rec.sync.in) : null;
    $('#tsync').innerHTML = !rec ? '—' : sy === true ? '<span style="color:var(--good)">Synced ✓</span>' : sy === false ? '<span style="color:var(--warn)">Not synced</span>' : '…';
  }
  btn.addEventListener('click', async () => {
    const info = M.dayInfo(u, new Date()), rec = info.rec;
    if (rec && rec.out) return;
    btn.disabled = true; const kind = rec ? 'out' : 'in';
    try {
      const r = await M.punch(u, kind);
      M.toast(`${kind === 'in' ? 'Checked in' : 'Checked out'} at ${fmtTime(kind === 'in' ? r.rec.in : r.rec.out)}` + (r.synced ? ' · saved to the shop sheet' : ' · saved here, but the shop sheet could not be reached'), r.synced ? 'good' : 'warn');
    } catch (e) { M.toast(e.message, 'bad'); }
    renderPunch(); renderStats();
  });

  // ---- month stats ----
  function renderStats() {
    const n = new Date(), mi = M.monthInfo(u, n.getFullYear(), n.getMonth());
    M.setRing($('#ringBox'), mi.pct);
    M.countUp($('#pct'), mi.pct, 1400, v => Math.round(v) + '%');
    [['#lg-p', mi.present], ['#lg-l', mi.late], ['#lg-v', mi.leave], ['#lg-a', mi.absent]].forEach(([s, v]) => $(s).textContent = v);
    M.countUp($('#s1'), mi.attended); M.countUp($('#s2'), mi.late);
    M.countUp($('#s3'), mi.ms / 3600000, 1200, v => v.toFixed(v >= 10 ? 0 : 1) + 'h');
    $('#s4').textContent = mi.avgIn == null ? '—' : fmtMin(mi.avgIn);
    const exp = mi.attended + mi.absent;
    $('#b1').style.width = (exp ? mi.attended / exp * 100 : 0) + '%';
    $('#b2').style.width = (mi.attended ? mi.late / mi.attended * 100 : 0) + '%';
  }

  // ---- last 7 days bars ----
  function renderBars() {
    const out = [], max = 10; const today = M.startOfDay(new Date());
    for (let i = 6; i >= 0; i--) { const d = new Date(today); d.setDate(d.getDate() - i); out.push(M.dayInfo(u, d)); }
    $('#bars').innerHTML = out.map((d, i) => {
      const h = d.ms / 3600000;
      return `<div class="col"><div class="b ${h ? '' : 'empty'} ${i === 6 ? 'today' : ''}" data-h="${h ? fmtDur(d.ms) : 'No record'}" data-t="${Math.min(100, h / max * 100)}"></div><small>${d.date.toLocaleDateString('en-IN', { weekday: 'short' }).slice(0, 3)}</small></div>`;
    }).join('');
    setTimeout(() => document.querySelectorAll('#bars .b').forEach(b => { b.style.height = b.classList.contains('empty') ? '4px' : b.dataset.t + '%'; }), 250);
  }

  // ---- recent leave ----
  function renderLeaves() {
    const list = M.leaves(u.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3);
    $('#leaves').innerHTML = list.length ? list.map(l => `
      <div class="item"><div class="ic">${icon('plane')}</div>
        <div class="t"><b>${esc(l.type)}</b><small>${fmtDate(l.from, { day: 'numeric', month: 'short' })}${l.from !== l.to ? ' – ' + fmtDate(l.to, { day: 'numeric', month: 'short' }) : ''} · ${l.days} day${l.days === 1 ? '' : 's'}</small></div>
        <span class="chip ${({ Approved: 'good', Rejected: 'bad', Cancelled: 'mute' })[l.status] || 'warn'}">${esc(l.status)}</span></div>`).join('')
      : `<div class="empty-state">${icon('inbox')}<br>No leave requests yet.<br><a href="leave.html" style="color:var(--a);font-weight:600">Apply for leave →</a></div>`;
  }

  renderPunch(); renderStats(); renderBars(); renderLeaves();
})();
