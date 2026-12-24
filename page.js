// The page around the 3D: languages, and going from one project to the next by scrolling.
const root = document.documentElement, worlds = document.getElementById("worlds"), world = document.getElementById("world"), next = document.getElementById("next");
const PROJECTS = [ // in the order of the page: the name behind the cube, and the colour of the browser's bar
  { id: "tower-monster", name: "Tower Monster", big: "TOWER<br>MONSTER", sky: "#6b3fe0" },
  { id: "elliot", name: "Elliot", big: "ELLIOT", sky: "#22a7f5" },
  { id: "eli5", name: "eli5", big: "ELI5", sky: "#ffb800" },
];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, tabs = [...document.querySelectorAll("#nav a")];

// ---- Which project the page is about ----
let current = -1;
const setProject = (i) => {
  if (i === current) return;
  current = i; const p = PROJECTS[i], after = PROJECTS[i + 1];
  worlds.dataset.on = p.id;
  document.getElementById("name").innerHTML = p.big;
  document.querySelectorAll(".say").forEach((a) => a.classList.toggle("on", a.dataset.id === p.id));
  tabs.forEach((a, n) => a.setAttribute("aria-current", n === i));
  document.querySelector('meta[name="theme-color"]').content = p.sky;
  root.style.background = p.sky; // seen when a phone bounces past the top
  next.classList.toggle("off", !after); if (after) label(after);
};
const label = (after) => (next.firstElementChild.textContent = (root.lang === "fr" ? "Suivant : " : "Next: ") + after.name);

// ---- English by default; French when chosen, and remembered ----
const store = { get: () => { try { return localStorage.getItem("meebits-studio-lang"); } catch { return null; } }, set: (l) => { try { localStorage.setItem("meebits-studio-lang", l); } catch {} } };
const langs = document.querySelectorAll(".lang button");
const apply = (l) => {
  root.lang = l;
  document.querySelectorAll("[data-en]").forEach((el) => (el.textContent = el.dataset[l]));
  langs.forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === l));
  if (PROJECTS[current + 1]) label(PROJECTS[current + 1]);
};
langs.forEach((b) => (b.onclick = () => { store.set(b.dataset.lang); apply(b.dataset.lang); }));
apply(store.get() === "fr" ? "fr" : "en");

// ---- Scrolling: one screen per project. progress() is 0 on the first, 1 on the second, 1.5 halfway to the third ----
const step = () => Math.max(1, (worlds.offsetHeight - Math.min(world.offsetHeight, innerHeight)) / (PROJECTS.length - 1));
const progress = () => Math.min(PROJECTS.length - 1, Math.max(0, scrollY / step()));
const go = (i, jump) => { i = Math.min(PROJECTS.length - 1, Math.max(0, i)); goal = i; scrollTo({ top: Math.round(i * step()), behavior: jump || calm ? "instant" : "smooth" }); };
let goal = null, rest = 0, idle = 0, touching = false;
const scrolled = () => {
  if (!root.classList.contains("live")) return;
  const p = progress(), i = Math.round(p); world.style.setProperty("--off", p - i);
  if (i !== current) { setProject(i); try { history.replaceState(null, "", i ? "#" + PROJECTS[i].id : location.pathname); } catch {} }
  clearTimeout(idle); idle = setTimeout(settle, 130);
};
// When the scrolling stops between two projects, finish the move, in the direction it was going.
const settle = () => {
  if (touching) return; const p = progress(), i = Math.round(p);
  if (scrollY > (PROJECTS.length - 1) * step() + 2) { rest = PROJECTS.length - 1; goal = null; return; } // on the way to the bottom of the page
  if (Math.abs(p - i) < 0.01) { rest = i; goal = null; return; }
  if (calm) return;
  const moved = p - rest; go(goal ?? (Math.abs(moved) < 0.04 ? rest : moved > 0 ? Math.ceil(p) : Math.floor(p)));
};
addEventListener("scroll", scrolled, { passive: true });
for (const type of ["wheel", "touchstart"]) addEventListener(type, () => (goal = null), { passive: true });
addEventListener("touchstart", () => (touching = true), { passive: true });
for (const type of ["touchend", "touchcancel"]) addEventListener(type, (e) => { touching = e.touches.length > 0; clearTimeout(idle); idle = setTimeout(settle, 130); }, { passive: true });

tabs.forEach((a, i) => a.addEventListener("click", (e) => { e.preventDefault(); go(i); }));
next.onclick = () => go(current + 1);
addEventListener("keydown", (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !root.classList.contains("live")) return;
  const way = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key], from = goal ?? current, last = PROJECTS.length - 1;
  if (!way || (way > 0 && from === last) || scrollY > last * step() + 2) return; // past the projects, the keys scroll as usual
  e.preventDefault(); go(from + way);
});
const fromHash = (jump) => { const i = PROJECTS.findIndex((p) => "#" + p.id === location.hash); if (i >= 0) go(i, jump); };
addEventListener("hashchange", () => fromHash(false));
let width = innerWidth; addEventListener("resize", () => { if (innerWidth !== width) { width = innerWidth; if (scrollY <= (PROJECTS.length - 1) * step() + 2) go(current, true); } });

setProject(0); fromHash(true); scrolled();
window.studioPage = { PROJECTS, go, progress, calm, get current() { return current; } };
// If the 3D cannot start, show the plain cards.
if (root.classList.contains("live")) import("/scene.js").catch((e) => { console.warn(e); root.classList.remove("live"); });
