(function () {
  const M = MNM, { $, $$, esc, icon, pad, ymd, fmtTime, fmtDur, fmtMin, fmtDate, CONFIG } = M;
  const TABS = [
    { id: 'overview', label: 'Overview', icon: 'grid', title: 'Overview', sub: 'Who is in, who is late and what needs your attention.' },
    { id: 'attendance', label: 'Attendance', icon: 'cal', title: 'Attendance & timings', sub: 'Every employee, every day — check-in and check-out times.' },
    { id: 'leave', label: 'Leave', icon: 'plane', title: 'Leave requests', sub: 'Approve or reject requests from your team.' },
    { id: 'duty', label: 'Duty', icon: 'clock', title: 'Duty timing setup', sub: 'Set duty hours, grace time and weekly off for the whole team.' },
    { id: 'employees', label: 'Employees', icon: 'users', title: 'Employees', sub: 'Everyone registered on the portal.' }
  ];
  if (!M.adminShell(TABS)) return;

  const LABEL = { present: 'Present', late: 'Late', leave: 'On leave', absent: 'Absent', off: 'Weekly off', future: 'Upcoming', pending: 'Not in yet', na: 'Not joined' };
  const CHIP = { present: 'good', late: 'warn', leave: 'info', absent: 'bad', off: 'mute', future: 'mute', pending: 'mute', na: 'mute' };
  const LSC = { Pending: 'warn', Approved: 'good', Rejected: 'bad', Cancelled: 'mute' };
  const now = new Date();
  let tab = 'overview', view = 'grid', y = now.getFullYear(), m = now.getMonth(), dayStr = ymd(now), filter = 'Pending';
  const users = () => M.users().slice().sort((a, b) => a.name.localeCompare(b.name));
  const ini = n => n.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  const who = u => `<div class="who"><span class="avatar">${esc(ini(u.name))}</span><div><b>${esc(u.name)}</b><small>${esc(u.role || 'Team member')}</small></div></div>`;
  const whoBtn = u => `<button class="who linkish" data-emp="${u.id}"><span class="avatar">${esc(ini(u.name))}</span><div><b>${esc(u.name)}</b><small>${esc(u.role || 'Team member')}</small></div></button>`;
  const mins = d => { const [h, mm] = CONFIG.shiftStart.split(':').map(Number); const s = new Date(d); s.setHours(h, mm, 0, 0); return Math.round((d - s) / 60000); };
  const endMins = d => { const [h, mm] = CONFIG.shiftEnd.split(':').map(Number); const e = new Date(d); e.setHours(h, mm, 0, 0); return Math.round((d - e) / 60000); };
  const timingNote = r => {
    if (!r || !r.in) return '—';
    const x = mins(new Date(r.in));
    let t = x > 0 ? `<span style="color:var(--${x > CONFIG.graceMinutes ? 'warn' : 'muted'})">${x} min after duty start</span>` : '<span style="color:var(--good)">On time</span>';
    if (r.out) { const e = endMins(new Date(r.out)); t += e < 0 ? `<br><small style="color:var(--warn)">Left ${-e} min before duty end</small>` : e > 0 ? `<br><small style="color:var(--info)">${e} min after duty end</small>` : ''; }
    return t;
  };
  const range = l => fmtDate(l.from, { day: 'numeric', month: 'short', year: 'numeric' }) + (l.from !== l.to ? ' – ' + fmtDate(l.to, { day: 'numeric', month: 'short', year: 'numeric' }) : '');

  /* ---------- header ---------- */
  const tick = () => { const n = new Date(); $('#clock').textContent = n.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }); $('#clockDate').textContent = n.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' }); };
  tick(); setInterval(tick, 1000);
  $('#prev').innerHTML = icon('chevL'); $('#next').innerHTML = icon('chevR'); $('#csv').innerHTML = icon('down') + ' Export CSV';

  function badges() {
    const n = M.allLeaves().filter(l => l.status === 'Pending').length;
    const b = $('[data-badge="leave"]'); b.textContent = n; b.hidden = !n;
    $('#devnote').innerHTML = `${icon('info')} Showing the ${users().length} employee${users().length === 1 ? '' : 's'} registered on <b>this device &amp; browser</b>. Records from other phones or computers don't appear here — those are in your Google Sheet and email.`;
    $('#devnote').querySelector('svg').style.cssText = 'width:1.1em;height:1.1em;vertical-align:-.2em;margin-right:.4rem';
  }

  /* ---------- OVERVIEW ---------- */
  function renderOverview(anim) {
    const us = users(), today = new Date();
    const rows = us.map(u => ({ u, i: M.dayInfo(u, today) }));
    const at = rows.filter(r => r.i.status === 'present' || r.i.status === 'late');
    const late = rows.filter(r => r.i.status === 'late').length, working = rows.filter(r => r.i.rec && r.i.rec.in && !r.i.rec.out).length;
    const notIn = rows.filter(r => r.i.status === 'pending' || r.i.status === 'absent').length, onLeave = rows.filter(r => r.i.status === 'leave').length;
    const pend = M.allLeaves().filter(l => l.status === 'Pending');
    const set = (id, v) => anim ? M.countUp($(id), v) : ($(id).textContent = v);
    set('#o1', us.length); set('#o2', at.length); set('#o3', late); set('#o4', pend.length);
    $('#o2s').textContent = `${working} working right now`; $('#o3s').textContent = late ? `after ${fmtMin(+CONFIG.shiftStart.split(':')[0] * 60 + +CONFIG.shiftStart.split(':')[1] + CONFIG.graceMinutes)}` : 'everyone on time so far';
    $('#boardCount').textContent = `${notIn} not in yet · ${onLeave} on leave`;
    $('#board').innerHTML = us.length ? rows.map(({ u, i }) => {
      const r = i.rec, live = r && r.in && !r.out;
      const st = live ? `<span class="chip ${i.status === 'late' ? 'warn' : 'good'}">Working${i.status === 'late' ? ' · late' : ''}</span>` : `<span class="chip ${CHIP[i.status]}">${LABEL[i.status]}</span>`;
      const sy = !r ? '—' : (r.out ? r.sync && r.sync.out : r.sync && r.sync.in) === true ? '<span style="color:var(--good)">✓</span>' : '<span style="color:var(--warn)">✗</span>';
      return `<tr><td>${whoBtn(u)}</td><td>${st}</td><td>${r ? fmtTime(r.in) : '—'}</td><td>${r && r.out ? fmtTime(r.out) : '—'}</td><td>${i.ms ? fmtDur(i.ms) : '—'}</td><td>${sy}</td></tr>`;
    }).join('') : `<tr><td colspan="6"><div class="empty-state">${icon('users')}<br>No employees have registered on this device yet.</div></td></tr>`;

    $('#pendList').innerHTML = pend.length ? pend.slice(0, 4).map(l => { const u = M.users().find(x => x.id === l.userId); return `<div class="item"><div class="ic">${icon('plane')}</div><div class="t"><b>${esc(u ? u.name : 'Unknown')} · ${esc(l.type)}</b><small>${range(l)} · ${l.days} day${l.days === 1 ? '' : 's'}</small></div><a class="btn btn-ghost btn-sm" href="#leave">Review</a></div>`; }).join('')
      : `<div class="empty-state">${icon('check')}<br>All caught up — nothing is waiting.</div>`;

    const out = [], t0 = M.startOfDay(new Date());
    for (let k = 6; k >= 0; k--) { const d = new Date(t0); d.setDate(d.getDate() - k); const n = us.filter(u => ['present', 'late'].includes(M.dayInfo(u, d).status)).length; out.push({ d, n }); }
    $('#wkBars').innerHTML = out.map((o, k) => `<div class="col"><div class="b ${o.n ? '' : 'empty'} ${k === 6 ? 'today' : ''}" data-h="${o.n} of ${us.length} present" data-t="${us.length ? o.n / us.length * 100 : 0}"></div><small>${o.d.toLocaleDateString('en-IN', { weekday: 'short' }).slice(0, 3)}</small></div>`).join('');
    setTimeout(() => $$('#wkBars .b').forEach(b => { b.style.height = b.classList.contains('empty') ? '4px' : b.dataset.t + '%'; }), anim ? 250 : 0);
  }

  /* ---------- ATTENDANCE ---------- */
  function renderAttendance() {
    $('#gridWrap').hidden = view !== 'grid'; $('#dayWrap').hidden = view !== 'day';
    $('#monthCtl').style.display = view === 'grid' ? 'flex' : 'none'; $('#dayCtl').style.display = view === 'day' ? 'block' : 'none';
    $$('.seg button').forEach(b => b.classList.toggle('on', b.dataset.view === view));
    const us = users();
    if (view === 'grid') {
      $('#mlabel').textContent = new Date(y, m, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
      $('#next').disabled = y === now.getFullYear() && m === now.getMonth(); $('#next').style.opacity = $('#next').disabled ? .4 : 1;
      const n = new Date(y, m + 1, 0).getDate();
      let h = '<thead><tr><th class="nm">Employee</th>';
      for (let d = 1; d <= n; d++) h += `<th class="${M.isOff(new Date(y, m, d)) ? 'off' : ''}">${d}</th>`;
      h += '<th>Pres.</th><th>Late</th><th>Leave</th><th>Abs.</th><th>Hours</th></tr></thead><tbody>';
      const L = { present: 'P', late: 'L', leave: 'V', absent: 'A', off: '·' };
      h += us.length ? us.map(u => { const mi = M.monthInfo(u, y, m); return `<tr><td class="nm">${whoBtn(u)}</td>` +
        mi.days.map(d => `<td><div class="pip ${d.status}" title="${esc(u.name)} · ${fmtDate(d.date, { day: 'numeric', month: 'short' })}: ${LABEL[d.status]}${d.rec ? ' · ' + fmtTime(d.rec.in) + ' – ' + (d.rec.out ? fmtTime(d.rec.out) : '…') : ''}">${L[d.status] || ''}</div></td>`).join('') +
        `<td class="tot">${mi.attended}</td><td class="tot">${mi.late}</td><td class="tot">${mi.leave}</td><td class="tot">${mi.absent}</td><td class="tot">${(mi.ms / 3600000).toFixed(1)}h</td></tr>`; }).join('')
        : `<tr><td colspan="${n + 6}"><div class="empty-state">${icon('users')}<br>No employees yet.</div></td></tr>`;
      $('#mg').innerHTML = h + '</tbody>';
    } else {
      $('#dayPick').value = dayStr; $('#dayPick').max = ymd(now);
      const d = M.fromYmd(dayStr);
      $('#dayTitle').textContent = fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      const rows = us.map(u => ({ u, i: M.dayInfo(u, d) }));
      $('#dayCount').textContent = `${rows.filter(r => r.i.rec && r.i.rec.in).length} of ${us.length} checked in`;
      $('#dayBody').innerHTML = rows.length ? rows.map(({ u, i }) => `<tr><td>${whoBtn(u)}</td><td><span class="chip ${CHIP[i.status]}">${LABEL[i.status]}</span></td><td>${i.rec ? fmtTime(i.rec.in) : '—'}</td><td>${i.rec && i.rec.out ? fmtTime(i.rec.out) : '—'}</td><td>${i.ms ? fmtDur(i.ms) : '—'}</td><td>${timingNote(i.rec)}</td></tr>`).join('')
        : `<tr><td colspan="6"><div class="empty-state">No employees yet.</div></td></tr>`;
    }
  }

  /* ---------- LEAVE ---------- */
  function mailEmp(l, u) {
    const subj = `Your leave request was ${l.status.toLowerCase()}`;
    const body = `Hi ${u.name.split(' ')[0]},\n\nYour ${l.type} request (${fmtDate(l.from)}${l.from !== l.to ? ' to ' + fmtDate(l.to) : ''}) has been ${l.status.toLowerCase()}.${l.note ? '\n\nNote: ' + l.note : ''}\n\nRegards,\nmochi n meow`;
    return `mailto:${u.email}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
  }
  function renderLeave() {
    const all = M.allLeaves().slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)), us = M.users();
    const cnt = s => s === 'All' ? all.length : all.filter(l => l.status === s).length;
    $('#fchips').innerHTML = ['Pending', 'Approved', 'Rejected', 'Cancelled', 'All'].map(s => `<button class="fchip ${s === filter ? 'on' : ''}" data-f="${s}">${s}<b>${cnt(s)}</b></button>`).join('');
    $$('[data-f]').forEach(b => b.onclick = () => { filter = b.dataset.f; renderLeave(); });
    const list = filter === 'All' ? all : all.filter(l => l.status === filter);
    $('#leaveList').innerHTML = list.length ? list.map((l, i) => {
      const u = us.find(x => x.id === l.userId) || { name: 'Deleted employee', email: '', role: '' };
      const others = all.filter(o => o.id !== l.id && o.userId !== l.userId && ['Pending', 'Approved'].includes(o.status) && o.from <= l.to && l.from <= o.to).length;
      return `<div class="lv" style="animation-delay:${i * 50}ms">
        <div class="lv-top">${who(u)}<div style="display:flex;gap:.4rem;flex-wrap:wrap"><span class="chip ${LSC[l.status] || 'warn'}">${esc(l.status)}</span></div></div>
        <div><b>${esc(l.type)}</b> · ${range(l)} · ${l.days} day${l.days === 1 ? '' : 's'}</div>
        <p>${esc(l.reason)}</p>
        <small>Applied ${new Date(l.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}${others ? ` · ${others} other employee${others === 1 ? ' is' : 's are'} also off in this period` : ''}</small>
        ${l.note ? `<p><b style="color:var(--text)">Your note:</b> ${esc(l.note)}</p>` : ''}
        ${l.status === 'Pending' ? `<input class="note-in" id="note-${l.id}" placeholder="Optional note to the employee…" maxlength="200">
          <div class="lv-act"><button class="btn btn-ok btn-sm" data-ok="${l.id}">${icon('check')} Approve</button><button class="btn btn-no btn-sm" data-no="${l.id}">${icon('x')} Reject</button></div>`
        : `<div class="lv-act">${l.status !== 'Cancelled' && u.email ? `<a class="btn btn-ghost btn-sm" href="${mailEmp(l, u)}">${icon('mail')} Email employee</a>` : ''}${l.status === 'Approved' || l.status === 'Rejected' ? `<button class="btn btn-ghost btn-sm" data-reopen="${l.id}">Reopen</button>` : ''}</div>`}
      </div>`;
    }).join('') : `<div class="glass pad"><div class="empty-state">${icon('inbox')}<br>No ${filter === 'All' ? '' : filter.toLowerCase() + ' '}leave requests.</div></div>`;
    $$('[data-ok]').forEach(b => b.onclick = () => decide(b.dataset.ok, 'Approved'));
    $$('[data-no]').forEach(b => b.onclick = () => decide(b.dataset.no, 'Rejected'));
    $$('[data-reopen]').forEach(b => b.onclick = () => decide(b.dataset.reopen, 'Pending'));
  }
  function decide(id, status) {
    const all = M.allLeaves(), l = all.find(x => x.id === id); if (!l) return;
    const noteEl = $('#note-' + id);
    l.status = status; if (noteEl) l.note = noteEl.value.trim(); if (status === 'Pending') { delete l.note; delete l.decidedAt; } else l.decidedAt = new Date().toISOString();
    M.saveLeaves(all);
    const u = M.users().find(x => x.id === l.userId);
    M.toast(status === 'Pending' ? 'Request reopened.' : `Leave ${status.toLowerCase()}${u ? ' for ' + u.name : ''}. Use "Email employee" to let them know.`, status === 'Approved' ? 'good' : status === 'Rejected' ? 'warn' : '');
    if (status !== 'Pending' && ['Approved', 'Rejected'].includes(filter) === false && filter !== 'All') { /* stay on current filter */ }
    badges(); renderLeave();
  }

  /* ---------- DUTY TIMING ---------- */
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], DAYFULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  let off = CONFIG.weeklyOff.slice(), dutyLoaded = false;
  const toMin = hhmm => { const [h, mm] = String(hhmm).split(':').map(Number); return h * 60 + mm; };
  function loadDuty() {
    $('#dStart').value = CONFIG.shiftStart; $('#dEnd').value = CONFIG.shiftEnd; $('#dGrace').value = CONFIG.graceMinutes; off = CONFIG.weeklyOff.slice();
    drawOff(); preview(); markSaved(true);
  }
  function drawOff() {
    $('#dOff').innerHTML = DAYS.map((d, i) => `<button type="button" class="fchip" data-d="${i}" aria-pressed="${off.includes(i)}" title="${DAYFULL[i]}">${d}</button>`).join('');
    $$('#dOff [data-d]').forEach(b => b.onclick = () => { const i = +b.dataset.d; off = off.includes(i) ? off.filter(x => x !== i) : off.concat(i).sort(); drawOff(); preview(); markSaved(false); });
  }
  function markSaved(ok) { const c = $('#dutyState'); c.textContent = ok ? 'Saved' : 'Unsaved changes'; c.className = 'chip ' + (ok ? 'mute' : 'warn'); }
  function preview() {
    const s = $('#dStart').value, e = $('#dEnd').value, g = parseInt($('#dGrace').value, 10);
    const okT = s && e && toMin(e) > toMin(s);
    $('#pvRange').textContent = s && e ? `${fmtMin(toMin(s))} – ${fmtMin(toMin(e))}` : '—';
    $('#pvLen').textContent = okT ? fmtDur((toMin(e) - toMin(s)) * 60000) : '—';
    const gg = Number.isNaN(g) ? 0 : g, late = s ? fmtMin(toMin(s) + gg) : '—';
    const work = DAYS.map((d, i) => off.includes(i) ? null : d).filter(Boolean);
    $('#pvList').innerHTML = `
      <div class="item"><div class="ic">${icon('check')}</div><div class="t"><b>On time</b><small>Check-in up to ${late}</small></div></div>
      <div class="item"><div class="ic">${icon('clock')}</div><div class="t"><b>Late</b><small>Check-in after ${late}</small></div></div>
      <div class="item"><div class="ic">${icon('cal')}</div><div class="t"><b>Working days</b><small>${work.length ? work.join(', ') : 'None'}</small></div></div>
      <div class="item"><div class="ic">${icon('sun')}</div><div class="t"><b>Weekly off</b><small>${off.length ? off.map(i => DAYFULL[i]).join(', ') : 'No weekly off'}</small></div></div>`;
    $('#dutyIco').innerHTML = icon('info');
  }
  ['#dStart', '#dEnd', '#dGrace'].forEach(id => $(id).addEventListener('input', () => { preview(); markSaved(false); }));
  $('#dutyForm').addEventListener('submit', e => {
    e.preventDefault(); const msg = $('#dutyMsg'); msg.classList.remove('show');
    const s = $('#dStart').value, en = $('#dEnd').value, g = Number($('#dGrace').value);
    const fail = t => { msg.textContent = t; msg.classList.add('show'); const f = $('#dutyForm'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); };
    if (!s || !en) return fail('Please set both the duty start and end time.');
    if (toMin(en) <= toMin(s)) return fail('Duty end time must be after the start time.');
    if (!Number.isInteger(g) || g < 0 || g > 180 || $('#dGrace').value === '') return fail('Grace period must be a whole number between 0 and 180 minutes.');
    if (off.length === 7) return fail('Every day cannot be a weekly off — keep at least one working day.');
    const st = { shiftStart: s, shiftEnd: en, graceMinutes: g, weeklyOff: off.slice() };
    M.LS.set('mnm_settings', st); Object.assign(CONFIG, st);
    markSaved(true); badges(); M.toast('Duty timing saved. It now applies to everyone.', 'good');
  });
  $('#dReset').onclick = () => {
    if (!confirm('Reset duty timing to the default settings?')) return;
    M.LS.del('mnm_settings'); Object.assign(CONFIG, { shiftStart: CONFIG.defaults.shiftStart, shiftEnd: CONFIG.defaults.shiftEnd, graceMinutes: CONFIG.defaults.graceMinutes, weeklyOff: CONFIG.defaults.weeklyOff.slice() });
    $('#dutyMsg').classList.remove('show'); loadDuty(); M.toast('Duty timing reset to default.', 'good');
  };

  /* ---------- EMPLOYEES ---------- */
  function renderEmployees() {
    const us = users(), n = new Date(); $('#empCount').textContent = us.length;
    $('#empBody').innerHTML = us.length ? us.map(u => { const mi = M.monthInfo(u, n.getFullYear(), n.getMonth());
      return `<tr><td>${whoBtn(u)}</td><td>${esc(u.phone)}</td><td>${esc(u.email)}</td><td>${fmtDate(u.joined)}</td><td><span class="chip ${mi.pct >= 90 ? 'good' : mi.pct >= 70 ? 'warn' : 'bad'}">${mi.pct}%</span> <small style="color:var(--muted)">${mi.attended} days</small></td>
      <td style="white-space:nowrap"><button class="btn btn-ghost btn-sm" data-pw="${u.id}">${icon('lock')} Reset password</button> <button class="btn btn-ghost btn-sm" data-del="${u.id}" style="color:var(--bad)">Remove</button></td></tr>`; }).join('')
      : `<tr><td colspan="6"><div class="empty-state">${icon('users')}<br>No employees yet. They appear here after registering on this device.</div></td></tr>`;
    $$('[data-pw]').forEach(b => b.onclick = async () => {
      const u = M.users().find(x => x.id === b.dataset.pw); const pw = prompt(`Set a new password for ${u.name} (at least 6 characters):`);
      if (pw === null) return; if (pw.length < 6) return M.toast('Password must be at least 6 characters.', 'bad');
      await M.setPassword(u.id, pw); M.toast(`Password updated for ${u.name}.`, 'good');
    });
    $$('[data-del]').forEach(b => b.onclick = () => {
      const u = M.users().find(x => x.id === b.dataset.del);
      if (!confirm(`Remove ${u.name}? Their account, attendance and leave history on this device will be deleted.`)) return;
      M.removeUser(u.id); M.toast(`${u.name} removed.`, 'warn'); renderAll();
    });
  }

  /* ---------- employee detail modal ---------- */
  const modal = $('#modal'), mbox = $('#mbox');
  function openEmp(id) {
    const u = M.users().find(x => x.id === id); if (!u) return;
    const mi = M.monthInfo(u, y, m), rows = mi.days.filter(d => ['present', 'late', 'leave', 'absent'].includes(d.status)).reverse();
    mbox.innerHTML = `<div class="modal-head">${who(u)}<button class="icon-btn" id="mclose" aria-label="Close">${icon('x')}</button></div>
      <p style="color:var(--muted);margin-bottom:1rem;font-size:.9rem">${esc(u.phone)} · ${esc(u.email)} · joined ${fmtDate(u.joined)}</p>
      <h3 style="margin-bottom:.8rem">${new Date(y, m, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</h3>
      <div style="display:flex;gap:.5rem;flex-wrap:wrap;margin-bottom:1rem"><span class="chip good">Present ${mi.present}</span><span class="chip warn">Late ${mi.late}</span><span class="chip info">Leave ${mi.leave}</span><span class="chip bad">Absent ${mi.absent}</span><span class="chip mute">${(mi.ms / 3600000).toFixed(1)}h worked</span><span class="chip mute">Avg in ${mi.avgIn == null ? '—' : fmtMin(mi.avgIn)}</span></div>
      <div class="tbl-wrap"><table><thead><tr><th>Date</th><th>Status</th><th>In</th><th>Out</th><th>Hours</th></tr></thead><tbody>${rows.length ? rows.map(d => `<tr><td>${fmtDate(d.date, { weekday: 'short', day: 'numeric', month: 'short' })}</td><td><span class="chip ${CHIP[d.status]}">${LABEL[d.status]}</span></td><td>${d.rec ? fmtTime(d.rec.in) : '—'}</td><td>${d.rec && d.rec.out ? fmtTime(d.rec.out) : '—'}</td><td>${d.ms ? fmtDur(d.ms) : '—'}</td></tr>`).join('') : '<tr><td colspan="5"><div class="empty-state">No records this month.</div></td></tr>'}</tbody></table></div>`;
    modal.classList.add('show'); $('#mclose').onclick = () => modal.classList.remove('show'); $('#mclose').focus();
  }
  modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('show'); });
  addEventListener('keydown', e => { if (e.key === 'Escape') modal.classList.remove('show'); });
  document.addEventListener('click', e => { const b = e.target.closest('[data-emp]'); if (b) openEmp(b.dataset.emp); });

  /* ---------- controls ---------- */
  $$('.seg button').forEach(b => b.onclick = () => { view = b.dataset.view; renderAttendance(); });
  $('#prev').onclick = () => { m--; if (m < 0) { m = 11; y--; } renderAttendance(); };
  $('#next').onclick = () => { if ($('#next').disabled) return; m++; if (m > 11) { m = 0; y++; } renderAttendance(); };
  $('#dayPick').onchange = e => { if (e.target.value) { dayStr = e.target.value; renderAttendance(); } };
  $('#csv').onclick = () => {
    const q = s => `"${String(s).replace(/"/g, '""')}"`, lines = [['Employee', 'Phone', 'Date', 'Day', 'Status', 'Check in', 'Check out', 'Hours'].join(',')];
    users().forEach(u => M.monthInfo(u, y, m).days.filter(d => d.status !== 'future').forEach(d => lines.push([u.name, u.phone, d.key, d.date.toLocaleDateString('en-IN', { weekday: 'short' }), LABEL[d.status], d.rec ? fmtTime(d.rec.in) : '', d.rec && d.rec.out ? fmtTime(d.rec.out) : '', d.ms ? (d.ms / 3600000).toFixed(2) : ''].map(q).join(','))));
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' })); a.download = `all-employees-attendance-${y}-${pad(m + 1)}.csv`; a.click(); M.toast('Attendance exported.', 'good');
  };

  /* ---------- tabs ---------- */
  function renderAll(anim) { badges(); if (tab === 'overview') renderOverview(anim); else if (tab === 'attendance') renderAttendance(); else if (tab === 'leave') renderLeave(); else if (tab === 'duty') { if (!dutyLoaded) { loadDuty(); dutyLoaded = true; } } else renderEmployees(); }
  function setTab(id, anim) {
    tab = TABS.some(t => t.id === id) ? id : 'overview';
    $$('.tab').forEach(t => t.hidden = t.id !== 'tab-' + tab);
    $$('.side nav a').forEach(a => { const on = a.dataset.tab === tab; a.classList.toggle('active', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    const t = TABS.find(x => x.id === tab); $('#ttl').textContent = t.title; $('#sub').textContent = t.sub; document.title = t.title + ' · mochi n meow admin';
    renderAll(anim);
  }
  addEventListener('hashchange', () => setTab(location.hash.slice(1), true));
  addEventListener('storage', () => renderAll(false));
  setInterval(() => { if (tab === 'overview') renderOverview(false); }, 20000);
  setTab(location.hash.slice(1), true);
})();
