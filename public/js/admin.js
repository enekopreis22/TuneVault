/* TuneVault — admin panel and the song / credits editor. */
'use strict';

const CREDIT_ROLES = ['Featured artist', 'Songwriter', 'Lyricist', 'Composer', 'Producer', 'Co-producer', 'Mixing engineer', 'Mastering engineer', 'Engineer', 'Arranger', 'Remixer', 'Performer', 'Other'];
const ADMIN_TABS = [['overview', 'Overview', 'chart'], ['users', 'Users', 'people'], ['songs', 'Songs', 'note'], ['settings', 'Settings', 'cog'], ['updates', 'Updates', 'refresh']];

function viewAdmin() {
  if (!isAdmin()) return `<div class="empty">${icon('lock')}<h3>Admins only</h3></div>`;
  const tab = state.adminTab;
  return `<h1 class="page-title">Admin</h1>
    <div class="tabs admin-tabs">${ADMIN_TABS.map(([id, l, ic]) => `<button class="chip${tab === id ? ' active' : ''}" data-admtab="${id}">${icon(ic)}<span>${l}</span></button>`).join('')}</div>
    <div id="adminBody"><div class="search-hint">Loading…</div></div>`;
}

const Admin = {
  users: null, onForm: null, pollTimer: null, songQ: '',

  async load() {
    const tab = state.adminTab;
    const body = () => $('#adminBody');
    try {
      if (tab === 'overview') this.overview(await api('/api/admin/overview'));
      else if (tab === 'users') { this.users = await api('/api/admin/users'); this.renderUsers(); }
      else if (tab === 'songs') { if (!this.users) this.users = await api('/api/admin/users'); this.renderSongs(); }
      else if (tab === 'settings') this.settings((await api('/api/admin/overview')));
      else if (tab === 'updates') this.updates();
    } catch (e) { if (body()) body().innerHTML = `<div class="empty"><h3>Couldn't load</h3><p>${esc(e.message)}</p></div>`; }
  },
  set(html) { const b = $('#adminBody'); if (b && parseHash().name === 'admin') b.innerHTML = html; },

  /* ---------- overview ---------- */
  overview(o) {
    const c = o.counts, st = o.storage;
    const used = (st.music || 0) + (st.covers || 0);
    const pct = st.total ? Math.min(100, ((st.total - st.free) / st.total) * 100) : 0;
    const tile = (n, l, ic) => `<div class="stat">${icon(ic)}<div class="stat-n">${n}</div><div class="stat-l">${l}</div></div>`;
    const up = Math.round(o.uptime / 3600);
    this.set(`<div class="stat-grid">
        ${tile(c.songs, 'Songs', 'note')}${tile(c.albums, 'Albums', 'disc')}${tile(c.artists, 'Artists', 'person')}
        ${tile(c.users, `Accounts · ${c.activeWeek} active this week`, 'people')}${tile(c.plays, 'Plays', 'play')}${tile(c.addedWeek, 'Added this week', 'upload')}
      </div>
      <div class="adm-grid">
        <div class="adm-card"><h3>${icon('disc')} Storage</h3>
          <div class="kv"><span>Music</span><b>${fmtBytes(st.music)}</b></div><div class="kv"><span>Covers</span><b>${fmtBytes(st.covers)}</b></div>
          ${st.total ? `<div class="meter"><i style="width:${pct.toFixed(1)}%"></i></div><div class="kv small"><span>Disk ${pct.toFixed(0)}% full</span><b>${fmtBytes(st.free)} free of ${fmtBytes(st.total)}</b></div>` : ''}
          <div class="kv small"><span>TuneVault uses</span><b>${fmtBytes(used)}</b></div></div>
        <div class="adm-card"><h3>${icon('mail')} Email</h3>
          ${o.smtp.configured ? `<p class="ok-text">${icon('tick')} Configured</p><p class="muted small">${esc(o.smtp.describe)}</p><button class="btn-pill ghost" data-adm="test-email">${icon('mail')}<span>Send a test email to me</span></button>`
            : `<p class="warn-text">Not configured</p><p class="muted small">Invites, password resets and email 2FA codes need SMTP settings in <code>.env</code> (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM). Until then you can copy invite and reset links by hand.</p>`}</div>
        <div class="adm-card"><h3>${icon('refresh')} Version</h3>
          <div class="kv"><span>TuneVault</span><b>${esc(o.version)}</b></div>
          <div class="kv"><span>Auto-restart after updates</span><b>${o.supervised ? 'Yes' : 'No'}</b></div>
          <button class="btn-pill ghost" data-admtab="updates">${icon('refresh')}<span>Check for updates</span></button></div>
        <div class="adm-card"><h3>${icon('cog')} Server</h3>
          <div class="kv"><span>Public address</span><b>${esc(o.appUrl || 'not set (APP_URL)')}</b></div>
          <div class="kv"><span>Node.js</span><b>${esc(o.node)}</b></div><div class="kv"><span>System</span><b>${esc(o.platform)}</b></div>
          <div class="kv"><span>Running for</span><b>${up >= 48 ? Math.round(up / 24) + ' days' : up + ' h'}</b></div>
          <div class="kv"><span>Genius lyrics</span><b>${o.genius ? 'On' : 'Off'}</b></div></div>
      </div>
      ${c.legacyProfiles ? `<div class="adm-note">${icon('people')}<span>${c.legacyProfiles} old profile${c.legacyProfiles > 1 ? 's are' : ' is'} still waiting for an account. Invite the person from <button class="link" data-admtab="users">Users</button> and their playlists move over.</span></div>` : ''}`);
  },

  /* ---------- users ---------- */
  renderUsers() {
    const d = this.users;
    const twofaLabel = { none: '', email: 'Email 2FA', totp: 'App 2FA' };
    const rows = d.users.map((u) => `<div class="u-row${u.disabled ? ' disabled' : ''}">
        ${avatarHtml(u, 'md')}
        <div class="u-main"><div class="u-name">${esc(u.name)}${u.id === state.user.id ? ' <span class="muted">(you)</span>' : ''}</div>
          <div class="muted u-mail">${esc(u.email)}</div>
          <div class="badges">${u.role === 'admin' ? '<span class="badge accent">Admin</span>' : ''}${u.twofa !== 'none' ? `<span class="badge ok">${twofaLabel[u.twofa]}</span>` : ''}${u.emailVerified ? '' : '<span class="badge warn">Unconfirmed email</span>'}${u.disabled ? '<span class="badge danger">Disabled</span>' : ''}</div></div>
        <div class="u-stats muted"><span>Seen ${fmtAgo(u.lastSeen)}</span><span>${u.plays} plays · ${u.playlists} playlists · ${u.uploads} uploads</span></div>
        <button class="icon-btn" data-adm="user-menu" data-id="${u.id}" aria-label="Actions for ${esc(u.name)}">${icon('more')}</button>
      </div>`).join('');
    const invites = d.invites.map((i) => `<div class="u-row"><span class="avatar md" style="background:#333">${icon('mail')}</span>
        <div class="u-main"><div class="u-name">${esc(i.email)}</div><div class="muted">${i.role === 'admin' ? 'Admin · ' : ''}${i.profile ? `gets old profile “${esc(i.profile)}” · ` : ''}expires ${new Date(i.expires).toLocaleDateString()}</div></div>
        <div class="u-stats"></div><button class="section-more" data-adm="revoke-invite" data-id="${i.id}">Revoke</button></div>`).join('');
    const legacy = d.legacyProfiles.map((p) => `<div class="u-row">${avatarHtml(p, 'md')}
        <div class="u-main"><div class="u-name">${esc(p.name)}</div><div class="muted">Old profile · ${p.playlists} playlists · ${p.plays} plays</div></div>
        <div class="u-stats"></div><div class="row-actions"><button class="section-more" data-adm="invite" data-profile="${esc(p.id)}">Invite</button><button class="icon-btn" data-adm="del-legacy" data-id="${esc(p.id)}" aria-label="Delete old profile">${icon('trash')}</button></div></div>`).join('');
    this.set(`<div class="adm-head"><div><h2 class="section-title">Accounts</h2><div class="muted">${d.users.length} account${d.users.length !== 1 ? 's' : ''}</div></div>
        <button class="btn-pill solid" data-adm="invite">${icon('plus')}<span>Invite someone</span></button></div>
      <div class="u-list">${rows}</div>
      ${invites ? `<h3 class="adm-sub">Pending invites</h3><div class="u-list">${invites}</div>` : ''}
      ${legacy ? `<h3 class="adm-sub">Old profiles waiting for an account</h3><p class="muted small">From the profile version of TuneVault. Invite someone and pick their old profile — their playlists and history move into the new account.</p><div class="u-list">${legacy}</div>` : ''}`);
  },
  userMenu(id, anchor) {
    const u = this.users.users.find((x) => x.id === id); if (!u) return;
    const me = u.id === state.user.id;
    const items = [
      u.role === 'admin' ? sheetItem('person', 'Make regular member', `data-adm="role" data-id="${id}" data-role="user"`) : sheetItem('shield', 'Make admin', `data-adm="role" data-id="${id}" data-role="admin"`),
      sheetItem('key', 'Create password reset link', `data-adm="reset-link" data-id="${id}"`),
      u.twofa !== 'none' ? sheetItem('lock', 'Turn off their two-step sign-in', `data-adm="reset-2fa" data-id="${id}"`) : '',
      !u.emailVerified ? sheetItem('tick', 'Mark email as confirmed', `data-adm="verify" data-id="${id}"`) : '',
      sheetItem('devices', 'Sign out on all devices', `data-adm="signout" data-id="${id}"`),
      !me ? (u.disabled ? sheetItem('check', 'Enable account', `data-adm="disable" data-id="${id}" data-on="0"`) : sheetItem('lock', 'Disable account', `data-adm="disable" data-id="${id}" data-on="1"`, 'danger')) : '',
      !me ? sheetItem('trash', 'Delete account', `data-adm="delete-user" data-id="${id}"`, 'danger') : '',
    ].filter(Boolean).join('');
    showSheet(`<div class="sheet-head"><span style="width:46px;flex:none">${avatarHtml(u, 'md')}</span><div style="min-width:0"><div class="sh-t">${esc(u.name)}</div><div class="sh-s">${esc(u.email)}</div></div></div>${items}`, anchor);
  },
  inviteModal(profileId = '') {
    const legacy = this.users?.legacyProfiles || [];
    openModal(`<h3>Invite someone</h3>
      <form data-modal-form="invite" data-owner="admin">
        <label>Email</label><input type="email" name="email" required autocomplete="off" placeholder="name@example.com">
        <label>Role</label><select name="role"><option value="user">Member — listen, make playlists${state.me?.canUpload ? ', upload' : ''}</option><option value="admin">Admin — everything, including this panel</option></select>
        ${legacy.length ? `<label>Give them an old profile</label><select name="claimProfileId"><option value="">No — start fresh</option>${legacy.map((p) => `<option value="${esc(p.id)}"${p.id === profileId ? ' selected' : ''}>${esc(p.name)} (${p.playlists} playlists)</option>`).join('')}</select>` : ''}
        <p class="modal-text small">${this.users?.smtp ? 'They get an email with a link to create their account. The link works for 7 days.' : "Email isn't set up, so you'll get a link to send them yourself (WhatsApp, text…). It works for 7 days."}</p>
        <p class="form-err"></p>
        <div class="modal-actions"><button type="button" class="btn-ghost" data-close-modal>Cancel</button><button type="submit" class="btn-primary">Create invite</button></div>
      </form>`);
    this.onForm = async (v) => {
      const r = await api('/api/admin/invite', { method: 'POST', body: v });
      this.linkModal('Invite ready', r.emailed ? `We emailed ${v.email}. You can also send them this link:` : `Send ${v.email} this link — it works for 7 days and only once:`, r.link);
      this.users = await api('/api/admin/users'); this.renderUsers();
    };
  },
  linkModal(title, text, link) {
    openModal(`<div class="auth-icon">${icon('check')}</div><h3>${esc(title)}</h3><p class="modal-text">${esc(text)}</p>
      <div class="link-box"><code>${esc(link)}</code></div>
      <div class="modal-actions"><button class="btn-ghost" data-copy="${esc(link)}">${icon('copy')} Copy link</button>
      ${navigator.share ? `<button class="btn-ghost" data-share="${esc(link)}">Share…</button>` : ''}
      <button class="btn-primary" data-close-modal>Done</button></div>`, 'wide');
  },

  /* ---------- songs ---------- */
  renderSongs() {
    const names = Object.fromEntries((this.users?.users || []).map((u) => [u.id, u.name]));
    const q = this.songQ.toLowerCase();
    const list = state.songs.filter((s) => !q || [s.title, s.artist, s.album, s.genre, ...(s.credits || []).map((c) => c.name)].some((x) => (x || '').toLowerCase().includes(q)))
      .sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
    const noCredits = state.songs.filter((s) => !(s.credits || []).length).length;
    const noGenre = state.songs.filter((s) => !s.genre).length;
    this.set(`<div class="adm-head"><div><h2 class="section-title">Songs</h2><div class="muted">${state.songs.length} songs${noGenre ? ` · ${noGenre} without genre` : ''}${noCredits ? ` · ${noCredits} without credits` : ''}</div></div>
        <button class="btn-pill solid" data-act="upload">${icon('upload')}<span>Upload</span></button></div>
      <label class="searchbox inline"><span class="searchbox-icon">${icon('search')}</span><input id="admSongSearch" type="search" placeholder="Filter by title, artist, album, genre, credit…" value="${esc(this.songQ)}"></label>
      <div class="song-table">${list.slice(0, 400).map((s) => `<div class="st-row" data-act="edit-song" data-sid="${s.id}" role="button" tabindex="0">
          <span class="row-art">${artImg(s.id)}</span>
          <span class="st-main"><b>${esc(s.title)}</b><span class="muted">${esc(s.artist)}${s.album ? ' • ' + esc(s.album) : ''}</span></span>
          <span class="st-genre">${s.genre ? esc(s.genre) : '<span class="warn-text">no genre</span>'}</span>
          <span class="st-credits muted">${(s.credits || []).length ? `${s.credits.length} credit${s.credits.length > 1 ? 's' : ''}` : '—'}</span>
          <span class="st-up muted">${esc(names[s.uploadedBy] || '—')}<br>${s.addedAt ? new Date(s.addedAt).toLocaleDateString() : ''}</span>
          <span class="st-edit">${icon('edit')}</span></div>`).join('')}
        ${list.length > 400 ? `<p class="hint">Showing 400 of ${list.length} — filter to narrow down.</p>` : ''}
        ${!list.length ? `<div class="search-hint">No songs match.</div>` : ''}</div>`);
    const inp = $('#admSongSearch');
    if (inp && this._refocus) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); this._refocus = false; }
  },

  /* ---------- settings ---------- */
  settings(o) {
    const s = o.settings;
    this.set(`<form class="adm-card settings-form" data-adm-settings>
      <h3>${icon('cog')} General</h3>
      <label>Server name</label><input name="siteName" maxlength="40" value="${esc(s.siteName)}">
      <p class="field-hint">Shown on the sign-in screen and in emails.</p>
      <label class="toggle-row"><span><b>Allow anyone to sign up</b><span class="muted">Off = invite only (recommended for a family server).${o.smtp.configured ? '' : ' New sign-ups can only confirm their email once SMTP is set up.'}</span></span>
        <input type="checkbox" name="allowSignup"${s.allowSignup ? ' checked' : ''} class="switch-input"></label>
      <label>Who can upload music</label>
      <select name="uploadRole"><option value="everyone"${s.uploadRole === 'everyone' ? ' selected' : ''}>Everyone with an account</option><option value="admins"${s.uploadRole === 'admins' ? ' selected' : ''}>Admins only</option></select>
      <p class="field-hint">Song details and credits can always only be edited by admins. Anyone can add lyrics.</p>
      <div class="modal-actions"><button type="submit" class="btn-primary">Save settings</button></div>
    </form>`);
  },

  /* ---------- updates ---------- */
  async updates(force = false) {
    this.set(`<div class="search-hint">Checking GitHub…</div>`);
    let u;
    try { u = await api(`/api/admin/update${force ? '?force=1' : ''}`); }
    catch (e) { u = { error: e.message, ...(e.data || {}) }; }
    this.renderUpdates(u);
    if (['downloading', 'installing', 'restarting'].includes(u.status?.state)) this.poll();
  },
  renderUpdates(u) {
    const st = u.status || {};
    const running = ['downloading', 'installing', 'restarting'].includes(st.state);
    const notes = (u.notes || '').trim();
    this.set(`<div class="adm-card update-card">
        <div class="upd-top"><div><div class="muted">Installed</div><div class="upd-ver">${esc(u.current || state.me?.version)}</div></div>
          <div><div class="muted">Latest release</div><div class="upd-ver">${esc(u.latest || '—')}</div></div>
          <button class="btn-pill ghost" data-adm="check-update"${running ? ' disabled' : ''}>${icon('refresh')}<span>Check again</span></button></div>
        ${u.error ? `<div class="adm-note warn">${icon('close')}<span>Couldn't reach GitHub: ${esc(u.error)}</span></div>` : ''}
        ${u.noReleases ? `<div class="adm-note">${icon('refresh')}<span><b>${esc(u.repo)}</b> has no releases yet. Updates appear here once you publish one on GitHub (Releases → Draft a new release, tag like <code>v2.0.1</code>, with a higher version in package.json).</span></div>` : ''}
        ${!u.error && !u.noReleases && !u.updateAvailable && u.latest ? `<p class="ok-text">${icon('tick')} You're on the latest version.</p>` : ''}
        ${u.updateAvailable ? `<div class="release"><div class="rel-head"><b>${esc(u.name || u.latest)}</b><span class="muted">${u.publishedAt ? 'Released ' + new Date(u.publishedAt).toLocaleDateString() : ''}</span></div>
            ${notes ? `<div class="rel-notes">${esc(notes)}</div>` : ''}
            ${u.url ? `<a class="link" href="${esc(u.url)}" target="_blank" rel="noopener">View on GitHub ${icon('back', 'flip')}</a>` : ''}
            ${!u.supervised ? `<div class="adm-note warn">${icon('refresh')}<span>TuneVault isn't running as a service (systemd or pm2), so it can't restart itself. After the update finishes, restart it by hand.</span></div>` : ''}
            <button class="btn-pill solid big" data-adm="do-update"${running ? ' disabled' : ''}>${icon('download')}<span>Update to ${esc(u.latest)}</span></button>
            <p class="muted small">Your music, accounts, playlists and .env are never touched. The current version is backed up to data/backups first.</p></div>` : ''}
        ${st.log?.length ? `<div class="upd-log" id="updLog"><div class="upd-state">${esc({ downloading: 'Downloading…', installing: 'Installing…', restarting: 'Restarting…', done: 'Installed', error: 'Failed' }[st.state] || '')}</div>${st.log.map((l) => `<div>${esc(l)}</div>`).join('')}</div>` : ''}
      </div>
      <p class="muted small">Checks <b>${esc(u.repo || 'GitHub')}</b>. Change it with GITHUB_REPO in .env (and GITHUB_TOKEN for a private repo).</p>`);
  },
  poll() {
    clearInterval(this.pollTimer);
    let restartingSince = 0;
    this.pollTimer = setInterval(async () => {
      if (parseHash().name !== 'admin' || state.adminTab !== 'updates') { clearInterval(this.pollTimer); return; }
      try {
        const st = await api('/api/admin/update/status', { quiet401: true });
        if (st.state === 'restarting' && !restartingSince) restartingSince = Date.now();
        const log = $('#updLog');
        if (log) log.innerHTML = `<div class="upd-state">${esc({ downloading: 'Downloading…', installing: 'Installing…', restarting: 'Restarting…', done: 'Installed', error: 'Failed' }[st.state] || '')}</div>${st.log.map((l) => `<div>${esc(l)}</div>`).join('')}`;
        else this.renderUpdates({ ...(await api('/api/admin/update').catch(() => ({}))), status: st });
        if (st.version && st.version !== state.me?.version) { clearInterval(this.pollTimer); toast(`Updated to ${st.version} — reloading`); setTimeout(() => location.reload(), 1200); }
        if (st.state === 'error' || st.state === 'done') clearInterval(this.pollTimer);
      } catch {
        /* server is restarting: keep polling until it answers with the new version */
        if (restartingSince && Date.now() - restartingSince > 120000) { clearInterval(this.pollTimer); toast('TuneVault has not come back yet — check the server'); }
      }
    }, 1500);
  },

  /* ---------- actions ---------- */
  async handle(el) {
    const a = el.dataset.adm, id = el.dataset.id;
    const reloadUsers = async () => { this.users = await api('/api/admin/users'); if (state.adminTab === 'users') this.renderUsers(); };
    try {
      if (a === 'user-menu') return this.userMenu(id, el);
      closeSheet();
      if (a === 'invite') return this.inviteModal(el.dataset.profile || '');
      if (a === 'revoke-invite') { await api(`/api/admin/invites/${id}`, { method: 'DELETE' }); toast('Invite revoked'); return reloadUsers(); }
      if (a === 'del-legacy') {
        if (!(await confirmBox('Delete old profile?', 'Its playlists and history are deleted. This cannot be undone.', 'Delete', true))) return;
        await api(`/api/admin/legacy/${enc(id)}`, { method: 'DELETE' }); toast('Old profile deleted'); return reloadUsers();
      }
      if (a === 'role') { await api(`/api/admin/users/${id}`, { method: 'PATCH', body: { role: el.dataset.role } }); toast(el.dataset.role === 'admin' ? 'Now an admin' : 'Now a regular member'); return reloadUsers(); }
      if (a === 'verify') { await api(`/api/admin/users/${id}`, { method: 'PATCH', body: { emailVerified: true } }); toast('Email marked as confirmed'); return reloadUsers(); }
      if (a === 'disable') {
        const on = el.dataset.on === '1';
        if (on && !(await confirmBox('Disable account?', 'They are signed out everywhere and cannot sign in until you enable the account again.', 'Disable', true))) return;
        await api(`/api/admin/users/${id}`, { method: 'PATCH', body: { disabled: on } }); toast(on ? 'Account disabled' : 'Account enabled'); return reloadUsers();
      }
      if (a === 'reset-2fa') {
        if (!(await confirmBox('Turn off their two-step sign-in?', 'Use this if they lost their phone and their recovery codes. They can turn it back on in their account.', 'Turn off'))) return;
        await api(`/api/admin/users/${id}/reset-2fa`, { method: 'POST' }); toast('Two-step sign-in turned off'); return reloadUsers();
      }
      if (a === 'reset-link') { const r = await api(`/api/admin/users/${id}/password-reset`, { method: 'POST' }); return this.linkModal('Password reset link', r.emailed ? 'We emailed them this link. It works for 24 hours:' : 'Send them this link — it works for 24 hours:', r.link); }
      if (a === 'signout') { await api(`/api/admin/users/${id}/signout`, { method: 'POST' }); toast('Signed out on all devices'); return reloadUsers(); }
      if (a === 'delete-user') {
        const u = this.users.users.find((x) => x.id === id);
        if (!(await confirmBox(`Delete ${u?.name || 'account'}?`, 'Their account, playlists and listening history are deleted. Songs they uploaded stay in the library.', 'Delete account', true))) return;
        await api(`/api/admin/users/${id}`, { method: 'DELETE' }); toast('Account deleted'); return reloadUsers();
      }
      if (a === 'test-email') { const t = toast('Sending…', true); try { const r = await api('/api/admin/test-email', { method: 'POST' }); toast(`Test email sent to ${r.to}`); } finally { t.remove(); } return; }
      if (a === 'check-update') return this.updates(true);
      if (a === 'do-update') {
        if (!(await confirmBox('Update TuneVault?', 'TuneVault downloads the release, installs it and restarts. Music playing on other devices pauses for a few seconds.', 'Update now'))) return;
        await api('/api/admin/update', { method: 'POST' });
        this.renderUpdates({ ...(await api('/api/admin/update')) });
        return this.poll();
      }
    } catch (e) { toast(e.message); }
  },
};

/* settings form */
document.addEventListener('submit', async (e) => {
  const f = e.target.closest('[data-adm-settings]');
  if (!f) return;
  e.preventDefault();
  const v = Object.fromEntries(new FormData(f));
  try {
    const r = await api('/api/admin/settings', { method: 'PATCH', body: { siteName: v.siteName, uploadRole: v.uploadRole, allowSignup: !!v.allowSignup } });
    state.me.siteName = r.settings.siteName; state.me.canUpload = isAdmin() || r.settings.uploadRole === 'everyone';
    document.title = r.settings.siteName;
    toast('Settings saved');
  } catch (ex) { toast(ex.message); }
});
document.addEventListener('input', debounce((e) => {
  if (e.target.id === 'admSongSearch') { Admin.songQ = e.target.value; Admin._refocus = true; Admin.renderSongs(); }
}, 150));

/* ======================================================================
 * SONG EDITOR (admins): details, credits and cover
 * ==================================================================== */
function creditRow(c = { name: '', role: 'Songwriter' }) {
  return `<div class="credit-edit"><input class="ce-name" list="creatorNames" value="${esc(c.name)}" placeholder="Name" maxlength="80">
    <select class="ce-role">${CREDIT_ROLES.map((r) => `<option${r === c.role ? ' selected' : ''}>${r}</option>`).join('')}</select>
    <button type="button" class="icon-btn" data-ce-remove aria-label="Remove credit">${icon('close')}</button></div>`;
}
function openSongEditor(sid) {
  const s = state.byId[sid]; if (!s || !isAdmin()) return;
  const names = [...new Set([...state.creators.keys(), ...state.artists.keys()])].sort();
  openModal(`<h3>Edit song</h3>
    <form data-modal-form="song" data-owner="admin" class="song-editor">
      <div class="se-top">
        <label class="se-cover" title="Replace cover">${artImg(s.id)}<span class="se-cover-hover">${icon('image')}<span>Replace</span></span>
          <input type="file" name="cover" accept="image/jpeg,image/png,image/webp" hidden></label>
        <div class="se-fields">
          <label>Title</label><input name="title" value="${esc(s.title)}" required maxlength="200">
          <label>Artist</label><input name="artist" value="${esc(s.artist)}" list="artistNames" maxlength="200">
        </div>
      </div>
      <label class="check-line" id="seAlbumWrap" hidden><input type="checkbox" name="applyToAlbum" value="1" checked> Use the new cover for the whole album</label>
      <div class="two"><div><label>Album</label><input name="album" value="${esc(s.album)}" maxlength="200"></div><div><label>Album artist</label><input name="albumArtist" value="${esc(s.albumArtist)}" list="artistNames" maxlength="200"></div></div>
      <div class="three"><div><label>Genre</label><input name="genre" value="${esc(s.genre)}" list="genreNames" placeholder="e.g. Pop; Indie"></div>
        <div><label>Year</label><input name="year" type="number" min="1800" max="2100" value="${s.year || ''}"></div>
        <div><label>Track</label><input name="track" type="number" min="0" max="999" value="${s.track || ''}"></div></div>
      <p class="field-hint">Several genres? Separate them with “;”. Each genre gets its own page in Explore.</p>
      <div class="ce-head"><label>Credits</label><button type="button" class="section-more" data-ce-add>${icon('plus')} Add</button></div>
      <div id="ceList">${(s.credits || []).map(creditRow).join('') || ''}</div>
      ${!(s.credits || []).length ? '<p class="field-hint" id="ceEmpty">Add songwriters, producers, featured artists… Each person gets a creator page.</p>' : ''}
      <datalist id="creatorNames">${names.map((n) => `<option value="${esc(n)}">`).join('')}</datalist>
      <datalist id="artistNames">${[...state.artists.keys()].map((n) => `<option value="${esc(n)}">`).join('')}</datalist>
      <datalist id="genreNames">${[...state.genres.keys()].map((n) => `<option value="${esc(n)}">`).join('')}</datalist>
      <p class="form-err"></p>
      <div class="modal-actions"><button type="button" class="btn-ghost danger-text" data-act="delsong-editor" data-sid="${s.id}" style="margin-right:auto">${icon('trash')} Delete</button>
        <button type="button" class="btn-ghost" data-close-modal>Cancel</button><button type="submit" class="btn-primary">Save</button></div>
    </form>`, 'wide');
  const fileIn = $('#modal input[name=cover]');
  fileIn.onchange = () => {
    const f = fileIn.files[0]; if (!f) return;
    const url = URL.createObjectURL(f);
    const box = $('#modal .se-cover');
    box.querySelectorAll('img').forEach((i) => i.remove());
    box.insertAdjacentHTML('afterbegin', `<img src="${url}" alt="">`);
    if (s.album) $('#seAlbumWrap').hidden = false;
  };
  $('#modal').onclick = (e) => {
    if (e.target.closest('[data-ce-add]')) { $('#ceList').insertAdjacentHTML('beforeend', creditRow()); $('#ceEmpty')?.remove(); $$('#ceList .ce-name').pop().focus(); }
    const rm = e.target.closest('[data-ce-remove]'); if (rm) rm.closest('.credit-edit').remove();
  };
  Admin.onForm = async (v) => {
    const credits = $$('#ceList .credit-edit').map((r) => ({ name: $('.ce-name', r).value.trim(), role: $('.ce-role', r).value })).filter((c) => c.name);
    await api(`/api/songs/${sid}`, { method: 'PATCH', body: { title: v.title, artist: v.artist, album: v.album, albumArtist: v.albumArtist, genre: v.genre, year: v.year, track: v.track, credits } });
    const f = fileIn.files[0];
    if (f) {
      const fd = new FormData(); fd.append('cover', f); if (v.applyToAlbum) fd.append('applyToAlbum', '1');
      await api(`/api/songs/${sid}/cover`, { method: 'POST', body: fd });
    }
    $('#modal').onclick = null;
    closeModal();
    await loadLibrary();
    refreshView(); updatePlayerUi();
    if (parseHash().name === 'admin' && state.adminTab === 'songs') Admin.renderSongs();
    toast('Song saved');
  };
}
