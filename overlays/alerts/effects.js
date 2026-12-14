// Particle effects (confetti, hearts, stars, coins, pixels) drawn on a full-screen canvas.
window.AlertEffects = (() => {
  const canvas = document.getElementById("fx");
  const g = canvas.getContext("2d");
  let W = 0, H = 0;
  const resize = () => { W = canvas.width = innerWidth; H = canvas.height = innerHeight; };
  resize();
  addEventListener("resize", resize);

  const rand = (a, b) => a + Math.random() * (b - a);
  const any = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const RAINBOW = ["#FF4F7B", "#FFB800", "#4FD1FF", "#7CFF4F", "#B36BFF", "#FF8A3D", "#FFFFFF"];

  const particles = [];
  let flash = 0;
  let flashRgb = "255,255,255";
  let running = false;
  let last = 0;

  function add(p) {
    particles.push({
      x: 0, y: 0, vx: 0, vy: 0, gravity: 0.25, drag: 0.99,
      rot: rand(0, Math.PI * 2), vr: rand(-0.2, 0.2), wobble: rand(0, Math.PI * 2),
      life: rand(2, 3.5) * 60, age: 0, size: 10, color: "#fff", shape: "confetti",
      ...p,
    });
    start();
  }

  function start() {
    if (running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(tick);
  }

  // speed/angle/size are [min, max]; angle in degrees, -90 = straight up
  function burst(x, y, count, shape, colors, { speed = [4, 12], angle = [-180, 180], size = [6, 12], gravity = 0.25, drag = 0.98, life = [2, 3.5] } = {}) {
    for (let i = 0; i < count; i++) {
      const a = (rand(angle[0], angle[1]) * Math.PI) / 180;
      const sp = rand(speed[0], speed[1]);
      add({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, shape, gravity, drag,
        color: any(colors), size: rand(size[0], size[1]), life: rand(life[0], life[1]) * 60,
      });
    }
  }

  function repeat(everyMs, forMs, fn) {
    const id = setInterval(fn, everyMs);
    setTimeout(() => clearInterval(id), forMs);
  }

  function tick(now) {
    const dt = Math.min((now - last) / 16.67, 3);
    last = now;
    g.clearRect(0, 0, W, H);

    if (flash > 0) {
      g.fillStyle = `rgba(${flashRgb},${flash})`;
      g.fillRect(0, 0, W, H);
      flash = Math.max(0, flash - 0.06 * dt);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      p.vx *= Math.pow(p.drag, dt);
      p.vy = p.vy * Math.pow(p.drag, dt) + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      p.wobble += 0.15 * dt;
      if (p.age > p.life || p.y > H + 60 || p.y < -200) {
        particles.splice(i, 1);
        continue;
      }
      g.save();
      g.globalAlpha = Math.min(1, (p.life - p.age) / 20);
      g.translate(p.x, p.y);
      draw(p);
      g.restore();
    }

    if (particles.length || flash > 0) requestAnimationFrame(tick);
    else { running = false; g.clearRect(0, 0, W, H); }
  }

  function draw(p) {
    const s = p.size;
    g.fillStyle = p.color;
    switch (p.shape) {
      case "confetti":
        g.rotate(p.rot);
        g.scale(1, Math.cos(p.wobble));
        g.fillRect(-s / 2, -s / 4, s, s / 2);
        break;
      case "heart":
        g.rotate(Math.sin(p.wobble * 0.5) * 0.3);
        g.scale(s / 1.4, s / 1.4);
        g.beginPath();
        g.moveTo(0, -0.3);
        g.bezierCurveTo(-0.5, -1.1, -1.4, -0.2, 0, 0.9);
        g.bezierCurveTo(1.4, -0.2, 0.5, -1.1, 0, -0.3);
        g.fill();
        break;
      case "star":
        g.rotate(p.rot);
        g.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 ? s * 0.45 : s;
          const a = (i * Math.PI) / 5 - Math.PI / 2;
          g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        g.closePath();
        g.fill();
        break;
      case "sparkle": {
        const k = s * (0.4 + 0.6 * Math.abs(Math.sin(p.age * 0.12)));
        g.shadowColor = p.color;
        g.shadowBlur = 12;
        g.beginPath();
        g.moveTo(0, -k);
        g.quadraticCurveTo(0, 0, k, 0);
        g.quadraticCurveTo(0, 0, 0, k);
        g.quadraticCurveTo(0, 0, -k, 0);
        g.quadraticCurveTo(0, 0, 0, -k);
        g.fill();
        break;
      }
      case "coin":
        g.scale(Math.cos(p.wobble * 0.6), 1);
        g.fillStyle = "#FFC83D";
        g.beginPath();
        g.arc(0, 0, s, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = "#D98E00";
        g.lineWidth = s * 0.18;
        g.beginPath();
        g.arc(0, 0, s * 0.68, 0, Math.PI * 2);
        g.stroke();
        g.fillStyle = "rgba(255,255,255,0.7)";
        g.fillRect(-s * 0.15, -s * 0.45, s * 0.3, s * 0.9);
        break;
      case "pixel":
        g.fillRect(-s / 2, -s / 2, s, s);
        break;
    }
  }

  // ---------- named effects ----------

  const EFFECTS = {
    hearts({ cx, cy, rect, accent }) {
      const colors = ["#FF4F7B", "#FF7FA8", "#FF2E63", "#FFC2D6", accent];
      burst(cx, cy, 34, "heart", colors, { speed: [4, 11], angle: [-165, -15], size: [10, 20], gravity: 0.15 });
      repeat(220, 2600, () => add({
        shape: "heart", color: any(colors), x: rand(rect.left, rect.right), y: rect.bottom,
        vx: rand(-0.6, 0.6), vy: rand(-2.5, -4), gravity: -0.01, drag: 0.995,
        size: rand(10, 18), life: rand(2, 3) * 60,
      }));
    },

    stars({ cx, cy, rect, accent, duration }) {
      const colors = ["#FFE27A", "#FFFFFF", "#BFF6FF", accent];
      burst(cx, cy, 44, "star", colors, { speed: [2, 9], size: [5, 11], gravity: 0.05, drag: 0.97 });
      repeat(70, duration * 0.85, () => add({
        shape: "sparkle", color: any(colors), vx: 0, vy: 0, gravity: -0.02, drag: 1,
        x: rand(rect.left - 60, rect.right + 60), y: rand(rect.top - 60, rect.bottom + 40),
        size: rand(6, 14), life: rand(0.8, 1.3) * 60,
      }));
    },

    confetti({ cx, cy, accent }) {
      burst(cx, cy, 150, "confetti", [...RAINBOW, accent], { speed: [8, 19], angle: [-155, -25], size: [8, 15], gravity: 0.3, drag: 0.975 });
      burst(cx, cy, 20, "star", ["#FFE27A", "#FFFFFF"], { speed: [5, 12], angle: [-160, -20], size: [6, 10], gravity: 0.2 });
    },

    cannons({ accent }) {
      const colors = [...RAINBOW, accent];
      const fire = () => {
        burst(0, H, 120, "confetti", colors, { speed: [18, 32], angle: [-75, -45], size: [8, 15], gravity: 0.35, drag: 0.975, life: [3, 4.5] });
        burst(W, H, 120, "confetti", colors, { speed: [18, 32], angle: [-135, -105], size: [8, 15], gravity: 0.35, drag: 0.975, life: [3, 4.5] });
      };
      fire();
      setTimeout(fire, 650);
      repeat(40, 2500, () => add({
        shape: "confetti", color: any(colors), x: rand(0, W), y: -20,
        vx: rand(-1, 1), vy: rand(2, 4), gravity: 0.04, drag: 0.995, size: rand(7, 12), life: 6 * 60,
      }));
    },

    coins({ cx, cy }) {
      burst(cx, cy, 26, "coin", ["#FFC83D"], { speed: [8, 15], angle: [-150, -30], size: [9, 14], gravity: 0.35 });
      repeat(45, 2000, () => add({
        shape: "coin", x: rand(W * 0.15, W * 0.85), y: -30,
        vx: rand(-0.5, 0.5), vy: rand(2, 6), gravity: 0.22, drag: 0.995, size: rand(9, 14), life: 5 * 60,
      }));
    },

    // Jumpscare: hard flash (white or flashColor) + screen shake, a few dark shards
    flash({ cx, cy, flashColor }) {
      startFlash(0.85, flashColor);
      shake();
      setTimeout(() => { startFlash(0.4, flashColor); shake(); }, 450);
      burst(cx, cy, 40, "pixel", ["#000000", "#2A0000", flashColor || "#FFFFFF"], { speed: [8, 24], size: [6, 14], gravity: 0.3, drag: 0.95, life: [1, 1.8] });
    },

    pixels({ cx, cy, accent }) {
      const colors = ["#FF4F4F", "#FF9F1C", "#FFE14F", "#FFFFFF", accent];
      startFlash(0.55);
      shake();
      burst(cx, cy, 170, "pixel", colors, { speed: [5, 22], size: [6, 13], gravity: 0.2, drag: 0.96 });
      setTimeout(() => burst(cx, cy, 90, "pixel", colors, { speed: [3, 12], size: [5, 10], gravity: 0.15, drag: 0.96 }), 300);
    },
  };

  function hexToRgb(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
    if (!m) return "255,255,255";
    const n = parseInt(m[1], 16);
    return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
  }

  function startFlash(strength, color) {
    flashRgb = hexToRgb(color);
    flash = strength;
    start();
  }

  function shake() {
    document.body.classList.remove("shake");
    void document.body.offsetWidth;
    document.body.classList.add("shake");
    setTimeout(() => document.body.classList.remove("shake"), 600);
  }

  // When each effect fires, in ms after the alert appears (lined up with the sounds).
  const DELAYS = { hearts: 150, stars: 200, confetti: 520, cannons: 850, coins: 450, pixels: 300, flash: 0 };

  function run(name, cardEl, { accent = "#9146FF", duration = 6000, flashColor } = {}) {
    const fx = EFFECTS[name];
    if (!fx) return;
    setTimeout(() => {
      const rect = cardEl.getBoundingClientRect();
      fx({ cx: rect.left + rect.width / 2, cy: rect.top + rect.height / 2, rect, accent, duration, flashColor });
    }, DELAYS[name] ?? 200);
  }

  return { run, names: Object.keys(EFFECTS) };
})();
