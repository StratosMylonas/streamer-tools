# Greek TTS helper (Nestoras voice)

A small program that gives the alerts overlay the natural Microsoft **Νέστορας (Nestoras)** voice -
the same voice as Microsoft Edge's "Read aloud". Free, no account.

OBS can't use Edge's voices by itself, so the alerts overlay asks this helper for the speech
(`http://127.0.0.1:5005/tts`) and plays it like any other alert sound (so it is in the Alerts
source's audio, with the audio meter).

**If the helper is not running, alerts still work** - TTS falls back to the Google Translate voice.

It also finds **YouTube names** for the alerts: when a YouTube event (e.g. a new subscriber) comes
without the viewer's name, the overlay asks `http://127.0.0.1:5005/ytname?id=<channel id>`.
Without the helper those alerts show "Someone".

## Files

| File | What it is |
|---|---|
| `tts_server.py` | The helper itself (port, default voice) |
| `start-tts-server.bat` | Manual start with a visible window (for checking / troubleshooting) |
| `stop-tts-server.bat` | Stops the helper (also the hidden one) |
| `tts.log` | Every spoken message, with time - check here if TTS seems wrong |

## Automatic start with Streamer.bot (set up once)

The helper starts **hidden** (no window) every time Streamer.bot starts:

1. Streamer.bot → **Actions** → right-click → **Add** → name `Start TTS Helper`.
2. **Triggers** (right-click) → **Core** → **Streamer.bot Started**.
3. **Sub-Actions** (right-click) → **Core** → **System** → **Run a Program**:
   - Target: `C:\Users\strmy\AppData\Local\Programs\Python\Python314\pythonw.exe`
   - Working Directory: `C:\Users\strmy\Streamer.bot-x64-1.0.7\tts-server`
   - Arguments: `tts_server.py`
   - Wait: off
4. To test without restarting: right-click the action → **Test** (or run it), then open
   <http://127.0.0.1:5005/> → "Greek TTS helper is running".

So every stream: open **Streamer.bot** and **OBS** - that's it.

It keeps running after Streamer.bot closes (harmless). Starting it twice is also harmless
(the second one exits because the port is taken). To stop it: `stop-tts-server.bat`.

## Test

- Browser: open <http://127.0.0.1:5005/tts?text=Γεια σας> → you hear Nestoras.
- Stream test: `!test sub` or `!test donate 5` in chat → the viewer message is read by Nestoras.
- Compare voices: `overlays/tts-preview.html` (open in Microsoft Edge).

## Change voice / speed

In `overlays/alerts/config.js` → `tts.edge`:
- `voice`: `"el-GR-NestorasNeural"` (male) or `"el-GR-AthinaNeural"` (female)
- `rate`: `"+10%"` faster, `"-10%"` slower
- `pitch`: `"+5Hz"` higher, `"-5Hz"` deeper
- `enabled: false` → always use the Google voice

Refresh the Alerts browser source after changing.

## One-time install (already done on this PC)

Needs Python. In PowerShell:
```powershell
py -m pip install edge-tts
```

## Notes

- Needs internet (the voice comes from Microsoft's free online service).
- Only listens on this PC (`127.0.0.1`). On a second PC the overlay uses the Google voice.
- "Port already in use" = the helper is already running in another window.
