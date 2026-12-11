/* TuneVault — sign-in screens (setup, login, 2FA, reset, invites, verification) and the account page. */
'use strict';

const AUTH_ROUTES = ['invite', 'reset', 'verify'];

const Auth = {
  info: null, pending: null, lastEmail: '',

  isAuthRoute(name) {
    if (!AUTH_ROUTES.includes(name)) return false;
    this.fromLink(name, parseHash().param);
    return true;
  },

  show(html) {
    $('#app').classList.add('hidden');
    const el = $('#auth');
    el.innerHTML = `<div class="auth-card">
      <div class="auth-logo"><span class="logo-mark"></span><span class="logo-text">${esc(this.siteName())}</span></div>
      ${html}</div>`;
    el.classList.remove('hidden');
    const f = $('#auth input:not([readonly]):not([type=radio])');
    if (f) setTimeout(() => f.focus(), 60);
  },
  siteName() { const n = this.info?.siteName || state.me?.siteName || 'TuneVault'; return n; },
  err(msg) { const e = $('#auth .auth-err'); if (e) { e.textContent = msg || ''; e.classList.toggle('show', !!msg); } },
  busy(form, on) { const b = form?.querySelector('button[type=submit]'); if (b) { b.disabled = on; b.classList.toggle('loading', on); } },

  async loadInfo() { this.info = await api('/api/auth/state', { quiet401: true }); return this.info; },

  async entry() {
    try { await this.loadInfo(); } catch { return enterOffline(); }
    if (this.info.needsSetup) this.screenSetup(); else this.screenLogin();
  },

  /* ---------- screens ---------- */
  screenSetup() {
    const i = this.info;
    const legacy = i.legacyProfiles || [];
    this.show(`<h1 class="auth-title">Welcome to TuneVault 1.0</h1>
      <p class="auth-sub">TuneVault now uses real accounts — everyone signs in with their own email and password. Create the admin account first; you'll invite the rest of the family afterwards.</p>
      <form data-auth="setup" autocomplete="on" novalidate>
        <label>${i.setupKeyKind === 'password' ? 'Your old TuneVault password' : 'Setup code'}</label>
        <input name="key" type="password" autocomplete="off" required placeholder="${i.setupKeyKind === 'password' ? 'The PASSWORD from your .env' : '8-digit code from the server log'}">
        <p class="field-hint">${i.setupKeyKind === 'password' ? 'This proves you own the server.' : 'Printed in the server console and saved in data/setup-code.txt.'}</p>
        <label>Your name</label><input name="name" autocomplete="name" required maxlength="40">
        <label>Email</label><input name="email" type="email" autocomplete="username email" required>
        <label>Password</label><input name="password" type="password" autocomplete="new-password" required minlength="8" placeholder="At least 8 characters">
        <label>Repeat password</label><input name="password2" type="password" autocomplete="new-password" required>
        ${legacy.length ? `<label>Which old profile is yours?</label>
          <p class="field-hint">Its playlists and listening history move into your account. The others can be handed to family members when you invite them.</p>
          <div class="profile-choice">${legacy.map((p, k) => `<label class="pc-item"><input type="radio" name="claim" value="${esc(p.id)}"${k === 0 ? ' checked' : ''}>${avatarHtml(p, 'sm')}<span>${esc(p.name)}</span></label>`).join('')}
            <label class="pc-item"><input type="radio" name="claim" value=""><span class="avatar sm" style="background:#333">–</span><span>None</span></label></div>` : ''}
        <p class="auth-err" role="alert"></p>
        <button type="submit" class="btn-primary wide">Create admin account</button>
      </form>`);
  },
  screenLogin(note = '') {
    this.show(`<h1 class="auth-title">Sign in</h1>
      ${note ? `<div class="auth-note">${esc(note)}</div>` : ''}
      <form data-auth="login" autocomplete="on" novalidate>
        <label>Email</label><input name="email" type="email" autocomplete="username email" required value="${esc(this.lastEmail)}">
        <label>Password</label><input name="password" type="password" autocomplete="current-password" required>
        <p class="auth-err" role="alert"></p>
        <button type="submit" class="btn-primary wide">Sign in</button>
      </form>
      <div class="auth-links"><button class="link" data-auth-go="forgot">Forgot password?</button>
        ${this.info?.allowSignup ? `<button class="link" data-auth-go="signup">Create an account</button>` : ''}</div>
      ${!this.info?.allowSignup ? `<p class="auth-foot">New here? Ask an admin for an invite.</p>` : ''}`);
  },
  screen2fa(p) {
    this.pending = p;
    const email = p.twofa === 'email';
    this.show(`<div class="auth-icon">${icon(email ? 'mail' : 'phone')}</div>
      <h1 class="auth-title">Two-step sign-in</h1>
      <p class="auth-sub">${email ? `We emailed a 6-digit code to <b>${esc(p.emailHint || 'your address')}</b>.` : 'Open your authenticator app and enter the 6-digit code for TuneVault.'}</p>
      ${p.mailFailed ? `<div class="auth-note warn">The email couldn't be sent. Use a recovery code, or ask an admin.</div>` : ''}
      <form data-auth="2fa" novalidate>
        <input name="code" class="code-input" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••" required>
        <p class="auth-err" role="alert"></p>
        <button type="submit" class="btn-primary wide">Verify</button>
      </form>
      <div class="auth-links">
        ${email ? `<button class="link" data-auth-go="resend">Send a new code</button>` : ''}
        <button class="link" data-auth-go="recovery">Use a recovery code</button>
        <button class="link" data-auth-go="login">Back</button></div>`);
    const inp = $('#auth .code-input');
    inp.addEventListener('input', () => { inp.value = inp.value.replace(/\D/g, '').slice(0, 6); if (inp.value.length === 6) inp.form.requestSubmit(); });
  },
  screenRecovery() {
    this.show(`<div class="auth-icon">${icon('key')}</div>
      <h1 class="auth-title">Use a recovery code</h1>
      <p class="auth-sub">Enter one of the recovery codes you saved when you turned on two-step sign-in. Each code works once.</p>
      <form data-auth="2fa" novalidate>
        <input name="code" class="code-input rec" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="xxxx-xxxx" required>
        <p class="auth-err" role="alert"></p>
        <button type="submit" class="btn-primary wide">Sign in</button>
      </form>
      <div class="auth-links"><button class="link" data-auth-go="back2fa">Use a code instead</button></div>`);
  },
  screenForgot() {
    this.show(`<h1 class="auth-title">Forgot your password?</h1>
      ${this.info?.smtp === false ? `<div class="auth-note warn">Email isn't set up on this server, so reset links can't be sent. Ask an admin — they can create a reset link for you in the admin panel.</div>` : `<p class="auth-sub">Enter your email and we'll send you a link to choose a new password.</p>`}
      <form data-auth="forgot" novalidate>
        <label>Email</label><input name="email" type="email" autocomplete="username email" required value="${esc(this.lastEmail)}">
        <p class="auth-err" role="alert"></p>
        <button type="submit" class="btn-primary wide"${this.info?.smtp === false ? ' disabled' : ''}>Send reset link</button>
      </form>
      <div class="auth-links"><button class="link" data-auth-go="login">Back to sign in</button></div>`);
  },
  screenMessage(iconName, title, text, btn = { label: 'Go to sign in', go: 'login' }) {
    this.show(`<div class="auth-icon">${icon(iconName)}</div><h1 class="auth-title">${esc(title)}</h1><p class="auth-sub">${text}</p>
      <button class="btn-primary wide" data-auth-go="${btn.go}">${esc(btn.label)}</button>`);
  },
  screenSignup() {
    this.show(`<h1 class="auth-title">Create your account</h1>
      <form data-auth="signup" autocomplete="on" novalidate>
        <label>Your name</label><input name="name" autocomplete="name" required maxlength="40">
        <label>Email</label><input name="email" type="email" autocomplete="username email" required>
        <label>Password</label><input name="password" type="password" autocomplete="new-password" required placeholder="At least 8 characters">
        <label>Repeat password</label><input name="password2" type="password" autocomplete="new-password" required>
        <p class="auth-err" role="alert"></p>
        <button type="submit" class="btn-primary wide">Create account</button>
      </form>
      <div class="auth-links"><button class="link" data-auth-go="login">I already have an account</button></div>`);
  },

  /* links from emails: #/invite/…, #/reset/…, #/verify/… */
  async fromLink(kind, token) {
    this.token = token;
    try { if (!this.info) await this.loadInfo(); } catch {}
    if (kind === 'verify') {
      try {
        const r = await api('/api/auth/verify', { method: 'POST', body: { token }, quiet401: true });
        const signedIn = !!state.user || this.info?.signedIn;
        if (state.user) { state.user.emailVerified = true; if (r.changed) state.user.email = r.email; }
        this.screenMessage('check', r.changed ? 'Email changed' : 'Email confirmed', r.changed ? `Your account now uses <b>${esc(r.email)}</b>.` : 'Thanks — your email address is confirmed.', signedIn ? { label: 'Open TuneVault', go: 'app' } : { label: 'Sign in', go: 'login' });
      } catch (e) { this.screenMessage('close', 'Link not valid', esc(e.message), { label: 'Open TuneVault', go: 'app' }); }
      return;
    }
    try {
      const t = await api(`/api/auth/token/${kind}/${enc(token)}`, { quiet401: true });
      if (kind === 'invite') {
        this.show(`<h1 class="auth-title">You're invited</h1>
          <p class="auth-sub">Create your account to start listening.${t.name ? ` Your old profile <b>${esc(t.name)}</b> — with its playlists — comes with it.` : ''}</p>
          <form data-auth="invite" autocomplete="on" novalidate>
            <label>Email</label><input name="email" type="email" autocomplete="username email" value="${esc(t.email)}" readonly>
            <label>Your name</label><input name="name" autocomplete="name" required maxlength="40" value="${esc(t.name || '')}">
            <label>Password</label><input name="password" type="password" autocomplete="new-password" required placeholder="At least 8 characters">
            <label>Repeat password</label><input name="password2" type="password" autocomplete="new-password" required>
            <p class="auth-err" role="alert"></p>
            <button type="submit" class="btn-primary wide">Create my account</button>
          </form>`);
      } else {
        this.show(`<h1 class="auth-title">Choose a new password</h1>
          <p class="auth-sub">For <b>${esc(t.email)}</b>. You'll be signed out on all your devices.</p>
          <form data-auth="reset" autocomplete="on" novalidate>
            <input type="email" name="email" autocomplete="username" value="${esc(t.email)}" hidden>
            <label>New password</label><input name="password" type="password" autocomplete="new-password" required placeholder="At least 8 characters">
            <label>Repeat password</label><input name="password2" type="password" autocomplete="new-password" required>
            <p class="auth-err" role="alert"></p>
            <button type="submit" class="btn-primary wide">Save password</button>
          </form>`);
      }
    } catch (e) {
      this.screenMessage('close', kind === 'invite' ? 'Invite not valid' : 'Link not valid', `${esc(e.message)}${kind === 'invite' ? '<br>Ask whoever invited you to send a new one.' : ''}`);
    }
  },

  /* ---------- form handling ---------- */
  async submit(form) {
    const kind = form.dataset.auth;
    const v = Object.fromEntries(new FormData(form));
    this.err('');
    const pwCheck = () => {
      if ((v.password || '').length < 8) return 'Password must be at least 8 characters';
      if (v.password !== v.password2) return "The passwords don't match";
      return null;
    };
    try {
      this.busy(form, true);
      if (kind === 'login') {
        this.lastEmail = v.email;
        const r = await api('/api/auth/login', { method: 'POST', body: { email: v.email, password: v.password }, quiet401: true });
        if (r.twofa) return this.screen2fa(r);
        return this.done();
      }
      if (kind === '2fa') {
        await api('/api/auth/2fa', { method: 'POST', body: { pending: this.pending?.pending, code: v.code }, quiet401: true }).then(async (r) => {
          if (r.recoveryLeft !== undefined && r.recoveryLeft <= 2 && (this.pending?.usedRecovery)) toast(`Only ${r.recoveryLeft} recovery codes left — make new ones in your account`);
          await this.done();
        });
        return;
      }
      if (kind === 'setup') {
        const p = pwCheck(); if (p) throw new Error(p);
        await api('/api/auth/setup', { method: 'POST', body: { key: v.key, name: v.name, email: v.email, password: v.password, claimProfileId: v.claim || null }, quiet401: true });
        return this.done(true);
      }
      if (kind === 'forgot') {
        this.lastEmail = v.email;
        await api('/api/auth/forgot', { method: 'POST', body: { email: v.email } });
        return this.screenMessage('mail', 'Check your email', `If <b>${esc(v.email)}</b> has an account, a reset link is on its way. It works for one hour.`);
      }
      if (kind === 'reset') {
        const p = pwCheck(); if (p) throw new Error(p);
        await api('/api/auth/reset', { method: 'POST', body: { token: this.token, password: v.password }, quiet401: true });
        history.replaceState(null, '', '#/home');
        return this.screenMessage('check', 'Password changed', 'You can now sign in with your new password.');
      }
      if (kind === 'invite') {
        const p = pwCheck(); if (p) throw new Error(p);
        await api('/api/auth/invite/accept', { method: 'POST', body: { token: this.token, name: v.name, password: v.password }, quiet401: true });
        history.replaceState(null, '', '#/home');
        return this.done(true);
      }
      if (kind === 'signup') {
        const p = pwCheck(); if (p) throw new Error(p);
        const r = await api('/api/auth/signup', { method: 'POST', body: { name: v.name, email: v.email, password: v.password }, quiet401: true });
        if (r.verifySent) return this.screenMessage('mail', 'Confirm your email', `We sent a link to <b>${esc(v.email)}</b>. Open it, then sign in.`);
        return this.done(true);
      }
    } catch (e) {
      if (e.data?.expired) { toast(e.message); return this.screenLogin(); }
      if (e.data?.needsVerification) {
        this.err(e.message);
        const links = $('#auth .auth-links');
        if (links && !$('[data-auth-go="resend-verify"]')) links.insertAdjacentHTML('afterbegin', '<button class="link" data-auth-go="resend-verify">Resend confirmation email</button>');
        return;
      }
      this.err(e.message);
      if (kind === '2fa') { const c = $('#auth .code-input'); if (c) { c.value = ''; c.focus(); } }
    } finally { this.busy(form, false); }
  },

  async go(where) {
    if (where === 'login') { this.pending = null; if (AUTH_ROUTES.includes(parseHash().name)) history.replaceState(null, '', '#/home'); return this.entry(); }
    if (where === 'app') { history.replaceState(null, '', '#/home'); return boot(); }
    if (where === 'forgot') return this.screenForgot();
    if (where === 'signup') return this.screenSignup();
    if (where === 'recovery') { if (this.pending) this.pending.usedRecovery = true; return this.screenRecovery(); }
    if (where === 'back2fa') return this.pending ? this.screen2fa(this.pending) : this.entry();
    if (where === 'resend') {
      try { await api('/api/auth/2fa/resend', { method: 'POST', body: { pending: this.pending?.pending }, quiet401: true }); toast('New code sent'); }
      catch (e) { if (e.data?.expired) { toast(e.message); return this.screenLogin(); } this.err(e.message); }
      return;
    }
    if (where === 'resend-verify') { await api('/api/auth/verify/resend', { method: 'POST', body: { email: this.lastEmail } }).catch(() => {}); toast('Confirmation email sent'); }
  },

  async done(firstTime = false) {
    this.pending = null;
    if (AUTH_ROUTES.includes(parseHash().name)) history.replaceState(null, '', '#/home');
    await boot();
    if (firstTime && state.user) toast(`Welcome, ${state.user.name}!`);
  },

  sessionLost() {
    if (this._lost) return;
    this._lost = true;
    try { audio.pause(); } catch {}
    state.user = null;
    this.entry().then(() => { this._lost = false; toast('You were signed out'); });
  },
  async logout() {
    closeSheet();
    try { await api('/api/auth/logout', { method: 'POST' }); } catch {}
    try { audio.pause(); audio.removeAttribute('src'); } catch {}
    try { localStorage.removeItem('tv_snapshot'); } catch {}
    location.hash = '#/home';
    location.reload();
  },
};

$('#auth').addEventListener('submit', (e) => { const f = e.target.closest('form[data-auth]'); if (f) { e.preventDefault(); Auth.submit(f); } });
$('#auth').addEventListener('click', (e) => { const b = e.target.closest('[data-auth-go]'); if (b) { e.preventDefault(); Auth.go(b.dataset.authGo); } });

/* ======================================================================
 * ACCOUNT PAGE
 * ==================================================================== */
function viewAccount() {
  const u = state.user;
  return `<h1 class="page-title">Account</h1>
    <div class="acct-card profile-card" style="--c:${esc(u.color)}">
      <span class="acct-avatar">${avatarHtml(u, 'lg')}</span>
      <div class="acct-who"><div class="acct-name">${esc(u.name)}</div><div class="muted">${esc(u.email)}</div>
        <div class="badges">${u.role === 'admin' ? '<span class="badge accent">Admin</span>' : '<span class="badge">Member</span>'}${u.emailVerified ? '<span class="badge ok">Email confirmed</span>' : '<span class="badge warn">Email not confirmed</span>'}</div></div>
      <button class="btn-pill ghost" data-acct="profile">${icon('edit')}<span>Edit profile</span></button>
    </div>
    ${isAdmin() ? `<a class="acct-card link-card" href="#/admin">${icon('cog')}<div><b>Admin panel</b><div class="muted">Users, invites, songs, settings and updates</div></div><span class="chev">${icon('back')}</span></a>` : ''}
    <h2 class="acct-h">Sign-in</h2>
    <div class="acct-card list">
      <div class="acct-row"><div>${icon('mail')}<div><b>Email</b><div class="muted">${esc(u.email)}</div></div></div>
        <div class="row-actions">${!u.emailVerified && state.me?.smtp ? `<button class="section-more" data-acct="resend-verify">Resend confirmation</button>` : ''}<button class="section-more" data-acct="email">Change</button></div></div>
      <div class="acct-row"><div>${icon('key')}<div><b>Password</b><div class="muted">Use at least 8 characters</div></div></div>
        <button class="section-more" data-acct="password">Change</button></div>
    </div>
    <h2 class="acct-h">Two-step sign-in</h2>
    <p class="muted acct-p">After your password, TuneVault asks for a second code — so a leaked password alone isn't enough to get in.</p>
    <div id="acctTwofa" class="twofa-options"><div class="search-hint">Loading…</div></div>
    <h2 class="acct-h">Your devices</h2>
    <div id="acctSessions" class="acct-card list"><div class="search-hint">Loading…</div></div>
    <button class="btn-pill ghost danger-text" data-acct="logout" style="margin-top:22px">${icon('logout')}<span>Sign out</span></button>
    <p class="hint">TuneVault ${esc(state.me?.version || '')}</p>`;
}

function describeUA(ua = '') {
  const os = /iPhone|iPad/.test(ua) ? 'iPhone / iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'Device';
  const br = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  return `${br} on ${os}`;
}

const Account = {
  sec: null,
  async load() {
    try { this.sec = await api('/api/account/security'); } catch { return; }
    if (parseHash().name !== 'account') return;
    const m = this.sec.twofa;
    const opt = (id, ic, title, text, extra = '') => `<button class="twofa-opt${m === id ? ' current' : ''}" data-acct="2fa-${id}">
      <span class="t-ic">${icon(ic)}</span><span class="t-body"><b>${title}</b><span>${text}</span>${extra}</span>
      <span class="t-state">${m === id ? `${icon('tick')} On` : ''}</span></button>`;
    $('#acctTwofa').innerHTML =
      opt('none', 'lock', 'Off', 'Only your password is needed.')
      + opt('email', 'mail', 'Email code', 'A 6-digit code is emailed to you when you sign in.', this.sec.smtp ? '' : '<em>Needs email set up on the server</em>')
      + opt('totp', 'phone', 'Authenticator app', 'Codes from Google Authenticator, Microsoft Authenticator, Authy…')
      + (m !== 'none' ? `<div class="recovery-line">${icon('key')}<span>${this.sec.recoveryLeft} recovery code${this.sec.recoveryLeft !== 1 ? 's' : ''} left</span><button class="section-more" data-acct="recovery">Make new codes</button></div>` : '');
    $('#acctSessions').innerHTML = this.sec.sessions.map((s) => `<div class="acct-row">
        <div>${icon('devices')}<div><b>${esc(describeUA(s.ua))}</b>${s.current ? ' <span class="badge ok">This device</span>' : ''}<div class="muted">Active ${fmtAgo(s.lastSeen)} • signed in ${new Date(s.createdAt).toLocaleDateString()}</div></div></div>
        ${s.current ? '' : `<button class="section-more" data-acct="revoke" data-id="${s.id}">Sign out</button>`}</div>`).join('')
      + (this.sec.sessions.length > 1 ? `<div class="acct-row end"><button class="section-more" data-acct="revoke-others">Sign out all other devices</button></div>` : '');
  },

  pwModal(title, text, then) {
    openModal(`<h3>${esc(title)}</h3><p class="modal-text">${esc(text)}</p>
      <form data-modal-form="pw"><input type="email" autocomplete="username" value="${esc(state.user.email)}" hidden>
      <label>Your password</label><input type="password" name="password" autocomplete="current-password" required>
      <p class="form-err"></p>
      <div class="modal-actions"><button type="button" class="btn-ghost" data-close-modal>Cancel</button><button type="submit" class="btn-primary">Continue</button></div></form>`);
    this.onForm = async (v, form) => then(v.password, form);
  },
  formErr(form, msg) { const e = form.querySelector('.form-err'); if (e) e.textContent = msg || ''; },

  showRecovery(codes) {
    const text = `TuneVault recovery codes for ${state.user.email}\nEach code works once.\n\n${codes.join('\n')}\n`;
    openModal(`<div class="auth-icon">${icon('key')}</div><h3>Save your recovery codes</h3>
      <p class="modal-text">If you lose your phone or can't get emails, each of these codes lets you sign in once. Keep them somewhere safe — they won't be shown again.</p>
      <div class="rec-grid">${codes.map((c) => `<code>${c}</code>`).join('')}</div>
      <div class="modal-actions"><button class="btn-ghost" data-copy="${esc(codes.join('\n'))}">${icon('copy')} Copy</button>
        <a class="btn-ghost" download="tunevault-recovery-codes.txt" href="data:text/plain;charset=utf-8,${enc(text)}">${icon('download')} Download</a>
        <button class="btn-primary" data-close-modal>I saved them</button></div>`, 'wide');
  },

  async handle(el) {
    const a = el.dataset.acct;
    const u = state.user;
    if (a === 'logout') return Auth.logout();
    if (a === 'profile') {
      const swatches = AVATAR_COLORS.map((c) => `<span class="swatch${c === u.color ? ' active' : ''}" data-color="${c}" style="background:${c}"></span>`).join('');
      const emojis = AVATAR_EMOJI.map((e) => `<button type="button" class="emoji-btn${e === u.emoji ? ' active' : ''}" data-emoji="${e}">${e}</button>`).join('');
      openModal(`<h3>Edit profile</h3>
        <form data-modal-form="profile">
        <div class="avatar-preview"><span id="prevAvatar">${avatarHtml(u, 'md')}</span><div class="muted">How you appear to your family.</div></div>
        <label>Name</label><input name="name" maxlength="40" value="${esc(u.name)}" required>
        <label>Icon</label><div class="picker-row" id="emojiRow"><button type="button" class="emoji-btn${!u.emoji ? ' active' : ''}" data-emoji="">Aa</button>${emojis}</div>
        <label>Color</label><div class="picker-row" id="colorRow">${swatches}</div>
        <p class="form-err"></p>
        <div class="modal-actions"><button type="button" class="btn-ghost" data-close-modal>Cancel</button><button type="submit" class="btn-primary">Save</button></div></form>`);
      const refresh = () => { const p = { name: $('#modal [name=name]').value || u.name, emoji: $('#emojiRow .active')?.dataset.emoji ?? '', color: $('#colorRow .active')?.dataset.color || u.color }; $('#prevAvatar').innerHTML = avatarHtml(p, 'md'); };
      $('#emojiRow').onclick = (e) => { const b = e.target.closest('[data-emoji]'); if (!b) return; $$('#emojiRow .emoji-btn').forEach((x) => x.classList.remove('active')); b.classList.add('active'); refresh(); };
      $('#colorRow').onclick = (e) => { const s = e.target.closest('[data-color]'); if (!s) return; $$('#colorRow .swatch').forEach((x) => x.classList.remove('active')); s.classList.add('active'); refresh(); };
      $('#modal [name=name]').oninput = refresh;
      this.onForm = async (v) => {
        const r = await api('/api/account', { method: 'PATCH', body: { name: v.name, emoji: $('#emojiRow .active')?.dataset.emoji ?? '', color: $('#colorRow .active')?.dataset.color } });
        state.user = r.user; paintAvatar(); closeModal(); refreshView(); toast('Profile saved');
      };
      return;
    }
    if (a === 'password') {
      openModal(`<h3>Change password</h3><form data-modal-form="password">
        <input type="email" autocomplete="username" value="${esc(u.email)}" hidden>
        <label>Current password</label><input type="password" name="current" autocomplete="current-password" required>
        <label>New password</label><input type="password" name="next" autocomplete="new-password" required placeholder="At least 8 characters">
        <label>Repeat new password</label><input type="password" name="next2" autocomplete="new-password" required>
        <p class="modal-text small">Your other devices will be signed out.</p><p class="form-err"></p>
        <div class="modal-actions"><button type="button" class="btn-ghost" data-close-modal>Cancel</button><button type="submit" class="btn-primary">Change password</button></div></form>`);
      this.onForm = async (v, form) => {
        if (v.next !== v.next2) return this.formErr(form, "The new passwords don't match");
        await api('/api/account/password', { method: 'POST', body: { current: v.current, next: v.next } });
        closeModal(); toast('Password changed'); this.load();
      };
      return;
    }
    if (a === 'email') {
      if (!state.me?.smtp) { toast('Email is not set up on this server — ask an admin to change it'); return; }
      openModal(`<h3>Change email</h3><form data-modal-form="email">
        <label>New email</label><input type="email" name="email" autocomplete="email" required>
        <label>Your password</label><input type="password" name="password" autocomplete="current-password" required>
        <p class="modal-text small">We'll send a confirmation link to the new address. Your email changes once you open it.</p><p class="form-err"></p>
        <div class="modal-actions"><button type="button" class="btn-ghost" data-close-modal>Cancel</button><button type="submit" class="btn-primary">Send link</button></div></form>`);
      this.onForm = async (v) => { await api('/api/account/email', { method: 'POST', body: v }); closeModal(); toast(`Confirmation sent to ${v.email}`); };
      return;
    }
    if (a === 'resend-verify') { try { await api('/api/account/verify/resend', { method: 'POST' }); toast('Confirmation email sent'); } catch (e) { toast(e.message); } return; }
    if (a === 'revoke') { await api(`/api/account/sessions/${el.dataset.id}`, { method: 'DELETE' }); toast('Signed out that device'); return this.load(); }
    if (a === 'revoke-others') { await api('/api/account/sessions/revoke-others', { method: 'POST' }); toast('Signed out everywhere else'); return this.load(); }

    if (a === '2fa-none') {
      if (this.sec?.twofa === 'none') return;
      return this.pwModal('Turn off two-step sign-in?', 'Only your password will be needed to sign in.', async (password) => {
        await api('/api/account/2fa/disable', { method: 'POST', body: { password } });
        closeModal(); toast('Two-step sign-in is off'); this.load(); state.user.twofa = 'none';
      });
    }
    if (a === '2fa-email') {
      if (this.sec?.twofa === 'email') return;
      if (!this.sec?.smtp) { toast('Email is not set up on this server — use an authenticator app'); return; }
      return this.pwModal('Email codes', 'Confirm your password, then we\'ll email you a code to check it works.', async (password) => {
        const r = await api('/api/account/2fa/email/start', { method: 'POST', body: { password } });
        openModal(`<div class="auth-icon">${icon('mail')}</div><h3>Check your email</h3><p class="modal-text">Enter the code we sent to ${esc(r.emailHint)}.</p>
          <form data-modal-form="code"><input name="code" class="code-input" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••" required><p class="form-err"></p>
          <div class="modal-actions"><button type="button" class="btn-ghost" data-close-modal>Cancel</button><button type="submit" class="btn-primary">Turn on</button></div></form>`);
        this.onForm = async (v) => {
          const res = await api('/api/account/2fa/email/confirm', { method: 'POST', body: { code: v.code } });
          state.user.twofa = 'email'; this.load(); this.showRecovery(res.recoveryCodes);
        };
      });
    }
    if (a === '2fa-totp') {
      if (this.sec?.twofa === 'totp') return;
      return this.pwModal('Authenticator app', 'Confirm your password to set up your authenticator app.', async (password) => {
        const r = await api('/api/account/2fa/totp/start', { method: 'POST', body: { password } });
        openModal(`<h3>Set up your authenticator app</h3>
          <ol class="steps"><li>Open your authenticator app and add a new account.</li><li>Scan this QR code${innerWidth < 700 ? ', or tap “Open in app”' : ''}.</li><li>Enter the 6-digit code it shows.</li></ol>
          <div class="qr-box"><img src="${r.qr}" alt="QR code for your authenticator app" width="200" height="200"></div>
          <div class="secret-line"><span class="muted">Can't scan? Enter this key:</span><code>${esc(r.secret.replace(/(.{4})/g, '$1 ').trim())}</code>
            <button type="button" class="link" data-copy="${esc(r.secret)}">Copy</button> ${innerWidth < 700 ? `<a class="link" href="${esc(r.otpauth)}">Open in app</a>` : ''}</div>
          <form data-modal-form="code"><input name="code" class="code-input" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••" required><p class="form-err"></p>
          <div class="modal-actions"><button type="button" class="btn-ghost" data-close-modal>Cancel</button><button type="submit" class="btn-primary">Turn on</button></div></form>`, 'wide');
        this.onForm = async (v) => {
          const res = await api('/api/account/2fa/totp/confirm', { method: 'POST', body: { code: v.code } });
          state.user.twofa = 'totp'; this.load(); this.showRecovery(res.recoveryCodes);
        };
      });
    }
    if (a === 'recovery') {
      return this.pwModal('New recovery codes', 'Your old recovery codes will stop working.', async (password) => {
        const r = await api('/api/account/2fa/recovery', { method: 'POST', body: { password } });
        this.load(); this.showRecovery(r.recoveryCodes);
      });
    }
  },
};

/* forms inside modals (account + admin) */
$('#modal').addEventListener('submit', async (e) => {
  const form = e.target.closest('form[data-modal-form]');
  if (!form) return;
  e.preventDefault();
  const handler = form.dataset.owner === 'admin' ? Admin.onForm : Account.onForm;
  if (!handler) return;
  const btn = form.querySelector('button[type=submit]');
  const err = form.querySelector('.form-err');
  if (err) err.textContent = '';
  if (btn) btn.disabled = true;
  try { await handler(Object.fromEntries(new FormData(form)), form); }
  catch (ex) { if (err) err.textContent = ex.message; else toast(ex.message); const c = form.querySelector('.code-input'); if (c) { c.value = ''; c.focus(); } }
  finally { if (btn && document.contains(btn)) btn.disabled = false; }
});
$('#modal').addEventListener('input', (e) => {
  const c = e.target.closest('.code-input:not(.rec)');
  if (c) { c.value = c.value.replace(/\D/g, '').slice(0, 6); if (c.value.length === 6) c.form?.requestSubmit(); }
});
