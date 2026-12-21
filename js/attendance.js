(function () {
  const M = MNM, { $, $$, esc, icon, fmtTime, fmtDur, fmtMin, ymd } = M;
  const u = M.shell('attendance'); if (!u) return;
  const now = new Date(); let y = now.getFullYear(), m = now.getMonth(), sel = ymd(now);
  $('#prev').innerHTML = icon('chevL'); $('#next').innerHTML = icon('chevR'); $('#csv').innerHTML = icon('down') + ' Export CSV';

  const LABEL = { present: 'Present', late: 'Late', leave: 'On leave', absent: 'Absent', off: 'Weekly off', future: 'Upcoming', pending: 'Not checked in yet', na: 'Before joining' };
  const CHIP = { present: 'good', late: 'warn', leave: 'info', absent: 'bad', off: 'mute', future: 'mute', pending: 'mute', na: 'mute' };
  let mi;

  function showDetail(k) {
    sel = k; $$('.day.sel').forEach(e => e.classList.remove('sel')); const el = $(`.day[data-k="${k}"]`); if (el) el.classList.add('sel');
    const d = mi.days.find(x => x.key === k); if (!d) return;
    const r = d.rec;
    $('#detail').innerHTML = `<b>${M.fmtDate(d.date, { weekday: 'long', day: 'numeric', month: 'long' })}</b><span class="chip ${CHIP[d.status]}">${LABEL[d.status]}</span>` +
      (r ? `<span>In <b>${fmtTime(r.in)}</b></span><span>Out <b>${r.out ? fmtTime(r.out) : '—'}</b></span><span>Worked <b>${d.ms ? fmtDur(d.ms) : '—'}</b></span>` : '') +
      (d.leave && !r ? `<span>${esc(d.leave.type)} · ${esc(d.leave.status)}</span>` : '');
  }

  function render() {
    mi = M.monthInfo(u, y, m);
    $('#mlabel').textContent = new Date(y, m, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    $('#next').disabled = (y === now.getFullYear() && m === now.getMonth());
    $('#next').style.opacity = $('#next').disabled ? .4 : 1;

    const first = new Date(y, m, 1).getDay(); let html = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => `<div class="dow">${d}</div>`).join('');
    for (let i = 0; i < first; i++) html += '<div class="blank"></div>';
    mi.days.forEach((d, i) => {
      const sm = d.status === 'present' || d.status === 'late' ? fmtTime(d.rec.in).replace(' ', '').toLowerCase() : d.status === 'leave' ? 'Leave' : d.status === 'absent' ? 'Absent' : d.status === 'off' ? 'Off' : '';
      html += `<button class="day ${d.status} ${d.key === ymd(now) ? 'today' : ''}" data-k="${d.key}" style="--i:${i}" aria-label="${M.fmtDate(d.date)} — ${LABEL[d.status]}">${d.date.getDate()}<small>${sm}</small></button>`;
    });
    $('#cal').innerHTML = html;
    $$('.day').forEach(b => b.onclick = () => showDetail(b.dataset.k));
    const inMonth = mi.days.some(d => d.key === sel);
    showDetail(inMonth ? sel : mi.days[0].key);

    M.setRing($('#ringBox'), 0); setTimeout(() => M.setRing($('#ringBox'), mi.pct), 60);
    M.countUp($('#pct'), mi.pct, 1200, v => Math.round(v) + '%');
    [['#lg-p', mi.present], ['#lg-l', mi.late], ['#lg-v', mi.leave], ['#lg-a', mi.absent]].forEach(([s, v]) => $(s).textContent = v);
    M.countUp($('#s3'), mi.ms / 3600000, 1100, v => v.toFixed(v >= 10 ? 0 : 1) + 'h');
    $('#s4').textContent = mi.avgIn == null ? '—' : fmtMin(mi.avgIn);

    const rows = mi.days.filter(d => ['present', 'late', 'leave', 'absent'].includes(d.status)).reverse();
    $('#rows').textContent = rows.length + (rows.length === 1 ? ' day' : ' days');
    $('#tbody').innerHTML = rows.length ? rows.map(d => `<tr><td>${M.fmtDate(d.date, { weekday: 'short', day: 'numeric', month: 'short' })}</td><td><span class="chip ${CHIP[d.status]}">${LABEL[d.status]}</span></td><td>${d.rec ? fmtTime(d.rec.in) : '—'}</td><td>${d.rec && d.rec.out ? fmtTime(d.rec.out) : '—'}</td><td>${d.ms ? fmtDur(d.ms) : '—'}</td></tr>`).join('')
      : `<tr><td colspan="5"><div class="empty-state">${icon('cal')}<br>No records for this month yet.<br>Check in from the dashboard to get started.</div></td></tr>`;
  }

  $('#prev').onclick = () => { m--; if (m < 0) { m = 11; y--; } render(); };
  $('#next').onclick = () => { if ($('#next').disabled) return; m++; if (m > 11) { m = 0; y++; } render(); };
  $('#csv').onclick = () => {
    const q = s => `"${String(s).replace(/"/g, '""')}"`;
    const lines = [['Date', 'Day', 'Status', 'Check in', 'Check out', 'Hours'].join(',')].concat(mi.days.filter(d => d.status !== 'future').map(d => [d.key, d.date.toLocaleDateString('en-IN', { weekday: 'short' }), LABEL[d.status], d.rec ? fmtTime(d.rec.in) : '', d.rec && d.rec.out ? fmtTime(d.rec.out) : '', d.ms ? (d.ms / 3600000).toFixed(2) : ''].map(q).join(',')));
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }));
    a.download = `attendance-${u.name.replace(/\s+/g, '-').toLowerCase()}-${y}-${M.pad(m + 1)}.csv`; a.click(); M.toast('Attendance exported.', 'good');
  };
  render();
})();
