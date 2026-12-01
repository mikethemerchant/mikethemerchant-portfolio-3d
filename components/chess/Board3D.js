import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { makePiece, materials } from "./pieces";

const AMBER = new THREE.Color(0xf5a524);
const CYAN = new THREE.Color(0x2bd4ff);
const LIFT = 0.031; // squares' top surface

const glow = (color, k) => new THREE.MeshBasicMaterial({ color: color.clone().multiplyScalar(k), transparent: true, depthWrite: false });

export function squareToPos(sq) {
  const f = sq.charCodeAt(0) - 97;
  const r = +sq[1] - 1;
  return new THREE.Vector3(f - 3.5, 0, 3.5 - r);
}

function label(text) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#9ba1a8";
  ctx.font = "600 44px 'Barlow Condensed', 'Arial Narrow', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 32, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  return m;
}

export class Board3D {
  constructor(container, { onSquare }) {
    this.container = container;
    this.onSquare = onSquare;
    this.pieces = [];
    this.anims = [];
    this.orientation = "w";

    const w = container.clientWidth, h = container.clientHeight;
    const renderer = (this.renderer = new THREE.WebGLRenderer({ antialias: true }));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    const scene = (this.scene = new THREE.Scene());
    scene.background = new THREE.Color(0x07090c);
    scene.fog = new THREE.Fog(0x07090c, 18, 40);

    const camera = (this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100));
    camera.position.copy(this.cameraHome("w"));
    this.fitCamera();

    const controls = (this.controls = new OrbitControls(camera, renderer.domElement));
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 7;
    controls.maxDistance = 24;
    controls.maxPolarAngle = Math.PI * 0.46;
    controls.enablePan = false;
    controls.target.set(0, 0, 0);

    scene.add(new THREE.HemisphereLight(0x9ab4d8, 0x07090c, 0.7));
    const sun = new THREE.DirectionalLight(0xfff1dc, 2.2);
    sun.position.set(5, 12, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 });
    sun.shadow.bias = -0.0005;
    scene.add(sun);
    const rim = new THREE.DirectionalLight(0x2bd4ff, 1.2);
    rim.position.set(-6, 5, -7);
    scene.add(rim);

    this.buildBoard();
    this.buildFx();
    this.mats = materials();

    const composer = (this.composer = new EffectComposer(renderer));
    composer.addPass(new RenderPass(scene, camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.75, 0.55, 0.78);
    composer.addPass(this.bloom);
    composer.addPass(new OutputPass());

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    const el = renderer.domElement;
    this.onDown = (e) => (this.down = { x: e.clientX, y: e.clientY });
    this.onUp = (e) => {
      if (!this.down || Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y) > 6) return;
      const sq = this.pick(e);
      if (sq) this.onSquare(sq);
    };
    this.onMove = (e) => {
      if (e.pointerType !== "mouse") return;
      const sq = this.pick(e);
      this.hover.visible = !!sq;
      if (sq) this.hover.position.copy(squareToPos(sq)).setY(LIFT + 0.002);
      el.style.cursor = sq ? "pointer" : "grab";
    };
    el.addEventListener("pointerdown", this.onDown);
    el.addEventListener("pointerup", this.onUp);
    el.addEventListener("pointermove", this.onMove);

    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(container);

    this.clock = new THREE.Clock();
    const loop = () => {
      this.raf = requestAnimationFrame(loop);
      this.frame(this.clock.getDelta(), this.clock.elapsedTime);
    };
    loop();
  }

  buildBoard() {
    const scene = this.scene;
    this.squareMeshes = [];
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(9.3, 0.36, 9.3),
      new THREE.MeshStandardMaterial({ color: 0x0d1117, roughness: 0.55, metalness: 0.7 })
    );
    slab.position.y = -0.18;
    slab.receiveShadow = true;
    scene.add(slab);

    const light = new THREE.MeshStandardMaterial({ color: 0x3e4a5a, roughness: 0.45, metalness: 0.25 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x121922, roughness: 0.35, metalness: 0.4 });
    const sqGeo = new THREE.BoxGeometry(1, 0.06, 1);
    for (let f = 0; f < 8; f++)
      for (let r = 0; r < 8; r++) {
        const sq = String.fromCharCode(97 + f) + (r + 1);
        const m = new THREE.Mesh(sqGeo, (f + r) % 2 ? light : dark);
        m.position.copy(squareToPos(sq)).setY(0);
        m.receiveShadow = true;
        m.userData.square = sq;
        scene.add(m);
        this.squareMeshes.push(m);
      }

    // Glowing grid lines and frame edge.
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const v = i - 4;
      pts.push(-4, LIFT + 0.001, v, 4, LIFT + 0.001, v, v, LIFT + 0.001, -4, v, LIFT + 0.001, 4);
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    scene.add(new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: CYAN, transparent: true, opacity: 0.22 })));

    const edgeMat = glow(AMBER, 2.2);
    for (const [x, z, w, d] of [[0, 4.62, 9.3, 0.04], [0, -4.62, 9.3, 0.04], [4.62, 0, 0.04, 9.3], [-4.62, 0, 0.04, 9.3]]) {
      const e = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, d), edgeMat);
      e.position.set(x, 0.005, z);
      scene.add(e);
    }

    for (let i = 0; i < 8; i++) {
      const file = String.fromCharCode(97 + i);
      for (const z of [4.3, -4.3]) {
        const l = label(file);
        l.position.set(i - 3.5, 0.01, z);
        if (z < 0) l.rotation.z = Math.PI;
        scene.add(l);
      }
      for (const x of [-4.3, 4.3]) {
        const l = label(String(i + 1));
        l.position.set(x, 0.01, 3.5 - i);
        if (x > 0) l.rotation.z = Math.PI;
        scene.add(l);
      }
    }

    // Highlights
    const flat = (geo, mat) => {
      const m = new THREE.Mesh(geo, mat);
      m.rotation.x = -Math.PI / 2;
      m.visible = false;
      scene.add(m);
      return m;
    };
    const plane = new THREE.PlaneGeometry(0.98, 0.98);
    this.hover = flat(plane, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.06, depthWrite: false }));
    this.lastMarks = [0, 1].map(() => flat(plane, new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0.2, depthWrite: false })));
    this.hintMarks = [0, 1].map(() => flat(plane, new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.35, depthWrite: false })));
    this.selectRing = flat(new THREE.RingGeometry(0.4, 0.47, 48), glow(AMBER, 3));
    this.checkRing = flat(new THREE.RingGeometry(0.3, 0.48, 48), glow(new THREE.Color(0xff3b3b), 3));
    this.dotGeo = new THREE.CircleGeometry(0.11, 24);
    this.capGeo = new THREE.RingGeometry(0.36, 0.44, 40);
    this.dotMat = glow(AMBER, 2.2);
    this.targets = [];
  }

  buildFx() {
    const ringA = new THREE.Mesh(new THREE.RingGeometry(6.4, 6.46, 160), glow(CYAN, 2));
    ringA.rotation.x = -Math.PI / 2;
    ringA.position.y = -0.7;
    const ringB = new THREE.Mesh(new THREE.RingGeometry(7.1, 7.14, 64, 1, 0, Math.PI * 1.4), glow(AMBER, 1.6));
    ringB.rotation.x = -Math.PI / 2;
    ringB.position.y = -0.7;
    this.scene.add(ringA, ringB);
    this.ringB = ringB;

    const n = 500, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = 5 + Math.random() * 10;
      pos.set([Math.cos(a) * r, Math.random() * 8 - 2, Math.sin(a) * r], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.dust = new THREE.Points(g, new THREE.PointsMaterial({ color: CYAN, size: 0.035, transparent: true, opacity: 0.6, depthWrite: false }));
    this.scene.add(this.dust);
  }

  cameraHome(color) {
    const narrow = this.camera ? this.camera.aspect < 0.8 : false;
    const d = narrow ? 1.55 : 1;
    return new THREE.Vector3(0, 10.5 * d, (color === "w" ? 9.5 : -9.5) * d);
  }

  fitCamera() {
    const narrow = this.camera.aspect < 0.8;
    this.camera.fov = narrow ? 50 : 40;
    this.camera.updateProjectionMatrix();
  }

  resize() {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h;
    this.fitCamera();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
  }

  pick(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const objs = [...this.squareMeshes, ...this.pieces.map((p) => p.obj)];
    for (const hit of this.raycaster.intersectObjects(objs, true)) {
      let o = hit.object;
      while (o && !o.userData.square) o = o.parent;
      if (o) {
        const p = this.pieces.find((x) => x.obj === o);
        return p ? p.square : o.userData.square;
      }
    }
    return null;
  }

  setOrientation(color, animate = true) {
    this.orientation = color;
    const to = this.cameraHome(color);
    if (!animate) {
      this.camera.position.copy(to);
      return;
    }
    this.camAnim = { from: this.camera.position.clone(), to, t: 0 };
  }

  // board: chess.js board() rows (rank 8 first). Moves pieces to match, animating what changed.
  sync(board, instant = false) {
    const target = [];
    for (const row of board) for (const c of row) if (c) target.push(c);
    const used = new Set();
    const pending = [];
    for (const t of target) {
      const p = this.pieces.find((x) => !used.has(x) && !x.dying && x.square === t.square && x.type === t.type && x.color === t.color);
      if (p) used.add(p);
      else pending.push(t);
    }
    for (const t of pending) {
      const dest = squareToPos(t.square);
      let best = null, bestD = Infinity;
      for (const p of this.pieces) {
        if (used.has(p) || p.type !== t.type || p.color !== t.color || p.dying) continue;
        const d = p.obj.position.distanceTo(dest);
        if (d < bestD) [best, bestD] = [p, d];
      }
      if (best) {
        used.add(best);
        best.square = t.square;
        best.obj.userData.square = t.square;
        this.tween(best, dest, instant, t.type === "n" ? 0.9 : 0.25);
      } else {
        const obj = makePiece(t.type, t.color, this.mats);
        obj.position.copy(dest);
        obj.userData.square = t.square;
        const p = { obj, type: t.type, color: t.color, square: t.square };
        if (!instant) {
          obj.scale.setScalar(0.01);
          this.anims.push({ p, kind: "grow", t: 0 });
        }
        this.scene.add(obj);
        this.pieces.push(p);
        used.add(p);
      }
    }
    for (const p of this.pieces.filter((x) => !used.has(x) && !x.dying)) {
      p.dying = true;
      if (instant) this.remove(p);
      else this.anims.push({ p, kind: "die", t: 0 });
    }
  }

  tween(p, to, instant, arc) {
    this.anims = this.anims.filter((a) => a.p !== p);
    if (instant) {
      p.obj.position.copy(to);
      return;
    }
    this.anims.push({ p, kind: "move", from: p.obj.position.clone(), to, arc, t: 0 });
  }

  remove(p) {
    this.scene.remove(p.obj);
    this.pieces = this.pieces.filter((x) => x !== p);
  }

  setHighlights({ selected = null, targets = [], last = null, check = null, hint = null } = {}) {
    this.selectRing.visible = !!selected;
    if (selected) this.selectRing.position.copy(squareToPos(selected)).setY(LIFT + 0.004);
    for (const m of this.targets) this.scene.remove(m);
    this.targets = targets.map(({ square, capture }) => {
      const m = new THREE.Mesh(capture ? this.capGeo : this.dotGeo, this.dotMat);
      m.rotation.x = -Math.PI / 2;
      m.position.copy(squareToPos(square)).setY(LIFT + 0.006);
      this.scene.add(m);
      return m;
    });
    const mark = (marks, pair) =>
      marks.forEach((m, i) => {
        m.visible = !!pair;
        if (pair) m.position.copy(squareToPos(pair[i])).setY(LIFT + 0.001);
      });
    mark(this.lastMarks, last && [last.from, last.to]);
    mark(this.hintMarks, hint && [hint.from, hint.to]);
    this.checkRing.visible = !!check;
    if (check) this.checkRing.position.copy(squareToPos(check)).setY(LIFT + 0.005);
  }

  frame(dt, time) {
    if (this.camAnim) {
      const a = this.camAnim;
      a.t = Math.min(1, a.t + dt / 0.9);
      const e = a.t < 0.5 ? 2 * a.t * a.t : 1 - (-2 * a.t + 2) ** 2 / 2;
      // Swing around the board rather than through it.
      const r = Math.hypot(a.from.x, a.from.z) * (1 - e) + Math.hypot(a.to.x, a.to.z) * e;
      const a0 = Math.atan2(a.from.x, a.from.z);
      let a1 = Math.atan2(a.to.x, a.to.z);
      if (a1 - a0 > Math.PI) a1 -= Math.PI * 2;
      if (a0 - a1 > Math.PI) a1 += Math.PI * 2;
      const ang = a0 + (a1 - a0) * e;
      this.camera.position.set(Math.sin(ang) * r, a.from.y + (a.to.y - a.from.y) * e, Math.cos(ang) * r);
      if (a.t >= 1) this.camAnim = null;
    }
    this.controls.update();

    for (const a of this.anims) {
      const o = a.p.obj;
      if (a.kind === "move") {
        a.t = Math.min(1, a.t + dt / 0.45);
        const e = 1 - (1 - a.t) ** 3;
        o.position.lerpVectors(a.from, a.to, e);
        o.position.y = Math.sin(Math.PI * e) * a.arc;
      } else if (a.kind === "grow") {
        a.t = Math.min(1, a.t + dt / 0.35);
        o.scale.setScalar(Math.max(0.01, a.t));
      } else {
        a.t = Math.min(1, a.t + dt / 0.4);
        o.scale.setScalar(Math.max(0.01, 1 - a.t));
        o.position.y = -0.4 * a.t;
        if (a.t >= 1) this.remove(a.p);
      }
    }
    this.anims = this.anims.filter((a) => a.t < 1);

    const pulse = 0.5 + 0.5 * Math.sin(time * 4);
    this.checkRing.material.opacity = 0.5 + 0.5 * pulse;
    this.hintMarks.forEach((m) => (m.material.opacity = 0.2 + 0.25 * pulse));
    this.ringB.rotation.z = time * 0.15;
    this.dust.rotation.y = time * 0.02;
    this.composer.render();
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.resizeObs.disconnect();
    const el = this.renderer.domElement;
    el.removeEventListener("pointerdown", this.onDown);
    el.removeEventListener("pointerup", this.onUp);
    el.removeEventListener("pointermove", this.onMove);
    this.controls.dispose();
    this.scene.traverse((o) => {
      o.geometry?.dispose();
      const m = o.material;
      if (m) (Array.isArray(m) ? m : [m]).forEach((x) => (x.map?.dispose(), x.dispose()));
    });
    this.composer.dispose?.();
    this.renderer.dispose();
    el.remove();
  }
}
