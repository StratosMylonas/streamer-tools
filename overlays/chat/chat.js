(() => {
  // A page can change some settings for itself only (e.g. me.html: dark background, no fading).
  const C = { ...window.CHAT_CONFIG, ...(window.CHAT_OVERRIDES || {}) };
  const params = new URLSearchParams(location.search);
  const DEBUG = params.has("debug");
  const ws_cfg = {
    ...C.websocket,
    host: params.get("host") || C.websocket.host,
    port: params.get("port") || C.websocket.port,
    password: params.get("password") || C.websocket.password,
  };

  const chat = document.getElementById("chat");
  const statusEl = document.getElementById("status");
  chat.style.setProperty("--size", C.fontSize + "px");
  chat.style.setProperty("--weight", C.fontWeight);
  chat.style.setProperty("--text", C.textColor);
  chat.style.setProperty("--gap", C.lineSpacing + "px");

  // "bottom": newest at the bottom, pushing older messages up. "top": newest at the top, pushing older down.
  const DIRECTION = params.get("direction") || window.CHAT_DIRECTION || C.direction || "bottom";
  const NEWEST_ON_TOP = DIRECTION === "top";
  chat.classList.add(NEWEST_ON_TOP ? "dir-top" : "dir-bottom");

  // For watching in a normal browser: "?bg=1" dark background (or "?bg=0e0e10" any hex color), "?fade=0" keep messages.
  const FADE_AFTER = params.has("fade") ? Number(params.get("fade")) || 0 : C.fadeAfter;
  if (params.has("bg") || C.background) {
    const bg = params.has("bg") ? params.get("bg") : C.background;
    const color = !bg || bg === "1" ? "#18181b" : /^[0-9a-f]{3,8}$/i.test(bg) ? "#" + bg : bg;
    document.documentElement.style.background = color;
    document.body.style.background = color;
  }

  function status(msg, sticky = false) {
    console.log("[chat]", msg);
    if (!DEBUG && !sticky) return;
    statusEl.textContent = msg;
    statusEl.classList.add("visible");
  }

  const pick = (...vals) => vals.find((v) => v !== undefined && v !== null && v !== "");
  const escapeHtml = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- name colors ----------

  const DEFAULT_COLORS = ["#FF0000", "#0000FF", "#008000", "#B22222", "#FF7F50", "#9ACD32", "#FF4500", "#2E8B57",
    "#DAA520", "#D2691E", "#5F9EA0", "#1E90FF", "#FF69B4", "#8A2BE2", "#00FF7F"];

  function defaultColor(name) {
    let h = 0;
    for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return DEFAULT_COLORS[h % DEFAULT_COLORS.length];
  }

  function readable(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
    if (!m || !C.brightenDarkNames) return hex;
    const n = parseInt(m[1], 16);
    let [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    if (lum >= 0.35) return hex;
    const mix = lum < 0.15 ? 0.5 : 0.35;
    [r, g, b] = [r, g, b].map((v) => Math.round(v + (255 - v) * mix));
    return `rgb(${r},${g},${b})`;
  }

  // ---------- message parsing (supports both Streamer.bot payload styles) ----------

  function parse(d, platform = "twitch") {
    const m = typeof d.message === "object" && d.message ? d.message : {};
    const u = d.user || {};
    const text = pick(m.message, d.text, typeof d.message === "string" ? d.message : undefined) ?? "";
    const login = String(pick(u.login, m.username, d.userName, u.name, "")).toLowerCase();
    const name = pick(u.name, m.displayName, d.displayName, login, "unknown");
    return {
      id: pick(m.msgId, d.messageId, d.msgId, m.id, d.id, d.eventId),
      platform,
      userId: pick(u.id, m.userId, d.userId),
      login,
      name,
      color: readable(pick(u.color, m.color, d.color) || defaultColor(login || name)),
      badges: pick(u.badges, m.badges, d.badges) || [],
      text: String(text),
      parts: Array.isArray(d.parts) ? d.parts : null,
      emotes: pick(m.emotes, d.emotes) || [],
      isAction: !!pick(m.isMe, d.isMe, d.isAction, d.message_type === "action" || undefined),
    };
  }

  // YouTube emote links ask for 24x24 pictures (blurry at chat size); the same link serves any size.
  const sharpUrl = (url) => String(url).replace(/=w\d+-h\d+(?=-|$)/, "=w96-h96").replace(/=s\d+(?=-|$)/, "=s96");

  function emoteImg(url, name) {
    return `<img class="emote" src="${escapeHtml(sharpUrl(url))}" alt="${escapeHtml(name)}">`;
  }

  const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  function renderText(msg) {
    if (msg.parts) {
      return msg.parts.map((p) => {
        const url = pick(p.imageUrl, p.emote?.imageUrl, p.cheermote?.imageUrl);
        if ((p.type === "emote" || p.type === "cheermote") && url) return emoteImg(url, p.text);
        if (p.type === "mention") return `<span class="mention">${escapeHtml(p.text)}</span>`;
        return escapeHtml(p.text);
      }).join("");
    }
    // Replace emote names (Twitch, BTTV, 7TV, YouTube... whatever Streamer.bot provides).
    // YouTube ":name:" emotes are often typed back-to-back or stuck to text, so they match anywhere;
    // word emotes like "Kappa" only match as a whole word.
    const byName = new Map(msg.emotes.filter((e) => e && e.name && e.imageUrl).map((e) => [e.name, e.imageUrl]));
    const names = [...byName.keys()].sort((a, b) => b.length - a.length);
    const pattern = names.length
      ? new RegExp(names.map((n) => (/^:.+:$/.test(n) ? escapeRegex(n) : `(?<!\\S)${escapeRegex(n)}(?!\\S)`)).join("|"), "g")
      : null;
    const textHtml = (s) => s.split(/(\s+)/).map((word) =>
      /^@\w+/.test(word) ? `<span class="mention">${escapeHtml(word)}</span>` : escapeHtml(word)).join("");
    if (!pattern) return textHtml(msg.text);
    let html = "";
    let last = 0;
    for (const m of msg.text.matchAll(pattern)) {
      html += textHtml(msg.text.slice(last, m.index)) + emoteImg(byName.get(m[0]), m[0]);
      last = m.index + m[0].length;
    }
    return html + textHtml(msg.text.slice(last));
  }

  const PLATFORM_ICONS = {
    twitch: `<svg viewBox="0 0 24 24"><path d="M6.86 1.71h13.71v9.43l-3.43 3.43h-3.43l-3 3v-3H6.86z" fill="#fff"/><path d="M11.57 4.71h1.72v5.15h-1.72zm4.72 0H18v5.15h-1.71zM6 0 1.71 4.29v15.42h5.15V24l4.28-4.29h3.43L22.29 12V0zm14.57 11.14-3.43 3.43h-3.43l-3 3v-3H6.86V1.71h13.71z" fill="#9146FF"/></svg>`,
    youtube: `<svg viewBox="0 0 24 24"><rect x="1" y="4.5" width="22" height="15" rx="4.5" fill="#FF0033"/><path d="M9.8 8.6v6.8l5.9-3.4z" fill="#fff"/></svg>`,
  };

  function renderPlatform(platform) {
    if (C.showPlatformIcon === false || !PLATFORM_ICONS[platform]) return "";
    return `<span class="platform">${PLATFORM_ICONS[platform]}</span>`;
  }

  // YouTube has no badge images, so owner / moderator / member get small text badges.
  function youtubeBadges(u) {
    if (!C.showBadges) return "";
    const list = [];
    if (u.isOwner) list.push(["owner", "🎥"]);
    if (u.isModerator) list.push(["mod", "🔧"]);
    if (u.isSponsor) list.push(["member", "★"]);
    return list.map(([cls, icon]) => `<span class="yt-badge ${cls}">${icon}</span>`).join("");
  }

  function renderBadges(badges) {
    if (!C.showBadges) return "";
    return badges
      .map((b) => pick(b.imageUrl, b.image_url, b.url))
      .filter(Boolean)
      .map((url) => `<img class="badge" src="${escapeHtml(url)}">`)
      .join("");
  }

  // ---------- adding / removing messages ----------

  function add(msg) {
    if (C.hideCommands && msg.text.trim().startsWith("!")) return;
    if ((C.hideUsers || []).includes(msg.login)) return;

    const text = msg.isAction ? msg.text.replace(/^\u0001ACTION\s?|\u0001$/g, "") : msg.text;
    msg.text = text;

    const el = document.createElement("div");
    el.className = "msg" + (msg.isAction ? " action" : "") + " pf-" + msg.platform;
    if (msg.id) el.dataset.id = msg.id;
    el.dataset.user = msg.login;
    if (msg.userId) el.dataset.uid = msg.userId;
    el.style.setProperty("--name-color", msg.color);
    el.innerHTML =
      renderPlatform(msg.platform) +
      (msg.ytUser ? youtubeBadges(msg.ytUser) : renderBadges(msg.badges)) +
      `<span class="name" style="color:${escapeHtml(msg.color)}">${escapeHtml(msg.name)}</span>` +
      (msg.isAction ? " " : `<span class="colon">:</span>`) +
      `<span class="text">${renderText(msg)}</span>`;
    if (NEWEST_ON_TOP) chat.prepend(el);
    else chat.appendChild(el);

    while (chat.children.length > (C.maxMessages || 50)) {
      (NEWEST_ON_TOP ? chat.lastElementChild : chat.firstElementChild).remove();
    }

    if (FADE_AFTER > 0) {
      setTimeout(() => {
        el.classList.add("fade");
        setTimeout(() => el.remove(), 700);
      }, FADE_AFTER * 1000);
    }
  }

  function removeWhere(selector) {
    chat.querySelectorAll(selector).forEach((el) => el.remove());
  }

  function onModeration(type, d) {
    if (!C.removeDeleted) return;
    if (type === "ChatCleared") return removeWhere(".msg");
    if (type === "ChatMessageDeleted") {
      const id = pick(d.targetMessageId, d.messageId, d.message_id, d.msgId, d.id);
      if (id) removeWhere(`.msg[data-id="${CSS.escape(String(id))}"]`);
      return;
    }
    if (type === "UserBanned" || type === "UserTimedOut") {
      const login = String(pick(d.user_login, d.userLogin, d.user?.login, d.userName, d.user_name, d.user?.name, "")).toLowerCase();
      if (login) removeWhere(`.msg[data-user="${CSS.escape(login)}"]`);
    }
  }

  function onYouTubeModeration(type, d) {
    if (!C.removeDeleted) return;
    if (type === "MessageDeleted") {
      const id = pick(d.targetMessageId, d.messageId, d.deletedMessageId, d.message?.eventId, d.eventId);
      if (id) removeWhere(`.msg.pf-youtube[data-id="${CSS.escape(String(id))}"]`);
      return;
    }
    if (type === "UserBanned" || type === "UserTimedout") {
      const uid = pick(d.targetUser?.id, d.user?.id);
      if (uid) removeWhere(`.msg.pf-youtube[data-uid="${CSS.escape(String(uid))}"]`);
    }
  }

  function parseYouTube(d) {
    const msg = parse(d, "youtube");
    msg.ytUser = d.user || {};
    return msg;
  }

  // ---------- Streamer.bot WebSocket ----------

  async function sha256b64(text) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return btoa(String.fromCharCode(...new Uint8Array(buf)));
  }

  let socket;
  let retryDelay = 1000;

  function subscribe() {
    socket.send(JSON.stringify({ request: "Subscribe", id: "chat-sub", events: { Twitch: ["ChatMessage"] } }));
    // Separate request, so the chat still works if any of these isn't available.
    socket.send(JSON.stringify({
      request: "Subscribe", id: "chat-sub-mod",
      events: { Twitch: ["ChatMessageDeleted", "UserBanned", "UserTimedOut", "ChatCleared"] },
    }));
    if (C.youtube === false) return;
    socket.send(JSON.stringify({ request: "Subscribe", id: "chat-sub-youtube", events: { YouTube: ["Message"] } }));
    socket.send(JSON.stringify({
      request: "Subscribe", id: "chat-sub-youtube-mod",
      events: { YouTube: ["MessageDeleted", "UserBanned"] },
    }));
    // Not in every Streamer.bot version, so asked for separately.
    socket.send(JSON.stringify({ request: "Subscribe", id: "chat-sub-youtube-mod", events: { YouTube: ["UserTimedout"] } }));
  }

  function connect() {
    const url = `ws://${ws_cfg.host}:${ws_cfg.port}${ws_cfg.endpoint || "/"}`;
    status("Connecting to Streamer.bot at " + url + " ...");
    socket = new WebSocket(url);
    socket.onopen = () => { retryDelay = 1000; };

    socket.onmessage = async (raw) => {
      let p;
      try { p = JSON.parse(raw.data); } catch { return; }
      if (DEBUG) console.log("[chat] <-", p);

      if (p.request === "Hello") {
        if (p.authentication) {
          if (!ws_cfg.password) return status("Streamer.bot needs a WebSocket password (config.js)", true);
          const secret = await sha256b64(ws_cfg.password + p.authentication.salt);
          const authentication = await sha256b64(secret + p.authentication.challenge);
          socket.send(JSON.stringify({ request: "Authenticate", id: "chat-auth", authentication }));
        } else {
          subscribe();
        }
        return;
      }
      if (p.id === "chat-auth") {
        if (p.status === "ok") subscribe();
        else status("WebSocket authentication failed", true);
        return;
      }
      if (p.id === "chat-sub") {
        if (p.status === "ok") { status("Connected - waiting for chat"); if (!DEBUG) statusEl.classList.remove("visible"); }
        else status("Chat subscribe failed: " + (p.error || ""), true);
        return;
      }
      if (p.id === "chat-sub-youtube") {
        status(p.status === "ok" ? "YouTube chat connected" : "YouTube chat unavailable: " + (p.error || ""));
        return;
      }
      if (p.id === "chat-sub-mod" || p.id === "chat-sub-youtube-mod") return;

      const ev = p.event;
      if (!ev) return;
      const d = p.data || {};
      if (ev.source === "Twitch") {
        if (ev.type === "ChatMessage") add(parse(d));
        else onModeration(ev.type, d);
      } else if (ev.source === "YouTube") {
        if (ev.type === "Message") add(parseYouTube(d));
        else onYouTubeModeration(ev.type, d);
      }
    };

    socket.onclose = () => {
      status(`Streamer.bot not reachable, retrying in ${retryDelay / 1000}s ...`, true);
      setTimeout(connect, retryDelay);
      retryDelay = Math.min(retryDelay * 2, 15000);
    };
  }

  // ---------- demo ----------

  if (params.has("demo")) {
    const B = "https://static-cdn.jtvnw.net/badges/v1/";
    const badge = {
      broadcaster: { imageUrl: B + "5527c58c-fb7d-422d-b71b-f309dcb85cc1/2" },
      moderator: { imageUrl: B + "3267646d-33f0-4b17-b3df-f923a41db1d0/2" },
      subscriber: { imageUrl: B + "5d9f2208-5dd8-11e7-8513-2ff4adfae661/2" },
      vip: { imageUrl: B + "b817aba4-fad8-49e2-b88a-7cc744dfa6ec/2" },
    };
    const kappa = { name: "Kappa", imageUrl: "https://static-cdn.jtvnw.net/emoticons/v2/25/default/dark/2.0" };
    const samples = [
      { name: "StreamerName", color: "#9146FF", badges: [badge.broadcaster], text: "Καλώς ήρθατε όλοι στο stream!" },
      { name: "ModeratorMike", color: "#00C8AF", badges: [badge.moderator, badge.subscriber], text: "Remember to be nice in chat Kappa" },
      { name: "LoyalFan", color: "#FF69B4", badges: [badge.subscriber], text: "This is a much longer message to show how the text wraps onto the next line, starting right under the name instead of under the message, so it uses the space better." },
      { name: "VipViewer", color: "#DAA520", badges: [badge.vip], text: "Τι παίζουμε σήμερα; Kappa Kappa" },
      { name: "DarkBlueName", color: "#0000FF", badges: [], text: "My name color is dark blue, but it is brightened to stay readable" },
      { name: "NewViewer", color: "", badges: [], text: "first time here, hello! @StreamerName" },
      { name: "TubeWatcher", yt: { isSponsor: true }, text: "Γεια από το YouTube! 👋" },
      { name: "YouTubeMod", yt: { isModerator: true }, text: "Hello YouTube chat, be nice!" },
    ];
    let i = 0;
    setInterval(() => {
      const s = samples[i++ % samples.length];
      add({
        id: "demo-" + i, platform: s.yt ? "youtube" : "twitch", ytUser: s.yt || null,
        login: s.name.toLowerCase(), name: s.name,
        color: readable(s.color || defaultColor(s.name.toLowerCase())),
        badges: s.badges || [], text: s.text, parts: null, emotes: [kappa], isAction: false,
      });
    }, 1500);
  }

  connect();
})();
