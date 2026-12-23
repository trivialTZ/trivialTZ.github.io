(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const orb = $(".orbit"),
    play = $("#transport"),
    slider = $("#epoch"),
    hint = $("#orient"),
    modelButtons = document.querySelectorAll(".presets button");
  const initialView = [-0.52, 0.34],
    motion = matchMedia("(prefers-reduced-motion: reduce)");
  const settings = [
    { om: 0.31, h0: 68, w0: -1, wa: 0 },
    { om: 0.316, h0: 67.24, w0: -0.727, wa: -1.05 },
  ];
  const models = settings.map((config) => window.CosmicModel({ ...config, s8: 0.8, ob: 0.049 }));
  // The change of sign of q = (1 + 3 w Ω_DE) / 2 marks the onset of acceleration.
  const onset = models.map((model, i) => {
    const { w0, wa } = settings[i];
    let lo = 0,
      hi = 1;
    for (let n = 0; n < 42; n++) {
      const s = model.atTime((lo + hi) * 0.5);
      if (1 + 3 * (w0 + wa * (1 - s.a)) * s.de > 0) lo = s.t;
      else hi = s.t;
    }
    return model.atTime((lo + hi) * 0.5);
  });
  const jump = $("#transition");
  jump.addEventListener("click", () => {
    stop();
    t = onset[current].t;
    schedule();
  });
  const draw = window.createField();
  const keys = ["constant", "evolving"],
    cache = {},
    requests = {};
  let current = 1,
    tracks = null,
    [yaw, pitch] = initialView,
    pointer = null,
    visible = true;
  let playing = !motion.matches && !navigator.connection?.saveData,
    t = playing ? 0 : 1,
    frame = 0,
    previous = 0;
  let speedX = 0,
    speedY = 0,
    manual = false;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const write = (selector, value) => {
    const el = $(selector);
    if (el.textContent !== value) el.textContent = value;
  };
  function button() {
    const icon = playing ? "pause" : t === 1 ? "again" : "play";
    play.dataset.icon = icon;
    const caption = { play: "Play expansion", pause: "Pause expansion", again: "Replay from redshift three" }[
      icon
    ];
    play.setAttribute("aria-label", caption);
    play.title = caption;
  }
  function readings(s) {
    const past = t === 1 ? "Today" : s.ago < 0.05 ? "<0.1 Gyr ago" : s.ago.toFixed(1) + " Gyr ago";
    write("#lookback", past);
    write("#redshift", s.z.toFixed(2));
    write("#scale-factor", s.a.toFixed(3));
    const delta = t - onset[current].t;
    const [title, caption] =
      Math.abs(delta) < 0.001
        ? [
            "Acceleration begins.",
            "Dark energy now offsets the deceleration caused by matter, even though matter still makes up most of the energy budget.",
          ]
        : delta < 0
          ? [
              "Expansion is slowing.",
              "Dark matter and ordinary matter dominate. As space expands, gravity pulls matter into the growing web of filaments.",
            ]
          : s.de < 0.5
            ? [
                "Expansion is accelerating.",
                "Dark energy has tipped the balance. The scale factor grows faster even as H(z), the fractional expansion rate, falls.",
              ]
            : [
                "Expansion is accelerating.",
                "Dark energy now dominates the energy budget. Gravity still draws matter into filaments, but structure grows more slowly.",
              ];
    write("#era", title);
    write("#era-copy", caption);
    write("#rate", s.H.toFixed(2));
    write("#now-rate", settings[current].h0.toFixed(2));
    write("#growth-value", s.fs8.toFixed(3));
    const pct = (v) => (v * 100).toFixed(1) + "%";
    for (const [id, val] of [
      ["dm", s.dm],
      ["ob", s.baryons],
      ["de", s.de],
    ]) {
      write("#" + id, pct(val));
      $(".fractions").style.setProperty("--" + id, val);
    }
    slider.value = Math.round(1000 * t);
    slider.style.setProperty("--at", t * 100 + "%");
    slider.setAttribute(
      "aria-valuetext",
      past +
        ", redshift " +
        s.z.toFixed(2) +
        ", expansion rate " +
        s.H.toFixed(2) +
        " kilometers per second per megaparsec, growth " +
        s.fs8.toFixed(3) +
        ", dark matter " +
        pct(s.dm) +
        ", ordinary matter " +
        pct(s.baryons) +
        ", dark energy " +
        pct(s.de),
    );
  }
  function schedule() {
    if (tracks && visible && !document.hidden && !frame) frame = requestAnimationFrame(paint);
  }
  function paint(now) {
    frame = 0;
    if (!visible || document.hidden) return;
    const dt = previous ? clamp((now - previous) * 0.001, 0, 0.1) : 0;
    previous = now;
    if (playing) {
      t = Math.min(1, t + dt / 20);
      if (!manual && !pointer) yaw += dt * 0.057;
      if (t === 1) {
        playing = false;
        button();
      }
    }
    if (!pointer) {
      yaw += dt * speedX;
      pitch = clamp(pitch + dt * speedY, -1.52, 1.52);
      const decel = Math.exp(-6 * dt);
      speedX *= decel;
      speedY *= decel;
    }
    const s = models[current].atTime(t);
    readings(s);
    draw(tracks, s.a, yaw, pitch);
    $(".poster").hidden = true;
    if (playing || Math.abs(speedX) + Math.abs(speedY) > 0.004) schedule();
    else previous = 0;
  }
  function stop() {
    playing = false;
    speedX = speedY = 0;
    previous = 0;
    button();
  }
  function reset() {
    [yaw, pitch] = initialView;
    manual = false;
    speedX = speedY = 0;
    hint.querySelector("span").textContent = "Drag to rotate";
    schedule();
  }
  function turn(x, y) {
    manual = true;
    yaw += x;
    pitch = clamp(pitch + y, -1.52, 1.52);
    hint.querySelector("span").textContent = "Reset view";
    schedule();
  }
  function toggle() {
    if (playing) stop();
    else {
      if (t === 1) t = 0;
      playing = true;
      previous = 0;
      button();
      schedule();
    }
  }
  slider.addEventListener("input", () => {
    t = slider.valueAsNumber / 1000;
    stop();
    schedule();
  });
  slider.addEventListener("keydown", (e) => {
    if (e.key === " ") {
      e.preventDefault();
      toggle();
    }
  });
  play.addEventListener("click", toggle);
  hint.addEventListener("click", reset);
  orb.addEventListener("keydown", (e) => {
    const action = { ArrowLeft: [-0.13, 0], ArrowRight: [0.13, 0], ArrowUp: [0, -0.13], ArrowDown: [0, 0.13] }[
      e.key
    ];
    if (action) {
      e.preventDefault();
      turn(...action);
    } else if (e.key === "Home") {
      e.preventDefault();
      reset();
    } else if (e.key === " ") {
      e.preventDefault();
      toggle();
    }
  });
  orb.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || pointer) return;
    orb.setPointerCapture(e.pointerId);
    pointer = e;
    speedX = speedY = 0;
  });
  orb.addEventListener("pointermove", (e) => {
    if (e.pointerId !== pointer?.pointerId) return;
    const f = 3.6 / orb.clientWidth,
      x = (e.clientX - pointer.clientX) * f,
      y = (e.clientY - pointer.clientY) * f;
    const dx = x * 0.94552 - y * 0.32557,
      dy = x * 0.32557 + y * 0.94552;
    const dt = Math.max(0.012, 0.001 * (e.timeStamp - pointer.timeStamp));
    if (!motion.matches) {
      speedX = clamp(dx / dt, -3, 3);
      speedY = clamp(dy / dt, -2, 2);
    }
    pointer = e;
    turn(dx, dy);
  });
  orb.addEventListener("lostpointercapture", (e) => {
    if (e.pointerId !== pointer?.pointerId) return;
    if (e.timeStamp - pointer.timeStamp > 75) speedX = speedY = 0;
    pointer = null;
    schedule();
  });
  function awake() {
    previous = 0;
    if (!visible || document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      return;
    }
    schedule();
  }
  if (window.IntersectionObserver)
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      awake();
    }).observe($(".cosmic"));
  new ResizeObserver(schedule).observe($(".cosmos"));
  window.addEventListener("resize", schedule);
  document.addEventListener("visibilitychange", awake);
  motion.addEventListener("change", () => {
    if (motion.matches) stop();
  });

  // Local data scripts also work when the downloaded site is opened via file://.
  globalThis.receiveTracks = (key, encoded) => {
    if (!keys.includes(key)) return;
    const raw = atob(encoded);
    if (raw.length !== 13 * 57344 * 4) return;
    const data = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) data[i] = raw.charCodeAt(i);
    cache[key] = data;
  };
  function load(key) {
    if (!requests[key])
      requests[key] = new Promise((resolve, reject) => {
        const el = document.createElement("script");
        el.src = "images/" + key + ".js";
        el.async = true;
        el.onload = () => {
          el.remove();
          if (cache[key]) resolve(cache[key]);
          else reject();
        };
        el.onerror = () => {
          el.remove();
          reject();
        };
        document.head.append(el);
      });
    return requests[key];
  }
  let pending = 1;
  async function choose(i) {
    pending = i;
    try {
      const next = await load(keys[i]);
      if (pending !== i) return;
      tracks = next;
      current = i;
      const marker = onset[i];
      jump.style.left = marker.t * 100 + "%";
      jump.title = "Jump to " + marker.ago.toFixed(1) + " billion years ago at z = " + marker.z.toFixed(2);
      jump.setAttribute("aria-label", jump.title + ", when acceleration begins");
      modelButtons.forEach((b, j) => b.setAttribute("aria-pressed", i === j));
      for (const el of [orb, play.closest(".clock"), hint, $(".models")]) el.hidden = false;
      button();
      schedule();
    } catch {
      delete requests[keys[i]];
      if (pending !== i) return;
      if (tracks) document.dispatchEvent(new CustomEvent("simulation-picked", { detail: current }));
      $(".description").textContent = "The simulation could not load. Reload the page to try again.";
    }
  }
  modelButtons.forEach((b, i) =>
    b.addEventListener("click", () => {
      document.dispatchEvent(new CustomEvent("simulation-picked", { detail: i }));
      choose(i);
    }),
  );
  document.addEventListener("model-picked", (event) => choose(event.detail));
  choose(1);
})();
