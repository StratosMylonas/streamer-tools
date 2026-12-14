# Stream Starting Soon

A big **STARTING SOON** with a row of outlined arrows `>>>>>>>>>` above it, on a transparent
background, with glitch effects. It loops by itself:

1. **Glitch in:** arrows, then title, flicker and jump into place.
2. **Shown (10 s):** a light runs through the arrows non-stop; every 2-4.5 s a random glitch hits
   the arrows, the title or both (pink/cyan color split, jitter, sliced pieces).
3. **Glitch out:** both flicker away.
4. Short pause with nothing on screen (3 s), then again.

Font: **Fredoka** bold (rounded, like the reference). Doesn't need Streamer.bot - it's just an animation.

## Files

| File | What it is |
|---|---|
| `index.html` | The OBS browser source |
| `config.js` | **All settings - edit this one** (text, timing, font, arrows, glitch colors) |
| `starting.js` | Draws the arrows and runs the loop + random glitches |
| `starting.css` | Look and animations |

## OBS setup

1. In your starting-soon scene: **+** → **Browser** → name `Starting Soon`.
2. Tick **Local file** → `overlays/starting/index.html`.
3. Width **1920**, height **1080** (everything is centered).
4. Optional: tick **Refresh browser when scene becomes active** - starts fresh with the glitch-in
   every time you switch to the scene.

Place it above your background (e.g. a starry image/video) in the source list.

## Settings (`config.js`)

| Setting | Meaning |
|---|---|
| `title` | The text (`STARTING SOON`) |
| `showSeconds` / `hiddenSeconds` | How long it stays (10) / pause with nothing on screen (3) |
| `glitchEvery` | Random pause between glitches while shown, `[min, max]` seconds; `[0, 0]` = no glitches |
| `font`, `fontWeight` | Google Font (`Fredoka` 700). Alternatives: `Baloo 2`, `Righteous`, `Lilita One` |
| `titleSize`, `letterSpacing`, `color` | Title size (px), spacing (em), color |
| `arrows` | Number of chevrons (9); `0` = no arrows |
| `arrowSize`, `arrowColor`, `arrowSpeed` | Arrow height (px), color, seconds for the light to run through |
| `glitchColors` | The two split colors (pink `#FF2A6D`, cyan `#05D9E8`) |
| `shadow` | Soft shadow so it reads on any background |

Other text without editing the file: untick *Local file* and use e.g.
`file:///C:/Users/strmy/Streamer.bot-x64-1.0.7/overlays/starting/index.html?title=BE RIGHT BACK`
- same look for a "Be right back" scene.

After editing: source → Properties → **Refresh cache of current page**.

## Testing

Just look at the source in OBS (in a normal browser it's white text on white). Needs internet for
the font (falls back to Segoe UI offline).
