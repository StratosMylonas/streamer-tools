# TipeeeStream donation media

Each tier has **one name**. Put its files in this folder with that name - **either**:

- **a video with sound:** `name.mp4` (or `.webm`) → the video plays with its own audio, **or**
- **a GIF + a sound:** `name.gif` (or `.webp` / `.png`) + `name.mp3` (or `.wav` / `.ogg`)

Short files are fine: a video repeats muted and a GIF repeats until the alert is gone
(the alert stays until the sound/video and the TTS have finished, at least 6 seconds).

The overlay finds them automatically - no config change needed. If both a video and a GIF exist,
the video is used. Mix freely: e.g. `fart.gif` + `fart.mp3` for 1€ and `tha-lipothymiso.mp4` for 2€.

| Amount | Tier | Style | Name |
|---|---|---|---|
| 1€ | FART | normal | `fart` |
| 2€ | ΘΑ ΛΙΠΟΘΥΜΗΣΩ (ΚΑΡΜΕΛΙΝΑ) | normal | `tha-lipothymiso` |
| 3€ | ΠΟΡΤΑ (MINI JUMPSCARE) | jumpscare | `porta` |
| 4€ | XAXAXAXAXA | normal | `xaxaxa` |
| 5€ | ΗΧΟΣ ΑΠΟ ΓΑΤΑΚΙ (ΚΑΡΜΕΛΙΝΑ) | normal | `gataki` |
| 6€ | BORAT DANCE (COUCHGAMERS EDITION) | normal | `borat-couchgamers` |
| 6.66€ (exact) | ΣΑΤΑΝΑΔΕΣ 666 | jumpscare, red flash | `satanades-666` |
| 7€ | SCREAM (JUMPSCARE) | jumpscare | `scream` |
| 8€ | ΜR. ΜΠΟΥΤΙΑ VS TAΜΠΑΚΗΣ | normal | `mr-boutia-vs-tampakis` |
| 9€ | ΤΑ ΣΚΑΜΠΩ ΜΟΥ ΚΑΙ ΤΑ @@ | normal | `ta-skampo` |
| 10€ | ΚΕΡΑΥΝΟΣ (KAKO JUMPSCARE!) | jumpscare, blue-white flash | `keravnos` |
| 15€ | ΗΧΟΣ ΣΙΔΕΡΑ (ΟΤΙ ΧΕΙΡΟΤΕΡΟ ΣΕ JUMPSCARE!) | jumpscare | `sidera` |
| 20€+ | PYRAMID HEAD - HORROR COSPLAY SPECIAL! | jumpscare | `pyramid-head` |

To use a different name, change `file:` of the tier in `../config.js` → `donations.tiers`
(without extension, e.g. `file: "donations/my-fart"`).

## How the amount picks a tier

- Each tier covers **from its amount up to the next tier**: 4.50€ → 4€ tier, 12€ → 10€ tier, 50€ → 20€ tier.
- **6.66€ is exact**: only exactly 6,66€ gets ΣΑΤΑΝΑΔΕΣ; 6.50€ or 6.70€ get the 6€ tier.
- Below 1€: a default donation alert (coin sound, 💰).

## Size on screen

Every GIF/video is shown in a fixed **16:9 frame**, cropped to fill it (other ratios get their
edges cut, centered): **720 x 405** for all tiers, jumpscares included.
Best results: 16:9 files with the important part in the middle.
Videos/GIFs with black bars inside the file (like `mr-boutia-vs-tampakis.mp4`) are zoomed
automatically so the bars disappear. To turn that off for a tier: `autoCrop: false` in `config.js`.
Change the size in `../alerts.css` → `--media-width` (in `.alert`). A commented rule there makes
jumpscares bigger and centered again if you ever want that.

## Missing files

- No sound file (and no video): the default coin sound plays.
- No picture (and no video): the 💰 icon is shown.
- With `?debug=1` the overlay shows "No files found for: donations/..." when nothing is found.

After adding files: OBS → Alerts source → Properties → Refresh cache of current page.

## Testing

- Alerts source → **Interact** → key `9` (each press = next tier, 1€ → 20€).
- Chat: `!test donate 6.66`, `!test donate 10`, `!test donate 3` ... (any amount)
  - also counts in the daily goals and posts the Greek chat message.
- Preview without OBS/Streamer.bot: open
  `file:///C:/Users/strmy/Streamer.bot-x64-1.0.7/overlays/alerts/index.html?demo=donate:6.66` in a browser.
- Or a real TipeeeStream donation.
