// Flat CPL background with matter, smooth dark energy and no radiation.
// ob and s8 are present-day illustration inputs, independent of the expansion model.
(() => {
  "use strict";
  const GYR = 977.7922216807892; // Mpc / (km/s) expressed in Julian Gyr
  const N = 512,
    start = -Math.log(4),
    dx = -start / N;

  // Cubic Hermite interpolation. The last two arguments are derivatives
  // multiplied by the width of the interval in the independent variable.
  function hermite(u, left, right, slope0, slope1) {
    const delta = right - left;
    return left + u * (slope0 + u * (3 * delta - 2 * slope0 - slope1 + u * (slope0 + slope1 - 2 * delta)));
  }

  window.CosmicModel = ({ om, h0, w0, wa, ob, s8 }) => {
    if (
      ![om, h0, w0, wa, ob, s8].every(Number.isFinite) ||
      !(om > 0 && om <= 1 && h0 > 0 && ob >= 0 && ob <= om && s8 >= 0)
    ) {
      throw new RangeError("Invalid cosmological model parameters");
    }
    // x = ln a, w(a) = w0 + wa(1-a). Fractions are relative to critical density at a.
    function background(x) {
      const a = Math.exp(x);
      const matterTerm = om / (a * a * a);
      const darkTerm = (1 - om) * Math.exp(-3 * (1 + w0 + wa) * x + 3 * wa * (a - 1));
      const E2 = matterTerm + darkTerm;
      const de = darkTerm / E2;
      const H = h0 * Math.sqrt(E2);
      return { H, de, matter: matterTerm / E2, dt: GYR / H, drag: 0.5 - 1.5 * (w0 + wa * (1 - a)) * de };
    }
    // Growing mode D ∝ a in the matter era. Primes denote d/d ln a.
    // General relativity gives D'' = 3 Ωm(a) D / 2 - (2 + H'/H) D'.
    const accel = (epoch, D, V) => 1.5 * epoch.matter * D - epoch.drag * V;
    const grid = [];
    let D = 1 / 1024,
      V = D,
      time = 0;
    let left = background(5 * start);
    for (let i = -4 * N; i <= N; i++) {
      if (i >= 0) grid.push({ D, V, slope: accel(left, D, V), time, dt: left.dt });
      if (i === N) break;
      const mid = background(start + (i + 0.5) * dx);
      const right = background(start + (i + 1) * dx);
      // Fourth-order Runge-Kutta, including cosmic time from z = 3 onward.
      const k1 = accel(left, D, V);
      const v2 = V + (dx * k1) / 2,
        k2 = accel(mid, D + (dx * V) / 2, v2);
      const v3 = V + (dx * k2) / 2,
        k3 = accel(mid, D + (dx * v2) / 2, v3);
      const v4 = V + dx * k3,
        k4 = accel(right, D + dx * v3, v4);
      D += (dx * (V + 2 * v2 + 2 * v3 + v4)) / 6;
      V += (dx * (k1 + 2 * k2 + 2 * k3 + k4)) / 6;
      if (i >= 0) time += (dx * (left.dt + 4 * mid.dt + right.dt)) / 6;
      left = right;
    }
    const span = grid[N].time,
      today = grid[N].D;

    function at(a) {
      a = Math.max(0.25, Math.min(1, a));
      const x = Math.log(a),
        index = (x - start) / dx;
      const i = Math.min(N - 1, Math.floor(index)),
        u = index - i;
      const lo = grid[i],
        hi = grid[i + 1];
      const elapsed = a === 1 ? span : hermite(u, lo.time, hi.time, lo.dt * dx, hi.dt * dx);
      const D = a === 1 ? 1 : hermite(u, lo.D, hi.D, lo.V * dx, hi.V * dx) / today;
      const V = hermite(u, lo.V, hi.V, lo.slope * dx, hi.slope * dx) / today;
      const { H, de, matter } = background(x);
      const baryons = matter * (ob / om);
      return {
        a,
        z: 1 / a - 1,
        t: elapsed / span,
        ago: span - elapsed,
        H,
        D,
        f: V / D,
        fs8: s8 * V,
        matter,
        baryons,
        dm: matter - baryons,
        de,
      };
    }

    // Invert elapsed cosmic time with a bounded lookup and dx/dt = H.
    function atTime(t) {
      if (t <= 0) return at(0.25);
      if (t >= 1) return at(1);
      const target = t * span;
      let l = 0,
        r = N;
      while (r - l > 1) {
        const i = (l + r) >> 1;
        if (grid[i].time < target) l = i;
        else r = i;
      }
      const lo = grid[l],
        hi = grid[r],
        dt = hi.time - lo.time;
      const shift = hermite((target - lo.time) / dt, 0, dx, dt / lo.dt, dt / hi.dt);
      const state = at(Math.exp(start + l * dx + shift));
      state.t = t;
      state.ago = (1 - t) * span;
      return state;
    }
    return { at, atTime, span };
  };
})();
