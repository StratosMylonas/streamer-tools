# Streamer.bot Scripts

## `event-chat-messages.cs` - Greek thank-you messages in Twitch chat

Posts a message in Twitch chat for every follow, sub, resub, gifted sub, gift bomb, raid, cheer
(20+ bits) and TipeeeStream donation, including the viewer's own message when there is one.
Runs inside Streamer.bot, so it posts **once** no matter how many overlays/PCs are open.

Example: `⭐ Ευχαριστώ πολύ Nikos για το sub (Tier 1)! Καλώς ήρθες στην οικογένεια! 💬 «viewer's message»`

### Raid shoutout

After the raid thank-you, a second message promotes the raider:
`📣 Δώστε ένα follow στον/στην Nikos! Τελευταία έπαιζε Elden Ring 🎮 👉 https://twitch.tv/nikos`
(the game is the raider's current/last category from Twitch; without one, the game part is left out).
Plus Twitch's official **/shoutout** (viewers get a follow button) - works only while you are live,
with Twitch's cooldown (2 min between shoutouts, 1 h for the same channel).

Settings at the top of the code: `RaidShoutout`, `TwitchShoutout` (true/false), `ShoutoutText`,
`ShoutoutNoGameText` (placeholders `{user}` `{game}` `{title}` `{link}`).

### Setup in Streamer.bot (already done once)

1. **Actions** → Add → `Event Chat Messages`
2. Sub-Actions → **Core → C# → Execute C# Code** → paste this file → **Save and Compile**
3. Triggers (right-click → Add):
   - Twitch → Channel → **Follow**
   - Twitch → Subscriptions → **Subscription**, **Resubscription**, **Gift Subscription**, **Gift Bomb**
   - Twitch → Channel → **Raid**, **Cheer**
   - Integrations → TipeeeStream → **Donation**
   - Core → Commands → **Command Triggered** → `!test`
4. **Commands** tab → `!test`, enabled, permitted group: Moderators

### Testing

`!test follow` · `!test sub` · `!test resub 12` · `!test giftsub` · `!test giftbomb 10` ·
`!test raid 50` · `!test cheer 100` · `!test donate 5`

`!test raid 50 somechannel` → shoutout for that channel (without a name: your own channel).
Test runs don't send the official /shoutout.

The same `!test` also shows the alert and counts the daily goals (the overlays react to it).

### Changing the messages

The code saved **inside Streamer.bot** is what runs - this file is just a copy.
Actions → `Event Chat Messages` → double-click *Execute C# Code* → edit the lines at the top:

```csharp
private const string FollowText = "💜 Καλώς ήρθες {user}! Ευχαριστώ πολύ για το follow!";
```

- Change only the text between the quotes; keep the `;`.
- No `"` inside the text (use « » or ' ').
- Placeholders: `{user}` `{tier}` `{months}` `{recipient}` `{amount}` `{viewers}`;
  `{message}` only in `MessageText` (set `MessageText = ""` to never repeat viewer messages).
- Settings: `MinBits` (20), `MaxViewerMessage` (300), `SendAsBot` (true = bot account if connected).
- **Compile** → **Save and Compile** → test with `!test ...`.

To disable one event: right-click its trigger in the action → untick Enabled.

### Troubleshooting

- **No message in chat:** Streamer.bot **Action History** → click the run → look for red errors.
  Or check the log in `logs/log_YYYYMMDD.log` for `InlineCode` errors.
- Streamer.bot's C# here does **not** include `System.Text.RegularExpressions` or `System.Linq`
  (compile error CS0234) - keep code to plain `System`.
- Wrong/missing donation amount or name: check the arguments of that run in Action History.

## `tipeee-watchdog.cs` - warning when TipeeeStream disconnects

If TipeeeStream disconnects (e.g. after a short internet drop) Streamer.bot sometimes doesn't
reconnect it, and donations silently stop arriving - replays from TipeeeStream's history too.
Streamer.bot has no trigger for this, so this action checks Streamer.bot's own log every 30 s.

If TipeeeStream stays disconnected for over a minute:
`⚠️ Το TipeeeStream αποσυνδέθηκε από το Streamer.bot (19:54). Τα donations δεν θα εμφανίζονται μέχρι να ξανασυνδεθεί!`
in Twitch chat + a Windows warning sound (repeated every 3 min). When it's back: `✅ Το TipeeeStream ξανασυνδέθηκε...`

**Fix when it happens:** Streamer.bot → Integrations → TipeeeStream → Connect (log in again if asked).

- Action `TipeeeStream Watchdog`, trigger Core → **Streamer.bot Started** (runs once, keeps checking in the background).
- Settings at the top of the code: `GraceSeconds`, `SoundRepeatMinutes`, `ChatWarning`, `SoundWarning`, `SoundFile`, texts.
- After editing the code: Save and Compile, then right-click its trigger → **Test Trigger** to restart it (or restart Streamer.bot).
- Test: Integrations → TipeeeStream → Disconnect, wait ~1 minute.
