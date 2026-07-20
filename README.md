# TuneVault — your personal music streaming app

Stream and download the music **you** upload, from a private, password-protected
web app that installs on your Android phone (and desktop) like a real app. The
interface is modeled on YouTube Music: Home shelves, Explore, Library, Search,
album / artist / playlist pages, a full-screen player with queue, autoplay,
synced lyrics (with an optional Genius link), and offline downloads.

It's **one program**. The same server powers the website and the installable app —
you don't run two things.

---

## What you get

| Feature | How it works |
|---|---|
| **Password login** | One household password (that you set). Nobody reaches your library without it. Sessions last 180 days so you rarely re-enter it. |
| **Family profiles** | After the password, a **"Who's listening?"** screen (like Netflix / YT Music). Everyone shares the same music library, but **each person gets their own playlists, play counts, and "Recently played."** Profiles are optional to add — start with one and grow. Each can have an optional 4–8 digit **PIN**. Switch anytime from the avatar in the top-right. |
| **Upload** | Drag files in or tap **Upload**. Reads title / artist / album / track / year / genre and cover art straight from the file's tags. MP3, M4A, AAC, FLAC, OGG, OPUS, WAV. |
| **Search / Browse / Playlists / Albums / Artists** | Album & artist pages are built automatically from your files' tags. Make playlists, reorder, rename, delete. |
| **Download (offline)** | Like Spotify/YT Music: tap ⋮ → **Download** on a song, album, or playlist. Stored on the device; plays with no connection. There's also **Save file to device** if you want the raw file in your Downloads folder. |
| **Autoplay** | When the queue ends, it keeps going with similar songs (same artist → genre → library). Toggle in the player. |
| **Lyrics** | Reads lyrics embedded in the file, supports `[mm:ss]` **synced** lyrics (karaoke-style highlight), and you can paste your own. With a free Genius token it also shows a "Read on Genius" card. |
| **Installable app** | It's a PWA — Android Chrome offers **"Add to Home screen"** and it opens full-screen with its own icon, no browser bar. Works offline once installed. |

---

## Using it with your family (profiles)

The **household password** is the front door — it keeps outsiders out. Once anyone
is past it, they choose a **profile** on the "Who's listening?" screen.

- **Shared:** the music library itself (every upload is available to everyone).
- **Personal per profile:** playlists, play counts, and "Recently played."
- **Add / edit / delete profiles:** on the picker tap **Manage profiles**, or use
  the avatar menu (top-right) → **Manage profiles**. Pick a name, an icon (emoji or
  the first letter), and a color.
- **Optional PIN:** give a profile a 4–8 digit PIN if you want it separated from the
  others (e.g. a parent's profile). PINs gate *which profile you enter*, not the
  household — they're a soft boundary between family members, not hardened security.
- **Switch profiles:** tap the avatar in the top-right → **Switch profile**.
- **Sign out completely:** avatar menu → **Sign out of TuneVault** (drops the
  household session; next visit asks for the password again).

Your existing library upgrades automatically: the first time the new version runs,
everything you already had becomes a default profile named **"Me"** — no data lost.
On a shared device, each person just picks their profile; on personal phones, each
family member installs the app and picks their own, and downloads live on whichever
device made them.

---

## 1) Run the server (one-time setup)

You need **Node.js 18 or newer** (https://nodejs.org — the "LTS" download).

1. Put this folder somewhere permanent on the computer that will hold your music
   (a always-on home PC, a mini-PC, or a Raspberry Pi are ideal).
2. Open a terminal **in this folder** and install the pieces:
   ```
   npm install
   ```
3. Create your password. Copy `.env.example` to `.env` and edit it:
   ```
   cp .env.example .env
   ```
   Open `.env` and set:
   ```
   PASSWORD=whatever-you-want
   ```
4. Start it:
   ```
   npm start
   ```
   You'll see:
   ```
   TuneVault is running
   This computer:     http://localhost:3000
   Phone (same wifi): http://192.168.x.x:3000
   ```

That's it. Leave the terminal running (see "Keeping it always on" below to run it as a
background service).

---

## 2) Open the website

- **On the same computer:** go to `http://localhost:3000`.
- **On your phone (same Wi-Fi):** open the `http://192.168.x.x:3000` address it printed.

Enter your password. Tap **Upload** and add your music. Done — it's a working music site.

---

## 3) Install it as an Android app (recommended)

1. On your Android phone, open the server address in **Chrome** and log in.
2. Tap the **⋮** menu (top-right) → **Add to Home screen** (or **Install app**).
3. Confirm. TuneVault now has its own icon in your app drawer and opens
   full-screen, exactly like an app from the Play Store.

Because it's installed, the app shell and your **downloaded** songs work even with
no internet — open the app, go to **Library → Downloads**, and play.

> Same steps work on iPhone (Safari → Share → **Add to Home Screen**) and on
> desktop Chrome/Edge (install icon in the address bar).

### Reaching it when you're not home
The `192.168.x.x` address only works on your home Wi-Fi. To use it on mobile data,
expose the server with one of these (all keep the password protection):
- **Tailscale** (easiest, free): install it on the server and your phone; use the
  server's Tailscale IP. Nothing is public.
- **Cloudflare Tunnel** (free): gives you a private `https://…` URL.
- A VPS + a reverse proxy (Caddy/nginx) with HTTPS if you want a real domain.

HTTPS is recommended for remote use (and required for install prompts on some
browsers). Tailscale and Cloudflare Tunnel both give you HTTPS automatically.

---

## 4) Lyrics from Genius (optional)

1. Go to https://genius.com/api-clients and create an API client (any name/URL).
2. Copy the **Client Access Token**.
3. Put it in `.env`:
   ```
   GENIUS_TOKEN=your_token_here
   ```
4. Restart (`npm start`). The Lyrics tab now shows a Genius match card for each song.

**About lyric text:** Genius doesn't license raw lyric text through its API, so the
app links you to the Genius page rather than reprinting the words. For in-app
karaoke highlighting, paste `[mm:ss]`-timestamped lyrics using the **Edit** button
on the Lyrics tab — those are stored with your song and highlight in time with the music.

---

## Keeping it always on

So you don't have to keep a terminal open:

**Linux (systemd)** — create `/etc/systemd/system/tunevault.service`:
```
[Unit]
Description=TuneVault
After=network.target

[Service]
WorkingDirectory=/full/path/to/tunevault
ExecStart=/usr/bin/node server.js
Restart=always
User=YOUR_USERNAME

[Install]
WantedBy=multi-user.target
```
Then:
```
sudo systemctl enable --now tunevault
```

**Any OS (pm2):**
```
npm install -g pm2
pm2 start server.js --name tunevault
pm2 save && pm2 startup
```

---

## Where your files live

Everything is under the `data/` folder (or wherever you point `DATA_DIR`):
```
data/
  music/        your audio files (renamed by id, originals preserved in content)
  covers/       extracted cover art
  library.json  the database (songs, playlists, play counts)
```
Back up this folder and you've backed up everything. Delete a song in the app and
its file is removed from here too.

---

## "Can I make a real .apk instead of a PWA?"

The installed PWA already behaves like a native app and is the simplest path. If you
specifically want an installable **.apk** file (e.g. to sideload without Chrome), wrap
the URL with **Bubblewrap**, Google's official tool:

```
npm install -g @bubblewrap/cli
bubblewrap init --manifest https://YOUR-SERVER/manifest.json
bubblewrap build
```

This produces a signed `.apk`/`.aab` that points at your server. It needs the server
reachable over **HTTPS** (use Tailscale or Cloudflare Tunnel from above). The manifest
in this project is already set up for it.

---

## Troubleshooting

- **"No password set" on startup** → you haven't created `.env` with a `PASSWORD=` line.
- **Phone can't reach it** → phone and server must be on the same Wi-Fi; check the
  computer's firewall allows port 3000; use the exact `192.168.x.x` address printed.
- **Upload says a file failed** → that format isn't supported, or the file is corrupt.
  Convert to MP3/M4A and retry.
- **No "Install"/"Add to Home screen" option** → some browsers only offer it over
  HTTPS; set up Tailscale/Cloudflare Tunnel, or use "Add to Home screen" manually
  from the ⋮ menu.
- **Lyrics tab empty** → the file had no embedded lyrics. Paste your own via **Edit**,
  and/or add a `GENIUS_TOKEN` for the Genius link.

Enjoy your vault. 🎧
