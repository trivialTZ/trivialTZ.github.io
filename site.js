// Folder links resolve to index.html on the web. Direct local previews need a filename.
if (location.protocol === "file:") {
  for (const link of document.querySelectorAll('a[href="./"], a[href^="./#"]')) {
    link.setAttribute("href", "index.html" + link.getAttribute("href").slice(2));
  }
}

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
