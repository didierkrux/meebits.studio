// The studio in 3D: a block of ice holding the star of one project (the real Meebit model), turning in front of
// drifting ice cubes that shy away from the pointer. Drag the block to spin it; tap it to break the ice: the star
// hops free, then the next project freezes in. Without WebGL the page keeps its drawn cube and works the same.
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const stage = document.querySelector(".stage"), canvas = document.getElementById("bg");
const cards = [...document.querySelectorAll(".game[data-star]")];
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---- The words beside the cube follow the star (this part needs no 3D) ----
const nameEl = document.getElementById("star-name"), goEl = document.getElementById("star-go"), dots = document.getElementById("star-dots");
let star = 0;
const show = (i) => {
  star = (i + cards.length) % cards.length;
  const card = cards[star], play = card.querySelector(".play");
  nameEl.textContent = card.querySelector("h2").textContent;
  goEl.href = play.href;
  goEl.dataset.en = play.dataset.en;
  goEl.dataset.fr = play.dataset.fr;
  goEl.textContent = play.dataset[document.documentElement.lang] || play.dataset.en;
  [...dots.children].forEach((d, n) => d.classList.toggle("on", n === star));
};
cards.forEach((card, i) => {
  const d = document.createElement("button");
  d.type = "button";
  d.setAttribute("aria-label", card.querySelector("h2").textContent);
  d.onclick = () => go(i);
  dots.append(d);
});
let go = (i) => show(i); // replaced below when the 3D scene runs
show(0);

const start = () => {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(40, 1, 0.1, 80);
  cam.position.z = 10;
  scene.add(new T.HemisphereLight(0xffffff, 0x6f8fc8, 2.1));
  const sun = new T.DirectionalLight(0xffffff, 1.7);
  sun.position.set(-3, 5, 6);
  scene.add(sun);
  let W = 1, H = 1, unit = 1; // unit: one CSS pixel in world units, at the depth of the cube
  const resize = () => {
    W = innerWidth;
    H = innerHeight;
    renderer.setSize(W, H, false);
    cam.aspect = W / H;
    cam.updateProjectionMatrix();
    unit = (2 * cam.position.z * Math.tan(T.MathUtils.degToRad(cam.fov / 2))) / H;
  };
  addEventListener("resize", resize);
  resize();

  // ---- Ice ----
  const ice = (opacity) => new T.MeshStandardMaterial({ color: 0xbfe6ff, emissive: 0x2a6fb8, emissiveIntensity: 0.35, roughness: 0.15, transparent: true, opacity, depthWrite: false });
  const box = new T.BoxGeometry(1, 1, 1);

  // The drifting cubes of the background.
  const N = innerWidth < 700 ? 34 : 64;
  const drift = new T.InstancedMesh(box, ice(0.2), N);
  const bits = Array.from({ length: N }, (_, i) => ({
    p: new T.Vector3((Math.random() - 0.5) * 22, (Math.random() - 0.5) * 16, -9 + Math.random() * 9.5),
    v: new T.Vector3(), r: new T.Euler(Math.random() * 6, Math.random() * 6, 0), s: 0.14 + Math.random() * Math.random() * 0.7,
    up: 0.08 + Math.random() * 0.22, spin: (Math.random() - 0.5) * 0.6, i,
  }));
  scene.add(drift);

  // The block of ice, and the star inside it.
  const block = new T.Group(), shell = new T.Group(), holder = new T.Group();
  const walls = new T.Mesh(box, ice(0.3));
  const inner = new T.Mesh(box, new T.MeshBasicMaterial({ color: 0x8fd6ff, transparent: true, opacity: 0.1, side: T.BackSide, depthWrite: false }));
  const edges = new T.LineSegments(new T.EdgesGeometry(box), new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }));
  walls.renderOrder = 2;
  edges.renderOrder = 3;
  shell.add(inner, walls, edges);
  block.add(holder, shell);
  scene.add(block);
  const shards = Array.from({ length: 44 }, () => {
    const m = new T.Mesh(box, ice(0.6));
    m.visible = false;
    scene.add(m);
    return { m, v: new T.Vector3(), w: new T.Vector3(), life: 0 };
  });

  // ---- The stars: each project's own Meebit, arms lowered from the T-pose ----
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const models = new Map();
  const load = (i) => {
    if (!models.has(i)) {
      models.set(i, loader.loadAsync(`/models/${cards[i].dataset.star}.glb`).then((g) => {
        const m = g.scene;
        m.updateMatrixWorld(true);
        // Whatever the skeleton, each arm is turned until it hangs down, a little away from the body.
        for (const side of ["l", "r"]) {
          const arm = m.getObjectByName(`upperarm_${side}`), fore = m.getObjectByName(`lowerarm_${side}`);
          if (!arm || !fore) continue;
          const a = arm.getWorldPosition(new T.Vector3()), dir = fore.getWorldPosition(new T.Vector3()).sub(a).normalize();
          const out = Math.sign(a.x) || (side === "l" ? 1 : -1);
          const turn = new T.Quaternion().setFromUnitVectors(dir, new T.Vector3(out * 0.22, -1, 0.05).normalize());
          const world = arm.getWorldQuaternion(new T.Quaternion()), parent = arm.parent.getWorldQuaternion(new T.Quaternion());
          arm.quaternion.copy(parent.invert().multiply(turn).multiply(world));
          arm.updateMatrixWorld(true);
        }
        m.updateMatrixWorld(true);
        const b = new T.Box3().setFromObject(m), size = b.getSize(new T.Vector3()), mid = b.getCenter(new T.Vector3());
        const k = 0.86 / size.y, wrap = new T.Group();
        m.position.set(-mid.x * k, -b.min.y * k - 0.46, -mid.z * k);
        m.scale.setScalar(k);
        wrap.add(m);
        return wrap;
      }));
    }
    return models.get(i);
  };
  let shown = null;
  const put = async (i) => {
    const m = await load(i).catch(() => null);
    if (i !== star) return;
    if (shown) holder.remove(shown);
    shown = m;
    if (m) holder.add(m);
    load((i + 1) % cards.length).catch(() => null); // the next one, ready in advance
  };

  // ---- What the block is doing ----
  let phase = "in", clock = 0, idle = 0, free = false, yaw = -0.5, pitch = 0.3, spinV = 0, pitchV = 0, hop = 0;
  const next = (i) => {
    if (phase === "out") return;
    phase = "out";
    clock = 0;
    pending = i;
  };
  let pending = 0;
  go = (i) => i !== star && next(i);
  const shatter = () => {
    if (free || phase !== "idle") return;
    free = true;
    clock = 0;
    hop = 0;
    shell.visible = false;
    const s = block.scale.x;
    for (const sh of shards) {
      const d = new T.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      sh.m.position.copy(block.position).addScaledVector(d, s * 0.45);
      sh.m.scale.setScalar(s * (0.06 + Math.random() * 0.16));
      sh.v.copy(d).multiplyScalar(s * (1.2 + Math.random() * 2.2));
      sh.v.y += s * 1.2;
      sh.w.set(Math.random() * 8 - 4, Math.random() * 8 - 4, Math.random() * 8 - 4);
      sh.life = 1.1 + Math.random() * 0.6;
      sh.m.visible = true;
    }
  };

  // ---- Pointer: drag to spin, tap to break, and the drifting cubes move out of the way ----
  const ptr = new T.Vector2(9, 9), ray = new T.Raycaster();
  let lean = new T.Vector2(), down = null;
  addEventListener("pointermove", (e) => {
    ptr.set((e.clientX / W) * 2 - 1, 1 - (e.clientY / H) * 2);
    if (down) {
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) down.moved = true;
      if (down.moved) {
        spinV = (e.clientX - down.lx) * 0.9;
        pitchV = (e.clientY - down.ly) * 0.5;
        yaw += (e.clientX - down.lx) * 0.012;
        pitch = T.MathUtils.clamp(pitch + (e.clientY - down.ly) * 0.008, -0.5, 0.9);
      }
      down.lx = e.clientX;
      down.ly = e.clientY;
    }
  });
  stage.addEventListener("pointerdown", (e) => {
    down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false };
    idle = 0;
  });
  addEventListener("pointerup", () => {
    if (down && !down.moved) shatter();
    down = null;
  });
  addEventListener("pointercancel", () => (down = null));
  stage.addEventListener("keydown", (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), shatter()));

  const tmp = new T.Object3D(), at = new T.Vector3();
  let last = performance.now(), t = 0;
  const frame = (now) => {
    requestAnimationFrame(frame);
    if (document.hidden) return (last = now);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt;

    // The block sits where the page puts it, and scrolls with it.
    const r = stage.getBoundingClientRect();
    const size = Math.min(r.width, r.height) * 0.62 * unit;
    block.position.set((r.left + r.width / 2 - W / 2) * unit, (H / 2 - (r.top + r.height / 2)) * unit + Math.sin(t * 1.1) * 0.06, 0);
    block.visible = r.bottom > -80 && r.top < H + 80;

    clock += dt;
    let scale = 1;
    if (phase === "out") {
      scale = Math.max(0, 1 - clock / 0.32);
      if (clock >= 0.32) {
        show(pending);
        free = false;
        shell.visible = true;
        holder.clear();
        shown = null;
        void put(star);
        phase = "in";
        clock = 0;
      }
    } else if (phase === "in") {
      const k = Math.min(1, clock / 0.5);
      scale = 1 - Math.pow(1 - k, 3) + Math.sin(k * Math.PI) * 0.08; // freezes in with a little bounce
      if (k >= 1) (phase = "idle"), (clock = 0), (idle = 0);
    } else if (free) {
      hop += dt;
      if (clock > 3.4) next(star + 1); // the star has had its moment
    } else if (!down) {
      idle += dt;
      if (idle > 8 && !still) next(star + 1);
    }
    lean.lerp(ptr.x > 5 ? new T.Vector2() : ptr, 0.05);
    if (!down) {
      yaw += dt * (0.35 + spinV * 0.02);
      spinV *= 0.94;
    }
    block.rotation.set(pitch - lean.y * 0.18, yaw + lean.x * 0.35, 0);
    block.scale.setScalar(size * scale);
    holder.position.y = free ? Math.abs(Math.sin(hop * 5)) * 0.22 * Math.max(0, 1 - hop / 3.4) : 0;
    holder.rotation.y = free ? Math.min(1, hop / 0.8) * Math.PI * 2 - yaw * Math.min(1, hop / 0.8) : 0;

    for (const sh of shards) {
      if (!sh.m.visible) continue;
      sh.life -= dt;
      sh.v.y -= 6 * dt * block.scale.x;
      sh.m.position.addScaledVector(sh.v, dt);
      sh.m.rotation.x += sh.w.x * dt;
      sh.m.rotation.y += sh.w.y * dt;
      sh.m.scale.multiplyScalar(1 - dt * 0.9);
      if (sh.life <= 0) sh.m.visible = false;
    }

    // The drifting cubes: up and round, a little faster past the pointer.
    ray.setFromCamera(ptr, cam);
    const shift = scrollY * unit * 0.25;
    for (const b of bits) {
      if (!still) {
        b.p.y += b.up * dt;
        if (b.p.y > 9) (b.p.y = -9), (b.p.x = (Math.random() - 0.5) * 22);
        b.r.x += b.spin * dt;
        b.r.y += b.spin * 0.7 * dt;
      }
      ray.ray.at((cam.position.z - b.p.z) / Math.max(0.2, -ray.ray.direction.z), at);
      at.y -= shift;
      const dx = b.p.x - at.x, dy = b.p.y - at.y, d2 = dx * dx + dy * dy;
      if (d2 < 3.2 && ptr.x < 5) {
        const push = (1 - d2 / 3.2) * 9 * dt;
        b.v.x += (dx / Math.sqrt(d2 + 0.01)) * push;
        b.v.y += (dy / Math.sqrt(d2 + 0.01)) * push;
      }
      b.p.addScaledVector(b.v, dt);
      b.v.multiplyScalar(1 - 2.2 * dt);
      tmp.position.set(b.p.x, b.p.y + shift, b.p.z);
      tmp.rotation.copy(b.r);
      tmp.scale.setScalar(b.s);
      tmp.updateMatrix();
      drift.setMatrixAt(b.i, tmp.matrix);
    }
    drift.instanceMatrix.needsUpdate = true;
    renderer.render(scene, cam);
  };
  void put(0);
  document.documentElement.classList.add("three");
  requestAnimationFrame(frame);
};

try {
  start();
} catch {
  // No WebGL here: the drawn cube stays, and the projects take turns beside it.
  if (!still) setInterval(() => show(star + 1), 7000);
  stage.addEventListener("click", () => show(star + 1));
}
