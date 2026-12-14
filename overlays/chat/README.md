# Chat Overlay

Twitch **and YouTube** chat together, as plain text with a shadow - no box or border. A small
**Twitch / YouTube logo** in front of each name shows where the message comes from. Keeps Twitch
badges, name colors and emotes (and YouTube emojis). Name and message on one line; long messages
wrap under the name. Messages fade out after 20 seconds.

YouTube has no badge images or name colors, so YouTube names get a steady color picked from the
name, plus small badges: 🎥 channel owner, 🔧 moderator, ★ member.

## Two versions

| File | Newest message | Older messages |
|---|---|---|
| `index.html` | at the **bottom** | pushed up, disappear at the top |
| `top.html` | at the **top** | pushed down, disappear at the bottom |

Both use the same `config.js`.

## Files

| File | What it does |
|---|---|
| `index.html` / `top.html` | The pages OBS loads |
| `config.js` | **All settings - edit this one** |
| `chat.js` | Connects to Streamer.bot, renders messages |
| `chat.css` | Look |

## OBS setup

Browser source → **Local file** → `overlays/chat/index.html` (or `top.html`), **800 x 400**.
Untick *Shutdown source when not visible*. Crop with Alt+drag instead of scaling (scaling resizes text).

## Testing

- Type anything in Twitch chat, or in your YouTube live chat (only while Streamer.bot is
  monitoring the broadcast, see `../README.md`).
- Demo (no chatting needed): untick *Local file*, URL
  `file:///C:/Users/strmy/Streamer.bot-x64-1.0.7/overlays/chat/index.html?demo=1`
  (or `top.html?demo=1`) - sample Twitch + YouTube messages with badges, emotes, a long wrapped message.
- Connection status: `?debug=1`.

## Watching it in a normal browser

**`me.html`** is the chat for yourself (e.g. on a second screen): dark background, messages stay
(no fading), up to 100 kept. Double-click it, or open in Chrome / Edge and bookmark it
(Streamer.bot must be running on this PC):
`file:///C:/Users/karme/Documents/Streamer.bot-x64-1.0.7/overlays/chat/me.html`
Everything else (font size, hidden commands/bots, YouTube...) comes from the same `config.js`;
its own settings are in the one `<script>` line in `me.html`.

Any version also works with URL options, e.g.
`file:///C:/Users/karme/Documents/Streamer.bot-x64-1.0.7/overlays/chat/index.html?bg=1&fade=0`

- `bg=1` dark background (the page is transparent for OBS, which shows up white in a browser);
  any hex color without `#` also works, e.g. `bg=0e0e10`.
- `fade=0` keeps messages instead of fading them out (`fade=60` = 60 seconds).
- Only affects that browser tab - OBS keeps using `config.js`.

## Built-in behavior

- Messages starting with `!` are hidden (`!test`, `!goals` ...).
- Bots hidden: streamelements, nightbot, streamlabs, moobot.
- Messages deleted by mods, and messages of timed-out/banned users, are removed (Twitch and YouTube).
- `/me` messages are italic in the name color.
- Very dark name colors are brightened to stay readable.

## Customizing (`config.js`)

| Setting | Default | Meaning |
|---|---|---|
| `fontSize` | 22 | text size (px) |
| `fontWeight` | 600 | 500 lighter, 700 bolder |
| `textColor` | white | message color (names keep Twitch colors) |
| `lineSpacing` | 7 | space between messages (px) |
| `youtube` | true | also show YouTube live chat |
| `showPlatformIcon` | true | Twitch / YouTube logo in front of each name |
| `showBadges` | true | Twitch badges; YouTube 🎥 / 🔧 / ★ |
| `brightenDarkNames` | true | |
| `hideCommands` | true | |
| `hideUsers` | bots | lowercase usernames never shown |
| `fadeAfter` | 20 | seconds until a message fades out (0 = never) |
| `maxMessages` | 30 | |
| `removeDeleted` | true | |

Refresh the source(s) after saving.
