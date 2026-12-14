"""Local Greek TTS helper for the stream overlays.

Serves the natural Microsoft Edge voices (e.g. Nestoras) as MP3:
    http://127.0.0.1:5005/tts?text=Γεια σας&voice=el-GR-NestorasNeural

Also looks up YouTube channel names for the alerts overlay (browsers can't read youtube.com):
    http://127.0.0.1:5005/ytname?id=UCX6OQ3DkcsbYNE6H8uQQuVA  ->  {"name": "MrBeast"}
"""

import datetime
import html
import pathlib
import re

import edge_tts
from aiohttp import ClientSession, ClientTimeout, web

LOG_FILE = pathlib.Path(__file__).with_name("tts.log")


def log(line: str) -> None:
    line = f"{datetime.datetime.now():%H:%M:%S} {line}"
    print(line)
    with LOG_FILE.open("a", encoding="utf-8") as f:
        f.write(line + "\n")

HOST = "127.0.0.1"
PORT = 5005
DEFAULT_VOICE = "el-GR-NestorasNeural"
MAX_TEXT = 1000

CORS = {"Access-Control-Allow-Origin": "*", "Cache-Control": "no-store"}

# Without the consent cookie, YouTube in the EU answers with its "Before you continue" page.
YT_HEADERS = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)", "Accept-Language": "en"}
YT_COOKIES = {"SOCS": "CAESEwgDEgk0ODE3Nzk3MjQaAmVuIAEaBgiA_LyaBg", "CONSENT": "YES+"}
YT_CHANNEL_ID = re.compile(r"[\w-]{10,40}")
YT_TITLE = re.compile(r'<meta property="og:title" content="([^"]*)"')
yt_names: dict[str, str] = {}


async def tts(request: web.Request) -> web.Response:
    text = request.query.get("text", "").strip()[:MAX_TEXT]
    if not text:
        return web.Response(status=400, text="missing text", headers=CORS)

    voice = request.query.get("voice", DEFAULT_VOICE)
    rate = request.query.get("rate", "+0%")
    pitch = request.query.get("pitch", "+0Hz")

    audio = bytearray()
    try:
        async for chunk in edge_tts.Communicate(text, voice, rate=rate, pitch=pitch).stream():
            if chunk["type"] == "audio":
                audio.extend(chunk["data"])
    except Exception as e:
        log(f"TTS failed: {e}")
        return web.Response(status=502, text=str(e), headers=CORS)

    log(f"[{voice}] {text}")
    return web.Response(body=bytes(audio), content_type="audio/mpeg", headers=CORS)


async def ytname(request: web.Request) -> web.Response:
    channel = request.query.get("id", "").strip()
    if not YT_CHANNEL_ID.fullmatch(channel):
        return web.json_response({"error": "missing or invalid id"}, status=400, headers=CORS)

    if channel not in yt_names:
        try:
            async with ClientSession(headers=YT_HEADERS, cookies=YT_COOKIES, timeout=ClientTimeout(total=8)) as session:
                async with session.get(f"https://www.youtube.com/channel/{channel}") as r:
                    page = await r.text()
        except Exception as e:
            log(f"YouTube name lookup failed for {channel}: {e}")
            return web.json_response({"error": str(e)}, status=502, headers=CORS)

        match = YT_TITLE.search(page)
        if not match or not match.group(1).strip():
            log(f"YouTube name not found for {channel}")
            return web.json_response({"error": "name not found"}, status=404, headers=CORS)
        yt_names[channel] = html.unescape(match.group(1)).strip()
        log(f"YouTube name for {channel}: {yt_names[channel]}")

    return web.json_response({"name": yt_names[channel]}, headers=CORS)


async def health(request: web.Request) -> web.Response:
    return web.Response(text="Greek TTS helper is running", headers=CORS)


app = web.Application()
app.router.add_get("/", health)
app.router.add_get("/tts", tts)
app.router.add_get("/ytname", ytname)

if __name__ == "__main__":
    print(f"Greek TTS helper on http://{HOST}:{PORT}  (keep this window open while streaming)")
    web.run_app(app, host=HOST, port=PORT, print=None)
