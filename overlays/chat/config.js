// Chat overlay settings. Reload the OBS browser source after saving.

window.CHAT_CONFIG = {
  websocket: {
    host: "127.0.0.1",
    port: 8080,
    endpoint: "/",
    password: "", // only if you enabled authentication on Streamer.bot's WebSocket server
  },

  // Made for an 800x400 browser source.
  // index.html = newest message at the bottom (pushes older up)
  // top.html   = newest message at the top (pushes older down)

  fontSize: 22, // px
  fontWeight: 600,
  textColor: "#FFFFFF",
  lineSpacing: 7, // px between messages

  youtube: true, // also show YouTube live chat (needs YouTube connected in Streamer.bot)
  showPlatformIcon: true, // small Twitch / YouTube logo in front of each name
  showBadges: true, // Twitch badges; on YouTube: owner 🎥, moderator 🔧, member ★
  brightenDarkNames: true, // makes dark name colors (e.g. dark blue) readable on stream

  hideCommands: true, // hide messages starting with "!"
  hideUsers: ["streamelements", "nightbot", "streamlabs", "moobot"], // never show these (lowercase)

  fadeAfter: 20, // seconds before a message fades out, 0 = keep until pushed out
  maxMessages: 30,
  removeDeleted: true, // remove messages deleted by mods, and messages of timed out / banned users
};
