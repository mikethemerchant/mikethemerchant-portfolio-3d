import * as THREE from "three";

// Lathe profiles as [radius, height] pairs, turned around the Y axis.
const lathe = (pts, segments = 40) =>
  new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), segments);

const arc = (cx, cy, r, a0, a1, n = 10) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [Math.max(0, cx + Math.cos(a) * r), cy + Math.sin(a) * r];
  });

const base = (r) => [
  [0, 0],
  [r, 0],
  [r + 0.02, 0.04],
  [r, 0.08],
  [r * 0.86, 0.1],
  [r * 0.82, 0.14],
  [r * 0.7, 0.17],
];

function knightHead() {
  const s = new THREE.Shape();
  const pts = [
    [-0.2, 0], [0.2, 0], [0.15, 0.16], [0.11, 0.25], [0.27, 0.33], [0.34, 0.42],
    [0.31, 0.5], [0.13, 0.6], [0.07, 0.69], [0.02, 0.76], [-0.04, 0.65], [-0.17, 0.57],
    [-0.25, 0.37], [-0.22, 0.16],
  ];
  s.moveTo(...pts[0]);
  pts.slice(1).forEach((p) => s.lineTo(...p));
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 });
  g.translate(0, 0, -0.09);
  return g;
}

let cache = null;
function geometries() {
  if (cache) return cache;
  cache = {
    p: [lathe([...base(0.3), [0.12, 0.38], [0.2, 0.42], [0.2, 0.45], [0.1, 0.48], ...arc(0, 0.62, 0.16, -Math.PI / 2 + 0.6, Math.PI / 2)])],
    r: [
      lathe([...base(0.36), [0.25, 0.24], [0.22, 0.62], [0.3, 0.68], [0.3, 0.86], [0.2, 0.86], [0.2, 0.8], [0, 0.8]]),
      ...[0, 1, 2, 3].map((i) => {
        const g = new THREE.BoxGeometry(0.12, 0.1, 0.12);
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        g.translate(Math.cos(a) * 0.23, 0.91, Math.sin(a) * 0.23);
        return g;
      }),
    ],
    n: [lathe([...base(0.36), [0.24, 0.26], [0.26, 0.3], [0, 0.3]]), knightHead().translate(0, 0.28, 0)],
    b: [
      lathe([
        ...base(0.34), [0.16, 0.3], [0.11, 0.62], [0.22, 0.66], [0.22, 0.69], [0.12, 0.72],
        ...arc(0, 0.86, 0.15, -Math.PI / 2 + 0.3, 0.9, 8), [0.04, 1.03], ...arc(0, 1.08, 0.05, -Math.PI / 2, Math.PI / 2, 6),
      ]),
    ],
    q: [
      lathe([
        ...base(0.38), [0.18, 0.32], [0.12, 0.78], [0.26, 0.82], [0.26, 0.85], [0.14, 0.88], [0.17, 0.98], [0.27, 1.1], [0.2, 1.12],
        [0.12, 1.14], ...arc(0, 1.2, 0.07, -Math.PI / 2, Math.PI / 2, 6),
      ]),
      ...Array.from({ length: 8 }, (_, i) => {
        const g = new THREE.SphereGeometry(0.045, 12, 8);
        const a = (i * Math.PI) / 4;
        g.translate(Math.cos(a) * 0.25, 1.13, Math.sin(a) * 0.25);
        return g;
      }),
    ],
    k: [
      lathe([...base(0.38), [0.19, 0.32], [0.13, 0.84], [0.27, 0.88], [0.27, 0.91], [0.15, 0.94], [0.2, 1.08], [0.23, 1.14], [0, 1.16]]),
      new THREE.BoxGeometry(0.07, 0.3, 0.07).translate(0, 1.3, 0),
      new THREE.BoxGeometry(0.22, 0.07, 0.07).translate(0, 1.33, 0),
    ],
  };
  return cache;
}

export function materials() {
  return {
    w: new THREE.MeshPhysicalMaterial({
      color: 0xf2e6cf, roughness: 0.3, metalness: 0.05, clearcoat: 0.7, clearcoatRoughness: 0.25,
      emissive: 0x5a3a08, emissiveIntensity: 0.18,
    }),
    b: new THREE.MeshPhysicalMaterial({
      color: 0x0a2433, roughness: 0.18, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.1,
      emissive: 0x12a8ff, emissiveIntensity: 0.3, transparent: true, opacity: 0.94,
    }),
  };
}

export function makePiece(type, color, mats) {
  const group = new THREE.Group();
  for (const g of geometries()[type]) {
    const mesh = new THREE.Mesh(g, mats[color]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  // Knights face the other side of the board, turned so the profile reads.
  if (type === "n") group.rotation.y = color === "w" ? 0.9 : Math.PI + 0.9;
  return group;
}
