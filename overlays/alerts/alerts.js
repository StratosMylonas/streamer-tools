(() => {
  const CONFIG = window.ALERT_CONFIG;
  const params = new URLSearchParams(location.search);
  const DEBUG = params.has("debug");
  const ws_cfg = {
    ...CONFIG.websocket,
    host: params.get("host") || CONFIG.websocket.host,
    port: params.get("port") || CONFIG.websocket.port,
    password: params.get("password") || CONFIG.websocket.password,
  };

  const stage = document.getElementById("stage");
  const statusEl = document.getElementById("status");
  stage.className = CONFIG.defaults.position || "top";

  function status(msg, sticky = false) {
    console.log("[alerts]", msg);
    if (!DEBUG && !sticky) return;
    statusEl.textContent = msg;
    statusEl.classList.add("visible");
  }
  function clearStatus() {
    if (!DEBUG) statusEl.classList.remove("visible");
  }

  // ---------- payload helpers (Streamer.bot payload keys vary between versions) ----------

  const pick = (...vals) => vals.find((v) => v !== undefined && v !== null && v !== "");

  const asText = (v) => ((typeof v === "string" || typeof v === "number") && String(v).trim() ? String(v).trim() : undefined);
  const pickText = (...vals) => vals.map(asText).find((v) => v !== undefined);

  // Last resort for payload shapes not listed below: any (nested) name/ID field that isn't about
  // your own channel, the reward, the gift recipient etc.
  const NOT_THE_USER = /broadcaster|^to_|channel|reward|recipient|tier|level|currency|game|title|system|emote|badge/i;
  const NAME_KEY = /^(display_?name|user_?name|username|user_?login|login|name|nick_?name|author_?name)$/i;
  const ID_KEY = /^(user_?id|author_?id|channel_?id_?of_?user)$/i;
  const USER_OBJECT_KEY = /user|follower|subscriber|author|sender|from|gifter|viewer/i;

  function deepFind(d, keyRe, depth = 0, inUser = false) {
    if (!d || typeof d !== "object" || depth > 3) return undefined;
    for (const [k, v] of Object.entries(d)) {
      if (NOT_THE_USER.test(k)) continue;
      if ((keyRe.test(k) || (inUser && keyRe === ID_KEY && k === "id")) && asText(v)) return asText(v);
    }
    for (const [k, v] of Object.entries(d)) {
      if (NOT_THE_USER.test(k) || !v || typeof v !== "object") continue;
      const found = deepFind(v, keyRe, depth + 1, USER_OBJECT_KEY.test(k));
      if (found) return found;
    }
    return undefined;
  }

  // "" when the event has no name; enqueueNamed() then looks it up by the user's ID.
  function userName(d) {
    return pickText(
      d.user?.name, d.targetUser?.name, d.user?.displayName, d.user?.display_name, d.user_name, d.displayName, d.display_name,
      d.from_broadcaster_user_name, d.from_broadcaster?.name, d.message?.displayName,
      d.user?.login, d.targetUser?.login, d.user_login, d.userName, d.username, d.userLogin, d.from_broadcaster_user_login,
      d.from_broadcaster?.login, d.message?.username, d.user
    ) || deepFind(d, NAME_KEY) || "";
  }

  function userId(d) {
    return pickText(d.user?.id, d.targetUser?.id, d.user_id, d.userId, d.from_broadcaster_user_id, d.from_broadcaster?.id, d.message?.userId)
      || deepFind(d, ID_KEY);
  }

  function tierName(d) {
    if (pick(d.is_prime, d.isPrime)) return "Prime";
    const t = String(pick(d.sub_tier, d.tier, d.subTier, "1000"));
    return { "1000": "Tier 1", "2000": "Tier 2", "3000": "Tier 3", "0": "Tier 1", "1": "Tier 2", "2": "Tier 3" }[t] || t;
  }

  function messageText(d) {
    const m = pick(d.text, d.message?.message, d.message?.text, d.message);
    return typeof m === "string" ? m : "";
  }

  // The single gift subs of a gift bomb also arrive as GiftSub events; the GiftBomb alert covers them.
  // Streamer.bot 1.0 marks them with communityGiftId (older versions: fromSubBomb). As a safety net,
  // a gift sub alert waits a moment and is dropped if the same gifter's gift bomb shows up around it.
  const GIFT_BOMB_WAIT = 3000;
  const GIFT_BOMB_WINDOW = 15000;
  const recentBombs = {};
  const gifterKey = (d) =>
    String(pick(d.user?.id, d.userId, d.user_id, d.user?.login, d.userName, d.user?.name, "anonymous")).toLowerCase();

  function fromGiftBomb(d) {
    const community = pick(d.communityGiftId, d.community_gift_id, d.communitySubGiftId);
    if (community && String(community) !== "0") return true;
    return !!pick(d.fromSubBomb, d.from_sub_bomb, d.fromGiftBomb, d.from_gift_bomb, d.is_from_gift_bomb);
  }

  const recentBomb = (gifter) => Date.now() - (recentBombs[gifter] || 0) < GIFT_BOMB_WINDOW;

  function toAlert(type, d) {
    const who = { user: userName(d), userId: userId(d) };
    const anonymous = pick(d.anonymous, d.isAnonymous) ? { user: "Anonymous", userId: undefined } : who;
    switch (type) {
      case "Follow":
        return { kind: "follow", ...who };
      case "Sub":
        return { kind: "sub", ...who, tier: tierName(d), message: messageText(d) };
      case "ReSub":
        return {
          kind: "resub", ...who, tier: tierName(d), message: messageText(d),
          months: pick(d.cumulative_months, d.cumulativeMonths, d.duration_months, d.months, 1),
        };
      case "GiftSub":
        if (fromGiftBomb(d)) return null;
        return {
          kind: "giftsub",
          ...anonymous,
          recipient: pickText(
            d.recipient?.name, d.recipient?.login, d.recipientDisplayName, d.recipientUserName, d.recipientUsername,
            d.recipient_user_name, d.recipient_user_login
          ) || "",
          recipientId: pickText(d.recipient?.id, d.recipientUserId, d.recipientId, d.recipient_user_id),
          tier: tierName(d),
          gifter: gifterKey(d),
        };
      case "GiftBomb":
        recentBombs[gifterKey(d)] = Date.now();
        return {
          kind: "giftbomb",
          ...anonymous,
          amount: pick(d.gifts, d.total, d.count, 1),
          tier: tierName(d),
        };
      case "Raid":
        return { kind: "raid", ...who, viewers: pick(d.viewers, d.viewerCount, d.viewer_count, 0) };
      case "Cheer":
        return { kind: "cheer", ...anonymous, amount: pick(d.bits, d.message?.bits, 0), message: messageText(d) };
      case "RewardRedemption": {
        const a = rewardAlert(pick(d.reward?.title, d.reward?.name, d.rewardName, d.title), who.user);
        return a && { ...a, userId: who.userId };
      }
    }
    return null;
  }

  // ---------- YouTube ----------
  // GiftMembershipReceived (one event per recipient) is skipped: MembershipGift already shows the total.

  function toYouTubeAlert(type, d) {
    const yt = {
      platform: "youtube",
      user: pickText(d.user?.name, d.user?.displayName, d.user?.title, d.user?.login, d.userName, d.displayName)
        || deepFind(d, NAME_KEY) || "",
      userId: pickText(d.user?.id, d.user?.channelId, d.userId, d.channelId) || deepFind(d, ID_KEY),
    };
    switch (type) {
      case "NewSponsor":
        return { ...yt, kind: "ytmember", tier: d.levelName || "", upgrade: !!d.isUpgrade };
      case "MemberMileStone":
        return { ...yt, kind: "ytmilestone", tier: d.levelName || "", months: d.months || 1, message: d.message || "" };
      case "MembershipGift":
        return { ...yt, kind: "ytgift", amount: d.count || 1, tier: d.tier || "" };
      case "SuperChat":
        return { ...yt, kind: "superchat", amount: superAmount(d), message: d.message || "" };
      case "SuperSticker":
        return { ...yt, kind: "supersticker", amount: superAmount(d) };
      case "NewSubscriber":
        return { ...yt, kind: "ytsubscriber" };
    }
    return null;
  }

  function superAmount(d) {
    if (d.amount) return d.amount;
    const n = Number(d.decimalAmount ?? (d.microAmount || 0) / 1e6);
    return n.toLocaleString("el-GR", { maximumFractionDigits: 2 }) + (d.currencyCode ? " " + d.currencyCode : "");
  }

  const YT_ICON = `<svg viewBox="0 0 24 24"><rect x="1" y="4.5" width="22" height="15" rx="4.5" fill="#FF0033"/><path d="M9.8 8.6v6.8l5.9-3.4z" fill="#fff"/></svg>`;

  // ---------- rendering & queue ----------

  const queue = [];
  let busy = false;

  const escapeHtml = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const fillRaw = (tpl, a) => (tpl || "").replace(/\{(\w+)\}/g, (_, k) => a[k] ?? "").trim();
  const fill = (tpl, a) => escapeHtml(fillRaw(tpl, a));

  const pickDefined = (obj, keys) =>
    Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));

  // ---------- channel point rewards ----------

  const REWARDS = CONFIG.rewards || { enabled: false, list: {} };

  function findReward(title) {
    const t = String(title || "").trim().toLowerCase();
    const key = Object.keys(REWARDS.list || {}).find((k) => k.trim().toLowerCase() === t);
    return key ? { name: key, ...REWARDS.list[key] } : null;
  }

  function rewardAlert(title, user) {
    const r = findReward(title);
    return r ? { kind: "reward", reward: r.name, user: user || "" } : null;
  }

  // ---------- TipeeeStream donations ----------

  const DONATIONS = CONFIG.donations || { enabled: false, tiers: [] };

  // Exact tiers (e.g. 6.66) match only that amount; others match "from this amount up to the next tier".
  function findTier(amount) {
    const tiers = DONATIONS.tiers || [];
    const exact = tiers.find((t) => t.exact && Math.abs(t.amount - amount) < 0.005);
    if (exact) return exact;
    return tiers
      .filter((t) => !t.exact && amount + 0.005 >= t.amount)
      .sort((x, y) => y.amount - x.amount)[0] || null;
  }

  function formatMoney(n) {
    const v = n.toLocaleString("el-GR", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
    return DONATIONS.currencyAfter === false ? DONATIONS.currency + v : v + (DONATIONS.currency || "€");
  }

  function donationAlert(amount, user, message) {
    const value = Math.round(toNumber(amount) * 100) / 100;
    const tier = findTier(value);
    return {
      kind: "donation",
      value,
      amount: formatMoney(value),
      user: user || "Someone",
      message: message || "",
      tier: tier ? tier.name : (DONATIONS.noTierTitle || "DONATION"),
      tierAmount: tier ? tier.amount : null,
    };
  }

  function toNumber(v) {
    const n = parseFloat(String(v ?? "").replace(",", ".").replace(/[^\d.\-]/g, ""));
    return isFinite(n) ? n : 0;
  }

  function tipeeeDonation(d) {
    const p = d.parameters || d.event?.parameters || {};
    return donationAlert(
      pick(d.amount, p.amount, d.donation?.amount, d.formattedAmount, d.event?.formattedAmount),
      pick(d.username, p.username, d.user?.name, d.user?.username, d.userName, typeof d.user === "string" ? d.user : undefined, d.name),
      pick(d.message, p.message, d.comment, d.event?.message, "")
    );
  }

  function alertConfig(a) {
    if (a.kind === "donation") {
      if (!DONATIONS.enabled) return null;
      const tier = (DONATIONS.tiers || []).find((t) => t.amount === a.tierAmount) || {};
      const cfg = { ...DONATIONS.defaults, ...(tier.jumpscare ? DONATIONS.jumpscare : {}), ...tier, enabled: true };
      if (tier.gif !== undefined) cfg.image = tier.gif;
      return cfg;
    }
    if (a.kind !== "reward") {
      // "base" copies the look of another alert, e.g. YouTube members look like Twitch subs
      const c = CONFIG.alerts[a.kind];
      return c && c.base ? { ...CONFIG.alerts[c.base], ...c } : c;
    }
    const r = REWARDS.enabled && findReward(a.reward);
    if (!r) return null;
    return { ...REWARDS.defaults, ...r, image: r.gif, enabled: r.enabled !== false };
  }

  // ---------- missing names ----------
  // Some events arrive without a name (only the user's ID). The alert waits until the name is
  // looked up: Twitch through api.ivr.fi, YouTube through the local TTS helper (tts-server).
  // After nameLookup.maxWait ms without an answer it shows "Someone".

  const NAME_LOOKUP = CONFIG.nameLookup || {};
  const HELPER_URL = NAME_LOOKUP.helperUrl || new URL(CONFIG.tts?.edge?.url || "http://127.0.0.1:5005/tts").origin;
  const nameCache = {};

  async function fetchName(platform, id, ms) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), Math.max(500, Math.min(ms, 5000)));
    try {
      const url = platform === "youtube"
        ? HELPER_URL + "/ytname?id=" + encodeURIComponent(id)
        : "https://api.ivr.fi/v2/twitch/user?id=" + encodeURIComponent(id);
      const r = await fetch(url, { signal: ctrl.signal, cache: "no-store" });
      if (!r.ok) throw new Error("HTTP " + r.status);
      const body = await r.json();
      const u = Array.isArray(body) ? body[0] : body;
      return pickText(u?.displayName, u?.name, u?.login) || "";
    } finally {
      clearTimeout(timer);
    }
  }

  async function lookupName(platform, id) {
    if (!id || NAME_LOOKUP.enabled === false) return "";
    const key = platform + ":" + id;
    if (nameCache[key]) return nameCache[key];
    const deadline = Date.now() + (NAME_LOOKUP.maxWait ?? 8000);
    while (Date.now() < deadline) {
      try {
        const name = await fetchName(platform, id, deadline - Date.now());
        if (name) return (nameCache[key] = name);
      } catch (e) {
        console.error(`[alerts] name lookup failed (${platform} ${id}): ${e.message}`);
      }
      await wait(1500);
    }
    return "";
  }

  async function enqueueNamed(a, d) {
    if (a.gifter) {
      await wait(GIFT_BOMB_WAIT);
      if (recentBomb(a.gifter)) return;
    }
    const platform = a.platform || "twitch";
    if (!a.user) {
      // console.error, because OBS only writes errors from browser sources into its log file
      console.error(`[alerts] ${a.kind} event without a name (id: ${a.userId || "none"}): ${JSON.stringify(d)}`);
      a.user = await lookupName(platform, a.userId);
      if (!a.user) console.error(`[alerts] name lookup gave up for ${platform} id ${a.userId || "none"}`);
      a.user = a.user || "Someone";
    }
    if (a.kind === "giftsub" && !a.recipient) {
      a.recipient = (await lookupName(platform, a.recipientId)) || "someone";
    }
    enqueue(a);
  }

  function enqueue(a) {
    const cfg = alertConfig(a);
    if (!cfg || !cfg.enabled) return;
    if (a.kind === "donation" && a.value < (DONATIONS.minAmount || 0)) return;
    if (a.kind === "raid" && Number(a.viewers) < (cfg.minViewers || 0)) return;
    if (a.kind === "cheer" && Number(a.amount) < (cfg.minBits || 0)) return;
    queue.push(a);
    next();
  }

  function next() {
    if (busy || !queue.length) return;
    busy = true;
    show(queue.shift()).then(() => {
      setTimeout(() => { busy = false; next(); }, CONFIG.defaults.gapBetweenAlerts);
    });
  }

  function isVideo(src) { return /\.(webm|mp4)$/i.test(src); }

  // ---------- media files ----------
  // "file" is a name without extension, e.g. "donations/fart". Whatever exists is used:
  // a video (plays with its own sound), otherwise a picture + a sound.
  const VIDEO_EXT = ["mp4", "webm"];
  const IMAGE_EXT = ["gif", "webp", "png", "jpg"];
  const SOUND_EXT = ["mp3", "wav", "ogg", "m4a"];

  function probe(src, kind) {
    return new Promise((resolve) => {
      const el = kind === "image" ? new Image() : document.createElement(kind);
      const done = (ok) => {
        clearTimeout(timer);
        el.onload = el.onloadedmetadata = el.onerror = null;
        el.removeAttribute("src");
        resolve(ok ? src : null);
      };
      const timer = setTimeout(() => done(false), 4000);
      if (kind === "image") el.onload = () => done(true);
      else { el.preload = "metadata"; el.onloadedmetadata = () => done(true); }
      el.onerror = () => done(false);
      el.src = src;
    });
  }

  async function findFile(base, exts, kind) {
    for (const ext of exts) {
      const found = await probe(`${base}.${ext}`, kind);
      if (found) return found;
    }
    return null;
  }

  // Black bars baked into a file (e.g. a 4:3 clip saved as 16:9) are zoomed away so the picture
  // fills the 16:9 frame. Measured on two frames so a dark scene isn't mistaken for bars.
  function zoomPastBlackBars(media, frame) {
    const samples = [];
    const measure = () => {
      const w = media.videoWidth || media.naturalWidth;
      const h = media.videoHeight || media.naturalHeight;
      if (!w || !h) return;
      const cw = 160, ch = Math.max(2, Math.round((160 * h) / w));
      const canvas = document.createElement("canvas");
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      let px;
      try {
        ctx.drawImage(media, 0, 0, cw, ch);
        px = ctx.getImageData(0, 0, cw, ch).data;
      } catch {
        return; // file:// preview can't read pixels; OBS "Local file" sources can
      }
      // A line counts as bar when nearly all of its pixels are near black (allows compression noise).
      const darkLine = (x0, y0, x1, y1) => {
        let bright = 0, total = 0;
        for (let y = y0; y < y1; y++) {
          for (let x = x0; x < x1; x++) {
            const i = (y * cw + x) * 4;
            total++;
            if (px[i] + px[i + 1] + px[i + 2] > 75) bright++;
          }
        }
        return bright <= total * 0.04;
      };
      let left = 0, right = 0, top = 0, bottom = 0;
      while (left < cw / 2 && darkLine(left, 0, left + 1, ch)) left++;
      while (right < cw / 2 && darkLine(cw - 1 - right, 0, cw - right, ch)) right++;
      while (top < ch / 2 && darkLine(0, top, cw, top + 1)) top++;
      while (bottom < ch / 2 && darkLine(0, ch - 1 - bottom, cw, ch - bottom)) bottom++;
      const x = Math.min(left, right) / cw;
      const y = Math.min(top, bottom) / ch;
      status(`Black bars: ${(x * 100).toFixed(1)}% sides, ${(y * 100).toFixed(1)}% top/bottom`);
      if (x < 0.3 && y < 0.3) samples.push({ x, y, w, h });
    };
    const apply = () => {
      if (!media.isConnected || samples.length < 2) return;
      const x = Math.min(...samples.map((s) => s.x));
      const y = Math.min(...samples.map((s) => s.y));
      if (x < 0.02 && y < 0.02) return;
      const { w, h } = samples[0];
      const fw = frame.clientWidth, fh = frame.clientHeight;
      const k = Math.max(fw / w, fh / h);
      const scale = Math.max(fw / (w * (1 - 2 * x) * k), fh / (h * (1 - 2 * y) * k), 1);
      if (scale > 1.01) media.style.transform = `scale(${scale.toFixed(3)})`;
    };
    setTimeout(measure, 300);
    setTimeout(() => { measure(); apply(); }, 900);
  }

  // GIFs set to play only once (or a few times) are restarted after each cycle,
  // so they keep moving until the alert leaves. Endlessly looping GIFs are left alone.
  async function keepGifLooping(img) {
    let info;
    try {
      info = gifInfo(await (await fetch(img.src)).arrayBuffer());
    } catch {
      return; // file:// pages can't read the file; OBS "Local file" sources can
    }
    if (!info || info.loops === 0 || info.frames < 2 || info.ms < 100) return;
    const base = img.src.split("?")[0];
    const timer = setInterval(() => {
      if (!img.isConnected) return clearInterval(timer);
      img.src = base + "?r=" + Date.now();
    }, info.ms);
  }

  // Reads frame count, one-cycle length (ms) and loop count (0 = forever, null = once) from GIF bytes.
  function gifInfo(buffer) {
    const b = new Uint8Array(buffer);
    if (b[0] !== 0x47 || b[1] !== 0x49 || b[2] !== 0x46) return null;
    const tableSize = (flags) => (flags & 0x80 ? 3 * (1 << ((flags & 7) + 1)) : 0);
    let p = 13 + tableSize(b[10]);
    let ms = 0, frames = 0, loops = null;
    const skipSubBlocks = () => { while (p < b.length && b[p] !== 0) p += b[p] + 1; p++; };
    while (p < b.length) {
      const type = b[p++];
      if (type === 0x21) {
        const label = b[p++];
        if (label === 0xF9) {
          const delay = b[p + 2] | (b[p + 3] << 8);
          ms += (delay < 2 ? 10 : delay) * 10;
        } else if (label === 0xFF && String.fromCharCode(...b.subarray(p + 1, p + 9)) === "NETSCAPE") {
          loops = b[p + 14] | (b[p + 15] << 8);
        }
        skipSubBlocks();
      } else if (type === 0x2C) {
        frames++;
        p += 9 + tableSize(b[p + 8]);
        p++;
        skipSubBlocks();
      } else {
        break;
      }
    }
    return { frames, ms, loops };
  }

  async function resolveMedia(cfg) {
    if (!cfg || !cfg.file) return cfg;
    const video = await findFile(cfg.file, VIDEO_EXT, "video");
    if (video) return { ...cfg, image: video, sound: null };
    const [image, sound] = await Promise.all([
      findFile(cfg.file, IMAGE_EXT, "image"),
      findFile(cfg.file, SOUND_EXT, "audio"),
    ]);
    if (!image && !sound) status("No files found for: " + cfg.file);
    return { ...cfg, image, sound: sound || cfg.fallbackSound || null };
  }

  // Each theme bundles an entrance animation, a particle effect and a name style.
  // Any of them can be overridden per alert in config.js.
  const THEMES = {
    cartoon: { entrance: "jelly", effect: "hearts", nameStyle: "wave" },
    magic: { entrance: "magic", effect: "stars", nameStyle: "shimmer" },
    party: { entrance: "giftpop", effect: "confetti", nameStyle: "wave rainbow" },
    arcade: { entrance: "slam", effect: "pixels", nameStyle: "pixel" },
  };

  function nameHtml(text, nameStyle) {
    if (!/wave|rainbow/.test(nameStyle)) return escapeHtml(text);
    return [...text].map((ch, i) => `<span class="ch" style="--i:${i}">${escapeHtml(ch)}</span>`).join("");
  }

  async function show(a) {
    const cfg = await resolveMedia(alertConfig(a));
    const duration = cfg.duration || CONFIG.defaults.duration;
    const theme = THEMES[cfg.theme] ? cfg.theme : "cartoon";
    const look = { ...THEMES[theme], ...pickDefined(cfg, ["entrance", "effect", "nameStyle"]) };
    const accent = cfg.accent || "#9146FF";
    const nameClasses = (look.nameStyle || "").split(/\s+/).filter(Boolean).map((s) => "name-" + s).join(" ");

    const subtext = Number(a.amount) === 1 && cfg.subtextOne ? cfg.subtextOne : cfg.subtext;

    const el = document.createElement("div");
    el.className = `alert theme-${theme} in-${look.entrance} kind-${a.kind}` + (cfg.style ? ` style-${cfg.style}` : "");
    el.style.setProperty("--accent", accent);

    // A video without a separate sound file plays with its own audio (once, not looped).
    const videoWithSound = cfg.image && isVideo(cfg.image) && !cfg.sound;
    let media = "";
    if (cfg.image) {
      media = `<div class="alert-media">` + (isVideo(cfg.image)
        ? `<video src="${escapeHtml(cfg.image)}" autoplay playsinline ${videoWithSound ? "" : "muted loop"}></video>`
        : `<img src="${escapeHtml(cfg.image)}">`) + `</div>`;
    } else if (cfg.icon) {
      media = `<div class="alert-icon">${escapeHtml(cfg.icon)}</div>`;
    }

    const messageLine = cfg.message && a.message ? fill(cfg.message, a) : "";

    el.innerHTML = `
      ${media}
      <div class="alert-card">
        ${a.platform === "youtube" ? `<div class="pf-badge">${YT_ICON}</div>` : ""}
        <div class="alert-title">${fill(cfg.title, a)}</div>
        <div class="alert-text ${nameClasses}">${nameHtml(fillRaw(cfg.text, a), look.nameStyle || "")}</div>
        <div class="alert-subtext">${fill(subtext, a)}</div>
        ${messageLine ? `<div class="alert-message">${messageLine}</div>` : ""}
        <div class="alert-bar" style="animation-duration:${duration}ms, 0.6s"></div>
      </div>`;

    // Missing image/video file: show the icon instead (or nothing).
    const frame = el.querySelector(".alert-media");
    const mediaEl = frame && frame.firstElementChild;
    if (mediaEl) {
      mediaEl.addEventListener("error", () => {
        status("Could not load: " + cfg.image);
        if (cfg.icon) frame.outerHTML = `<div class="alert-icon">${escapeHtml(cfg.icon)}</div>`;
        else frame.remove();
      });
    }

    stage.classList.toggle("jumpscare", cfg.style === "jumpscare");
    stage.appendChild(el);
    if (mediaEl && mediaEl.tagName === "IMG" && /\.gif$/i.test(cfg.image)) keepGifLooping(mediaEl);
    if (mediaEl && cfg.autoCrop !== false) zoomPastBlackBars(mediaEl, frame);
    if (look.effect) {
      AlertEffects.run(look.effect, el.querySelector(".alert-card"), { accent, duration, flashColor: cfg.flashColor });
    }

    const minTime = wait(duration);
    const audioDone = (async () => {
      const volume = cfg.volume ?? CONFIG.defaults.volume;
      let played = true;
      if (videoWithSound) {
        const video = el.querySelector("video");
        played = await playVideo(video, volume);
        if (video && video.isConnected) {
          video.muted = true;
          video.loop = true;
          video.play().catch(() => {});
        }
      } else if (cfg.sound) played = await playAudio(cfg.sound, volume);
      if (!played && cfg.fallbackSound) await playAudio(cfg.fallbackSound, volume);
      const text = ttsText(a, cfg);
      if (text) {
        await wait(TTS.delayAfterSound ?? 300);
        await speak(text);
        await wait(600);
      }
    })();

    return Promise.all([minTime, audioDone]).then(() => {
      el.classList.add("leaving");
      return wait(500).then(() => el.remove());
    });
  }

  // ---------- audio & text-to-speech ----------

  const TTS = CONFIG.tts || {};
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  function playAudio(src, volume) {
    if (src.startsWith("builtin:")) {
      const playing = AlertSounds.play(src.slice(8), volume);
      if (!playing) status("Unknown built-in sound: " + src);
      return playing || Promise.resolve(false);
    }
    return playMedia(new Audio(src), volume, "audio");
  }

  function playVideo(video, volume) {
    return video ? playMedia(video, volume, "video") : Promise.resolve(false);
  }

  // Resolves true when the media played to the end, false if it failed.
  function playMedia(media, volume, label) {
    return new Promise((resolve) => {
      const done = (ok) => { clearTimeout(guard); resolve(ok); };
      const guard = setTimeout(() => done(true), 120000);
      media.volume = volume;
      media.onended = () => done(true);
      media.onerror = () => { status(`Could not play ${label}: ` + String(media.src).slice(0, 80)); done(false); };
      media.play().catch((e) => { status(`${label} blocked: ` + e.message); done(false); });
    });
  }

  function ttsText(a, cfg) {
    if (!TTS.enabled || !cfg.tts) return "";
    let msg = String(a.message || "");
    if (a.kind === "cheer") {
      if (Number(a.amount) < (TTS.minBits || 0)) return "";
      msg = msg.replace(/(^|\s)[a-z]+\d+(?=\s|$)/gi, " ");
    }
    msg = msg.replace(/https?:\/\/\S+/gi, "").replace(/\s+/g, " ").trim();
    if (!msg) return "";
    const lower = msg.toLowerCase();
    if ((TTS.blockedWords || []).some((w) => w && lower.includes(w.toLowerCase()))) return "";
    msg = msg.slice(0, TTS.maxLength || 250);
    return (TTS.intro || "").replace(/\{user\}/g, a.user || "") + msg;
  }

  // Google's TTS endpoint only accepts ~200 characters per request.
  function chunks(text, max = 190) {
    const out = [];
    let cur = "";
    for (const word of text.split(" ")) {
      if ((cur + " " + word).trim().length > max) {
        if (cur) out.push(cur);
        cur = word.slice(0, max);
      } else {
        cur = (cur + " " + word).trim();
      }
    }
    if (cur) out.push(cur);
    return out;
  }

  async function speak(text) {
    status("TTS: " + text);
    const edge = TTS.edge || {};
    if (edge.enabled) {
      const url = (edge.url || "http://127.0.0.1:5005/tts")
        + "?voice=" + encodeURIComponent(edge.voice || "el-GR-NestorasNeural")
        + "&rate=" + encodeURIComponent(edge.rate || "+0%")
        + "&pitch=" + encodeURIComponent(edge.pitch || "+0Hz")
        + "&text=" + encodeURIComponent(text);
      if (await playAudio(url, TTS.volume ?? 1)) return;
      status("Edge TTS helper not reachable - using Google TTS");
    }
    for (const part of chunks(text)) {
      const url = "https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob"
        + "&tl=" + encodeURIComponent(TTS.language || "el")
        + "&q=" + encodeURIComponent(part);
      await playAudio(url, TTS.volume ?? 1);
    }
  }

  // ---------- Twitch Hype Train ----------
  // progress = points collected towards the next level, goal = points that level needs.

  const HYPE = CONFIG.hypeTrain || {};
  const HYPE_KEY = "sb-hype-train";
  const hypeEl = document.getElementById("hype");
  let hype = null;
  let hypeHideTimer;

  if (hypeEl) {
    hypeEl.style.setProperty("--accent", HYPE.accent || "#FF6A00");
    hypeEl.style.setProperty("--width", (HYPE.width || 760) + "px");
    hypeEl.style.setProperty("--bottom", (HYPE.bottom ?? 40) + "px");
    hypeEl.querySelector(".hype-title").textContent = HYPE.title || "HYPE TRAIN";
  }

  const contributorName = (c) => pickText(c?.user_name, c?.userName, c?.displayName, c?.user?.name, c?.user_login, c?.user?.login) || "";

  function hypeInfo(d) {
    const tops = pick(d.top_contributions, d.topContributions, d.top_contributors, d.topContributors) || [];
    const top = [...tops].sort((a, b) => Number(b.total || 0) - Number(a.total || 0))[0];
    return {
      level: Math.max(1, Number(pick(d.level, d.currentLevel, 1)) || 1),
      progress: Number(pick(d.progress, d.levelProgress, 0)) || 0,
      goal: Number(pick(d.goal, d.levelGoal, 0)) || 0,
      expiresAt: Date.parse(pick(d.expires_at, d.expiresAt, "")) || null,
      top: contributorName(top),
    };
  }

  function saveHype() {
    try {
      if (hype) localStorage.setItem(HYPE_KEY, JSON.stringify(hype));
      else localStorage.removeItem(HYPE_KEY);
    } catch {}
  }

  function renderHype(levelUp = false) {
    if (!hypeEl || HYPE.bar === false || !hype) return;
    const pct = hype.ended ? 100 : hype.goal > 0 ? Math.min(100, Math.round((hype.progress / hype.goal) * 100)) : 0;
    hypeEl.querySelector(".hype-level b").textContent = hype.level;
    hypeEl.querySelector(".hype-fill").style.width = pct + "%";
    hypeEl.querySelector(".hype-pct").textContent = hype.ended ? "✔" : pct + "%";
    hypeEl.classList.toggle("ended", !!hype.ended);
    hypeEl.classList.add("active");
    if (levelUp) {
      hypeEl.classList.remove("levelup");
      void hypeEl.offsetWidth;
      hypeEl.classList.add("levelup");
    }
    renderHypeTimer();
  }

  function renderHypeTimer() {
    if (!hypeEl || !hype) return;
    const left = hype.expiresAt && !hype.ended ? Math.max(0, Math.round((hype.expiresAt - Date.now()) / 1000)) : null;
    hypeEl.querySelector(".hype-timer").textContent =
      left === null ? "" : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  }

  function hideHype() {
    hype = null;
    saveHype();
    if (hypeEl) hypeEl.classList.remove("active", "levelup", "ended");
  }

  // The countdown ticks every second; a train whose time ran out long ago (missed "end") is hidden.
  setInterval(() => {
    if (!hype || hype.ended) return;
    renderHypeTimer();
    if (hype.expiresAt && Date.now() > hype.expiresAt + 30000) hideHype();
  }, 1000);

  function onHypeTrain(type, d) {
    const info = hypeInfo(d);
    clearTimeout(hypeHideTimer);
    if (type === "HypeTrainEnd") {
      hype = { ...(hype || {}), ...info, ended: true };
      saveHype();
      renderHype();
      hypeHideTimer = setTimeout(hideHype, (HYPE.endHold ?? 6) * 1000);
      enqueue({ kind: "hypeend", level: info.level, top: info.top, message: info.top });
      return;
    }
    const before = hype && !hype.ended ? hype.level : 0;
    hype = { ...info, ended: false };
    saveHype();
    renderHype(type === "HypeTrainLevelUp");
    if (type === "HypeTrainStart") enqueue({ kind: "hypestart", level: info.level });
    else if (type === "HypeTrainLevelUp" && info.level > before && info.level >= (HYPE.levelUpAlertFrom ?? 2)) {
      enqueue({ kind: "hypelevel", level: info.level });
    }
  }

  // A refresh of the source during a train brings the bar back.
  try {
    const saved = JSON.parse(localStorage.getItem(HYPE_KEY));
    if (saved && !saved.ended && saved.expiresAt > Date.now()) { hype = saved; renderHype(); }
    else localStorage.removeItem(HYPE_KEY);
  } catch {}

  // Test run: start, progress, two level ups, end (about 30 seconds).
  function hypeDemo() {
    const expires = () => new Date(Date.now() + 5 * 60000).toISOString();
    const tops = [{ user_name: "BigSpender", total: 1500 }, { user_name: "CheerBoss", total: 900 }];
    const steps = [
      [0, "HypeTrainStart", { level: 1, progress: 300, goal: 1600 }],
      [5000, "HypeTrainUpdate", { level: 1, progress: 900, goal: 1600 }],
      [9000, "HypeTrainLevelUp", { level: 2, progress: 200, goal: 1800 }],
      [16000, "HypeTrainUpdate", { level: 2, progress: 1300, goal: 1800 }],
      [20000, "HypeTrainLevelUp", { level: 3, progress: 500, goal: 2100 }],
      [28000, "HypeTrainEnd", { level: 3 }],
    ];
    steps.forEach(([at, type, d]) => setTimeout(() => onHypeTrain(type, { ...d, expires_at: expires(), top_contributions: tops }), at));
  }

  // ---------- Streamer.bot WebSocket ----------

  async function sha256b64(text) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return btoa(String.fromCharCode(...new Uint8Array(buf)));
  }

  const TWITCH_EVENTS = [
    "Follow", "Sub", "ReSub", "GiftSub", "GiftBomb", "Raid", "Cheer", "ChatMessage", "RewardRedemption",
    "HypeTrainStart", "HypeTrainUpdate", "HypeTrainLevelUp", "HypeTrainEnd",
  ];
  const YOUTUBE_EVENTS = ["NewSponsor", "MemberMileStone", "MembershipGift", "SuperChat", "SuperSticker", "NewSubscriber", "Message"];
  let socket;
  let retryDelay = 1000;

  function subscribe() {
    socket.send(JSON.stringify({
      request: "Subscribe",
      id: "alerts-subscribe",
      events: { Twitch: TWITCH_EVENTS, General: ["Custom"] },
    }));
    // Separate request, so a missing integration can't block the Twitch events.
    socket.send(JSON.stringify({
      request: "Subscribe",
      id: "alerts-subscribe-tipeee",
      events: { TipeeeStream: ["Donation"] },
    }));
    socket.send(JSON.stringify({
      request: "Subscribe",
      id: "alerts-subscribe-youtube",
      events: { YouTube: YOUTUBE_EVENTS },
    }));
  }

  function connect() {
    const url = `ws://${ws_cfg.host}:${ws_cfg.port}${ws_cfg.endpoint || "/"}`;
    status("Connecting to Streamer.bot at " + url + " ...");
    socket = new WebSocket(url);

    socket.onopen = () => { retryDelay = 1000; };

    socket.onmessage = async (msg) => {
      let payload;
      try { payload = JSON.parse(msg.data); } catch { return; }
      if (DEBUG) console.log("[alerts] <-", payload);

      if (payload.request === "Hello") {
        const auth = payload.authentication;
        if (auth) {
          if (!ws_cfg.password) {
            status("Streamer.bot requires a WebSocket password. Set it in config.js.", true);
            return;
          }
          const secret = await sha256b64(ws_cfg.password + auth.salt);
          const authentication = await sha256b64(secret + auth.challenge);
          socket.send(JSON.stringify({ request: "Authenticate", id: "alerts-auth", authentication }));
        } else {
          subscribe();
        }
        return;
      }

      if (payload.id === "alerts-auth") {
        if (payload.status === "ok") subscribe();
        else status("WebSocket authentication failed: " + (payload.error || "wrong password"), true);
        return;
      }

      if (payload.id === "alerts-subscribe") {
        if (payload.status === "ok") {
          status("Connected to Streamer.bot - listening for Twitch events");
          if (!DEBUG) clearStatus();
        } else {
          status("Subscribe failed: " + (payload.error || JSON.stringify(payload)), true);
        }
        return;
      }

      if (payload.id === "alerts-subscribe-tipeee") {
        status(payload.status === "ok" ? "TipeeeStream donations connected" : "TipeeeStream events unavailable: " + (payload.error || ""));
        return;
      }

      if (payload.id === "alerts-subscribe-youtube") {
        status(payload.status === "ok" ? "YouTube events connected" : "YouTube events unavailable: " + (payload.error || ""));
        return;
      }

      const ev = payload.event;
      if (!ev) return;
      const data = payload.data || {};

      if (ev.source === "TipeeeStream" && ev.type === "Donation") {
        enqueue(tipeeeDonation(data));
      } else if ((ev.source === "Twitch" && ev.type === "ChatMessage") || (ev.source === "YouTube" && ev.type === "Message")) {
        onChatTest(data);
      } else if (ev.source === "YouTube") {
        const a = toYouTubeAlert(ev.type, data);
        if (a) enqueueNamed(a, data);
      } else if (ev.source === "Twitch" && ev.type.startsWith("HypeTrain")) {
        onHypeTrain(ev.type, data);
      } else if (ev.source === "Twitch") {
        const a = toAlert(ev.type, data);
        if (a) enqueueNamed(a, data);
      } else if (ev.source === "General" && ev.type === "Custom") {
        // Custom alerts from any Streamer.bot action via CPH.WebsocketBroadcastJson(...)
        // e.g. {"alert":"follow","user":"Bob"}
        const custom = data.data && typeof data.data === "object" ? data.data : data;
        if (custom.alert && CONFIG.alerts[custom.alert]) enqueueNamed({ ...custom, kind: custom.alert }, custom);
        else if (custom.reward) { const a = rewardAlert(custom.reward, custom.user); if (a) enqueueNamed({ ...a, userId: custom.userId }, custom); }
      }
    };

    socket.onclose = () => {
      status(`Streamer.bot not reachable, retrying in ${retryDelay / 1000}s ... (is the WebSocket Server started?)`, true);
      setTimeout(connect, retryDelay);
      retryDelay = Math.min(retryDelay * 2, 15000);
    };
  }

  // ---------- demo / test mode ----------

  const DEMO = [
    { kind: "follow", user: "CoolViewer42" },
    { kind: "sub", user: "LoyalFan", tier: "Tier 1", message: "Γεια σου! Πρώτο μου sub, τα λέμε στο stream!" },
    { kind: "resub", user: "OldTimer", months: 12, tier: "Tier 1", message: "Ένας χρόνος ήδη! Τέλειο stream, συνέχισε έτσι!" },
    { kind: "giftsub", user: "GenerousGuy", recipient: "LuckyLurker", tier: "Tier 1" },
    { kind: "giftbomb", user: "BigSpender", amount: 10, tier: "Tier 1" },
    { kind: "raid", user: "FriendlyStreamer", viewers: 87 },
    { kind: "cheer", user: "BitsBoss", amount: 500, message: "Cheer500 Πάρε τα bits μου και κέρνα έναν καφέ!" },
  ];

  const YT_DEMO = [
    { kind: "ytmember", platform: "youtube", user: "TubeFan", tier: "Member" },
    { kind: "ytmilestone", platform: "youtube", user: "LongTimeMember", tier: "Member", months: 6, message: "Μισός χρόνος member, συνέχισε έτσι!" },
    { kind: "ytgift", platform: "youtube", user: "GiftingTuber", amount: 5, tier: "Member" },
    { kind: "superchat", platform: "youtube", user: "SuperFan", amount: "€5,00", message: "Ένα Super Chat για καφεδάκι!" },
    { kind: "supersticker", platform: "youtube", user: "StickerKing", amount: "€2,00" },
    { kind: "ytsubscriber", platform: "youtube", user: "NewTuber" },
  ];
  const ALL_DEMOS = [...DEMO, ...YT_DEMO];

  window.testAlert = (kind = "follow", extra = {}) =>
    enqueue({ ...(ALL_DEMOS.find((d) => d.kind === kind) || DEMO[0]), ...extra });

  // Keys 1-7 fire test alerts (use OBS: right-click source > Interact).
  // The goals overlay in the same OBS picks them up through shared local storage.
  // Key 8 cycles through the channel point rewards, key 9 through the donation tiers, key 0 through the YouTube alerts.
  let rewardIndex = 0;
  let tierIndex = 0;
  let ytIndex = 0;
  document.addEventListener("keydown", (e) => {
    if (e.key.toLowerCase() === "h") return hypeDemo();
    if (e.key === "0") {
      const d = YT_DEMO[ytIndex++ % YT_DEMO.length];
      enqueue({ ...d });
      try {
        localStorage.setItem("sb-test-event", JSON.stringify({ kind: d.kind, amount: d.amount, t: Date.now() }));
      } catch {}
      return;
    }
    if (e.key === "8") {
      const names = Object.keys(REWARDS.list || {});
      if (names.length) enqueue(rewardAlert(names[rewardIndex++ % names.length], "TestUser"));
      return;
    }
    if (e.key === "9") {
      const tiers = DONATIONS.tiers || [];
      if (!tiers.length) return;
      const t = tiers[tierIndex++ % tiers.length];
      enqueue(donationAlert(t.amount, "TestUser", "Αυτό είναι ένα δοκιμαστικό donate μήνυμα!"));
      try {
        localStorage.setItem("sb-test-event", JSON.stringify({ kind: "donate", amount: t.amount, t: Date.now() }));
      } catch {}
      return;
    }
    const d = DEMO[Number(e.key) - 1];
    if (!d) return;
    enqueue({ ...d });
    try {
      localStorage.setItem("sb-test-event", JSON.stringify({ kind: d.kind, amount: d.amount, t: Date.now() }));
    } catch {}
  });

  // "!test <alert> [amount]" in chat, from mods or the broadcaster, e.g. "!test giftbomb 5"
  function canControl(d) {
    const role = Number(pick(d.user?.role, d.message?.role, d.role, 0));
    if (role >= 3) return true;
    const badges = [...(d.message?.badges || []), ...(d.user?.badges || []), ...(d.badges || [])];
    if (badges.some((b) => /broadcaster|moderator/i.test(b?.name || b?.setId || b?.set_id || String(b)))) return true;
    return !!pick(d.isBroadcaster, d.isModerator, d.user?.isBroadcaster, d.user?.isModerator, d.user?.isOwner, d.message?.isBroadcaster, d.message?.isModerator);
  }

  function onChatTest(d) {
    const m = pick(d.message?.message, d.message?.text, d.text, d.messageText, d.message);
    const text = typeof m === "string" ? m.trim() : "";
    if (!text.startsWith("!test")) return;
    if (!canControl(d)) return status("Ignored !test from non-mod");
    const [, kind, amount] = text.split(/\s+/);
    const tester = userName(d) || "Someone";
    if (/^donat(e|ion)$/i.test(kind || "")) {
      // "!test donate 6.66"
      return enqueue(donationAlert(amount ?? 5, tester, "Αυτό είναι ένα δοκιμαστικό donate μήνυμα!"));
    }
    if ((kind || "").toLowerCase() === "reward") {
      // "!test reward BONK!" (reward name as in config.js; without a name: the first reward)
      const name = text.split(/\s+/).slice(2).join(" ") || Object.keys(REWARDS.list || {})[0];
      const a = rewardAlert(name, tester);
      return a ? enqueue(a) : status("No reward named: " + name);
    }
    if (/^hype(train)?$/i.test(kind || "")) return hypeDemo(); // "!test hypetrain"
    const demo = ALL_DEMOS.find((x) => x.kind === (kind || "").toLowerCase());
    if (!demo) return;
    const extra = { user: tester };
    if (amount !== undefined) Object.assign(extra, { amount, viewers: amount, months: amount });
    enqueue({ ...demo, ...extra });
  }

  if (params.has("demo")) {
    const only = params.get("demo");
    // "?demo=donate:6.66" plays one donation tier
    if (/^hype(train)?$/.test(only)) hypeDemo();
    else if (only.startsWith("donate")) enqueue(donationAlert(only.split(":")[1] ?? 5, "TestUser", "Αυτό είναι ένα δοκιμαστικό donate μήνυμα!"));
    else if (only === "youtube") YT_DEMO.forEach(enqueue);
    else ALL_DEMOS.filter((d) => !only || only === "1" || d.kind === only).forEach(enqueue);
  }

  connect();
})();
