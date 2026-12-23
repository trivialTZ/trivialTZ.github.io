// Fig. 3, Tang et al. 2025. The rendered lines use cumulative sums of the
// published Gaussian fits. Only the axes and display coordinates are rounded.
(() => {
  "use strict";
  const data = window.probeFits;
  if (!data) return;
  const { counts, points, modes, examples } = data;
  const last = counts.length - 1;
  const ink = "#1d1d1f",
    muted = "#555a64",
    rule = "#e3e5e8";
  const probes = [
    ["Supernovae", "#b45416"],
    ["BAO", "#007768"],
    ["CMB", "#305bab"],
  ];
  const cached = [[], []];
  function getLines(mode, k) {
    if (!cached[mode][k]) {
      const raw = atob(modes[mode][k][1]);
      const series = [];
      for (let i = 0; i < raw.length; i += 2) {
        series.push((raw.charCodeAt(i) + 256 * raw.charCodeAt(i + 1)) / 4095);
      }
      cached[mode][k] = series;
    }
    return cached[mode][k];
  }
  const style = (size, weight = 450, serif = false) =>
    weight + " " + size + "px " + (serif ? "Newsreader, Georgia, serif" : '"DM Sans", sans-serif');
  function draw(canvas, k, mode = 0, forceWidth = 0) {
    const width = forceWidth || Math.round(canvas.getBoundingClientRect().width);
    if (width < 1) return;
    const small = width < 660;
    const w = small ? Math.min(480, Math.max(306, width)) : Math.max(width, 870);
    const h = small ? Math.round(w * 0.84 + 283) : Math.round(w * 0.245 + 157);
    const displayHeight = (h * width) / w;
    const scale = forceWidth ? 2 : Math.max(1.5, Math.min(3, window.devicePixelRatio || 1));
    const px = Math.round(width * scale),
      py = Math.round(displayHeight * scale);
    if (canvas.width !== px || canvas.height !== py) {
      canvas.width = px;
      canvas.height = py;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(px / w, 0, 0, py / h, 0, 0);
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, w, h);
    const factor = small ? 1 : Math.min(1.23, Math.max(1, w / 1100));
    const tick = small ? 12.6 : 14 * factor,
      label = small ? 14 : 16 * factor;
    const title = small ? 22 : 26 * factor;
    const n = counts[k];
    function text(s, x, y, font, color = ink, align = "center", rotation = 0) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.fillStyle = color;
      ctx.font = font;
      ctx.textAlign = align;
      ctx.textBaseline = "middle";
      ctx.fillText(s, 0, 0);
      ctx.restore();
    }
    function line(x, y, x1, y1, c = rule, lw = 1) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x1, y1);
      ctx.strokeStyle = c;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
    function dot(x, y, r, c) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * Math.PI);
      ctx.fillStyle = c;
      ctx.fill();
    }
    function clip(a, b, c, d) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(a, b, c - a, d - b);
      ctx.clip();
    }
    const left = small ? 50 : 65 * factor;
    const right = small ? w - 15 : w * 0.393;
    const top = small ? 40 : 53 * factor;
    const bottom = small ? h * 0.5 - 70 : h - 103 * factor;
    const x = (v) => left + (right - left) * (v + 1.2);
    const y = (v) => top + ((bottom - top) * (0.5 - v)) / 4.5;
    const lit = Math.min(0.94, 0.13 + 0.92 / Math.pow(n / 4 + 0.6, 0.37));
    text("Simulated universes", left, small ? 15 : 19 * factor, style(title, 465, true), ink, "left");
    for (const v of [-1.2, -1, -0.8, -0.6, -0.4, -0.2]) {
      if (small && w < 360 && v === -1.2) continue;
      line(x(v), top, x(v), bottom);
      text(v.toFixed(1).replace("-", "−"), x(v), bottom + tick * 1.45, style(tick), muted);
    }
    for (const a of [0, -1, -2, -3, -4]) {
      line(left, y(a), right, y(a));
      text(String(a).replace("-", "−"), left - 11, y(a), style(tick), muted, "right");
    }
    text("Dark energy today, w₀", (left + right) / 2, bottom + tick * 3.55, style(label, 550));
    text(
      "Evolution, wₐ",
      small ? 9 : 12 * factor,
      (top + bottom) / 2,
      style(label, 550),
      ink,
      "center",
      -Math.PI / 2,
    );
    clip(left, top, right, bottom);
    const radius = small ? 1.75 : 2.12 * factor;
    for (let j = 0; j < n; j++) {
      const [a, b] = points[j];
      ctx.globalAlpha = lit;
      dot(x(a), y(b), radius * (1 + 0.62 * Math.exp(-n / 22)), "#172e51");
    }
    ctx.globalAlpha = 1;
    if (k < last) {
      const recent = Math.max(0, n - Math.max(1, Math.floor(n * 0.003)));
      for (let j = recent; j < n; j++) {
        const [a, b] = points[j],
          cx = x(a),
          cy = y(b);
        const r = n < 24 ? 5.2 * factor : 3.2 * factor;
        dot(cx, cy, r * 2.4, "rgba(37,87,155,.13)");
        dot(cx, cy, r + 1.45, "white");
        dot(cx, cy, r, "#174892");
      }
    }
    ctx.restore();
    const rx = x(-1),
      ry = y(0);
    dot(rx, ry, 7 * factor, "#ffffffe6");
    line(rx - 6 * factor, ry, rx + 6 * factor, ry, ink, 1.9);
    line(rx, ry - 6 * factor, rx, ry + 6 * factor, ink, 1.9);
    const name = style(tick, 625);
    ctx.font = name;
    const tw = ctx.measureText("ΛCDM").width;
    const tagX = small ? rx + 11 : rx - 12 - tw;
    ctx.fillStyle = "#ffffffed";
    ctx.fillRect(tagX - 2, ry - tick * 0.7, tw + 4, tick * 1.45);
    text("ΛCDM", tagX, ry, name, ink, "left");
    if (!small) {
      const ax = w * 0.443;
      line(ax - 17, h * 0.44, ax + 17, h * 0.44, "#838995", 1.4);
      line(ax + 9, h * 0.44 - 8, ax + 17, h * 0.44, "#838995", 1.4);
      line(ax + 9, h * 0.44 + 8, ax + 17, h * 0.44, "#838995", 1.4);
      text("w(a) = w₀ + wₐ (1 − a)", (left + right) / 2, h - 15 * factor, style(label, 460), muted);
    }

    const x0 = small ? left : w * 0.49 + 63 * factor,
      x1 = small ? right : w - 22 * factor;
    const y0 = small ? h * 0.5 + 39 : top,
      y1 = small ? h - 94 : bottom;
    const start = mode ? 60 : 0.2,
      end = mode ? 78.5 : 0.45;
    const xx = (t) => x0 + ((x1 - x0) * (t - start)) / (end - start);
    const yy = (p) => y1 - (y1 - y0) * p;
    const xs = mode ? [60, 64, 68, 72, 76] : [0.2, 0.25, 0.3, 0.35, 0.4, 0.45];
    text("Separate ΛCDM fits", x0, y0 - top + (small ? 15 : 19 * factor), style(title, 465, true), ink, "left");
    for (const v of xs) {
      line(xx(v), y0, xx(v), y1);
      text(mode ? v : v.toFixed(2), xx(v), y1 + tick * 1.45, style(tick), muted);
    }
    for (const v of [0, 0.5, 1]) {
      line(x0, yy(v), x1, yy(v));
      text(String(v), x0 - 10, yy(v), style(tick), muted, "right");
    }
    text(
      "Relative density",
      small ? 9 : x0 - 54 * factor,
      (y0 + y1) / 2,
      style(label, 550),
      ink,
      "center",
      -Math.PI / 2,
    );
    text(
      mode ? "H₀  (km s⁻¹ Mpc⁻¹)" : "Matter density, Ωₘ",
      (x0 + x1) / 2,
      y1 + tick * 3.55,
      style(label, 550),
    );
    const curves = getLines(mode, k),
      peaks = modes[mode][k][0];
    const colors = mode ? probes.slice(1) : probes;
    const dx = (x1 - x0) / 240;
    clip(x0, y0 - 4, x1, y1 + 2);
    ctx.lineJoin = "round";
    for (let i = 0; i < colors.length; i++) {
      const color = colors[i][1];
      // A few individual, peak-normalized Gaussian fits show the contributions.
      for (let j = Math.max(0, k - 19); j <= k && k > 0; j++) {
        const c = mode ? 6 + i * 2 : i * 2;
        const mu = examples[j][c],
          sig = examples[j][c + 1];
        if (!sig || sig < 0.0001 || mu + sig * 4 < start || mu - sig * 4 > end) continue;
        ctx.beginPath();
        for (let s = -40; s <= 40; s++) ctx.lineTo(xx(mu + (sig * s) / 10), yy(Math.exp((-s * s) / 200)));
        ctx.strokeStyle = color;
        const fade = 1 - 0.72 * Math.max(0, 1 - (last - k) / 26);
        ctx.globalAlpha = (j === k && k < last ? 0.15 : 0.074) * fade;
        ctx.lineWidth = 1 * factor;
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < colors.length; i++) {
      const color = colors[i][1];
      ctx.beginPath();
      for (let j = 0; j <= 240; j++) ctx.lineTo(x0 + j * dx, yy(curves[i * 241 + j]));
      ctx.lineWidth = small ? 2.4 : 2.85 * factor;
      ctx.strokeStyle = color;
      ctx.stroke();
      ctx.lineTo(x1, y1);
      ctx.lineTo(x0, y1);
      ctx.closePath();
      ctx.fillStyle = color + "10";
      ctx.fill();
    }
    ctx.restore();
    for (let i = 0; i < colors.length; i++) {
      const p = peaks[i],
        cx = xx(p);
      if (cx >= x0 && cx <= x1) {
        dot(cx, y0, 5 * factor, "#fff");
        dot(cx, y0, 3.65 * factor, colors[i][1]);
      }
    }
    // The legend reports modes, not the single-universe Table 2 estimates.
    const values = peaks.map(
      (p, i) => (small && i === 0 && !mode ? "SNe" : colors[i][0]) + "  " + p.toFixed(mode ? 2 : 4),
    );
    const key = style(small ? (w < 337 ? 12 : 13.5) : 15 * factor, 620);
    ctx.font = key;
    const dash = small ? 0 : 25 * factor;
    const lengths = values.map((s) => ctx.measureText(s.replace(/[0-9]/g, "0")).width + dash);
    const gap = Math.min(
      (small ? 23 : 36) * factor,
      ((small ? w - 6 : x1 - x0 + 34) - lengths.reduce((a, b) => a + b, 0)) / (colors.length - 1),
    );
    const ly = h - 15 * factor;
    let lx = ((small ? w : x0 + x1) - lengths.reduce((a, b) => a + b, 0) - gap * (colors.length - 1)) / 2;
    for (let i = 0; i < colors.length; i++) {
      if (dash > 0) line(lx, ly, lx + dash - 7, ly, colors[i][1], 2.6 * factor);
      text(values[i], lx + dash, ly, key, colors[i][1], "left");
      lx += lengths[i] + gap;
    }
    return values.join(", ");
  }
  // The single-draw opening is held longer than the late, densely sampled steps.
  function stepAt(t) {
    if (t >= 15) return last;
    if (t < 1.75) return 0;
    if (t < 4.15) return 1 + Math.floor((t - 1.75) / 0.6);
    if (t < 7.15) return 5 + Math.floor((t - 4.15) * 6);
    return Math.min(last, 23 + Math.floor(((t - 7.15) * (last - 23)) / 7.85));
  }
  const duration = 15;
  const times = counts.map((_, k) =>
    k === 0
      ? 0
      : k < 5
        ? 1.75 + (k - 1) * 0.6
        : k < 23
          ? 4.15 + (k - 5) / 6
          : 7.15 + ((k - 23) * 7.85) / (last - 23),
  );
  const root = document.querySelector(".ensemble");
  if (!root) {
    window.probeFigure = { draw, stepAt, counts, last, duration };
    return;
  }
  const chart = root.querySelector("canvas"),
    range = root.querySelector("input"),
    play = root.querySelector(".run-fits"),
    readout = root.querySelector(".fit-count"),
    tabs = Array.from(root.querySelectorAll(".fit-quantity button")),
    explain = root.querySelector(".fit-explain");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let mode = 0,
    index = last,
    time = duration,
    auto = !reduced.matches,
    playing = false,
    visible = false,
    previous = null,
    id = 0;
  function paint() {
    const names = draw(chart, index, mode);
    const count = counts[index].toLocaleString("en-US");
    const value = count + (index === 0 ? " universe" : " universes");
    readout.textContent = value;
    range.value = index;
    range.setAttribute("aria-valuetext", value);
    range.style.setProperty("--progress", (100 * index) / last + "%");
    chart.setAttribute(
      "aria-label",
      value +
        " drawn from DES24. Peaks of the separate ΛCDM " +
        (mode ? "Hubble constant fits in kilometres per second per megaparsec. " : "matter density fits. ") +
        names +
        ".",
    );
  }
  function refresh() {
    const state = playing ? "Pause" : index === last ? "Replay" : "Play";
    play.dataset.action = state.toLowerCase();
    play.title = state + " simulations";
    play.setAttribute("aria-label", play.title);
  }
  function frame(now) {
    if (!playing || document.hidden || !visible) {
      previous = null;
      id = 0;
      return;
    }
    if (previous !== null) time += Math.min(0.18, (now - previous) / 1000);
    previous = now;
    const k = stepAt(time);
    if (index !== k) {
      index = k;
      paint();
    }
    if (time >= duration) {
      playing = false;
      refresh();
      previous = null;
      id = 0;
      return;
    }
    id = requestAnimationFrame(frame);
  }
  function resume() {
    if (auto && visible && !document.hidden) {
      auto = false;
      playing = true;
      time = 0;
      index = 0;
      paint();
      refresh();
    }
    if (playing && visible && !document.hidden && !id) id = requestAnimationFrame(frame);
  }
  function toggle() {
    auto = false;
    playing = !playing;
    if (playing && index === last) {
      time = 0;
      index = 0;
      paint();
    }
    previous = null;
    refresh();
    resume();
  }
  play.addEventListener("click", toggle);
  range.max = last;
  range.addEventListener("input", () => {
    auto = playing = false;
    index = range.valueAsNumber;
    time = times[index] + 0.0001;
    paint();
    refresh();
  });
  range.addEventListener("keydown", (e) => {
    if (e.code === "Space") {
      e.preventDefault();
      toggle();
    }
  });
  tabs.forEach((b, i) =>
    b.addEventListener("click", () => {
      mode = i;
      tabs.forEach((button, j) => button.setAttribute("aria-pressed", String(i === j)));
      explain.textContent = i
        ? "Without an external distance calibration, these supernovae cannot determine H₀."
        : "Each colored curve combines fits to one probe. The numbers mark the peaks.";
      paint();
    }),
  );
  reduced.addEventListener("change", () => {
    if (reduced.matches) {
      auto = playing = false;
      refresh();
    }
  });
  root.hidden = false;
  paint();
  refresh();
  if (document.fonts) document.fonts.ready.then(paint);
  if ("ResizeObserver" in window) new ResizeObserver(paint).observe(root);
  else window.addEventListener("resize", paint);
  window.addEventListener("beforeprint", () => draw(chart, last, mode));
  window.addEventListener("afterprint", paint);
  document.addEventListener("visibilitychange", () => {
    previous = null;
    resume();
  });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting && e.intersectionRatio >= 0.32;
        resume();
      },
      { threshold: [0, 0.32] },
    ).observe(chart);
  } else {
    visible = true;
    resume();
  }
})();
