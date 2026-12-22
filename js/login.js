(function () {
  const { $, icon, login, current, LS, isReturning, go, isAdmin } = MNM;
  if (isAdmin()) { location.replace('admin.html'); return; }
  if (current()) { location.replace('dashboard.html'); return; }

  const b = $('[data-eye]'); const pw = $('#pw'); b.innerHTML = icon('eye');
  b.onclick = () => { const show = pw.type === 'password'; pw.type = show ? 'text' : 'password'; b.innerHTML = icon(show ? 'eyeoff' : 'eye'); b.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); };

  const q = new URLSearchParams(location.search);
  const last = LS.get('mnm_last_email', '');
  if (last) { $('#email').value = last; setTimeout(() => pw.focus(), 400); }
  if (q.get('registered')) {
    $('#title').textContent = 'Account created 🎉';
    $('#sub').textContent = 'Now log in with your new email and password.';
    const ok = $('#ok'); ok.textContent = 'Registration successful! Please log in to continue.'; ok.classList.add('show');
  } else if (isReturning()) {
    $('#title').textContent = 'Welcome back 🐾';
  }

  $('#form').addEventListener('submit', async e => {
    e.preventDefault();
    const msg = $('#msg'); msg.classList.remove('show');
    const email = $('#email').value, pass = pw.value;
    if (!email || !pass) { msg.textContent = 'Please enter your email/username and password.'; msg.classList.add('show'); return; }
    const btn = $('#submit'); btn.disabled = true; btn.textContent = 'Signing in…';
    try {
      const r = await login(email, pass);
      btn.textContent = 'Success ✓';
      go(r && r.admin ? 'admin.html' : 'dashboard.html');
    } catch (ex) {
      msg.textContent = ex.message; msg.classList.add('show');
      const f = $('#form'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake');
      btn.disabled = false; btn.textContent = 'Login';
    }
  });
})();
