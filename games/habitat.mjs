// Batch repeated crowns, moss and spray into a single draw per patch.
export function patch(T, parent, parts, soft = false) {
  const mesh = new T.InstancedMesh(
    soft ? new T.SphereGeometry(1, 10, 7) : new T.DodecahedronGeometry(1),
    new T.MeshLambertMaterial(),
    parts.length,
  );
  const p = new T.Object3D();
  parts.forEach(([x, y, z, w, h, d, color, angle = 0], i) => {
    p.position.set(x, y, z);
    p.scale.set(w, h, d);
    p.rotation.z = angle;
    p.updateMatrix();
    mesh.setMatrixAt(i, p.matrix);
    mesh.setColorAt(i, new T.Color(color));
  });
  parent.add(mesh);
  return mesh;
}
export function crowns(T, parent, trees, kind) {
  const [a, b, c] = {
    river: [0x20765b, 0x4ca968, 0x8ac65b],
    forest: [0x286a50, 0x529358, 0x82ab54],
    acacia: [0x738936, 0x9cab47, 0xbacc6a],
  }[kind];
  const pieces = [];
  for (const [x, y, z] of trees) {
    const wide = kind === "acacia",
      w = wide ? 3.1 : 2.28,
      h = wide ? 0.87 : 2.35;
    pieces.push(
      [x, y, z, w, h, w * 0.92, a],
      [x - 0.32 * w, y + 0.59 * h, z, w * 0.76, h * 0.76, w * 0.73, b],
      [
        x + 0.54 * w,
        y + 0.23 * h,
        z + 0.24 * w,
        w * 0.65,
        h * 0.72,
        w * 0.57,
        c,
      ],
    );
  }
  if (pieces.length) return patch(T, parent, pieces);
}
export function froth(T, parent, x, y, z) {
  return patch(
    T,
    parent,
    Array.from({ length: 28 }, (_, i) => [
      x + 3.1 * Math.cos(i * 2.4) * Math.sqrt(i / 28),
      y + 0.06 + 0.09 * Math.sin(i),
      z + 1.5 * Math.sin(i * 2.4) * Math.sqrt(i / 28),
      0.34 + (i % 4) * 0.13,
      0.15 + (i % 3) * 0.08,
      0.42,
      i % 3 ? 0xe7ffff : 0x8adce3,
    ]),
    true,
  );
}
export function flamingo(T, g, i) {
  const pink = 0xff967f,
    blush = 0xffc7b6,
    black = 0x332632;
  patch(
    T,
    g,
    [
      [0, 1.11, 0, 0.29, 0.32, 0.57, pink],
      [0, 1.15, -0.46, 0.15, 0.12, 0.28, black, 0.2],
      ...[-1, 1].map((s) => [
        s * 0.205,
        1.14,
        -0.09,
        0.133,
        0.235,
        0.465,
        0xef6372,
      ]),
    ],
    true,
  );
  const neck = new T.Group();
  g.add(neck);
  neck.position.set(0, 1.16, 0.34);
  g.userData.neck = neck;
  function tube(parent, path, r, color) {
    parent.add(
      new T.Mesh(
        new T.TubeGeometry(
          new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p))),
          18,
          r,
          8,
          false,
        ),
        new T.MeshLambertMaterial({ color }),
      ),
    );
  }
  tube(
    neck,
    [
      [0, 0, 0],
      [0, 0.34, 0.24],
      [0, 0.72, 0.04],
      [0, 1.02, 0.12],
      [0, 1.05, 0.29],
    ],
    0.068,
    blush,
  );
  patch(
    T,
    neck,
    [
      [0, 1.05, 0.29, 0.135, 0.14, 0.18, pink],
      [0, 1.01, 0.46, 0.09, 0.08, 0.14, blush],
      [0, 0.936, 0.57, 0.062, 0.096, 0.062, black],
      ...[-1, 1].map((s) => [
        s * 0.119,
        1.085,
        0.35,
        0.023,
        0.023,
        0.023,
        black,
      ]),
    ],
    true,
  );
  tube(
    g,
    [
      [0.085, 1, 0],
      [0.09, 0.53, -0.05],
      [0.09, 0, 0],
    ],
    0.026,
    0xd66463,
  );
  tube(
    g,
    i % 2
      ? [
          [-0.08, 1, 0],
          [-0.1, 0.59, -0.23],
          [-0.1, 0.84, 0.19],
        ]
      : [
          [-0.08, 1, 0],
          [-0.1, 0.53, -0.02],
          [-0.1, 0, 0.12],
        ],
    0.026,
    0xd66463,
  );
  g.rotation.y = i * 2.4;
}
