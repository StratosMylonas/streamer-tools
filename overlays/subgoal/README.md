# Sub Goal

A neon sub goal bar: a see-through dark box with a thin pink/purple border, a star + label, the `6 / 10` count in white with a faint pink glow, and a thin
glowing bar with a lightning bolt riding its end.
Counts subs automatically through Streamer.bot.

- **Bar:** light cyan → purple → hot pink, with a soft light sweeping through it in a seamless
  loop and a glossy highlight. Optional marks for each sub (`ticks: true`, goal 40 or less).
- **Lightning bolt:** sits at the end of the fill with a slow, smooth glow and a few sparks.
- **New sub:** the bar and the bolt glide forward together, the number counts up and pops,
  the bar flashes and the bolt zaps with a burst of sparks.
- **Goal reached:** the bar and the count turn gold.
- The count is **kept between streams** (no daily reset) until you change it.

## Files

| File | What it is |
|---|---|
| `index.html` | The OBS browser source |
| `config.js` | **All settings - edit this one** (start, goal, label, colors) |
| `subgoal.js` | Counts subs, chat commands, animations |
| `subgoal.css` | Look and animations |

## OBS setup

**+** → **Browser** → name `Sub Goal` → **Local file** → `overlays/subgoal/index.html`,
width **880**, height **170** (the box is centered in it, with room for the glow and corners).
With `scale` in `config.js`, multiply both, e.g. `scale: 1.2` → 1056 x 204. To make it smaller on screen, just resize the source in OBS -
text and bar are bold enough to stay readable at about a third of the size. Untick *Shutdown source when not visible*.
Needs the Streamer.bot WebSocket Server running (like the other overlays).

## What counts

| Event | Adds |
|---|---|
| Sub | 1 |
| Resub | 1 (`countResubs: false` to skip) |
| Gifted sub | 1 (`giftSubValue`) |
| Gift bomb of 10 | 10 (the single gifts of a bomb are not counted twice) |
| YouTube new member | 1 (a member moving up to a higher level doesn't count) |
| YouTube member milestone | 1, like a resub (`countResubs`) |
| YouTube gift of 5 memberships | 5 (`giftSubValue` each; counted once, not per receiver) |

YouTube counting can be turned off with `countYouTube: false` in `config.js`.

## Setting start / goal

- **In `config.js`:** `start: 0` (current subs), `goal: 20`. Changing either here sets it
  (overrides chat changes). Refresh the source after saving.
- **From chat** (broadcaster / mods):

| Command | Does |
|---|---|
| `!subgoal set 5` | Current subs = 5 |
| `!subgoal add 2` | +2 (with the celebration) |
| `!subgoal remove 1` | -1 |
| `!subgoal goal 30` | Goal = 30 |
| `!subgoal reset` | Back to `start` / `goal` from config.js |

## Testing

- Chat: `!test sub`, `!test giftbomb 5` → counts here too (and in the daily goals, alerts, chat message).
  Undo with `!subgoal set 0` (or `!subgoal remove 5`).
- YouTube: `!test ytmember` (+1), `!test ytgift 5` (+5), `!test ytmilestone` (+1).
- Alerts source → Interact → keys `2`-`5` count here too (same OBS), and key `0` for the YouTube ones.
- `!subgoal` commands work from YouTube chat too (channel owner / moderators).
- **Look only, nothing saved:** untick *Local file* and use
  `file:///C:/Users/strmy/Streamer.bot-x64-1.0.7/overlays/subgoal/index.html?preview=7`
  (shows 7/20) or `?demo=1` (adds a sub every 2.5 s, loops). Put *Local file* back after.
- `?debug=1` shows connection status.

## Customizing (`config.js` → `look`)

| Setting | Meaning |
|---|---|
| `width` | Width of the widget in px (820) |
| `colors` | The 3 bar colors from start to end (light cyan, purple, hot pink) |
| `doneColors` | Bar colors when the goal is reached (light gold, gold, orange) |
| `accent` | Star, border and the glow around the count (pink) |
| `boxOpacity` | Background box: 0 = fully see-through, 1 = solid (0.6) |
| `ticks` | Marks for each sub on the bar (off) |
| `sparks` | Little sparks from the lightning bolt |
| `scale` | Make it all bigger/smaller (1.2 / 0.8) |

`label` changes the "Sub Goal" text (Greek and English both work). It always stays on **one
line**: long labels shrink automatically to fit next to the pill.

| Setting | Meaning |
|---|---|
| `font`, `fontWeight` | `Play` 700 (techy, has Greek + English). Others with Greek: `Jura`, `Comfortaa`, `M PLUS Rounded 1c`. Orbitron/Fredoka/Nunito have **no** Greek |
| `labelSize` | Label size in px (26) - the maximum; shrinks if the text is too long |

The label is shown in capitals (Greek accents are dropped automatically, as usual for Greek capitals).
