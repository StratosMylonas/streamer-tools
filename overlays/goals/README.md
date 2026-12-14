# Daily Goals Overlay

Simple text with a shadow, centered, e.g.:

**DAILY SUBS** 3/5      **DONATES** 5/15€

The number pops when it goes up; a reached goal turns gold with a ✓.
Every 7 seconds a subtle glass shine sweeps across the letters (`look.shine`, `look.shineEvery`).

## Files

| File | What it does |
|---|---|
| `index.html` | The page OBS loads |
| `config.js` | **All settings - edit this one** |
| `goals.js` | Counting, saving, daily reset, chat commands |
| `goals.css` | Look |

## OBS setup

Browser source → **Local file** → `overlays/goals/index.html`, **800 x 100**.
Untick *Shutdown source when not visible*. Center it: right-click → Transform → Center Horizontally.

## What counts

| Event | Adds |
|---|---|
| Sub | +1 sub |
| Resub | +1 sub (`countResubs`) |
| Gifted sub | +`giftSubValue` (1) |
| Gift bomb of N | +N subs (counted once, not per gifted sub) |
| YouTube new member / milestone / N gifted memberships | same as sub / resub / gift bomb (`subs.countYouTube: false` to skip) |
| TipeeeStream donation | + amount (number only, no currency conversion) |
| Cheer | nothing, unless `bitsValue` is set (e.g. `0.01` → 100 bits = 1€) |

Counts are saved (survive OBS restarts) and **reset automatically every day at 06:00**.

## Testing

- `!test sub` → +1 sub · `!test giftbomb 5` → +5 subs · `!test donate 5` → +5€
- Alert test keys `2`-`5` in the alerts overlay's Interact window should count too (same OBS only).
- `!goals reset` afterwards.
- Debug: untick *Local file*, URL
  `file:///C:/Users/strmy/Streamer.bot-x64-1.0.7/overlays/goals/index.html?debug=1`

## Chat commands (broadcaster & mods)

| Command | Effect |
|---|---|
| `!goals reset` | back to start values |
| `!goals subs 3` | set subs to 3 |
| `!goals subs +1` / `-1` | adjust |
| `!goals donates 7.5` / `+5` | set / adjust donations |
| `!goals subgoal 10` | change subs target |
| `!goals donategoal 20` | change donations target |

If commands are ignored, add your username to `commands.allowedUsers`.

## Customizing (`config.js`)

- `subs` / `donations`: `label`, `start` (changing it sets the current count), `goal`, `color`,
  `enabled` (hide one)
- `subs.countResubs`, `subs.giftSubValue`, `subs.countYouTube`
- `donations.currency` (`€`), `currencyAfter` (`5/15€` vs `€5/€15`), `bitsValue`
- `reset.daily` (`false` = only manual reset), `reset.hour` (6 = 06:00)
- `look.layout` (`row` / `column`), `look.align` (`left` / `center` / `right`),
  `look.showBars`, `look.background` (dark panel), `look.scale`, `look.doneColor`,
  `look.shine` (`false` = no glass shine), `look.shineEvery` (seconds between shines)

Goals set in `config.js` win over ones set by chat command (when the file value changes).
Refresh the source after saving.

## Notes

- If a real TipeeeStream donation does not count, open with `?debug=1`, Interact, and check the logged data.
- Each PC with this overlay keeps its own count (they stay in step since they get the same events).
