# Alerts Overlay

Animated on-stream alerts for Twitch and YouTube events, with built-in sounds (no audio files needed) and Greek
text-to-speech for viewer messages.

## Files

| File | What it does |
|---|---|
| `index.html` | The page OBS loads |
| `config.js` | **All settings - edit this one** (texts, colors, themes, sounds, TTS) |
| `alerts.js` | Connects to Streamer.bot, queues and shows alerts, TTS |
| `sounds.js` | Built-in synthesized sounds |
| `effects.js` | Particle effects (hearts, stars, confetti, coins, pixels) |
| `alerts.css` | Look & animations |
| `rewards/` | Sound + GIF files for channel point rewards (see `rewards/README.md`) |
| `donations/` | Sound + GIF files for the TipeeeStream donation tiers (see `donations/README.md`) |
| `test.html`, `test-alert-action.cs` | Optional/old: a button test panel that needs a "Test Alert" action in Streamer.bot. Not needed anymore - `!test` covers everything. |

## OBS setup

Browser source → **Local file** → `overlays/alerts/index.html`, **1920 x 1080**.
Untick *Shutdown source when not visible*.
To hear alerts yourself: Audio Mixer → ⋮ → Advanced Audio Properties → Alerts → **Monitor and Output**.

## What each alert looks like

| Alert | Theme | Effect | Sound (~2.5-3s) | TTS reads message |
|---|---|---|---|---|
| Follow | cartoon, **simple** | small card, soft pop-in, no particles, plain name (4.5 s) | soft pop + two-note chime (~1s) | - |
| Sub | magic | glowing fade-in, sparkles, shimmering name | harp sweep + bell | ✅ |
| Resub | magic | same, blue | longer harp + bell | ✅ |
| Gift sub | party | gift shakes & pops, confetti | rattle, pop, party horn, ta-da | - |
| Gift bomb | party | drops in, confetti cannons | firework whistle, boom, fanfare | - |
| Raid | arcade | pixel card slam, screen shake, pixel explosion | 8-bit fanfare | - |
| Cheer (min 10 bits) | arcade | drops in, coin rain | coin cascade + 1-up | ✅ (20+ bits) |

Gift bombs show **one** alert (the individual gifted subs of a bomb are skipped).
Alerts queue up and play one after another.

## YouTube alerts

YouTube events (YouTube connected in Streamer.bot, see `../README.md`) use the same queue. Each one
**copies the look of a Twitch alert** (`base` in `config.js`) and shows a small **YouTube logo**
in the top-right corner of the card.

| YouTube event | Alert key | Looks like | Text |
|---|---|---|---|
| New member | `ytmember` | Sub | "New Member - Έγινε MEMBER στο κανάλι!" |
| Member milestone | `ytmilestone` | Resub (TTS reads their message) | "Member για {months} μήνες!" |
| Gifted memberships | `ytgift` | Gift bomb | "Έκανε δώρο {amount} memberships..." (one alert for the whole gift) |
| Super Chat | `superchat` | Cheer (TTS reads the message) | "Έστειλε €5,00!" + «message» |
| Super Sticker | `supersticker` | Cheer | "Έστειλε Super Sticker €2,00!" |
| New subscriber (YouTube follow) | `ytsubscriber` | Follow (simple) | "Έκανε subscribe στο κανάλι!" |

- Change texts, colors or anything else per YouTube alert in `config.js` (everything not written
  there comes from the `base` alert). `enabled: false` turns one off.
- Super Chat amounts are shown as YouTube sends them (with currency); they don't use the
  TipeeeStream donation tiers.
- Test: Interact → key `0` (next YouTube alert each press), or chat `!test ytmember`,
  `!test ytgift 5`, `!test superchat`, `!test ytmilestone 6`, `!test supersticker`, `!test ytsubscriber`
  (works from Twitch or YouTube chat; on YouTube: channel owner or moderators).
  Demo of all of them: `?demo=youtube`.

## Twitch Hype Train

| Event | Alert key | Look | Sound |
|---|---|---|---|
| Train starts | `hypestart` | arcade, slams in, "LEVEL 1" | train chugging + steam whistle (`builtin:hypetrain`) |
| Level up (from level 2) | `hypelevel` | party, drops in, confetti | level-up jingle (`builtin:hypelevel`) |
| Train ends | `hypeend` | magic, final level + "🏆 Top: name" | harp + bell (`builtin:sub`) |

While a train is running, a **small bar at the bottom** shows `HYPE TRAIN · LVL n`, the progress
to the next level (%) and the time left. It updates on every contribution, pulses on level up,
shows ✔ with the final level when the train ends, then slides away after `endHold` seconds.
Refreshing the source during a train brings the bar back.

- Settings: `config.js` → `hypeTrain` (`bar`, `title`, `accent`, `bottom`, `width`, `levelUpAlertFrom`,
  `endHold`), and the three alerts under `alerts` (texts, colors, sounds, `enabled`).
- Test: Interact → key `H`, or chat `!test hypetrain` (a ~30 s fake train: start, progress,
  two level ups, end), or `?demo=hypetrain`.

## TipeeeStream donations

Each donation picks a **tier by amount** (1€ FART ... 20€ PYRAMID HEAD) and shows that tier's
**GIF + sound**, the donor's name, the amount and their message («...»), then reads the message
with Greek TTS.

- **Normal tiers:** card pops in, coins rain, wavy name, tier color.
- **Jumpscare tiers** (3€, 6.66€, 7€, 10€, 15€, 20€): same size as the others, but slams in with a
  hard flash + screen shake (6.66€ flashes red, 10€ blue-white), glowing red card.
- Tiers cover "from this amount up to the next" - 6.66€ is exact only.
- Media files go in `donations/` - see `donations/README.md` for the file names and rules.
- Settings: `config.js` → `donations` (`tiers`, `defaults`, `jumpscare`, `minAmount`, currency).
- Test: Interact → key `9` (next tier each press), or chat `!test donate 6.66`.
- The same donation also counts in the daily goals and gets the Greek chat message (Streamer.bot action).

## GIF / video files and size

Donations and rewards find their files automatically by name: either `name.mp4`/`.webm`
(video with its own sound) or `name.gif` + `name.mp3` - see the README in each folder.

Media keeps playing until the alert is gone: a video plays once with sound, then repeats **muted**
while the alert is still showing (e.g. during TTS); GIFs repeat too (also GIFs saved as "play once").

All GIFs and videos (donations, rewards, any alert `image`) use a fixed **16:9 frame**, cropped to
fill (centered), with a border in the alert's color: **720 x 405** (jumpscares too; a commented
rule in `alerts.css` makes jumpscares bigger and centered if wanted).
Black bars baked into a file (e.g. a 4:3 clip saved as 16:9 with black sides) are detected and
zoomed away automatically (works in OBS with *Local file*; add `autoCrop: false` to a tier/reward
in `config.js` to turn it off for that one).
Change in `alerts.css` → `--media-width`.

## Channel point rewards

Redeeming a listed channel point reward shows its **GIF + sound** in a card with who redeemed it
(e.g. "Nikos εξαργύρωσε BONK!"), in the same queue as the alerts. It stays until the sound ends.

- Media files go in `rewards/` - see `rewards/README.md` for the exact file names.
- The list of rewards and their colors is in `config.js` → `rewards.list` (names must match Twitch exactly).
- Rewards not in the list (e.g. ΚΑΝΤΕ ΜΕ VIP!, Twitch's default rewards) are ignored.
- If these rewards also play through SoundAlerts, remove/disable them there to avoid double sounds.
- Test: Interact → key `8` (next reward each press), or chat `!test reward BONK!`.

## Testing

1. **Keys (look only, this PC):** right-click the source → **Interact** → click inside → press:
   `1` follow · `2` sub · `3` resub · `4` gift sub · `5` gift bomb · `6` raid · `7` cheer ·
   `8` channel point rewards (next one each press) · `9` donation tiers (next one each press) ·
   `0` YouTube alerts (next one each press)
   (Sub keys should also count in the daily goals if both sources are in the same OBS.)
2. **Chat (full test, both PCs):** `!test sub`, `!test giftbomb 10`, `!test raid 50`, `!test cheer 100` ...
   (mods/broadcaster only; uses your name; also counts goals and posts the Greek chat message)
3. **Demo:** untick *Local file*, URL
   `file:///C:/Users/strmy/Streamer.bot-x64-1.0.7/overlays/alerts/index.html?demo=1`
   plays all alerts (`?demo=raid` for one, `?demo=donate:6.66` for a donation tier).
   Add `&debug=1` for connection status.

## Customizing (`config.js`)

Per alert (in `alerts:`):

| Setting | Meaning |
|---|---|
| `enabled` | `false` = never show this alert |
| `theme` | `cartoon`, `magic`, `party`, `arcade` |
| `entrance` | override: `jelly`, `magic`, `giftpop`, `drop`, `slam`, `pop` (simple fade-in) |
| `effect` | override: `hearts`, `stars`, `confetti`, `cannons`, `coins`, `pixels`, `null` |
| `nameStyle` | override: `wave`, `rainbow`, `shimmer`, `pixel` (`"wave rainbow"` combines) |
| `title` / `text` / `subtext` | The texts. Placeholders below |
| `accent` | Color of this alert |
| `icon` | Emoji/symbol shown on top |
| `image` | GIF/PNG/WEBM instead of the icon, e.g. `"media/follow.gif"` |
| `sound` | `"builtin:follow"` (any built-in name), own file `"sounds/x.mp3"`, or `null` |
| `volume` | optional per-alert volume 0.0-1.0 |
| `duration` | ms on screen (`null` = `defaults.duration`) |
| `tts` | `true` = read viewer message aloud |
| `minBits` (cheer) / `minViewers` (raid) | minimum to show |

| `base` | copy every setting of another alert first, e.g. `base: "sub"` (used by the YouTube alerts) |
| `subtextOne` | subtext used instead when `{amount}` is 1 (e.g. "1 membership") |

Placeholders: `{user}` `{tier}` `{months}` `{recipient}` `{amount}` `{viewers}` `{message}`
(YouTube: `{tier}` = membership level name, `{amount}` = Super Chat amount with currency)

`style: "simple"` (used by follow) = smaller, calmer card without bouncing; works on any alert.
For the old fancy follow: remove `style`, `entrance`, `effect`, `nameStyle` from `follow` and set
`sound: "builtin:follow"`.

Built-in sounds: `builtin:follow`, `builtin:followSoft`, `builtin:sub`, `builtin:resub`, `builtin:giftsub`,
`builtin:giftbomb`, `builtin:raid`, `builtin:cheer` (any alert can use any of them).

Global:
- `defaults`: `duration`, `volume`, `gapBetweenAlerts`, `position` (`top`/`center`/`bottom`)
- `tts`: `enabled`, `language` (`el` Greek / `en`), `volume`, `intro` (`"{user} λέει: "`),
  `maxLength`, `minBits` (20), `delayAfterSound`, `blockedWords` (messages with these are not read)
- `tts.edge`: the natural Microsoft voice (**Nestoras** by default) - `enabled`, `voice`
  (`el-GR-NestorasNeural` / `el-GR-AthinaNeural`), `rate` (`"+10%"`), `pitch` (`"-5Hz"`).
  Needs the helper in `../../tts-server` running (see its README). If it is not running, the
  Google Translate voice is used automatically.

Save the file as UTF-8 (Greek letters). Refresh the source after saving.

## Custom alerts from any Streamer.bot action

An *Execute C# Code* sub-action can trigger an alert:
```csharp
CPH.WebsocketBroadcastJson("{\"alert\":\"raid\",\"user\":\"Someone\",\"viewers\":50}");
```
(`alert` = `follow`, `sub`, `resub`, `giftsub`, `giftbomb`, `raid`, `cheer`, `ytmember`, `ytmilestone`,
`ytgift`, `superchat`, `supersticker`, `ytsubscriber`; add `"platform":"youtube"` for the YouTube logo)

## Troubleshooting

- **Nothing shows:** use `?debug=1`. "Not reachable" = Streamer.bot WebSocket Server not started.
- **No sound:** Monitor and Output (see OBS setup); check the source is not muted.
- **TTS silent:** TTS needs internet. With `?debug=1` look for "Could not play audio".
- **TTS is the Google voice instead of Nestoras:** the TTS helper is not running - double-click
  `tts-server/start-tts-server.bat` (debug shows "Edge TTS helper not reachable").
- **Name shows "Someone":** when an event comes without the viewer's name, the alert waits (up to
  `nameLookup.maxWait` in `config.js`, 8 s) while the name is looked up by the viewer's ID - Twitch
  online (api.ivr.fi), YouTube through the TTS helper (`tts-server`, must be running). "Someone"
  means the lookup failed too: open with `?debug=1`, Interact, and check the logged event data
  ("event without a name").
