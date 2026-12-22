(function () {
  const M = MNM, { $, $$, esc, icon, ymd, fromYmd, fmtDate, CONFIG } = M;
  const u = M.shell('leave'); if (!u) return;
  $('#sendIco').innerHTML = icon('plane'); $('#mailIco').innerHTML = icon('mail');
  const SC = { Pending: 'warn', Approved: 'good', Rejected: 'bad', Cancelled: 'mute' };
  const EMOJI = { 'Casual leave': '🌴', 'Sick leave': '🤒', 'Emergency leave': '⚡', 'Other': '✨' };

  const today = M.startOfDay(new Date()), back = new Date(today); back.setDate(back.getDate() - 7);
  const from = $('#from'), to = $('#to'), half = $('#half');
  from.value = to.value = ymd(today); from.min = to.min = ymd(back);

  function calc() {
    if (!from.value || !to.value) return 0;
    const a = fromYmd(from.value), b = fromYmd(to.value); if (b < a) return -1;
    let n = 0; for (let d = new Date(a); d <= b; d.setDate(d.getDate() + 1)) if (!M.isOff(d)) n++;
    if (half.checked && from.value === to.value && n) return 0.5;
    return n;
  }
  function update() {
    $('#halfWrap').style.display = from.value && from.value === to.value ? 'flex' : 'none';
    if (from.value !== to.value) half.checked = false;
    if (to.value < from.value) to.value = from.value;
    to.min = from.value || ymd(back);
    const n = calc();
    $('#pill').innerHTML = n <= 0 ? `${icon('info')} Selected dates fall on your weekly off` : `${icon('cal')} ${n} working day${n === 1 ? '' : 's'} of leave`;
  }
  [from, to, half].forEach(e => e.addEventListener('input', update)); update();

  /* ---------- email ---------- */
  function mailtoHref(l) {
    const subj = `Leave request – ${u.name} (${l.from} to ${l.to})`;
    const body = `Hello,\n\nI would like to apply for leave.\n\nName: ${u.name}\nPhone: ${u.phone}\nType: ${l.type}\nFrom: ${fmtDate(l.from)}\nTo: ${fmtDate(l.to)}\nTotal days: ${l.days}\nReason: ${l.reason}\n\nThank you,\n${u.name}`;
    return `mailto:${CONFIG.ownerEmail}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
  }
  async function sendEmail(l, cancel) {
    const body = {
      _subject: `${cancel ? 'CANCELLED – ' : ''}Leave request – ${u.name} (${fmtDate(l.from)} to ${fmtDate(l.to)})`,
      _template: 'table', _captcha: 'false', _replyto: u.email,
      Status: cancel ? 'Employee cancelled this request' : 'New leave request',
      Employee: u.name, Email: u.email, Phone: u.phone, Role: u.role || '—',
      Leave_type: l.type, From: fmtDate(l.from), To: fmtDate(l.to), Total_days: String(l.days),
      Reason: l.reason, Applied_on: new Date(l.createdAt).toLocaleString('en-IN'), Sent_from: 'mochi n meow staff portal'
    };
    try {
      const r = await fetch('https://formsubmit.co/ajax/' + CONFIG.ownerEmail, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      return r.ok && (j.success === true || j.success === 'true');
    } catch (e) { return false; }
  }
  function patch(id, fields) { const all = M.allLeaves(); const i = all.findIndex(x => x.id === id); if (i > -1) { Object.assign(all[i], fields); M.saveLeaves(all); } }

  /* ---------- overlay ---------- */
  const ov = $('#overlay'), box = $('#obox');
  const showOv = html => { box.innerHTML = html; ov.classList.add('show'); };
  const hideOv = () => ov.classList.remove('show');

  /* ---------- submit ---------- */
  $('#form').addEventListener('submit', async e => {
    e.preventDefault();
    const msg = $('#msg'); msg.classList.remove('show');
    const fail = t => { msg.textContent = t; msg.classList.add('show'); const f = $('#form'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); };
    const days = calc(), reason = $('#reason').value.trim(), type = $('input[name=type]:checked').value;
    if (!from.value || !to.value) return fail('Please choose the leave dates.');
    if (days < 0) return fail('"To" date cannot be before "From" date.');
    if (days === 0) return fail('The selected dates are all your weekly off — nothing to apply for.');
    if (reason.length < 5) return fail('Please write a short reason (at least 5 characters).');
    const clash = M.leaves(u.id).find(l => l.status !== 'Cancelled' && l.status !== 'Rejected' && l.from <= to.value && from.value <= l.to);
    if (clash) return fail(`You already have a request for ${fmtDate(clash.from)}${clash.from !== clash.to ? ' – ' + fmtDate(clash.to) : ''}. Cancel it first if you want to change it.`);

    const l = { id: 'l' + Date.now().toString(36), userId: u.id, type, from: from.value, to: to.value, days, half: half.checked, reason, status: 'Pending', createdAt: new Date().toISOString(), email: 'sending' };
    M.saveLeaves(M.allLeaves().concat(l)); renderHistory();
    const btn = $('#submit'); btn.disabled = true;
    showOv(`<svg class="plane" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/></svg><h2>Sending your request…</h2><p>Delivering it to the owner's inbox</p>`);
    const ok = await sendEmail(l);
    patch(l.id, { email: ok ? 'sent' : 'failed' });
    if (ok) {
      showOv(`<svg class="tick" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46"/><path d="M30 52l14 14 27-30"/></svg><h2>Request sent!</h2><p>The owner has been emailed at ${esc(CONFIG.ownerEmail)}</p>`);
      setTimeout(hideOv, 2200);
    } else {
      showOv(`<h2>Saved — but the email didn't go out</h2><p style="max-width:26rem;margin:.6rem auto 1.2rem;line-height:1.55">Your request is saved here. We couldn't reach the mail service right now. You can retry, or send it from your own email app.</p><div class="cta" style="justify-content:center"><button class="btn btn-primary" id="ovRetry">Retry sending</button><a class="btn btn-ghost" href="${mailtoHref(l)}">Open email app</a><button class="btn btn-ghost" id="ovClose">Close</button></div>`);
      $('#ovClose').onclick = hideOv;
      $('#ovRetry').onclick = async () => { hideOv(); await retry(l.id); };
    }
    btn.disabled = false; $('#reason').value = ''; half.checked = false; renderHistory(); update();
  });

  async function retry(id) {
    const l = M.leaves(u.id).find(x => x.id === id); if (!l) return;
    patch(id, { email: 'sending' }); renderHistory();
    const ok = await sendEmail(l, l.status === 'Cancelled');
    patch(id, { email: ok ? 'sent' : 'failed' }); renderHistory();
    M.toast(ok ? 'Email sent to the owner.' : 'Still could not send the email. Try "Email manually".', ok ? 'good' : 'bad');
  }

  /* ---------- history ---------- */
  function renderHistory() {
    const list = M.leaves(u.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    $('#count').textContent = list.length;
    $('#history').innerHTML = list.length ? list.map((l, i) => {
      const range = fmtDate(l.from, { day: 'numeric', month: 'short', year: 'numeric' }) + (l.from !== l.to ? ' – ' + fmtDate(l.to, { day: 'numeric', month: 'short', year: 'numeric' }) : '');
      const em = l.email === 'sent' ? '<span class="chip good">Emailed ✓</span>' : l.email === 'sending' ? '<span class="chip info">Sending…</span>' : '<span class="chip bad">Not emailed</span>';
      return `<div class="lv" style="animation-delay:${i * 60}ms">
        <div class="lv-top"><div><b>${EMOJI[l.type] || ''} ${esc(l.type)}</b><br><small>${range} · ${l.days} day${l.days === 1 ? '' : 's'}</small></div>
          <div style="display:flex;gap:.4rem;flex-wrap:wrap"><span class="chip ${SC[l.status] || 'warn'}">${esc(l.status)}</span>${em}</div></div>
        <p>${esc(l.reason)}</p>
        ${l.note ? `<p><b style="color:var(--text)">Owner's note:</b> ${esc(l.note)}</p>` : ''}
        <div class="lv-act"><small>Applied ${new Date(l.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small>
          ${l.email === 'failed' ? `<button class="btn btn-ghost btn-sm" data-retry="${l.id}">Retry email</button><a class="btn btn-ghost btn-sm" href="${mailtoHref(l)}">Email manually</a>` : ''}
          ${l.status === 'Pending' ? `<button class="btn btn-ghost btn-sm" data-cancel="${l.id}">Cancel request</button>` : ''}</div></div>`;
    }).join('') : `<div class="empty-state">${icon('plane')}<br>No requests yet.<br>Your leave requests will appear here.</div>`;
    $$('[data-retry]').forEach(b => b.onclick = () => retry(b.dataset.retry));
    $$('[data-cancel]').forEach(b => b.onclick = async () => {
      if (!confirm('Cancel this leave request? The owner will be emailed about the cancellation.')) return;
      patch(b.dataset.cancel, { status: 'Cancelled', email: 'sending' }); renderHistory();
      const l = M.leaves(u.id).find(x => x.id === b.dataset.cancel); const ok = await sendEmail(l, true);
      patch(l.id, { email: ok ? 'sent' : 'failed' }); renderHistory();
      M.toast(ok ? 'Request cancelled and the owner was notified.' : 'Request cancelled here, but the owner could not be emailed.', ok ? 'good' : 'warn');
    });
  }
  renderHistory();
})();
