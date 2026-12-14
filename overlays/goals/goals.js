(() => {
  const C = window.GOALS_CONFIG;
  const params = new URLSearchParams(location.search);
  const DEBUG = params.has("debug");
  const ws_cfg = {
    ...C.websocket,
    host: params.get("host") || C.websocket.host,
    port: params.get("port") || C.websocket.port,
    password: params.get("password") || C.websocket.password,
  };
  const STORAGE_KEY = "sb-daily-goals";

  const statusEl = document.getElementById("status");
  function status(msg, sticky = false) {
    console.log("[goals]", msg);
    if (!DEBUG && !sticky) return;
    statusEl.textContent = msg;
    statusEl.classList.add("visible");
  }

  const pick = (...vals) => vals.find((v) => v !== undefined && v !== null && v !== "");
  const toNumber = (v) => {
    const n = parseFloat(String(v ?? "").replace(",", ".").replace(/[^\d.\-]/g, ""));
    return isFinite(n) ? n : 0;
  };
  const round2 = (n) => Math.round(n * 100) / 100;

  // ---------- state (saved in the browser source's local storage) ----------

  function dayKey() {
    if (!C.reset.daily) return "always";
    const d = new Date(Date.now() - (C.reset.hour || 0) * 3600e3);
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }

  function fresh() {
    return {
      day: dayKey(),
      subs: C.subs.start,
      donations: C.donations.start,
      subGoal: C.subs.goal,
      donationGoal: C.donations.goal,
      cfg: { subStart: C.subs.start, donationStart: C.donations.start, subGoal: C.subs.goal, donationGoal: C.donations.goal },
    };
  }

  function load() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch {}
    if (!s || s.day !== dayKey()) return fresh();
    // Values edited in config.js win over older ones
    if (s.cfg.subStart !== C.subs.start) s.subs = C.subs.start;
    if (s.cfg.donationStart !== C.donations.start) s.donations = C.donations.start;
    if (s.cfg.subGoal !== C.subs.goal) s.subGoal = C.subs.goal;
    if (s.cfg.donationGoal !== C.donations.goal) s.donationGoal = C.donations.goal;
    s.cfg = fresh().cfg;
    return s;
  }

  let state = load();
  const save = () => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {} };
  save();

  setInterval(() => {
    if (state.day !== dayKey()) {
      state = fresh();
      save();
      render();
      status("New day - goals reset");
    }
  }, 30000);

  // ---------- rendering ----------

  const root = document.getElementById("goals");
  root.className = [C.look.layout === "column" ? "column" : "row", C.look.background ? "with-bg" : "", C.look.showBars ? "" : "no-bars"].join(" ");
  // Only transform when needed: a transform would break the shared shine band (background-attachment: fixed).
  if ((C.look.scale || 1) !== 1) root.style.transform = `scale(${C.look.scale})`;
  if (C.look.shine !== false) {
    root.classList.add("shine");
    root.style.setProperty("--shine-period", (C.look.shineEvery || 7) + "s");
  }
  document.body.classList.add("align-" + (C.look.align || "left"));

  function goalEl(id, label, color) {
    const el = document.createElement("div");
    el.className = "goal";
    el.id = id;
    el.style.setProperty("--c", color);
    el.dataset.color = color;
    el.innerHTML = `
      <div class="line">
        <span class="label"></span>
        <span class="value"><span class="cur"></span><span class="sep">/</span><span class="max"></span></span>
      </div>
      <div class="bar"><i></i></div>`;
    el.querySelector(".label").textContent = label;
    root.appendChild(el);
    return el;
  }

  const subsEl = C.subs.enabled ? goalEl("g-subs", C.subs.label, C.subs.color) : null;
  const donEl = C.donations.enabled ? goalEl("g-donations", C.donations.label, C.donations.color) : null;

  const money = (n) => {
    const v = Number.isInteger(n) ? String(n) : n.toFixed(2);
    return C.donations.currencyAfter ? v + C.donations.currency : C.donations.currency + v;
  };

  function paint(el, cur, max, fmt) {
    if (!el) return;
    const done = max > 0 && cur >= max;
    el.querySelector(".cur").textContent = fmt(cur);
    el.querySelector(".max").textContent = fmt(max);
    el.querySelector(".bar i").style.width = (max > 0 ? Math.min(100, (cur / max) * 100) : 0) + "%";
    el.classList.toggle("done", done);
    el.style.setProperty("--c", done ? C.look.doneColor : el.dataset.color);
  }

  function render() {
    paint(subsEl, state.subs, state.subGoal, String);
    paint(donEl, state.donations, state.donationGoal, money);
  }

  function bump(el) {
    if (!el) return;
    el.classList.remove("bump");
    void el.offsetWidth;
    el.classList.add("bump");
    setTimeout(() => el.classList.remove("bump"), 700);
  }

  render();

  // ---------- counting ----------

  function addSubs(n) {
    if (!C.subs.enabled || !n) return;
    state.subs = Math.max(0, state.subs + n);
    save();
    render();
    bump(subsEl);
    status(`Subs +${n} -> ${state.subs}`);
  }

  function addDonation(amount) {
    if (!C.donations.enabled || !amount) return;
    state.donations = Math.max(0, round2(state.donations + amount));
    save();
    render();
    bump(donEl);
    status(`Donation +${amount} -> ${state.donations}`);
  }

  // kind uses the same names as the alerts overlay
  function count(kind, amount) {
    if (/^yt/.test(kind) && C.subs.countYouTube === false) return;
    switch (kind) {
      case "sub": case "ytmember": return addSubs(1);
      case "resub": case "ytmilestone": return C.subs.countResubs && addSubs(1);
      case "giftsub": return addSubs(C.subs.giftSubValue);
      case "giftbomb": case "ytgift": return addSubs((toNumber(amount) || 1) * C.subs.giftSubValue);
      case "cheer": return C.donations.bitsValue > 0 && addDonation(round2(toNumber(amount) * C.donations.bitsValue));
      case "donate":
      case "donation": return addDonation(toNumber(amount));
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
      case "Cheer": return count("cheer", pick(d.bits, d.message?.bits, 0));
      case "ChatMessage": return onChat(d);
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

  function tipeeeAmount(d) {
    return toNumber(pick(
      d.amount, d.parameters?.amount, d.event?.parameters?.amount, d.donation?.amount,
      d.formattedAmount, d.event?.formattedAmount, d.formatted_amount
    ));
  }

  // ---------- chat commands ----------

  function chatText(d) {
    const m = pick(d.message?.message, d.message?.text, d.text, d.messageText, d.message);
    return typeof m === "string" ? m.trim() : "";
  }

  function canControl(d) {
    const name = String(pick(d.user?.login, d.user?.name, d.message?.username, d.message?.displayName, d.userName, "")).toLowerCase();
    if ((C.commands.allowedUsers || []).some((u) => u.toLowerCase() === name)) return true;
    const role = Number(pick(d.user?.role, d.message?.role, d.role, 0));
    if (role >= 3) return true;
    const badges = [...(d.message?.badges || []), ...(d.user?.badges || []), ...(d.badges || [])];
    if (badges.some((b) => /broadcaster|moderator/i.test(b?.name || b?.setId || b?.set_id || String(b)))) return true;
    return !!pick(d.isBroadcaster, d.isModerator, d.user?.isBroadcaster, d.user?.isModerator, d.user?.isOwner, d.message?.isBroadcaster, d.message?.isModerator);
  }

  function setOrAdjust(current, arg) {
    if (arg === undefined) return null;
    const n = toNumber(arg);
    return /^[+-]/.test(arg) ? current + n : n;
  }

  function onChat(d) {
    if (!C.commands.enabled) return;
    const text = chatText(d);
    if (!text.startsWith("!goals") && !text.startsWith("!test")) return;
    if (!canControl(d)) return status("Ignored command from non-mod: " + text);
    const [cmd, sub, arg, arg2] = text.split(/\s+/);

    if (cmd === "!test") return count((sub || "").toLowerCase(), arg);
    if (cmd !== "!goals") return;

    switch ((sub || "").toLowerCase()) {
      case "reset":
        state.subs = C.subs.start;
        state.donations = C.donations.start;
        break;
      case "subs": {
        const v = setOrAdjust(state.subs, arg);
        if (v !== null) state.subs = Math.max(0, Math.round(v));
        break;
      }
      case "donates": case "donations": case "donate": {
        const v = setOrAdjust(state.donations, arg);
        if (v !== null) state.donations = Math.max(0, round2(v));
        break;
      }
      case "subgoal": {
        const v = setOrAdjust(state.subGoal, arg);
        if (v !== null) state.subGoal = Math.max(1, Math.round(v));
        break;
      }
      case "donategoal": case "donationgoal": {
        const v = setOrAdjust(state.donationGoal, arg);
        if (v !== null) state.donationGoal = Math.max(1, round2(v));
        break;
      }
      case "add":
        // !goals add subs 2  /  !goals add donates 5
        if (/^subs?/.test(arg)) state.subs = Math.max(0, state.subs + Math.round(toNumber(arg2) || 1));
        else if (/^don/.test(arg)) state.donations = Math.max(0, round2(state.donations + toNumber(arg2)));
        break;
      default:
        return;
    }
    save();
    render();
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
    // Separate requests, so a missing integration can't block the Twitch events.
    socket.send(JSON.stringify({
      request: "Subscribe", id: "goals-sub-twitch",
      events: { Twitch: ["Sub", "ReSub", "GiftSub", "GiftBomb", "Cheer", "ChatMessage"], General: ["Custom"] },
    }));
    socket.send(JSON.stringify({
      request: "Subscribe", id: "goals-sub-tipeee",
      events: { TipeeeStream: ["Donation"] },
    }));
    socket.send(JSON.stringify({
      request: "Subscribe", id: "goals-sub-youtube",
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
      if (DEBUG) console.log("[goals] <-", p);

      if (p.request === "Hello") {
        if (p.authentication) {
          if (!ws_cfg.password) return status("Streamer.bot needs a WebSocket password (config.js)", true);
          const secret = await sha256b64(ws_cfg.password + p.authentication.salt);
          const authentication = await sha256b64(secret + p.authentication.challenge);
          socket.send(JSON.stringify({ request: "Authenticate", id: "goals-auth", authentication }));
        } else {
          subscribe();
        }
        return;
      }
      if (p.id === "goals-auth") {
        if (p.status === "ok") subscribe();
        else status("WebSocket authentication failed", true);
        return;
      }
      if (p.id === "goals-sub-twitch") {
        if (p.status === "ok") { status("Connected - counting Twitch events"); if (!DEBUG) statusEl.classList.remove("visible"); }
        else status("Twitch subscribe failed: " + (p.error || ""), true);
        return;
      }
      if (p.id === "goals-sub-tipeee") {
        status(p.status === "ok" ? "TipeeeStream donations connected" : "TipeeeStream events unavailable: " + (p.error || ""));
        return;
      }
      if (p.id === "goals-sub-youtube") {
        status(p.status === "ok" ? "YouTube members connected" : "YouTube events unavailable: " + (p.error || ""));
        return;
      }

      const ev = p.event;
      if (!ev) return;
      const d = p.data || {};

      if (ev.source === "Twitch") onTwitch(ev.type, d);
      else if (ev.source === "YouTube") onYouTube(ev.type, d);
      else if (ev.source === "TipeeeStream" && ev.type === "Donation") addDonation(tipeeeAmount(d));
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

  connect();
})();
