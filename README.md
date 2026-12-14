# CouchGamersGR stream toolkit (Streamer.bot + OBS)

Custom alerts, overlays and chat automation for a Greek Twitch + YouTube stream, built on
[Streamer.bot](https://streamer.bot). Everything runs locally as OBS browser sources - no third-party
alert service.

![Alerts: gift bomb, new subscriber, raid, YouTube Super Chat](docs/images/alerts.png)

| Chat (Twitch + YouTube) | Sub goal &amp; daily goals |
|---|---|
| ![Chat overlay](docs/images/chat.png) | ![Sub goal bar](docs/images/subgoal.png)<br><br>![Daily goals](docs/images/goals.png) |

![Starting soon screen](docs/images/starting.png)

*Screenshots from the overlays' built-in demo modes (`?demo=...`), shown on a dark background - in OBS they are transparent.*

## How it fits together

```
Twitch / YouTube / TipeeeStream
        |
   Streamer.bot  ── WebSocket Server ──>  OBS browser sources (alerts, goals, chat, sub goal)
        |
        ├── C# actions ──> Greek thank-you messages + raid shoutouts in Twitch chat
        └── Python helper ──> natural Greek TTS voice for alerts
```

## What's inside

| Folder | What it is | Tech |
|---|---|---|
| [`overlays/alerts`](overlays/alerts) | Animated alerts for Twitch (follows, subs, gift bombs, raids, cheers), YouTube (members, Super Chats) and TipeeeStream donation tiers, with sounds, jumpscares and Greek text-to-speech | HTML, CSS, JavaScript |
| [`overlays/chat`](overlays/chat) | Combined Twitch + YouTube chat with platform logos, badges, name colors and emotes | HTML, CSS, JavaScript |
| [`overlays/goals`](overlays/goals) | Daily subs / donations goal line | HTML, CSS, JavaScript |
| [`overlays/subgoal`](overlays/subgoal) | Sub goal bar with animated glowing fluid, kept between streams | HTML, CSS, JavaScript |
| [`overlays/starting`](overlays/starting) | Looping "Starting soon" screen with glitch effects | HTML, CSS, JavaScript |
| [`scripts`](scripts) | Streamer.bot C# actions: Greek thank-you chat messages, raid shoutouts, `!test` command for every event, TipeeeStream disconnect watchdog | C# |
| [`tts-server`](tts-server) | Local helper serving Microsoft's neural Greek voice to the alerts overlay, plus YouTube name lookups | Python |

Start with [`overlays/README.md`](overlays/README.md) for setup, testing (`!test ...` in chat) and troubleshooting.
Each folder has its own README.

## Highlights

- **One event pipeline, many outputs:** the overlays subscribe to Streamer.bot's WebSocket events, so a single
  donation triggers the alert, updates the goals and posts the chat message - and `!test <event>` exercises all of it.
- **Donation tiers by amount**, including exact-amount easter eggs (6.66€) and jumpscare styles.
- **Greek TTS** with a natural neural voice and automatic fallback when the helper isn't running.
- **Self-monitoring:** a watchdog reads Streamer.bot's log and warns in chat when TipeeeStream silently disconnects.

## Not included

Alert videos and sounds (partly copyrighted music and clips) - the expected file names are listed in
[`overlays/alerts/donations`](overlays/alerts/donations/README.md) and [`overlays/alerts/rewards`](overlays/alerts/rewards/README.md).
Streamer.bot itself and its settings/login data are not part of this repo.
