# Stream Overlays (Streamer.bot + OBS)

Custom overlays for the Twitch + YouTube stream, powered by Streamer.bot. Everything runs locally as OBS
Browser Sources - no third-party alert service needed.

| Folder | What it is | OBS source size |
|---|---|---|
| `alerts/` | Animated alerts with sounds + Greek TTS for follows, subs, resubs, gift subs, gift bombs, raids, cheers - YouTube members, milestones, gifted memberships, Super Chats/Stickers, subscribers - plus TipeeeStream donation tiers and channel point rewards (GIF + sound) | 1920 x 1080 |
| `goals/` | Daily goals text, e.g. `DAILY SUBS 3/5   DONATES 5/15€` (YouTube members count as subs) | 800 x 100 |
| `chat/` | Twitch + YouTube chat (text only, platform logo, badges, colors, emotes) - two versions: newest at bottom / newest at top | 800 x 400 |
| `subgoal/` | Sub goal bar with glowing fluid + glass globe (kept between streams; YouTube members count too) | 900 x 200 |
| `starting/` | Looping "STARTING SOON" with glitching arrows, transparent (also usable for "Be right back") | 1920 x 1080 |
| `../scripts/` | Streamer.bot C# code that posts Greek thank-you messages in Twitch chat | (not an OBS source) |
| `tts-preview.html` | Listen to and compare the free Greek TTS voices (open in Microsoft Edge) | (not an OBS source) |
| `../tts-server/` | Helper for the Nestoras TTS voice - starts hidden with Streamer.bot (action `Start TTS Helper`) | (not an OBS source) |

Each folder has its own `README.md` with details, settings and tests.

---

## How it all connects

```
Twitch / YouTube / TipeeeStream
        |
   Streamer.bot  ── WebSocket Server (port 8080) ──>  OBS Browser Sources (alerts, goals, chat)
        |
        └── "Event Chat Messages" action ──> posts Greek thank-you in Twitch chat
```

- The overlays connect to **Streamer.bot's WebSocket Server** and listen for events.
- The **OBS connection** in Streamer.bot (Stream Apps → OBS, port 4455) is separate. It is only
  needed if Streamer.bot should control OBS (switch scenes etc.). The overlays do not need it.

---

## One-time setup checklist

**Streamer.bot**
- [ ] Twitch account connected (Platforms → Twitch)
- [ ] YouTube connected (Platforms → YouTube → Accounts → Broadcaster Account, **Auto Connect** ticked)
      and **Platforms → YouTube → Settings → auto-monitor live broadcasts** turned on
      (see "YouTube" below)
- [ ] TipeeeStream connected (Integrations → TipeeeStream)
- [ ] **Servers/Clients → WebSocket Server**: address `127.0.0.1` (or `0.0.0.0` for a second PC),
      port `8080`, endpoint `/`, **Auto Start** ticked, server started
- [ ] Action **Event Chat Messages** with its triggers + the `!test` command (see `../scripts/README.md`)
- [ ] Action **Start TTS Helper** (trigger *Streamer.bot Started*) for the Nestoras voice (see `../tts-server/README.md`)

**OBS** - for every browser source:
- [ ] **Local file** ticked, pointing to the `index.html` (or `top.html`) of the folder
- [ ] **Shutdown source when not visible**: OFF
- [ ] **Refresh browser when scene becomes active**: OFF
- [ ] Tip: put all overlays in one scene (e.g. `Alerts Layer`) and add that scene to every other scene

After editing any `config.js`: source **Properties → Refresh cache of current page → OK**.

---

## Test everything with one command

Type in Twitch chat (broadcaster or mod):

| Command | Alert | Daily goals | Greek chat message |
|---|---|---|---|
| `!test follow` | ✅ | - | ✅ |
| `!test sub` | ✅ | +1 sub | ✅ |
| `!test resub 12` | ✅ | +1 sub | ✅ |
| `!test giftsub` | ✅ | +1 sub | ✅ |
| `!test giftbomb 10` | ✅ | +10 subs | ✅ |
| `!test raid 50` | ✅ | - | ✅ |
| `!test cheer 100` | ✅ | - | ✅ |
| `!test donate 5` | ✅ donation tier for 5€ | +5€ | ✅ |
| `!test donate 6.66` | ✅ ΣΑΤΑΝΑΔΕΣ 666 jumpscare | +6.66€ | ✅ |
| `!test reward BONK!` | ✅ reward GIF + sound | - | - |
| `!test ytmember` | ✅ YouTube member | +1 sub | - |
| `!test ytmilestone 6` | ✅ YouTube milestone | +1 sub | - |
| `!test ytgift 5` | ✅ YouTube gifted memberships | +5 subs | - |
| `!test superchat` / `supersticker` / `ytsubscriber` | ✅ | - | - |

Afterwards: `!goals reset` to put the daily goals back to zero.
Sub tests (sub, resub, giftsub, giftbomb, ytmember, ytmilestone, ytgift) also count in the **sub goal** - undo with `!subgoal set <real number>`.
`!test` also works from YouTube chat (channel owner / moderators) while the broadcast is monitored.

The `!test` message itself is hidden in the chat overlay (commands are hidden), the bot's reply is shown.

**Debug mode:** in any browser source, untick *Local file* and use the file URL with `?debug=1`,
e.g. `file:///C:/Users/strmy/Streamer.bot-x64-1.0.7/overlays/alerts/index.html?debug=1`.
A small status line shows whether it is connected to Streamer.bot. Switch back to *Local file* after.

---

## YouTube

Streamer.bot only receives YouTube chat and events from a broadcast it is **monitoring**.
With **Platforms → YouTube → Settings → auto-monitor live broadcasts** on, it starts monitoring
by itself as soon as your YouTube stream goes **live** - nothing to do per stream, and it doesn't
matter whether Streamer.bot or the stream starts first.

- **Platforms → YouTube → Broadcasts** lists your broadcasts; the live one shows as monitored.
- Chat in a scheduled stream's waiting room (before it goes live) is not received unless you
  right-click the broadcast → **Monitor** (manual monitoring stops after 10 minutes if it's not live).
- YouTube events can take a few seconds longer than Twitch to arrive.
- The Greek thank-you chat messages (`../scripts/`) are Twitch only.

---

## Second PC on the local network

1. On this PC, Streamer.bot WebSocket Server address → `0.0.0.0`, restart the server.
2. Allow the port in the firewall (PowerShell as Administrator):
   ```powershell
   New-NetFirewallRule -DisplayName "Streamer.bot WebSocket 8080" -Direction Inbound -Protocol TCP -LocalPort 8080 -Action Allow -Profile Private
   ```
3. Copy the `overlays` folder to the other PC.
4. In the other PC's OBS, add the browser sources with *Local file* **unticked** and a URL with this
   PC's IP (find it with `ipconfig`):
   `file:///C:/overlays/alerts/index.html?host=192.168.x.x`
   (same `?host=` works for `goals/index.html`, `chat/index.html`, `chat/top.html`)
5. Check from the other PC: `Test-NetConnection 192.168.x.x -Port 8080` → `TcpTestSucceeded : True`

Notes: both PCs show alerts and play sounds/TTS (mute one). Each PC keeps its own daily-goal count,
but they stay in sync because they receive the same events and `!goals` commands.

---

## If alerts freeze / get stuck while gaming

1. Browser sources: *Shutdown source when not visible* OFF (see checklist).
2. Run OBS **as administrator** (shortcut → Properties → Compatibility) - gives OBS GPU priority.
3. OBS **Settings → Advanced → Process Priority: Above Normal**.
4. If still stuck on first frame: toggle **Settings → Advanced → Enable Browser Source Hardware
   Acceleration** and restart OBS.
5. Windows: Settings → System → Display → Graphics → OBS → **High performance**;
   Task Manager → make sure OBS is not in **Efficiency mode**.
6. Cap the game's FPS so the GPU is not at 100% (most reliable fix).

---

## Assets to provide

- `alerts/rewards/` - channel point reward sounds + GIFs (list in `alerts/rewards/README.md`)
- `alerts/donations/` - donation tier sounds + GIFs (list in `alerts/donations/README.md`)
