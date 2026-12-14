(() => {
  const C = window.STARTING_CONFIG || {};
  const params = new URLSearchParams(location.search);
  const root = document.getElementById("root");
  const titlePart = document.getElementById("title");
  const arrowsPart = document.getElementById("arrows");
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // ?title=... in the URL overrides config.js (handy for a "Be right back" scene)
  const title = params.get("title") ?? C.title ?? "STARTING SOON";
  const showMs = (C.showSeconds ?? 10) * 1000;
  const hiddenMs = (C.hiddenSeconds ?? 3) * 1000;
  const [glitchMin, glitchMax] = C.glitchEvery || [2, 4.5];

  if (C.font) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(C.font)}:wght@${C.fontWeight || 700}&display=swap`;
    document.head.appendChild(link);
  }

  const glitch = C.glitchColors || [];
  const vars = {
    "--font": C.font ? `"${C.font}"` : null,
    "--weight": C.fontWeight,
    "--title-size": C.titleSize && C.titleSize + "px",
    "--spacing": C.letterSpacing != null && C.letterSpacing + "em",
    "--color": C.color,
    "--arrow-color": C.arrowColor,
    "--arrow-speed": C.arrowSpeed && C.arrowSpeed + "s",
    "--g1": glitch[0],
    "--g2": glitch[1],
  };
  for (const [k, v] of Object.entries(vars)) if (v != null && v !== false) root.style.setProperty(k, v);
  if (C.shadow === false) root.style.setProperty("--shadow", "none");

  titlePart.querySelector(".g").textContent = title;

  // Outlined chevrons ">>>>" drawn as SVG
  const count = C.arrows ?? 9;
  if (count > 0) {
    const h = C.arrowSize || 44;
    const w = h * 0.8;
    const step = w * 0.62;
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("width", step * (count - 1) + w);
    svg.setAttribute("height", h);
    svg.style.setProperty("--n", count);
    for (let i = 0; i < count; i++) {
      const x = i * step;
      const poly = document.createElementNS(ns, "polygon");
      poly.setAttribute("class", "chev");
      poly.setAttribute("points", [
        [x, 0], [x + w * 0.42, 0], [x + w, h / 2], [x + w * 0.42, h], [x, h], [x + w * 0.58, h / 2],
      ].map((p) => p.join(",")).join(" "));
      poly.style.setProperty("--i", i);
      svg.appendChild(poly);
    }
    arrowsPart.querySelector(".g").appendChild(svg);
  } else {
    arrowsPart.remove();
  }

  // Random glitch bursts while shown: arrows, title or both
  let shown = false;
  async function bursts() {
    if (!(glitchMax > 0)) return;
    while (shown) {
      await wait((glitchMin + Math.random() * (glitchMax - glitchMin)) * 1000);
      if (!shown) return;
      const r = Math.random();
      const parts = r < 0.5 ? [arrowsPart, titlePart] : r < 0.75 ? [arrowsPart] : [titlePart];
      parts.forEach((p) => p.classList.add("burst"));
      await wait(420);
      parts.forEach((p) => p.classList.remove("burst"));
    }
  }

  async function loop() {
    for (;;) {
      root.className = "show";
      await wait(900);
      root.className = "live";
      shown = true;
      bursts();
      await wait(Math.max(0, showMs - 900));
      shown = false;
      document.querySelectorAll(".burst").forEach((p) => p.classList.remove("burst"));
      root.className = "hide";
      await wait(700);
      root.className = "";
      await wait(hiddenMs);
    }
  }

  // start after the font has loaded so the text doesn't jump
  (document.fonts ? Promise.race([document.fonts.ready, wait(1500)]) : Promise.resolve())
    .then(() => wait(300))
    .then(loop);
})();
