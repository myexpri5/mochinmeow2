(function () {
  const { $, $$, icon, register, current, go } = MNM;
  if (current()) { location.replace('dashboard.html'); return; }

  // show/hide password
  $$('[data-eye]').forEach(b => {
    const inp = $('#' + b.dataset.eye); b.innerHTML = icon('eye');
    b.onclick = () => { const show = inp.type === 'password'; inp.type = show ? 'text' : 'password'; b.innerHTML = icon(show ? 'eyeoff' : 'eye'); b.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); };
  });

  // password strength meter
  const meter = $('#meter');
  $('#pw').addEventListener('input', e => {
    const v = e.target.value; let s = 0;
    if (v.length >= 6) s++; if (v.length >= 9) s++; if (/[A-Z]/.test(v) && /[a-z]/.test(v)) s++; if (/\d/.test(v) && /[^A-Za-z0-9]/.test(v)) s++;
    meter.style.width = (v ? 15 + s * 21 : 0) + '%';
    meter.style.background = ['var(--bad)', 'var(--bad)', 'var(--warn)', 'var(--good)', 'var(--good)'][s];
  });

  const err = (id, m) => { $('#e-' + id).textContent = m || ''; return !m; };
  function validate() {
    const name = $('#name').value.trim(), phone = $('#phone').value.trim(), email = $('#email').value.trim(), pw = $('#pw').value, pw2 = $('#pw2').value;
    let ok = true;
    ok = err('name', name.length < 2 ? 'Please enter your full name.' : '') && ok;
    ok = err('phone', !/^[+\d][\d\s-]{7,14}$/.test(phone) ? 'Enter a valid phone number.' : '') && ok;
    ok = err('email', !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? 'Enter a valid email address.' : '') && ok;
    ok = err('pw', pw.length < 6 ? 'Use at least 6 characters.' : '') && ok;
    ok = err('pw2', pw2 !== pw ? 'Passwords do not match.' : '') && ok;
    return ok;
  }

  $('#form').addEventListener('submit', async e => {
    e.preventDefault();
    const msg = $('#msg'); msg.classList.remove('show');
    if (!validate()) { const f = $('#form'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); return; }
    const btn = $('#submit'); btn.disabled = true; btn.textContent = 'Creating account…';
    try {
      await register({ name: $('#name').value, phone: $('#phone').value, role: $('#role').value, email: $('#email').value, password: $('#pw').value });
      $('#done').classList.add('show');
      setTimeout(() => { location.href = 'login.html?registered=1'; }, 1900);
    } catch (ex) {
      msg.textContent = ex.message; msg.classList.add('show');
      btn.disabled = false; btn.textContent = 'Create my account';
    }
  });
})();
