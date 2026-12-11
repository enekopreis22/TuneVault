# TuneVault 1.0

Your family's private music streaming server. Upload your own music, then everyone
listens from the website or the installable phone app — with their own account,
playlists and daily mixes.

## What's new in 1.0

| | |
|---|---|
| **Accounts** | Everyone signs in with their own email + password (replaces the shared password and profiles). Invite-only by default. |
| **Two-step sign-in** | Each person chooses in *Account*: off, **email code**, or **authenticator app** (Google/Microsoft Authenticator, Authy…). 8 one-time recovery codes for lost phones. |
| **Email** | Invites, password resets, email confirmation and sign-in codes are sent through your own domain's mail server (SMTP). |
| **Spotify / YouTube-Music-style Home** | Greeting, quick-access grid, *Made for you* mixes, recently played, top artists, genre and decade mixes. |
| **Automated mixes** | My Mix 1–4 (one per taste cluster), Discover, On Repeat, Forgotten Favourites, New Arrivals, Supermix, plus genre, decade and artist-radio mixes. Rebuilt every day per person. Save any mix as a playlist. |
| **Autoplay** | When your queue ends it generates a *new* mix from what you're playing (artist, genre, era, shared songwriters/producers, your taste) — never the same preset. "New mix" in *Up next* rerolls it. |
| **Explore with genre tabs** | *Browse all* genre tiles like Spotify search. Every genre has its own page and its own tab along the top. Songs can have several genres (`Pop; Indie`). |
| **Credits + creator pages** | Songwriters, producers, featured artists… are read from file tags and editable by admins. Every credited person gets a creator page. *Song credits* is in every song's ⋮ menu. |
| **Admin panel** | Overview (storage, email status, version), Users (invite, roles, disable, reset 2FA, reset links, delete), Songs (edit details, credits, cover art), Settings, Updates. |
| **One-click updates** | Admin → Updates checks your GitHub repo's latest release and installs it (backup first, data untouched, auto-restart under systemd/pm2). |

---

## Upgrading your VPS from an earlier version

Your music, playlists and listening history are kept. A backup of the old database
is written to `data/library.v1-backup.json` automatically.

1. **Get the new code onto the server** (this one time by hand — from now on the
   admin panel can update itself):
   ```bash
   cd /root/tunevault
   git pull            # after you've pushed 1.0 to GitHub
   npm install --omit=dev
   ```
2. **Add the new settings to `.env`** — keep your old `PASSWORD=` line for now.
   Compare with `.env.example`; at minimum:
   ```
   APP_URL=https://music.yourdomain.com
   SMTP_HOST=mail.yourdomain.com
   SMTP_PORT=465
   SMTP_SECURE=true
   SMTP_USER=music@yourdomain.com
   SMTP_PASS=…
   SMTP_FROM=TuneVault <music@yourdomain.com>
   GITHUB_REPO=enekopreis22/TuneVault
   ```
   Your mail host lists the SMTP server, port and login. Port 465 → `SMTP_SECURE=true`;
   port 587 → `SMTP_SECURE=false`.
3. `systemctl restart tunevault`
4. Open your site. You'll see **Welcome to TuneVault 1.0**: enter your **old password**,
   your name, email and a new password, and pick which old profile is yours — its
   playlists move into your account. You're now the admin.
5. Admin panel → **Overview → Send a test email to me** to check mail works.
6. Admin panel → **Users**: your family's old profiles are listed under *waiting for
   an account*. Press **Invite** next to each, enter their email — they get a link,
   create a password, and their old playlists come with them.
7. Once everyone's in, you can delete the `PASSWORD=` line from `.env`.

> Without email set up, everything still works: invites and password resets give you
> a link to send yourself (WhatsApp, text…). Email-code 2FA needs SMTP; authenticator
> apps don't.

## Fresh install

```bash
git clone https://github.com/enekopreis22/TuneVault tunevault
cd tunevault && npm install --omit=dev
cp .env.example .env     # edit it
node server.js
```
The log prints a **setup code** (also saved in `data/setup-code.txt`); enter it on the
setup screen to create the admin account. Run it as a service so it survives reboots
and can restart itself after updates:

```ini
# /etc/systemd/system/tunevault.service
[Unit]
Description=TuneVault
After=network.target
[Service]
WorkingDirectory=/root/tunevault
ExecStart=/usr/bin/node server.js
Restart=always
[Install]
WantedBy=multi-user.target
```
`systemctl daemon-reload && systemctl enable --now tunevault`

Behind nginx, keep `client_max_body_size 0;` and the `X-Forwarded-Proto` header from
your existing config — TuneVault uses it to mark sign-in cookies as secure.

---

## Updating from GitHub

1. Bump `"version"` in `package.json` to the next `1.0.x` patch version (e.g. `1.0.1`) and push.
2. On GitHub: **Releases → Draft a new release**, tag `v1.0.1`, publish.
3. In TuneVault: **Admin → Updates → Update to v1.0.1**.

TuneVault downloads the release, copies the current version to `data/backups/`,
installs the new files (never touching `data/`, `.env` or your music), runs
`npm install` and restarts. The page reloads itself when the new version is up.
For a private repo, set `GITHUB_TOKEN`. To roll back, copy a folder from
`data/backups/` over the app files and restart.

## Who can do what

| | Member | Admin |
|---|:-:|:-:|
| Listen, download, playlists, mixes | ✓ | ✓ |
| Add / edit lyrics | ✓ | ✓ |
| Upload music | ✓ *(unless Settings → Admins only)* | ✓ |
| Delete a song | only their own uploads | ✓ |
| Edit song details, genres, credits, cover art | | ✓ |
| Admin panel, invites, updates | | ✓ |

## Tips

- **Credits from tags:** composer, lyricist, writer, producer, mixer, engineer,
  arranger, remixer and extra artists are imported on upload. Tag files with
  e.g. Mp3tag before uploading and the creator pages fill themselves.
- **Synced lyrics:** paste lines with `[mm:ss]` timestamps (⋮ → Edit lyrics) and they
  scroll along. With `GENIUS_TOKEN` set, a Genius link appears for each song.
- **Lost phone:** sign in with a recovery code, or an admin can turn off that
  person's two-step sign-in in Admin → Users.
- **iPhone:** install from **Safari** (Share → Add to Home Screen) and open it once
  while online so offline mode works.
- **Keyboard:** Space play/pause, Shift+→/← next/previous, `/` search.

## Files

```
data/
  music/            audio files
  covers/           cover art
  library.json      songs, accounts, playlists, plays (back this up!)
  backups/          app versions saved before each update
```
