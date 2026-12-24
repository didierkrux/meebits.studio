// The ice cubes on the page: one per project, each holding the project's little world and its star.
// Tap a cube for snow, drag it to spin it, shake it hard to break the ice, tap the star to hear it.
import { T, star, sword, iceCube, SIDE, placeTower, placeClass, placeEth } from "/lib.js";

const $ = (s) => document.querySelector(s), world = $("#world"), canvas = $("#cube"), bubble = $("#bubble");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, xmas = [11, 0].includes(new Date().getMonth());
const FRONT = -0.5; // the angle the cubes rest at
let GAP = 8.4; // the distance between two cubes, more on wide screens so the next one stays out of sight
const PROJECTS = [
  { id: "tower-monster", floor: 0xe9e4f5, place: placeTower, at: [0.1, 0.95], mood: "hero", says: { en: ["En garde!", "To the top!", "Monsters? Easy."], fr: ["En garde !", "Tout en haut !", "Des monstres ? Facile."] } },
  { id: "elliot", floor: 0x8fdc78, place: placeClass, at: [-0.95, 0.95], mood: "teach", says: { en: ["Hello!", "Bonjour !", "¡Hola!"], fr: ["Hello!", "Bonjour !", "¡Hola!"] } },
  { id: "eli5", floor: 0xfff0b0, place: placeEth, at: [0.3, 1.05], mood: "think", says: { en: ["Good question!", "Imagine a big notebook…", "Why? Let me show you."], fr: ["Bonne question !", "Imagine un grand cahier…", "Pourquoi ? Je te montre."] } },
];

const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
let ratio = Math.min(devicePixelRatio, 2);
const s = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, 0.1, 90);
s.add(new T.HemisphereLight(0xffffff, 0xcfd8ff, 1.9));
const sun = new T.DirectionalLight(0xfff0d8, 2.4); sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 6, bottom: -4 }); sun.shadow.bias = -0.0006; s.add(sun, sun.target);
const ground = new T.Mesh(new T.PlaneGeometry(80, 40), new T.ShadowMaterial({ opacity: 0.2, color: 0x1b1740 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.01; ground.receiveShadow = true; s.add(ground);
await Promise.all(["900 20px Unbounded", "700 20px Unbounded"].map((f) => document.fonts.load(f).catch(() => 0)));

// ---- Build ----
const iceM = new T.MeshStandardMaterial({ color: 0xe2f6ff, transparent: true, opacity: 0.72, roughness: 0.05, flatShading: true });
const cubes = PROJECTS.map((p, i) => {
  const g = new T.Group(), body = new T.Group(), ice = iceCube(p.floor), place = p.place({ xmas }); g.position.x = i * GAP; g.add(body); body.add(ice.g);
  place.position.y = 0.3; place.scale.setScalar(0.94); body.add(place); s.add(g);
  const shards = Array.from({ length: 34 }, () => { const m = new T.Mesh(new T.TetrahedronGeometry(0.16 + Math.random() * 0.3), iceM); m.visible = false; m.castShadow = true; m.userData.v = new T.Vector3(); g.add(m); return m; });
  return { ...p, g, body, ice, place, shards, k: null, yaw: FRONT, to: FRONT, energy: 0, broke: 0, glad: 0, grow: 1, freed: false, line: 0, pop: 0, home: new T.Vector3(p.at[0], 0.3, p.at[1]) };
});
const join = async (c) => { const k = await star(c.id); if (c.id === "tower-monster") k.hold(sword()); k.mood = c.mood; k.g.position.copy(c.home); k.g.scale.setScalar(calm ? 1 : 0.001); c.body.add(k.g);
  k.hit = new T.Mesh(new T.BoxGeometry(0.9, 1.7, 0.8), new T.MeshBasicMaterial({ visible: false })); k.hit.position.y = 0.8; k.g.add(k.hit); for (let n = 0; n < 30; n++) k.update(0.05); c.k = k; };
// Every flake of the page-wide storm that rewards freeing all three stars
const STORM = 420, storm = new T.InstancedMesh(new T.BoxGeometry(0.09, 0.09, 0.09), new T.MeshBasicMaterial({ color: 0xffffff }), STORM), drops = Array.from({ length: STORM }, () => new T.Vector3((Math.random() - 0.5) * 18, Math.random() * 11 - 2, Math.random() * 9 - 4)); storm.frustumCulled = false; storm.visible = false; s.add(storm);

// ---- Moving between projects ----
let cur = 0, x = 0, t = 0, blizzard = 0, talk = 0;
const nav = [...document.querySelectorAll("#nav a")], says = [...document.querySelectorAll(".say")];
const show = (i, jump) => { cur = (i + PROJECTS.length) % PROJECTS.length; const id = PROJECTS[cur].id; if (jump || calm) x = cur * GAP; hush(); window.setProject(id); };
nav.forEach((a, i) => a.addEventListener("click", (e) => { e.preventDefault(); show(i); history.replaceState(null, "", "#" + PROJECTS[i].id); }));
addEventListener("keydown", (e) => { if (e.altKey || e.ctrlKey || e.metaKey) return; if (e.key === "ArrowRight") show(cur + 1); if (e.key === "ArrowLeft") show(cur - 1); });
addEventListener("hashchange", () => { const i = PROJECTS.findIndex((p) => "#" + p.id === location.hash); if (i >= 0) show(i); });
const first = PROJECTS.findIndex((p) => "#" + p.id === location.hash); show(Math.max(0, first), true);

// ---- Playing with the cube ----
const speak = (c) => { const L = c.says[document.documentElement.lang] ?? c.says.en; bubble.textContent = L[c.line++ % L.length]; bubble.classList.add("on"); talk = 2.4; };
function hush() { talk = 0; bubble.classList.remove("on"); }
const shake = (n = 1) => { const c = cubes[cur]; if (c.broke) { c.glad = 1; return; } c.energy += n; c.ice.stir(Math.min(1, 0.55 + n * 0.45)); if (c.energy > 3.2) crackOpen(c); };
const crackOpen = (c) => { c.broke = 7; c.energy = 0; c.freed = true; for (const m of c.shards) { m.visible = true; m.position.set((Math.random() - 0.5) * SIDE, Math.random() * SIDE, (Math.random() - 0.5) * SIDE); m.userData.v.set(m.position.x * 1.7, 1.5 + Math.random() * 2.5, m.position.z * 1.4 + 1); } if (c.k) speak(c);
  if (cubes.every((q) => q.freed)) { blizzard = 14; cubes.forEach((q) => (q.freed = false)); } };
const ray = new T.Raycaster(), ptr = new T.Vector2(0, 0); let drag = null, over = false;
const aim = (e) => { const b = canvas.getBoundingClientRect(); ptr.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2); ray.setFromCamera(ptr, cam); const c = cubes[cur]; if (c.k && ray.intersectObject(c.k.hit).length) return "star"; const box = new T.Box3(new T.Vector3(c.g.position.x - 2.1, 0, -2.1), new T.Vector3(c.g.position.x + 2.1, SIDE, 2.1)); return ray.ray.intersectsBox(box) ? "cube" : ""; };
canvas.addEventListener("pointerdown", (e) => { const on = aim(e); drag = { on, x0: e.clientX, x: e.clientX, far: 0, dir: 0, turns: 0, time: e.timeStamp, touch: e.pointerType !== "mouse" }; });
addEventListener("pointermove", (e) => {
  if (!drag) { if (e.pointerType === "mouse") { const on = e.target === canvas ? aim(e) : ""; canvas.style.cursor = on === "star" ? "pointer" : on ? "grab" : ""; if (on && !over) cubes[cur].energy = Math.max(cubes[cur].energy, 0.35); over = !!on; ptr.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); } return; }
  const d = e.clientX - drag.x; if (Math.abs(d) > 4) { const dir = Math.sign(d); if (drag.dir && dir !== drag.dir) { drag.turns++; if (drag.on) shake(0.6); } drag.dir = dir; } if (Math.abs(d) < 1) return; drag.x = e.clientX; drag.far += Math.abs(d); if (drag.on) { cubes[cur].to += d * 0.009; canvas.style.cursor = "grabbing"; } });
const drop = (e) => { if (!drag) return; const c = cubes[cur], net = e.clientX - drag.x0, d = drag; drag = null; canvas.style.cursor = ""; c.to = FRONT + Math.round((c.to - FRONT) / (2 * Math.PI)) * 2 * Math.PI; if (e.type === "pointercancel") return;
  if (d.far < 8) { if (d.on === "star") { c.glad = 1.6; speak(c); } else if (d.on) shake(1); } else if (d.touch && !d.turns && Math.abs(net) > 55 && e.timeStamp - d.time < 900) show(cur + (net < 0 ? 1 : -1)); };
addEventListener("pointerup", drop); addEventListener("pointercancel", drop);
// Phones that allow it without asking: shake the phone, shake the cube
if (window.DeviceMotionEvent && !DeviceMotionEvent.requestPermission && !calm) { let last = 0; addEventListener("devicemotion", (e) => { const a = e.acceleration; if (!a || performance.now() - last < 160) return; if (Math.hypot(a.x, a.y, a.z) > 15) { last = performance.now(); shake(0.6); } }); }

// ---- Fitting the screen: tall screens stack the name, the cube and the text; wide ones put the text beside the cube ----
let tall = false, dist = 14; const size = () => { const w = world.clientWidth, h = world.clientHeight, a = w / h, F = 2 * Math.tan((12 * Math.PI) / 180); r.setPixelRatio(ratio); r.setSize(w, h, false); cam.aspect = a; tall = a < 1;
  if (tall) { // the cube takes the room left between the name (two lines at most) and the longest text
    const top = $("#name").offsetTop + 1.72 * Math.min(0.15 * w, 0.076 * h) - 8, bottom = Math.min(...says.map((el) => el.offsetTop)), unit = Math.min(w / 5.3, Math.max(150, bottom - top) / 5.15);
    dist = h / unit / F; cam.setViewOffset(w, h, 0, h / 2 - (top + bottom) / 2, w, h); } else { dist = Math.max(14.2, 2.5 / Math.max(0.1, 0.56 - (h < 520 ? 270 : 345) / w) / (F * a)); cam.setViewOffset(w, h, -0.06 * w, 0, w, h); } cam.updateProjectionMatrix();
  const was = GAP; GAP = Math.max(8.4, dist * F * a * 0.62 + 3.2); x *= GAP / was; cubes.forEach((c, i) => (c.g.position.x = i * GAP)); };
addEventListener("resize", size); size(); new MutationObserver(size).observe(document.documentElement, { attributeFilter: ["lang"] });

// ---- Every frame ----
const M = new T.Matrix4(), v = new T.Vector3(), goal = new T.Vector3();
function tick(dt) {
  t += dt; const e = 1 - Math.exp(-dt * 5); x += (cur * GAP - x) * e; const ty = tall ? 1.72 : 1.55; cam.position.set(x, ty + dist * 0.255, dist * 0.967); cam.lookAt(x, ty, 0); sun.position.set(x - 4, 9, 8); sun.target.position.set(x, 0, 0);
  cubes.forEach((c, i) => { c.g.visible = Math.abs(i * GAP - x) < GAP * 1.2; if (!c.g.visible) return;
    c.energy = Math.max(0, c.energy - dt * 0.5); c.glad = Math.max(0, c.glad - dt); const was = c.broke; c.broke = Math.max(0, c.broke - dt); if (was && !c.broke) c.grow = 0; c.grow = Math.min(1, c.grow + dt * 1.6);
    c.yaw += (c.to - c.yaw) * (1 - Math.exp(-dt * 7)); c.body.rotation.y = c.yaw + (calm ? 0 : Math.sin(t * 0.6 + i) * 0.05 + (drag ? 0 : ptr.x * 0.1)); const j = c.broke || calm ? 0 : Math.min(1, c.energy) * 0.045; c.body.position.set(Math.sin(t * 43) * j, 0, Math.cos(t * 37) * j);
    c.ice.shell.visible = !c.broke; c.ice.shell.scale.y = 0.02 + 0.98 * (1 - Math.pow(1 - c.grow, 3)); c.ice.crack.opacity = T.MathUtils.clamp((c.energy - 1.3) / 1.7, 0, 0.9); c.ice.update(dt);
    if (c.k) { const k = c.k, out = c.broke > 0.8; c.pop = Math.min(1, c.pop + dt * 2.2); if (!calm) k.g.scale.setScalar(Math.max(0.001, 1 - Math.pow(1 - c.pop, 3))); goal.set(c.home.x + (out ? 0.3 : 0), out ? 0 : c.home.y, c.home.z + (out ? 1.5 : 0)); k.g.position.lerp(goal, e); k.mood = c.broke || blizzard ? "dance" : c.glad || c.energy > 0.7 ? "cheer" : c.mood; k.look.y = T.MathUtils.clamp(ptr.x * 0.6 - c.yaw * 0.4, -0.7, 0.7); k.look.x = -ptr.y * 0.15; if (!calm || c.broke || c.glad || c.energy > 0.7) k.update(dt); }
    for (const m of c.shards) if (m.visible) { const u = m.userData.v; u.y -= dt * 7; m.position.addScaledVector(u, dt); if (m.position.y < 0.12) { m.position.y = 0.12; u.multiplyScalar(0.3); u.y = 0; } else { m.rotation.x += dt * 4; m.rotation.z += dt * 3; } m.scale.setScalar(Math.min(1, c.broke)); if (!c.broke) m.visible = false; }
    if (!calm) { c.place.userData.hop?.forEach((h, q) => (h.position.y = Math.abs(Math.sin(t * (c.broke ? 6 : 3) + q)) * (c.broke ? 0.2 : 0.09))); if (c.place.userData.spin) c.place.userData.spin.rotation.y = t * (c.broke ? 4 : 0.8); } });
  blizzard = Math.max(0, blizzard - dt); storm.visible = blizzard > 0; if (storm.visible) { drops.forEach((d, n) => { d.y -= dt * (1.4 + (n % 5) * 0.3); d.x += Math.sin(t + n) * dt * 0.5; if (d.y < -2) d.y += 11; M.identity().setPosition(d.x + x, d.y, d.z); storm.setMatrixAt(n, M); }); storm.instanceMatrix.needsUpdate = true; }
  if (talk) { talk = Math.max(0, talk - dt); if (!talk) hush(); const c = cubes[cur]; if (c.k) { c.k.g.getWorldPosition(v); v.y += 1.95; v.project(cam); bubble.style.transform = `translate(-50%, -100%) translate(${((v.x + 1) / 2) * world.clientWidth}px, ${((1 - v.y) / 2) * world.clientHeight}px)`; } }
  r.render(s, cam);
}
let last = performance.now(), slow = 0, seen = true; new IntersectionObserver((e) => (seen = e[0].isIntersecting)).observe(world);
const loop = (now) => { requestAnimationFrame(loop); const gap = (now - last) / 1000; last = now; if (!seen || window.still) return; slow = gap > 0.045 && gap < 0.5 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 45 && ratio > 1) { ratio = Math.max(1, ratio * 0.7); slow = 0; size(); } tick(Math.min(0.05, gap)); };

await join(cubes[cur]); tick(0.016); document.documentElement.classList.add("ready"); requestAnimationFrame(loop);
window.studio = { show, shake, tick, cubes }; // for the curious, and for tests
await Promise.all(cubes.filter((c) => !c.k).map(join));
window.studio.ready = true;
