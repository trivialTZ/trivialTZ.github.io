// Local, deterministic models. See credits.html for assumptions and sources.
(() => {
  "use strict";
  const $ = (selector) => document.querySelector(selector);
  function show(...selectors) {
    selectors.forEach((sel) => $(sel).removeAttribute("hidden"));
  }

  function switcher(selector, update) {
    const buttons = Array.from($(selector).querySelectorAll("button"));
    buttons.forEach((b, i) =>
      b.addEventListener("click", () => {
        buttons.forEach((other) => other.setAttribute("aria-pressed", String(b === other)));
        update(i);
      }),
    );
    show(selector);
  }
  // Tang et al. (2026), abstract and Table 1. Cumulative, quality-selected counts.
  const forecasts = [
    ["0.06", "149", "358"],
    ["0.08", "368", "643"],
    ["0.10", "751", "1,055"],
  ];
  switcher(".limit", (i) => {
    const [limit, base, follow] = forecasts[i];
    $("#baseline").textContent = base;
    $("#followup").textContent = follow;
    $("#sn-total").textContent = "Usable Type Ia supernovae at z < " + limit + " in one simulated year.";
    $(".limit").setAttribute("aria-label", "Redshift limit. Baseline " + base + ", with twilight " + follow);
  });

  // A synthetic source behind a singular isothermal sphere and uniform convergence.
  const canvas = $(".lens-photo canvas");
  const kappa = $("#kappa");
  let drawId, flight;
  let offset = 1;
  const align = $("#align");
  // Translate the same background source through its own plane.
  function alignSource() {
    cancelAnimationFrame(flight);
    const from = offset;
    const target = align.getAttribute("aria-pressed") === "true" ? 1 : 0;
    align.setAttribute("aria-pressed", String(target === 0));
    align.textContent = target ? "Align the galaxies" : "Restore the offset";
    const start = performance.now();
    function step(now) {
      const t = matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 1
        : Math.min(1, Math.max(0, (now - start) / 860));
      offset = t === 1 ? target : from + (target - from) * t * t * (3 - 2 * t);
      redraw();
      if (t !== 1) flight = requestAnimationFrame(step);
    }
    flight = requestAnimationFrame(step);
  }
  function redraw() {
    const k = kappa.valueAsNumber / 100;
    const g = window.lensGeometry(k, offset);
    const dist = (Math.hypot(g[0] - g[2], g[1] - g[3]) * 1.68).toFixed(2);
    const passes = kappa.valueAsNumber >= 2;
    const sign = k < 0 ? "−" : k > 0 ? "+" : "";
    $("#convergence").textContent = "κ = " + sign + Math.abs(k).toFixed(2);
    $("#separation").textContent = dist + "″";
    const ring = offset === 0;
    const outcome = ring ? "Einstein ring" : passes ? "Passes the 1″ cut" : "Below the 1″ cut";
    $("#extent").textContent = ring ? "Ring diameter" : "Image separation";
    $("#qualifies").textContent = outcome;
    $(".lens-photo img").alt = ring
      ? "A blue Einstein ring around a model elliptical galaxy."
      : "Two arcs of one model galaxy around a foreground elliptical galaxy.";
    $("#qualifies").classList.toggle("below", !ring && !passes);
    kappa.setAttribute(
      "aria-valuetext",
      k.toFixed(2) +
        (ring
          ? ", Einstein ring diameter " + dist + " arcseconds"
          : ", separation " +
            dist +
            " arcseconds, " +
            (passes ? "passes" : "below") +
            " the one arcsecond cut"),
    );
    const circles = document.querySelectorAll(".measure-line circle");
    const line = $(".measure-line line");
    g.forEach((v, i) => {
      line.setAttribute(["x1", "y1", "x2", "y2"][i], v * 1000);
      circles[i >> 1].setAttribute(i % 2 ? "cy" : "cx", v * 1000);
    });
    window.renderLens(canvas, k, offset);
    show(".lens-photo canvas");
    $(".lens-photo img").style.opacity = 0;
  }
  if (window.renderLens && window.lensGeometry) {
    show(".adjust", "#align");
    align.addEventListener("click", alignSource);
    kappa.addEventListener("input", () => {
      cancelAnimationFrame(drawId);
      drawId = requestAnimationFrame(redraw);
    });
    if (window.IntersectionObserver) {
      const nearLens = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            nearLens.disconnect();
            redraw();
          }
        },
        { rootMargin: "350px 0px" },
      );
      nearLens.observe($(".lens"));
    } else redraw();
  }

  // Tang et al. (2025, ApJL), Table 2. All fits assume flat ΛCDM.
  // [central value, lower error, upper error], ordered as SNe, BAO, CMB.
  const cases = [
    {
      truth: 0.31,
      label: "Simulation with constant dark energy.",
      data: [
        [0.31, 0.011, 0.011],
        [0.311, 0.019, 0.019],
        [0.31, 0.012, 0.012],
      ],
    },
    {
      truth: 0.316,
      label: "Simulation with evolving dark energy.",
      data: [
        [0.35, 0.011, 0.011],
        [0.281, 0.016, 0.019],
        [0.315, 0.012, 0.012],
      ],
    },
    {
      truth: null,
      label: "Observations from DES-SN5YR, DESI Year 1 BAO and Planck 2018.",
      data: [
        [0.353, 0.017, 0.017],
        [0.295, 0.015, 0.015],
        [0.315, 0.007, 0.007],
      ],
    },
  ];
  const pct = (n) => ((n - 0.25) / 0.15) * 100 + "%";
  function fit(i) {
    const { truth, label, data } = cases[i];
    const summary = label + (truth ? " Dashed line at the input Ωₘ = " + truth.toFixed(3) + "." : "");
    $("#scenario").textContent = summary;
    const reference = $(".truth");
    reference.hidden = truth === null;
    if (truth) reference.style.left = pct(truth);
    const words = [];
    document.querySelectorAll(".fit").forEach((row, j) => {
      const [value, minus, plus] = data[j];
      row.style.setProperty("--lo", pct(value - minus));
      row.style.setProperty("--hi", pct(value + plus));
      row.style.setProperty("--mid", pct(value));
      row.querySelector("b").textContent = value.toFixed(3);
      const interval =
        minus === plus ? " ± " + plus.toFixed(3) : " +" + plus.toFixed(3) + " −" + minus.toFixed(3);
      row.title = row.querySelector("span").textContent + " " + value.toFixed(3) + interval;
      words.push(row.title);
    });
    $(".density-plot").setAttribute("aria-label", summary + " " + words.join(", "));
  }
  switcher(".mock", (i) => {
    fit(i);
    if (i < 2) document.dispatchEvent(new CustomEvent("model-picked", { detail: i }));
  });
  document.addEventListener("simulation-picked", ({ detail: i }) => {
    document
      .querySelectorAll(".mock button")
      .forEach((button, j) => button.setAttribute("aria-pressed", i === j));
    fit(i);
  });
  fit(1);
})();
