# Channel point reward media

Each reward has **one name**. Put its files in this folder with that name - **either**:

- **a video with sound:** `name.mp4` (or `.webm`) → the video plays with its own audio, **or**
- **a GIF + a sound:** `name.gif` (or `.webp` / `.png`) + `name.mp3` (or `.wav` / `.ogg`)

Found automatically - no config change needed. If both a video and a GIF exist, the video is used.

| Twitch reward | Name |
|---|---|
| Νεράκι! | `neraki` (sound only - shows 💧) |
| BONK! | `bonk` |
| JUMPSCARE | `jumpscare` |
| DARUDE SANDSTORM | `darude-sandstorm` |
| DANCE WITH THE DEVIL | `dance-with-the-devil` |
| THUNDERCATS HOOOOO! | `thundercats` |
| ΓΟΥΑΚΑΜΑΚΑΦΟ | `goyakamakafo` |
| DA BADEE DA BADIE | `da-badee` |
| BORAT DANCE | `borat-dance` |

- If a name has both `.mp3` and `.wav`, the `.mp3` is used.
- Short videos/GIFs repeat until the alert is gone (videos repeat muted after the first play).
- GIFs/videos are shown in a fixed 16:9 frame (720 x 405), cropped to fill.
- A missing picture shows the icon; a missing sound is skipped.
- Other files in this folder (e.g. the original long song downloads) are ignored.
- After adding files: OBS → Alerts source → Properties → Refresh cache of current page.

## Adding a new reward

1. Create the reward on Twitch.
2. Add a line in `../config.js` → `rewards.list`, with the **exact** Twitch reward name:
   ```js
   "MY NEW REWARD": { file: "rewards/my-new-reward", accent: "#FF8800" },
   ```
3. Put `my-new-reward.mp4` (or `.gif` + `.mp3`) here and refresh the source.

## Testing

- Alerts source → Interact → key `8` (each press shows the next reward).
- Chat: `!test reward BONK!` (any reward name from the list).
- Or redeem the reward on Twitch.
