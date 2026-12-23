/* A spherical isothermal lens with a uniform external convergence.
   Both galaxies are synthetic. Coordinates and deflections are in arcseconds. */
(() => {
  "use strict";
  const field = 1.68,
    b = 0.49,
    bx = 0.064,
    by = -0.043;
  const side = 448,
    span = 0.56;
  const storage = new WeakMap();
  let source;

  // Image locations of the source nucleus, or opposite ends of the ring at zero offset. The y axis runs down the canvas.
  window.lensGeometry = (kappa = 0.06, offset = 1) => {
    const f = field * (1 - kappa),
      a = b / Math.hypot(bx, by);
    const image = (sign) => [0.5 + (bx * (offset + sign * a)) / f, 0.5 + (by * (offset + sign * a)) / f];
    return [...image(1), ...image(-1)];
  };

  function random(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) | 0;
      return (seed >>> 0) / 4294967296;
    };
  }
  const clip = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);
  const smooth = (t) => t * t * (3 - 2 * t);
  const fade = (t) => smooth(clip(t));
  const mix = (a, b, f) => a + (b - a) * f;
  const noise = (() => {
    const rng = random(4526);
    const grid = Float32Array.from({ length: 65536 }, () => rng() - 0.5);
    return (x, y) => {
      const ix = Math.floor(x),
        iy = Math.floor(y);
      const a = ix & 255,
        c = (ix + 1) & 255;
      const j = (iy & 255) << 8,
        k = ((iy + 1) & 255) << 8;
      const f = smooth(x - ix);
      return mix(mix(grid[j + a], grid[j + c], f), mix(grid[k + a], grid[k + c], f), smooth(y - iy));
    };
  })();

  // Populate a fixed, unlensed source plane. Spiral structure, dust and knots
  // of blue stars are mapped together so the two arcs share the same features.
  function makeSource() {
    const rgb = new Float32Array(3 * side * side);
    const rng = random(1994);
    const angle = 1.36,
      co = Math.cos(angle),
      si = Math.sin(angle),
      q = 0.65;
    const pitch = (r) => 2.75 * Math.log(1 + r / 0.023) + 0.52;
    for (let j = 0; j < side; ++j)
      for (let i = 0; i < side; ++i) {
        const x = (i / (side - 1) - 0.5) * span,
          y = (j / (side - 1) - 0.5) * span;
        const u = x * co + y * si,
          v = (y * co - x * si) / q;
        const r = Math.sqrt(u * u + v * v);
        const t = Math.atan2(v, u) - pitch(r);
        const grains =
          1.1 * noise(33 * u, 33 * v) +
          0.8 * noise(71 * u, 71 * v) +
          0.61 * noise(175 * u, 175 * v) +
          0.4 * noise(430 * u, 430 * v);
        const arm = 0.5 + 0.5 * Math.cos(2 * t + 0.75 * grains);
        const dust = 0.5 + 0.5 * Math.sin(2 * t + 2 * grains);
        const stars = 0.36 * Math.exp(-r / 0.032 + 2.1 * grains - 1.4 * dust) * (0.13 + 2.5 * arm ** 6);
        const disk = 0.037 * Math.exp(-r / 0.045 - 0.45 * dust);
        const bulge = 3.8 * Math.exp(-Math.sqrt(x * x + y * y) / 0.0028);
        const edge = fade((0.27 - r) / 0.065);
        const p = 3 * (j * side + i);
        rgb[p] = edge * (0.16 * stars + 0.45 * disk + 0.89 * bulge);
        rgb[p + 1] = edge * (0.62 * stars + 0.52 * disk + 0.88 * bulge);
        rgb[p + 2] = edge * (1.34 * stars + 1.09 * disk + 0.96 * bulge);
      }
    for (let n = 0; n < 1400; ++n) {
      const r = 0.012 - 0.028 * Math.log(1 - 0.984 * rng());
      const angle = pitch(r) + Math.PI * (n % 2) + (rng() - 0.5) * (n < 250 ? 1.36 : 2.6);
      const u = r * Math.cos(angle),
        v = r * q * Math.sin(angle);
      const cx = (0.5 + (u * co - v * si) / span) * (side - 1);
      const cy = (0.5 + (u * si + v * co) / span) * (side - 1);
      const radius = 0.69 + 3.5 * rng() ** 4;
      const power = (n < 44 ? 2.3 : 0.145) * (0.015 + rng() ** 3) * Math.exp(-r / 0.105);
      const cold = rng() ** 0.43;
      const bounds = Math.ceil(radius * 3.2);
      for (let j = Math.floor(cy) - bounds; j <= cy + bounds; ++j)
        for (let i = Math.floor(cx) - bounds; i <= cx + bounds; ++i) {
          const value = power * Math.exp((-0.5 * ((i - cx) ** 2 + (j - cy) ** 2)) / (radius * radius));
          const p = 3 * (j * side + i);
          rgb[p] += value * (1.43 - 1.42 * cold);
          rgb[p + 1] += value * (0.69 + 0.27 * cold);
          rgb[p + 2] += value * (0.15 + 2.1 * cold);
        }
    }
    // Compact, loosely clustered star-forming regions distributed along the arms.
    for (let arm = 0; arm < 18; arm++) {
      const a = 0.035 + rng() * 0.102;
      const t = pitch(a) + Math.PI * (arm % 2) + (rng() - 0.5);
      const u = a * Math.cos(t),
        v = a * q * Math.sin(t);
      const x = (0.5 + (u * co - v * si) / span) * (side - 1);
      const y = (0.5 + (u * si + v * co) / span) * (side - 1);
      const amp = 0.035 + rng() ** 2 * 0.26;
      const color = rng();
      for (let spot = 0; spot < 40; ++spot) {
        const d = rng() ** 1.5 * 13,
          t = rng() * 6.283;
        const cx = x + d * Math.cos(t),
          cy = y + d * Math.sin(t);
        const sigma = 0.62 + 2.5 * rng() ** 4;
        const peak = amp * (0.02 + rng() ** 3);
        const bounds = Math.ceil(sigma * 3);
        for (let j = Math.floor(cy) - bounds; j <= cy + bounds; ++j)
          for (let i = Math.floor(cx) - bounds; i <= cx + bounds; ++i) {
            const value = peak * Math.exp((-0.5 * ((i - cx) ** 2 + (j - cy) ** 2)) / (sigma * sigma));
            const p = 3 * (j * side + i);
            rgb[p] += value * (0.13 + 0.27 * color);
            rgb[p + 1] += value * (1.1 - 0.6 * color);
            rgb[p + 2] += value * 1.6;
          }
      }
    }
    return rgb;
  }

  // Keep fixed deflections and foreground light out of the interaction loop.
  function prepare(canvas) {
    const n = canvas.width;
    const ctx = canvas.getContext("2d");
    const pixels = ctx.createImageData(n, n);
    const fixed = new Float32Array(n * n * 4);
    const rng = random(5375);
    const bright = new Float32Array(n * n);
    for (let j = 0; j < n; ++j)
      for (let i = 0; i < n; ++i) {
        const x = ((i + 0.5) / n - 0.5) * field,
          y = ((j + 0.5) / n - 0.5) * field;
        const r = Math.sqrt(x * x + y * y);
        const u = 0.8 * x + 0.6 * y,
          v = (0.8 * y - 0.6 * x) / 0.735;
        const re = Math.sqrt(u * u + v * v + 0.00014);
        const p = 4 * (j * n + i);
        const structure =
          0.16 * noise(14 * u, 14 * v) + 0.1 * noise(45 * u, 45 * v) + 0.095 * noise(105 * u, 105 * v);
        fixed[p] = b / Math.max(1e-9, r);
        fixed[p + 1] = 0.195 * Math.exp(-5.4 * (Math.cbrt(re / 0.112) - 1) + structure);
        fixed[p + 2] = fade((0.5 - r / field) / 0.088);
        fixed[p + 3] = 7 * (rng() + rng() + rng() - 1.5) + 5 * noise(200 * x, 200 * y);
        pixels.data[p + 3] = 255;
      }
    // A few unresolved point sources associated with the foreground.
    const points = random(9401);
    for (let j = 0; j < 190; ++j) {
      const angle = points() * Math.PI * 2;
      const r = (0.04 + 0.46 * points()) * n;
      const cx = n / 2 + r * Math.cos(angle),
        cy = n / 2 + r * Math.sin(angle);
      const radius = n * (0.0009 + 0.0023 * points() ** 3);
      const peak = 0.022 * points() ** 6 + 0.002;
      const reach = Math.ceil(7 * radius);
      for (let y = Math.max(0, Math.floor(cy) - reach); y <= cy + reach && y < n; ++y)
        for (let x = Math.max(0, Math.floor(cx) - reach); x <= cx + reach && x < n; ++x) {
          const d = ((x - cx) ** 2 + (y - cy) ** 2) / (radius * radius);
          bright[n * y + x] += peak * (Math.exp(-d / 2) + 0.09 * Math.exp(-d / 13));
        }
    }
    const scene = { n, ctx, pixels, fixed, bright };
    storage.set(canvas, scene);
    return scene;
  }

  function sample(rgb, p, f, g) {
    const j = p + 3 * side;
    return mix(mix(rgb[p], rgb[p + 3], f), mix(rgb[j], rgb[j + 3], f), g);
  }
  const lut = Float32Array.from({ length: 65536 }, (_, i) => {
    const f = Math.asinh(i / 240);
    return 1 - Math.exp(-0.43 * f);
  });
  const tone = (flux) => lut[Math.min(65535, (flux * 8192) | 0)];

  window.renderLens = (canvas, kappa = 0.06, offset = 1) => {
    if (!source) source = makeSource();
    const cached = storage.get(canvas);
    const { n, ctx, pixels, fixed, bright } = cached?.n === canvas.width ? cached : prepare(canvas);
    const data = pixels.data,
      scale = (side - 1) / span;
    for (let j = 0; j < n; ++j) {
      const y = ((j + 0.5) / n - 0.5) * field;
      for (let i = 0; i < n; ++i) {
        const p = 4 * (j * n + i);
        const x = ((i + 0.5) / n - 0.5) * field;
        const stretch = 1 - kappa - fixed[p];
        // β = (1 − κ)θ − b θ/|θ|. No extra magnification of surface brightness.
        const sx = (x * stretch - offset * bx + span / 2) * scale;
        const sy = (y * stretch - offset * by + span / 2) * scale;
        const lens = fixed[p + 1];
        const points = bright[p / 4];
        let r = 1.41 * lens + 1.16 * points,
          g = 0.64 * lens + points,
          blue = 0.29 * lens + 0.93 * points;
        if (sx >= 0 && sy >= 0 && sx < side - 1 && sy < side - 1) {
          const u = sx | 0,
            v = sy | 0,
            f = sx - u,
            h = sy - v;
          const k = 3 * (v * side + u);
          r += sample(source, k, f, h);
          g += sample(source, k + 1, f, h);
          blue += sample(source, k + 2, f, h);
        }
        const edge = fixed[p + 2],
          grain = fixed[p + 3];
        data[p] = edge * (255 * tone(r) + grain);
        data[p + 1] = edge * (255 * tone(g) + grain);
        data[p + 2] = edge * (255 * tone(blue) + grain);
      }
    }
    ctx.putImageData(pixels, 0, 0);
  };
})();
