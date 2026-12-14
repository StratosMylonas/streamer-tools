// Sub goal settings. Refresh the OBS browser source after saving.
//
// Changing "start" here sets the current count to that number.
// Changing "goal" here updates the target (overrides anything set from chat).
// The count is kept between streams (no daily reset) until you change it.

window.SUBGOAL_CONFIG = {
  websocket: {
    host: "127.0.0.1",
    port: 8080,
    endpoint: "/",
    password: "", // only if you enabled authentication on Streamer.bot's WebSocket server
  },

  label: "Subs Δεκεμβρίου 🎉",
  start: 22, // current number of subs
  goal: 30, // target

  countResubs: true, // resubs add 1 too (YouTube member milestones as well)
  giftSubValue: 1, // each gifted sub adds this much (gift bombs add amount x this)
  countYouTube: true, // YouTube members count like subs, milestones like resubs, gifted memberships like gift subs

  commands: {
    enabled: true, // !subgoal commands for mods and the broadcaster
    allowedUsers: [], // extra usernames allowed to use commands, e.g. ["mybotaccount"]
  },

  look: {
    font: "Play", // Google Font with Greek + English (techy). Others: "Jura", "Comfortaa", "M PLUS Rounded 1c"
    fontWeight: 700,
    labelSize: 26, // px; long labels shrink automatically to stay on one line
    width: 820, // px, whole widget
    colors: ["#7DD3FC", "#A78BFA", "#FF4FD8"], // bar colors from start to end: light cyan, purple, hot pink
    doneColors: ["#FFE58A", "#FFC94A", "#FF8A3D"], // bar colors when the goal is reached
    accent: "#FF4FD8", // star, border and the glow around the "6 / 10" number
    boxOpacity: 0.6, // background box: 0 = fully see-through, 1 = solid
    ticks: false, // small marks for each sub on the bar (only when goal is 40 or less)
    sparks: true, // little sparks from the lightning bolt
    scale: 1, // make everything bigger/smaller, e.g. 1.2 or 0.8
  },
};
