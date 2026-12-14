// Edit this file to customize your alerts. Reload the OBS browser source after saving.
//
// Text placeholders: {user} {amount} {months} {tier} {recipient} {viewers} {message}
//
// theme: the overall look & feel of an alert:
//   "cartoon" - bouncy jelly entrance, heart burst, wavy name
//   "magic"   - glowing fade-in, sparkles & stars, shimmering name
//   "party"   - pop-in, confetti, rainbow wavy name
//   "arcade"  - retro pixel card, screen shake & pixel explosion, pixel font
// You can override parts of a theme per alert:
//   entrance:  "jelly" | "magic" | "giftpop" | "drop" | "slam"
//   effect:    "hearts" | "stars" | "confetti" | "cannons" | "coins" | "pixels" | null (none)
//   nameStyle: any of "wave", "rainbow", "shimmer", "pixel" (combine wave + rainbow with a space)
//
// image: path relative to this folder (e.g. "media/follow.gif") or a URL. null = icon only.
// sound: a built-in sound ("builtin:follow", "builtin:sub", "builtin:resub", "builtin:giftsub",
//        "builtin:giftbomb", "builtin:raid", "builtin:cheer"), your own file relative to this
//        folder (e.g. "sounds/follow.mp3"), a URL, or null = silent.
// volume: optional per-alert volume 0.0-1.0 (otherwise defaults.volume).
// duration: milliseconds on screen. null = use defaults.duration.

window.ALERT_CONFIG = {
  websocket: {
    host: "127.0.0.1",
    port: 8080,
    endpoint: "/",
    password: "", // only if you enabled authentication on Streamer.bot's WebSocket server
  },

  defaults: {
    duration: 6000,
    volume: 0.6,
    gapBetweenAlerts: 700,
    position: "top", // "top", "center" or "bottom"
  },

  // Twitch Hype Train: alerts are "hypestart", "hypelevel", "hypeend" below.
  // While a train is running, a small bar at the bottom shows the level, progress and time left.
  hypeTrain: {
    bar: true, // false = only the alerts, no bar
    title: "HYPE TRAIN",
    accent: "#FF6A00",
    bottom: 40, // px from the bottom of the screen
    width: 760, // px
    levelUpAlertFrom: 2, // level-up alerts from this level on
    endHold: 6, // seconds the bar stays after the train ends, showing the final level
  },

  // When an event arrives without the viewer's name (only their ID), the alert waits until the
  // name is found: Twitch online (api.ivr.fi), YouTube through the TTS helper (tts-server).
  // After maxWait ms without a name it shows "Someone".
  nameLookup: {
    enabled: true,
    maxWait: 8000,
  },

  // Reads viewer messages aloud on alerts that have "tts: true" below.
  tts: {
    enabled: true,
    language: "el", // el = Greek, en = English
    volume: 1.0,
    intro: "{user} λέει: ", // spoken before the message; "" to read only the message
    maxLength: 250, // longer messages are cut off
    minBits: 20, // cheers below this amount are not read out
    delayAfterSound: 300, // ms pause between the alert sound and the speech
    blockedWords: [], // messages containing any of these are not read, e.g. ["badword", "otherword"]

    // Natural Microsoft voice through the local helper (tts-server folder, start-tts-server.bat).
    // If the helper is not running, the Google Translate voice is used instead.
    edge: {
      enabled: true,
      url: "http://127.0.0.1:5005/tts",
      voice: "el-GR-NestorasNeural", // or "el-GR-AthinaNeural" (female)
      rate: "+0%", // speed, e.g. "+10%" faster, "-10%" slower
      pitch: "+0Hz", // e.g. "+5Hz" higher, "-5Hz" deeper
    },
  },

  alerts: {
    follow: {
      enabled: true,
      theme: "cartoon",
      style: "simple", // smaller and calmer; remove this + the 3 lines below for the fancy version
      entrance: "pop",
      effect: null,
      nameStyle: null,
      title: "New Follower",
      text: "{user}",
      subtext: "Καλωσήρθες στην παρέα!",
      accent: "#FF4F8B",
      icon: "♥",
      image: null,
      sound: "builtin:followSoft", // "builtin:follow" = the longer cartoon sound
      duration: 4500,
    },
    sub: {
      enabled: true,
      theme: "magic",
      title: "New Subscriber",
      text: "{user}",
      subtext: "Έκανε SUBSCRIBE {tier}!",
      accent: "#9D6BFF",
      icon: "✦",
      tts: true,
      image: null,
      sound: "builtin:sub",
      duration: 7000,
    },
    resub: {
      enabled: true,
      theme: "magic",
      title: "Resub",
      text: "{user}",
      subtext: "Για {months} μήνες! {message}",
      accent: "#4FB8FF",
      icon: "★",
      tts: true,
      image: null,
      sound: "builtin:resub",
      duration: 8000,
    },
    giftsub: {
      enabled: true,
      theme: "party",
      title: "Gifted Sub",
      text: "{user}",
      subtext: "Έκανε δώρο SUB {tier} στον/ην {recipient}!",
      accent: "#FF6B9D",
      icon: "🎁",
      image: null,
      sound: "builtin:giftsub",
      duration: null,
    },
    giftbomb: {
      enabled: true,
      theme: "party",
      entrance: "drop",
      effect: "cannons",
      title: "Gift Bomb!",
      text: "{user}",
      subtext: "Έκανε δώρο {amount} SUBS στο community!",
      accent: "#FF9F1C",
      icon: "🎉",
      image: null,
      sound: "builtin:giftbomb",
      duration: 9000,
    },
    raid: {
      enabled: true,
      theme: "arcade",
      minViewers: 1,
      title: "Incoming Raid!",
      text: "{user}",
      subtext: "Έσκασε με {viewers} νοματέους!",
      accent: "#FF4F4F",
      icon: "⚔",
      image: null,
      sound: "builtin:raid",
      duration: 9000,
    },
    cheer: {
      enabled: true,
      theme: "arcade",
      entrance: "drop",
      effect: "coins",
      minBits: 10,
      title: "Cheer",
      text: "{user}",
      subtext: "Κέρασε {amount} μπιτάκια! {message}",
      accent: "#FFB800",
      icon: "◆",
      tts: true,
      image: null,
      sound: "builtin:cheer",
      duration: null,
    },

    // ---------- Twitch Hype Train ----------
    // Extra placeholders: {level}, {top} = biggest contributor of the train (end alert).
    hypestart: {
      enabled: true,
      theme: "arcade",
      entrance: "slam",
      title: "Hype Train!",
      text: "LEVEL {level}",
      subtext: "Το Hype Train ξεκίνησε! Όλοι μέσα! 🚂",
      accent: "#FF6A00",
      icon: "🚂",
      image: null,
      sound: "builtin:hypetrain",
      duration: 7000,
    },
    hypelevel: {
      enabled: true,
      theme: "party",
      entrance: "drop",
      effect: "confetti",
      title: "Hype Train",
      text: "LEVEL {level}!",
      subtext: "Ανεβήκαμε level! Συνεχίστε! 🔥",
      accent: "#FFB800",
      icon: "⬆",
      image: null,
      sound: "builtin:hypelevel",
      duration: 5000,
    },
    hypeend: {
      enabled: true,
      theme: "magic",
      title: "Hype Train",
      text: "LEVEL {level}",
      subtext: "Το Hype Train τελείωσε! Ευχαριστούμε όλους! 💜",
      message: "🏆 Top: {top}", // shown when Twitch tells who contributed most
      accent: "#9D6BFF",
      icon: "🏁",
      image: null,
      sound: "builtin:sub",
      duration: 8000,
    },

    // ---------- YouTube ----------
    // base: copies every setting of that Twitch alert; anything written here overrides it.
    // These alerts get a small YouTube logo in the corner of the card.
    // Extra placeholders: {tier} = membership level name, {amount} = Super Chat amount with currency.
    ytmember: {
      base: "sub",
      enabled: true,
      title: "New Member",
      subtext: "Έγινε MEMBER στο κανάλι!",
      accent: "#FF3B5C",
    },
    ytmilestone: {
      base: "resub",
      enabled: true,
      title: "Member",
      subtext: "Member για {months} μήνες! {message}",
      accent: "#FF6B81",
    },
    ytgift: {
      base: "giftbomb",
      enabled: true,
      title: "Gifted Members!",
      subtext: "Έκανε δώρο {amount} memberships στο community!",
      subtextOne: "Έκανε δώρο 1 membership στο community!", // used when only 1 is gifted
      accent: "#FF7A45",
    },
    superchat: {
      base: "cheer",
      enabled: true,
      title: "Super Chat",
      subtext: "Έστειλε {amount}!",
      message: "«{message}»", // shown under the card when they wrote something
      accent: "#FFC94A",
      icon: "💬",
      tts: true,
    },
    supersticker: {
      base: "cheer",
      enabled: true,
      title: "Super Sticker",
      subtext: "Έστειλε Super Sticker {amount}!",
      accent: "#4FD1FF",
      icon: "🏷",
      tts: false,
    },
    ytsubscriber: {
      base: "follow",
      enabled: true,
      title: "New Subscriber",
      subtext: "Έκανε subscribe στο κανάλι!",
      accent: "#FF4F4F",
      icon: "▶",
    },
  },

  // TipeeeStream donations: the tier is picked by amount.
  //   Normal tier  = from this amount up to the next tier (e.g. 4.50€ -> the 4€ tier).
  //   exact: true  = only this exact amount (6.66€). 6.50€ or 6.70€ still get the 6€ tier.
  //   jumpscare: true = big GIF over the screen + flash & shake (settings in "jumpscare" below).
  // file = name in the "donations" folder WITHOUT extension. Drop in either:
  //   fart.mp4 (or .webm)            -> the video plays with its own sound
  //   fart.gif + fart.mp3            -> GIF (.gif/.webp/.png) + sound (.mp3/.wav/.ogg)
  // If both exist, the video wins. Missing files: default coin sound + icon.
  // Text placeholders: {user} {amount} {tier} {message}
  donations: {
    enabled: true,
    currency: "€",
    currencyAfter: true,
    minAmount: 0, // donations below this get no alert
    noTierTitle: "DONATION", // title for donations below the first tier
    defaults: {
      theme: "party",
      entrance: "giftpop",
      effect: "coins",
      nameStyle: "wave",
      title: "{tier}",
      text: "{user}",
      subtext: "έκανε donate {amount}!",
      message: "«{message}»", // shown under the card when the donor wrote something
      accent: "#FFC94A",
      icon: "💰",
      sound: "builtin:cheer", // used for donations below the first tier
      fallbackSound: "builtin:cheer", // played when a tier's own sound file is missing
      volume: 0.9,
      tts: true, // read the donor's message (Greek) after the sound
      duration: 6000, // minimum ms on screen (stays longer until sound + TTS finish)
    },
    jumpscare: {
      style: "jumpscare",
      theme: "magic",
      entrance: "jumpscare",
      effect: "flash",
      nameStyle: "shimmer",
      accent: "#FF3B3B",
      flashColor: "#FFFFFF",
    },
    tiers: [
      { amount: 1,    name: "FART",                                     file: "donations/fart",                  accent: "#9BE15D" },
      { amount: 2,    name: "ΘΑ ΛΙΠΟΘΥΜΗΣΩ (ΚΑΡΜΕΛΙΝΑ)",                file: "donations/tha-lipothymiso",       accent: "#FF8FC7" },
      { amount: 3,    name: "ΠΟΡΤΑ (MINI JUMPSCARE)",                   file: "donations/porta",                 jumpscare: true },
      { amount: 4,    name: "XAXAXAXAXA",                               file: "donations/xaxaxa",                accent: "#FFD84A" },
      { amount: 5,    name: "ΗΧΟΣ ΑΠΟ ΓΑΤΑΚΙ (ΚΑΡΜΕΛΙΝΑ)",              file: "donations/gataki",                accent: "#FFB36B" },
      { amount: 6,    name: "BORAT DANCE (COUCHGAMERS EDITION)",        file: "donations/borat-couchgamers",     accent: "#6FD3FF" },
      { amount: 6.66, name: "ΣΑΤΑΝΑΔΕΣ 666", exact: true,               file: "donations/satanades-666",         jumpscare: true, flashColor: "#FF0000", accent: "#FF1A1A" },
      { amount: 7,    name: "SCREAM (JUMPSCARE)",                       file: "donations/scream",                jumpscare: true },
      { amount: 8,    name: "ΜR. ΜΠΟΥΤΙΑ VS TAΜΠΑΚΗΣ",                  file: "donations/mr-boutia-vs-tampakis", accent: "#B47CFF" },
      { amount: 9,    name: "ΤΑ ΣΚΑΜΠΩ ΜΟΥ ΚΑΙ ΤΑ @@",                  file: "donations/ta-skampo",             accent: "#4FE3B0" },
      { amount: 10,   name: "ΚΕΡΑΥΝΟΣ (KAKO JUMPSCARE!)",               file: "donations/keravnos",              jumpscare: true, flashColor: "#DDE8FF" },
      { amount: 15,   name: "ΗΧΟΣ ΣΙΔΕΡΑ (ΟΤΙ ΧΕΙΡΟΤΕΡΟ ΣΕ JUMPSCARE!)", file: "donations/sidera",                jumpscare: true },
      { amount: 20,   name: "PYRAMID HEAD - HORROR COSPLAY SPECIAL!",   file: "donations/pyramid-head",          jumpscare: true, accent: "#B30000" },
    ],
  },

  // Channel point rewards: shows the reward's GIF and plays its sound when redeemed.
  // file = name in the "rewards" folder WITHOUT extension: a video (.mp4/.webm, own sound) or
  // a GIF (.gif/.webp/.png) + sound (.mp3/.wav/.ogg). The names below must match the reward names on Twitch.
  // Rewards not listed here are ignored. Each one stays on screen until its sound has finished.
  // Per reward you can also override any setting from "defaults" (title, subtext, accent, theme, effect, duration...).
  rewards: {
    enabled: true,
    defaults: {
      theme: "cartoon",
      entrance: "giftpop",
      effect: null, // e.g. "confetti" or "stars" for particles around the GIF
      title: "Channel Points",
      text: "{user}",
      subtext: "εξαργύρωσε {reward}",
      accent: "#00E5CB",
      icon: "🎵", // shown when there is no gif
      volume: 0.8,
      duration: 4000, // minimum ms on screen
    },
    list: {
      "Νεράκι!":              { file: "rewards/neraki", icon: "💧", accent: "#00E5CB", subtext: "μας θυμίζει να πιούμε νεράκι!" },
      "BONK!":                { file: "rewards/bonk", accent: "#7FF739" },
      "JUMPSCARE":            { file: "rewards/jumpscare", accent: "#4732FF" },
      "DARUDE SANDSTORM":     { file: "rewards/darude-sandstorm", accent: "#00F5FF" },
      "DANCE WITH THE DEVIL": { file: "rewards/dance-with-the-devil", accent: "#FF4A4A" },
      "THUNDERCATS HOOOOO!":  { file: "rewards/thundercats", accent: "#DD45FF" },
      "ΓΟΥΑΚΑΜΑΚΑΦΟ":         { file: "rewards/goyakamakafo", accent: "#7838F8" },
      "DA BADEE DA BADIE":    { file: "rewards/da-badee", accent: "#7838F8" },
      "BORAT DANCE":          { file: "rewards/borat-dance", accent: "#6939F7" },
    },
  },
};
