// The building blocks of the page's 3D: living Meebits (posed by their joints), the ice cube, and one small world
// per project. scene.js puts them on the page; art/og.html uses them for the share picture.
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
export { T };
const V = (x, y, z) => new T.Vector3(x, y, z), lerp = T.MathUtils.lerp;
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const geo = new T.BoxGeometry(1, 1, 1), mats = new Map();
export const mat = (c, o = {}) => { const k = c + JSON.stringify(o); if (!mats.has(k)) mats.set(k, new T.MeshStandardMaterial({ color: c, roughness: 0.9, ...o })); return mats.get(k); };
export const glow = (c, i = 1) => mat(c, { emissive: c, emissiveIntensity: i });
export function vox(g, w, h, d, c, x, y, z, o = {}) { const m = new T.Mesh(geo, c.isMaterial ? c : o.glow ? glow(c, o.glow) : mat(c)); m.scale.set(w, h, d); m.position.set(x, y, z); if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz; if (o.rx) m.rotation.x = o.rx; m.castShadow = o.cast !== false; m.receiveShadow = true; g.add(m); return m; }
export function paint(w, h, draw, o = {}) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return new T.MeshStandardMaterial({ map: t, roughness: 0.85, transparent: !!o.alpha, ...(o.glow ? { emissive: 0xffffff, emissiveMap: t, emissiveIntensity: o.glow } : {}) }); }
export function plane(g, w, h, m, x, y, z, ry = 0) { const p = new T.Mesh(new T.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.y = ry; p.receiveShadow = true; g.add(p); return p; }

// ---- A Meebit that moves: feet at y = 0, 1.5 tall ----
export async function star(name, url = "/models/") {
  const m = (await loader.loadAsync(`${url}${name}.glb`)).scene, g = new T.Group(), H = 1.5;
  m.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
  m.updateMatrixWorld(true);
  const b = new T.Box3().setFromObject(m), k = H / (b.max.y - b.min.y);
  m.scale.multiplyScalar(k); m.position.set(-((b.min.x + b.max.x) / 2) * k, -b.min.y * k, 0); g.add(m); g.updateMatrixWorld(true);
  const B = (n) => m.getObjectByName(n), W = (o) => o.getWorldPosition(V()), Q = (o) => o.getWorldQuaternion(new T.Quaternion());
  const chain = (a, c, e) => { const A = B(a), C = B(c), E = B(e); if (!A || !C || !E) return null; const pa = W(A), pc = W(C), pe = W(E); return { A, C, qA: Q(A), qC: Q(C), pA: Q(A.parent), pC: Q(C.parent), dA: pc.clone().sub(pa).normalize(), dC: pe.clone().sub(pc).normalize() }; };
  const limbs = {}; for (const s of ["l", "r"]) { limbs["arm" + s] = chain("upperarm_" + s, "lowerarm_" + s, "hand_" + s); limbs["leg" + s] = chain("thigh_" + s, "calf_" + s, "foot_" + s); }
  const side = Math.sign(limbs.arml ? limbs.arml.dA.x : 1) || 1; // where the left arm points
  const aim = (c, d1, d2) => { if (!c) return; const t1 = new T.Quaternion().setFromUnitVectors(c.dA, d1.normalize()), t2 = new T.Quaternion().setFromUnitVectors(c.dC, d2.normalize()); c.A.quaternion.copy(c.pA.clone().invert().multiply(t1).multiply(c.qA)); const p = t1.clone().multiply(c.pC); c.C.quaternion.copy(p.invert().multiply(t2).multiply(c.qC)); };
  const head = B("head"), qH = head && Q(head), pH = head && Q(head.parent), hands = { l: B("hand_l"), r: B("hand_r") };
  const s = { g, H, mood: "idle", look: V(0, 0, 0), t: Math.random() * 9, seed: Math.random() * 6, held: [], cur: {} };
  // a pose: arm and leg directions, seen from the front ("out" is away from the body)
  const pose = (P) => { const c = s.cur, E = s.ease ?? 1; for (const key in P) { c[key] ??= [...P[key]]; P[key].forEach((v, i) => (c[key][i] = lerp(c[key][i], v, E))); }
    for (const [n, sg] of [["l", side], ["r", -side]]) { const a = c["a" + n], l = c["l" + n]; aim(limbs["arm" + n], V(a[0] * sg, a[1], a[2]), V(a[3] * sg, a[4], a[5])); aim(limbs["leg" + n], V(l[0] * sg, l[1], l[2]), V(l[3] * sg, l[4], l[5])); }
    if (head) { const e = new T.Quaternion().setFromEuler(new T.Euler(c.h[0], c.h[1], c.h[2], "YXZ")); head.quaternion.copy(pH.clone().invert().multiply(e).multiply(qH)); }
    m.position.y = -b.min.y * k + c.b[0]; g.children[0].rotation.set(0, c.b[1], c.b[2]); };
  const DOWN = [0.16, -1, 0.04, 0.1, -1, 0.14], LEG = [0.07, -1, 0, 0.05, -1, 0];
  s.update = (dt) => {
    s.t += dt; const t = s.t, w = Math.sin, beat = t * 7.4; s.ease = Math.min(1, dt * 11);
    const P = { al: [...DOWN], ar: [...DOWN], ll: [...LEG], lr: [...LEG], h: [s.look.x + w(t * 0.9) * 0.03, s.look.y + w(t * 0.6 + s.seed) * 0.08, 0], b: [Math.abs(w(t * 1.6)) * 0.008, 0, w(t * 0.8) * 0.012] };
    if (s.mood === "wave") { P.ar = [0.75, 0.55, 0.15, 0.15 + w(t * 9) * 0.45, 1, 0.1]; P.h[2] = 0.1; }
    if (s.mood === "hero") { P.ar = [0.7, 0.35, 0.35, 0.3, 1, 0.25]; P.al = [0.55, -0.75, 0.1, -0.5, -0.45, 0.35]; P.ll = [0.22, -1, 0.1, 0.12, -1, -0.05]; P.lr = [0.22, -1, -0.05, 0.12, -1, -0.1]; }
    if (s.mood === "teach") { P.ar = [0.8, -0.05 + w(t * 2) * 0.1, 0.25, 0.9, 0.45, 0.1]; P.al = [0.3, -1, 0.2, -0.35, -0.2, 0.8]; }
    if (s.mood === "think") { P.ar = [0.3, -0.9, 0.35, -0.35, 0.95, 0.35]; P.al = [0.3, -0.9, 0.25, -0.75, 0.1, 0.55]; P.h[0] -= 0.06; }
    if (s.mood === "cheer") { const u = 0.8 + w(beat) * 0.2; P.ar = [0.55, u, 0.1, 0.25, 1, 0.1]; P.al = [0.55, u, 0.1, 0.25, 1, 0.1]; P.b[0] = Math.abs(w(beat * 0.5)) * 0.16; }
    if (s.mood === "dance") { const a = w(beat * 0.5), c = Math.cos(beat * 0.5), q = Math.sign(a); P.ar = [0.75, a * 0.7, 0.3, 0.35, a > 0 ? 1 : -0.7, 0.4]; P.al = [0.75, -a * 0.7, 0.3, 0.35, a > 0 ? -0.7 : 1, 0.4]; P.ll = [0.18 + 0.1 * a, -1, Math.max(0, a) * 0.55, 0.05, -1, -Math.max(0, a) * 0.7]; P.lr = [0.18 - 0.1 * a, -1, Math.max(0, -a) * 0.55, 0.05, -1, -Math.max(0, -a) * 0.7]; P.b = [Math.abs(c) * 0.05, a * 0.35, a * 0.1]; P.h[2] = -a * 0.16; }
    pose(P); g.updateMatrixWorld(true);
    for (const hld of s.held) { const p = W(hands[hld.side]); hld.o.position.copy(g.worldToLocal(p)); }
  };
  s.hold = (o, sd = "r") => { g.add(o); s.held.push({ o, side: sd }); return s; };
  s.update(1);
  return s;
}

// ---- Things to hold ----
export function sword() { const g = new T.Group(), b = mat(0x9fe8ff, { emissive: 0x4fc3ff, emissiveIntensity: 0.55, roughness: 0.25 }); vox(g, 0.05, 0.16, 0.05, 0x5a3218, 0, 0, 0); vox(g, 0.24, 0.05, 0.08, 0xf2b63c, 0, 0.1, 0); vox(g, 0.09, 0.62, 0.035, b, 0, 0.44, 0); vox(g, 0.05, 0.08, 0.035, b, 0, 0.79, 0); return g; }
export function gem(size = 1, colors = [0x8c9bff, 0x6f7ff5, 0xb9c2ff, 0x5566e0]) { // the Ethereum diamond, faceted
  const g = new T.Group(), P = (y0, y1, r) => { for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2, b2 = a + Math.PI / 2, ge = new T.BufferGeometry().setFromPoints([V(Math.cos(a) * r, y0, Math.sin(a) * r * 0.62), V(Math.cos(b2) * r, y0, Math.sin(b2) * r * 0.62), V(0, y1, 0)]); ge.computeVertexNormals(); const me = new T.Mesh(ge, new T.MeshStandardMaterial({ color: colors[i], emissive: colors[i], emissiveIntensity: 0.35, side: T.DoubleSide, roughness: 0.3, flatShading: true })); me.castShadow = true; g.add(me); } };
  P(0.02, 0.62, 0.38); P(0.02, -0.17, 0.38); P(-0.1, -0.6, 0.38); g.scale.setScalar(size); return g; }
export function slime(c = 0x5fd37a) { const g = new T.Group(); vox(g, 0.5, 0.36, 0.5, c, 0, 0.18, 0); vox(g, 0.36, 0.08, 0.36, c, 0, 0.4, 0); for (const s of [-1, 1]) vox(g, 0.07, 0.1, 0.02, 0x14251a, s * 0.11, 0.24, 0.255); vox(g, 0.12, 0.03, 0.02, 0x14251a, 0, 0.12, 0.255); return g; }
export function goblin() { const g = new T.Group(), c = 0x7aa845; vox(g, 0.34, 0.3, 0.24, 0x7a4a2a, 0, 0.36, 0); vox(g, 0.42, 0.34, 0.34, c, 0, 0.7, 0); for (const s of [-1, 1]) { vox(g, 0.16, 0.1, 0.06, c, s * 0.28, 0.74, 0); vox(g, 0.07, 0.07, 0.02, 0xffe14d, s * 0.1, 0.74, 0.175); vox(g, 0.1, 0.22, 0.12, 0x4a2c18, s * 0.09, 0.11, 0); vox(g, 0.09, 0.28, 0.1, c, s * 0.23, 0.38, 0.03); } vox(g, 0.2, 0.04, 0.02, 0x1d2a10, 0, 0.6, 0.175); return g; }
export function fir(s = 1, xmas = true) { const g = new T.Group(); vox(g, 0.12, 0.2, 0.12, 0x5a3a22, 0, 0.1, 0); [[0.72, 0.3], [0.54, 0.58], [0.36, 0.86]].forEach(([w, y], i) => { vox(g, w, 0.26, w, [0x2f7a4d, 0x378a57, 0x43a068][i], 0, y, 0); if (xmas) for (const [a, c] of [[0.3, 0xff5a5a], [-0.25, 0xffd23f], [0.02, 0x5ab0ff]]) vox(g, 0.07, 0.07, 0.07, c, a * w * 1.4, y - 0.06, w / 2 + 0.02, { glow: 0.7 }); }); if (xmas) vox(g, 0.12, 0.12, 0.12, 0xffd23f, 0, 1.06, 0, { glow: 1 }); g.scale.setScalar(s); return g; }

// ---- One small place per project, on a 3.2 x 2.4 base; the star stands at (0, 0, 0.35) ----
export function placeTower(o = {}) { const g = new T.Group(), W = 0xc9ab98, D = 0xa98a7c;
  vox(g, 1.7, 3.1, 0.7, W, 0.35, 1.55, -0.85); for (const x of [-0.5, 1.2]) vox(g, 0.18, 3.2, 0.78, D, x, 1.6, -0.84); vox(g, 1.9, 0.14, 0.84, D, 0.35, 2.36, -0.84); for (let i = 0; i < 4; i++) vox(g, 0.28, 0.24, 0.78, W, -0.3 + i * 0.44, 3.2, -0.84);
  vox(g, 0.78, 1.16, 0.1, 0x3d2a24, 0.35, 0.58, -0.49); vox(g, 0.62, 1.04, 0.1, 0x8a4f2a, 0.35, 0.52, -0.46); for (const x of [0.2, 0.35, 0.5]) vox(g, 0.02, 1.04, 0.02, 0x5f3318, x, 0.52, -0.405); vox(g, 0.06, 0.06, 0.04, 0xf2b63c, 0.56, 0.52, -0.4);
  for (const [x, c] of [[-0.18, 0xd2473f], [0.88, 0x3a78cf]]) { vox(g, 0.3, 0.72, 0.05, c, x, 1.78, -0.47); vox(g, 0.1, 0.1, 0.06, 0xffe9b3, x, 1.86, -0.46); } for (const x of [0.12, 0.58]) vox(g, 0.18, 0.3, 0.06, 0xffd873, x, 2.72, -0.48, { glow: 0.9 });
  const L = [0xff5a5a, 0x4fd07a, 0xffd23f, 0x5ab0ff]; if (o.xmas) for (let i = 0; i < 9; i++) vox(g, 0.09, 0.09, 0.09, L[i % 4], -0.5 + i * 0.212, 1.36 - Math.sin((i / 8) * Math.PI) * 0.13, -0.42, { glow: 0.9 });
  const f = fir(0.95, o.xmas); f.position.set(-1.12, 0, -0.5); g.add(f); { vox(g, 1.74, 0.07, 0.8, 0xffffff, 0.35, 2.46, -0.84); vox(g, 0.5, 0.12, 0.4, 0xffffff, 1.3, 0.06, 0.5); vox(g, 0.4, 0.1, 0.5, 0xffffff, -1.3, 0.05, 0.3); }
  const s = slime(); s.position.set(1.0, 0, 0.55); s.rotation.y = -0.5; g.add(s); const k = goblin(); k.position.set(-0.95, 0, 0.45); k.scale.setScalar(0.9); k.rotation.y = 0.5; g.add(k); g.userData.hop = [s, k]; return g; }
export function placeClass() { const g = new T.Group();
  vox(g, 2.0, 1.25, 0.08, 0x8a5a34, 0.25, 1.45, -0.8); const board = paint(960, 560, (c, W, H) => { c.fillStyle = "#1f6b4f"; c.fillRect(0, 0, W, H); c.fillStyle = "#fff"; c.font = "900 112px Unbounded"; c.fillText("Hello!", 70, 190); c.font = "700 58px Unbounded"; c.fillStyle = "#ffe27a"; c.fillText("Bonjour !", 74, 310); c.fillStyle = "#9be8ff"; c.fillText("¡Hola!", 74, 410); c.strokeStyle = "rgba(255,255,255,.75)"; c.lineWidth = 9; c.beginPath(); c.arc(760, 300, 105, 0, 7); c.moveTo(655, 300); c.lineTo(865, 300); c.stroke(); c.beginPath(); c.ellipse(760, 300, 48, 105, 0, 0, 7); c.stroke(); }); plane(g, 1.84, 1.09, board, 0.25, 1.45, -0.755); for (const x of [-0.6, 1.1]) vox(g, 0.08, 1.9, 0.08, 0x8a5a34, x, 0.85, -0.86);
  vox(g, 0.95, 0.07, 0.5, 0xe0a565, 1.02, 0.56, 0.05); for (const [x, z] of [[0.62, -0.12], [1.42, -0.12], [0.62, 0.22], [1.42, 0.22]]) vox(g, 0.06, 0.54, 0.06, 0xb47a3f, x, 0.27, z); [0xe5484d, 0x3a78cf, 0xffc23f].forEach((c, i) => vox(g, 0.36 - i * 0.03, 0.07, 0.26, c, 1.2, 0.63 + i * 0.07, 0.05, { ry: i * 0.25 })); vox(g, 0.12, 0.12, 0.12, 0xe5484d, 0.78, 0.66, 0.1); vox(g, 0.03, 0.06, 0.03, 0x3f8a3a, 0.78, 0.74, 0.1);
  for (const [x, z, c] of [[-1.3, 0.5, 0xff7ab0], [-1.05, 0.75, 0xffd23f], [-1.35, 0.1, 0xffffff]]) { vox(g, 0.03, 0.2, 0.03, 0x3f8a3a, x, 0.1, z); vox(g, 0.11, 0.08, 0.11, c, x, 0.23, z); } return g; }
export function placeEth() { const g = new T.Group(); const G = gem(1.02); G.position.set(0.78, 1.5, -0.55); g.add(G); g.userData.spin = G; vox(g, 0.7, 0.16, 0.7, 0xffffff, 0.78, 0.08, -0.55); vox(g, 0.5, 0.14, 0.5, 0xf4f0ff, 0.78, 0.23, -0.55);
  const face = (n, bg, fg) => paint(200, 200, (c) => { c.fillStyle = bg; c.fillRect(0, 0, 200, 200); c.fillStyle = fg; c.font = "900 122px Unbounded"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(n, 100, 112); }); const cube = (n, c, x, y, z, ry, sz = 0.42) => { const q = new T.Group(); vox(q, sz, sz, sz, c, 0, 0, 0); plane(q, sz * 0.8, sz * 0.8, face(n, "#fff", "#" + new T.Color(c).getHexString()), 0, 0, sz / 2 + 0.002); q.position.set(x, y, z); q.rotation.y = ry; g.add(q); return q; };
  cube("E", 0xff6b5e, -1.2, 0.21, -0.3, 0.3); cube("L", 0x3a9bdc, -0.78, 0.21, -0.55, 0.05); cube("I", 0x44b678, -1.0, 0.63, -0.42, 0.2); cube("5", 0xff6b5e, 1.2, 0.24, 0.45, -0.35, 0.48);
  for (let i = 0; i < 3; i++) { vox(g, 0.3, 0.3, 0.3, [0x8c9bff, 0x6f7ff5, 0x5566e0][i], -1.25 + i * 0.44, 0.15, 0.62, { ry: 0.1 }); if (i) vox(g, 0.16, 0.06, 0.06, 0x2b2f55, -1.47 + i * 0.44, 0.15, 0.62); } return g; }

// ---- The ice cube: a floor, frosted glass with bright edges, and snow lying inside; `side` long, standing at y = 0 ----
export const SIDE = 3.5;
export function iceCube(floor) {
  const A = SIDE, h = A / 2, g = new T.Group(), shell = new T.Group(); g.add(shell);
  vox(g, A, 0.3, A, floor, 0, 0.15, 0);
  const pane = (o) => new T.MeshStandardMaterial({ color: 0xdff5ff, transparent: true, opacity: o, roughness: 0.1, depthWrite: false });
  const glass = new T.Mesh(new T.BoxGeometry(A, A, A), [pane(0.2), pane(0.12), pane(0.4), pane(0), pane(0.09), pane(0.1)]); glass.position.y = h; glass.renderOrder = 5; shell.add(glass);
  const edge = new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.88, roughness: 0.2, emissive: 0xffffff, emissiveIntensity: 0.25 }), e = 0.085;
  for (const a of [-h, h]) for (const b of [-h, h]) { vox(shell, e, A, e, edge, a, h, b, { cast: false }); vox(shell, A, e, e, edge, 0, a + h, b, { cast: false }); vox(shell, e, e, A, edge, a, b + h, 0, { cast: false }); }
  // cracks, shown as the ice gives way
  const lines = paint(512, 512, (c) => { c.clearRect(0, 0, 512, 512); c.strokeStyle = "#fff"; c.lineCap = "round"; const rnd = (n) => { const v = Math.sin(n * 91.7) * 43758.5; return v - Math.floor(v); }; for (let i = 0; i < 11; i++) { let a = (i / 11) * 6.283 + rnd(i) * 0.4, x = 290, y = 230; c.lineWidth = 7; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 6; k++) { a += (rnd(i * 7 + k) - 0.5) * 1.1; x += Math.cos(a) * 58; y += Math.sin(a) * 58; c.lineTo(x, y); if (k === 2) { c.moveTo(x, y); c.lineTo(x + Math.cos(a + 1) * 70, y + Math.sin(a + 1) * 70); c.moveTo(x, y); } } c.stroke(); } }).map;
  const crack = new T.MeshBasicMaterial({ map: lines, transparent: true, opacity: 0, depthWrite: false });
  for (const [x, z, ry] of [[0, h + 0.01, 0], [h + 0.01, 0, Math.PI / 2], [-h - 0.01, 0, -Math.PI / 2]]) { const p = plane(shell, A, A, crack, x, h, z, ry); p.receiveShadow = false; p.renderOrder = 6; }
  // snow
  const N = 210, snow = new T.InstancedMesh(new T.BoxGeometry(0.055, 0.055, 0.055), new T.MeshBasicMaterial({ color: 0xffffff }), N), M = new T.Matrix4(), L = h - 0.1; snow.frustumCulled = false; g.add(snow);
  const flakes = Array.from({ length: N }, () => ({ p: V((Math.random() - 0.5) * 2 * L, 0.335, (Math.random() - 0.5) * 2 * L), v: V(0, 0, 0) }));
  const lay = () => { flakes.forEach((f, n) => { M.setPosition(f.p); snow.setMatrixAt(n, M); }); snow.instanceMatrix.needsUpdate = true; }; lay();
  let flying = false;
  return { g, shell, crack, stir(k = 1) { flying = true; for (const f of flakes) f.v.set((Math.random() - 0.5) * 3 * k, (1.5 + Math.random() * 4) * k, (Math.random() - 0.5) * 3 * k); },
    update(dt) { if (!flying) return; flying = false; const drag = Math.pow(0.4, dt); for (const f of flakes) { if (f.p.y <= 0.335 && f.v.y <= 0) continue; flying = true; f.v.y = Math.max(f.v.y - dt * 2.2, -0.55); f.v.x *= drag; f.v.z *= drag; f.p.addScaledVector(f.v, dt); f.p.x = T.MathUtils.clamp(f.p.x, -L, L); f.p.z = T.MathUtils.clamp(f.p.z, -L, L); f.p.y = T.MathUtils.clamp(f.p.y, 0.335, A - 0.1); } lay(); } };
}
