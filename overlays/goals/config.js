// Daily goals settings. Reload the OBS browser source after saving.
//
// Changing "start" here sets the current count to that number.
// Changing "goal" here updates the target (overrides anything set from chat).

window.GOALS_CONFIG = {
  websocket: {
    host: "127.0.0.1",
    port: 8080,
    endpoint: "/",
    password: "", // only if you enabled authentication on Streamer.bot's WebSocket server
  },

  subs: {
    enabled: true,
    label: "DAILY SUBS",
    start: 0, // count to start the day from
    goal: 5,
    color: "#FF5A5F",
    countResubs: true, // resubs add 1 too
    giftSubValue: 1, // each gifted sub adds this much (gift bombs add amount x this)
    countYouTube: true, // YouTube members count like subs, milestones like resubs, gifted memberships like gift subs
  },

  donations: {
    enabled: true,
    label: "DONATES",
    start: 0,
    goal: 15,
    currency: "€",
    currencyAfter: true, // true: 5/15€   false: €5/€15
    color: "#FFC94A",
    bitsValue: 0, // count cheers as donations too, e.g. 0.01 = each bit adds 0.01€ (0 = off)
  },

  reset: {
    daily: true, // automatically start fresh every day
    hour: 6, // ...at this hour (6 = 06:00), so a late-night stream still counts as one day
  },

  commands: {
    enabled: true, // chat commands for mods and the broadcaster
    allowedUsers: [], // extra usernames allowed to use commands, e.g. ["mybotaccount"]
  },

  look: {
    layout: "row", // "row" (side by side) or "column" (stacked)
    align: "center", // "left", "center" or "right" inside the browser source
    showBars: false, // thin progress bar under each goal
    background: false, // dark rounded panel behind the text
    scale: 1, // make everything bigger/smaller, e.g. 1.3 or 0.8
    doneColor: "#FFD54F", // color when a goal is reached
    shine: true, // subtle glass shine sweeping across the letters
    shineEvery: 7, // seconds between shines (the sweep itself takes ~1/4 of this)
  },
};
