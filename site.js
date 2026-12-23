const menu = document.querySelector("#menu");
const nav = document.querySelector("#nav");
menu.hidden = false;

function setMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("open", open);
}
menu.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
document.addEventListener("click", (event) => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    setMenu(false);
    menu.focus();
  }
});
document.querySelector("[data-print]")?.addEventListener("click", () => window.print());

const viewer = document.querySelector("#supernova");
if (viewer?.showModal) {
  document.querySelectorAll("[data-inspect]").forEach((trigger) => {
    trigger.setAttribute("aria-haspopup", "dialog");
    trigger.addEventListener("click", (event) => {
      event.preventDefault();
      viewer.showModal();
    });
  });
  viewer.querySelector(".close").addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", (event) => {
    if (event.target === viewer) viewer.close();
  });
}

// Static decorative stars around the Hubble photograph.
const sky = document.querySelector(".sky");
if (sky) {
  const canvas = document.createElement("canvas");
  sky.append(canvas);
  const galaxy = document.querySelector(".galaxy");
  function drawSky() {
    const scale = Math.min(window.devicePixelRatio, 2);
    const w = sky.clientWidth,
      h = sky.clientHeight;
    canvas.width = w * scale;
    canvas.height = h * scale;
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);
    // Keep the decorative stars outside the Hubble field at every screen size.
    const frame = sky.getBoundingClientRect();
    const photo = galaxy.getBoundingClientRect();
    const cx = photo.left - frame.left + photo.width / 2;
    const cy = photo.top - frame.top + photo.height / 2;
    const limit = photo.width * 0.48;
    let seed = 1994;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < (w * h) / 950; i++) {
      const x = random() * w,
        y = random() * h,
        r = 0.3 + Math.pow(random(), 6) * 0.95;
      if (Math.hypot(x - cx, y - cy) < limit) continue;
      ctx.fillStyle = i % 3 ? "#ecf2ff" : "#9da8ec";
      ctx.globalAlpha = (random() * 0.6 + 0.13) * (x < w * 0.45 ? 0.55 : 1);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  drawSky();
  new ResizeObserver(drawSky).observe(sky);
}
