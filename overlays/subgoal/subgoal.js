(() => {
  const C = window.SUBGOAL_CONFIG;
  const L = C.look || {};
  const params = new URLSearchParams(location.search);
  const DEBUG = params.has("debug");
  const ws_cfg = {
    ...C.websocket,
    host: params.get("host") || C.websocket.host,
    port: params.get("port") || C.websocket.port,
    password: params.get("password") || C.websocket.password,
  };
  const STORAGE_KEY = "sb-sub-goal";

  const statusEl = document.getElementById("status");
  function status(msg, sticky = false) {
    console.log("[subgoal]", msg);
    if (!DEBUG && !sticky) return;
    statusEl.textContent = msg;
    statusEl.classList.add("visible");
  }

  const pick = (...vals) => vals.find((v) => v !== undefined && v !== null && v !== "");
  const toNumber = (v) => {
    const n = parseFloat(String(v ?? "").replace(",", ".").replace(/[^\d.\-]/g, ""));
    return isFinite(n) ? n : 0;
  };

  // ---------- state (saved in OBS's browser storage, kept between streams) ----------

  function fresh() {
    return { subs: C.start, goal: C.goal, cfg: { start: C.start, goal: C.goal } };
  }

  function load() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch {}
    if (!s || !s.cfg) return fresh();
    // Values edited in config.js win over older ones
    if (s.cfg.start !== C.start) s.subs = C.start;
    if (s.cfg.goal !== C.goal) s.goal = C.goal;
    s.cfg = { start: C.start, goal: C.goal };
    return s;
  }

  let state = load();
  // ?preview=7 shows that number without saving anything (for checking the look)
  const preview = params.has("preview") || params.has("demo");
  if (params.has("preview")) state.subs = toNumber(params.get("preview"));
  const save = () => { if (preview) return; try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {} };
  save();

  // ---------- look ----------

  const root = document.getElementById("goal");
  const curEl = root.querySelector(".cur");
  const maxEl = root.querySelector(".max");
  const labelEl = root.querySelector(".label");
  labelEl.textContent = C.label || "Sub Goal";
  if (L.width) root.style.setProperty("--width", L.width + "px");

  if (L.boxOpacity !== undefined) root.style.setProperty("--box-alpha", L.boxOpacity);

  const font = L.font || "Play";
  const weight = L.fontWeight || 700;
  const fontLink = document.createElement("link");
  fontLink.rel = "stylesheet";
  fontLink.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(font)}:wght@${weight}&display=swap`;
  document.head.appendChild(fontLink);
  root.style.setProperty("--font", `"${font}"`);
  root.style.setProperty("--weight", weight);

  // Keep the label on one line: shrink it until it fits next to the pill.
  function fitLabel() {
    let size = L.labelSize || 26;
    labelEl.style.fontSize = size + "px";
    while (size > 16 && labelEl.scrollWidth > labelEl.clientWidth) {
      size -= 1;
      labelEl.style.fontSize = size + "px";
    }
  }
  if (document.fonts) document.fonts.ready.then(fitLabel);
  fontLink.addEventListener("load", () => setTimeout(fitLabel, 100));
  if ((L.scale || 1) !== 1) root.style.transform = `scale(${L.scale})`;

  function rgba(hex, a) {
    const h = hex.replace("#", "");
    const n = parseInt(h.length === 3 ? h.replace(/./g, "$&$&") : h, 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
  }
  function setColors(colors) {
    colors.forEach((c, i) => {
      root.style.setProperty(`--c${i + 1}`, c);
      root.style.setProperty(`--c${i + 1}-glow`, rgba(c, 0.6));
    });
  }
  const accent = L.accent || "#FF4FD8";
  root.style.setProperty("--accent", accent);
  root.style.setProperty("--accent-glow", rgba(accent, 0.6));

  function renderTicks() {
    const box = root.querySelector(".ticks");
    box.innerHTML = "";
    if (!L.ticks || state.goal > 40) return;
    for (let i = 1; i < state.goal; i++) {
      const t = document.createElement("i");
      t.style.left = (i / state.goal) * 100 + "%";
      box.appendChild(t);
    }
  }

  let shownSubs = state.subs;
  function animateNumber(to) {
    const from = shownSubs;
    shownSubs = to;
    const start = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - start) / 900);
      curEl.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function render(animate) {
    const pct = state.goal > 0 ? Math.min(1, state.subs / state.goal) : 0;
    const done = state.goal > 0 && state.subs >= state.goal;
    root.classList.toggle("done", done);
    setColors(done ? L.doneColors || ["#FFE58A", "#FFC94A", "#FF8A3D"] : L.colors || ["#7DD3FC", "#A78BFA", "#FF4FD8"]);
    // small amounts still show a bit of bar in front of the bolt
    root.style.setProperty("--p", pct > 0 ? Math.max(pct, 0.02) : 0);
    maxEl.textContent = state.goal;
    if (animate) animateNumber(state.subs);
    else { curEl.textContent = state.subs; shownSubs = state.subs; }
    renderTicks();
    fitLabel();
  }
  render(false);

  // ---------- sparks from the bolt ----------

  const sparkBox = root.querySelector(".sparks");
  function spark(min, max) {
    const b = document.createElement("b");
    const angle = Math.random() * Math.PI * 2;
    const dist = min + Math.random() * (max - min);
    b.style.setProperty("--s", (2 + Math.random() * 3).toFixed(1) + "px");
    b.style.setProperty("--t", (0.5 + Math.random() * 0.6).toFixed(2) + "s");
    b.style.setProperty("--dx", (Math.cos(angle) * dist).toFixed(1) + "px");
    b.style.setProperty("--dy", (Math.sin(angle) * dist).toFixed(1) + "px");
    sparkBox.appendChild(b);
    b.addEventListener("animationend", () => b.remove());
  }
  if (L.sparks !== false) {
    setInterval(() => {
      if (state.subs <= 0 || document.hidden) return;
      if (Math.random() < 0.6) spark(14, 30);
    }, 700);
  }

  function celebrate() {
    root.classList.remove("bump");
    void root.offsetWidth;
    root.classList.add("bump");
    setTimeout(() => root.classList.remove("bump"), 1100);
    if (L.sparks !== false) {
      for (let i = 0; i < 18; i++) setTimeout(() => spark(30, 75), i * 30);
    }
  }

  // ---------- counting ----------

  function addSubs(n) {
    if (!n) return;
    state.subs = Math.max(0, state.subs + n);
    save();
    render(true);
    celebrate();
    status(`Subs +${n} -> ${state.subs}/${state.goal}`);
  }

  function count(kind, amount) {
    if (/^yt/.test(kind) && C.countYouTube === false) return;
    switch (kind) {
      case "sub": case "ytmember": return addSubs(1);
      case "resub": case "ytmilestone": return C.countResubs && addSubs(1);
      case "giftsub": return addSubs(C.giftSubValue ?? 1);
      case "giftbomb": case "ytgift": return addSubs((toNumber(amount) || 1) * (C.giftSubValue ?? 1));
    }
  }

  // GiftMembershipReceived (one per recipient) is skipped: MembershipGift already has the total.
  // Upgrading to a higher membership level isn't a new member, so it doesn't count.
  function onYouTube(type, d) {
    switch (type) {
      case "NewSponsor": return d.isUpgrade ? null : count("ytmember");
      case "MemberMileStone": return count("ytmilestone");
      case "MembershipGift": return count("ytgift", d.count || 1);
      case "Message": return onChat(d);
    }
  }

  // The single gift subs of a gift bomb also arrive as GiftSub events; the GiftBomb already counts them.
  // Streamer.bot 1.0 marks them with communityGiftId (older versions: fromSubBomb). As a safety net,
  // a gift sub waits a moment and is dropped if the same gifter's gift bomb shows up around it.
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

  const recentBomb = (d) => Date.now() - (recentBombs[gifterKey(d)] || 0) < GIFT_BOMB_WINDOW;

  function onGiftSub(d) {
    if (fromGiftBomb(d)) return;
    setTimeout(() => { if (!recentBomb(d)) count("giftsub"); }, GIFT_BOMB_WAIT);
  }

  function onTwitch(type, d) {
    switch (type) {
      case "Sub": return count("sub");
      case "ReSub": return count("resub");
      case "GiftSub": return onGiftSub(d);
      case "GiftBomb":
        recentBombs[gifterKey(d)] = Date.now();
        return count("giftbomb", pick(d.gifts, d.total, d.count, 1));
      case "ChatMessage": return onChat(d);
    }
  }

  // ---------- chat commands ----------

  function chatText(d) {
    const m = pick(d.message?.message, d.message?.text, d.text, d.messageText, d.message);
    return typeof m === "string" ? m.trim() : "";
  }

  function canControl(d) {
    const name = String(pick(d.user?.login, d.user?.name, d.message?.username, d.message?.displayName, d.userName, "")).toLowerCase();
    if ((C.commands?.allowedUsers || []).some((u) => u.toLowerCase() === name)) return true;
    const role = Number(pick(d.user?.role, d.message?.role, d.role, 0));
    if (role >= 3) return true;
    const badges = [...(d.message?.badges || []), ...(d.user?.badges || []), ...(d.badges || [])];
    if (badges.some((b) => /broadcaster|moderator/i.test(b?.name || b?.setId || b?.set_id || String(b)))) return true;
    return !!pick(d.isBroadcaster, d.isModerator, d.user?.isBroadcaster, d.user?.isModerator, d.user?.isOwner, d.message?.isBroadcaster, d.message?.isModerator);
  }

  // !subgoal set 5 | add 2 | remove 1 | goal 30 | reset
  function onChat(d) {
    if (C.commands?.enabled === false) return;
    const text = chatText(d);
    if (!text.startsWith("!subgoal") && !text.startsWith("!test")) return;
    if (!canControl(d)) return status("Ignored command from non-mod: " + text);
    const [cmd, sub, arg] = text.split(/\s+/);

    if (cmd === "!test") return count((sub || "").toLowerCase(), arg);
    if (cmd !== "!subgoal") return;

    const n = Math.round(toNumber(arg));
    switch ((sub || "").toLowerCase()) {
      case "set": state.subs = Math.max(0, n); break;
      case "add": return addSubs(n || 1);
      case "remove": state.subs = Math.max(0, state.subs - (n || 1)); break;
      case "goal": if (n > 0) state.goal = n; break;
      case "reset": state.subs = C.start; state.goal = C.goal; break;
      default: return;
    }
    save();
    render(true);
    status("Command: " + text);
  }

  // Test keys pressed in the alerts overlay (same OBS) arrive through shared local storage.
  addEventListener("storage", (e) => {
    if (e.key !== "sb-test-event" || !e.newValue) return;
    try {
      const t = JSON.parse(e.newValue);
      count(t.kind, t.amount);
    } catch {}
  });

  // ---------- Streamer.bot WebSocket ----------

  async function sha256b64(text) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return btoa(String.fromCharCode(...new Uint8Array(buf)));
  }

  let socket;
  let retryDelay = 1000;

  function subscribe() {
    socket.send(JSON.stringify({
      request: "Subscribe", id: "subgoal-sub",
      events: { Twitch: ["Sub", "ReSub", "GiftSub", "GiftBomb", "ChatMessage"], General: ["Custom"] },
    }));
    // Separate request, so the Twitch counting works even if YouTube isn't available.
    socket.send(JSON.stringify({
      request: "Subscribe", id: "subgoal-sub-youtube",
      events: { YouTube: ["NewSponsor", "MemberMileStone", "MembershipGift", "Message"] },
    }));
  }

  function connect() {
    const url = `ws://${ws_cfg.host}:${ws_cfg.port}${ws_cfg.endpoint || "/"}`;
    status("Connecting to Streamer.bot at " + url + " ...");
    socket = new WebSocket(url);
    socket.onopen = () => { retryDelay = 1000; };

    socket.onmessage = async (msg) => {
      let p;
      try { p = JSON.parse(msg.data); } catch { return; }
      if (DEBUG) console.log("[subgoal] <-", p);

      if (p.request === "Hello") {
        if (p.authentication) {
          if (!ws_cfg.password) return status("Streamer.bot needs a WebSocket password (config.js)", true);
          const secret = await sha256b64(ws_cfg.password + p.authentication.salt);
          const authentication = await sha256b64(secret + p.authentication.challenge);
          socket.send(JSON.stringify({ request: "Authenticate", id: "subgoal-auth", authentication }));
        } else {
          subscribe();
        }
        return;
      }
      if (p.id === "subgoal-auth") {
        if (p.status === "ok") subscribe();
        else status("WebSocket authentication failed", true);
        return;
      }
      if (p.id === "subgoal-sub") {
        if (p.status === "ok") { status("Connected - counting subs"); if (!DEBUG) statusEl.classList.remove("visible"); }
        else status("Subscribe failed: " + (p.error || ""), true);
        return;
      }
      if (p.id === "subgoal-sub-youtube") {
        status(p.status === "ok" ? "YouTube members connected" : "YouTube events unavailable: " + (p.error || ""));
        return;
      }

      const ev = p.event;
      if (!ev) return;
      const d = p.data || {};
      if (ev.source === "Twitch") onTwitch(ev.type, d);
      else if (ev.source === "YouTube") onYouTube(ev.type, d);
      else if (ev.source === "General" && ev.type === "Custom") {
        const c = d.data && typeof d.data === "object" ? d.data : d;
        if (c.alert) count(c.alert, pick(c.amount, c.total));
      }
    };

    socket.onclose = () => {
      status(`Streamer.bot not reachable, retrying in ${retryDelay / 1000}s ...`, true);
      setTimeout(connect, retryDelay);
      retryDelay = Math.min(retryDelay * 2, 15000);
    };
  }

  if (params.has("demo")) {
    // ?demo=1 adds a sub every 2.5 seconds (preview only, not saved)
    setInterval(() => { state.subs = (state.subs + 1) % (state.goal + 2); render(true); celebrate(); }, 2500);
  } else {
    connect();
  }
})();
