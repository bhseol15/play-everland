// Local-space markings stay attached to the animated parts.
export function wildlife(T, g, k) {
  const safari = !!g.children[0].isGroup,
    parts = (safari ? g.children[0] : g).children.slice(),
    b = parts[0],
    h = safari
      ? parts.find((p) => p.isGroup && p.children.length > 2).children[0]
      : k === "giraffe"
        ? g.userData.neckPivot.children[1]
        : parts[1];
  const dark = 0x281d18,
    coat = b.material.color.getHex();
  function ball(p, c, x, y, z, a, d, f) {
    const m = new T.Mesh(
      new T.SphereGeometry(1, 14, 10),
      new T.MeshLambertMaterial({ color: c }),
    );
    m.scale.set(a, d, f);
    m.position.set(x, y, z);
    p.add(m);
    return m;
  }
  function round(m) {
    const q = m.geometry.parameters;
    if (!q.width) return;
    const geom = new T.SphereGeometry(1, 20, 14),
      v = geom.attributes.position;
    for (let i = 0; i < v.count; i++) {
      const r = (x) => Math.sign(x) * Math.pow(Math.abs(x), 0.72);
      v.setXYZ(
        i,
        r(v.getX(i)) * q.width * 0.52,
        r(v.getY(i)) * q.height * 0.52,
        r(v.getZ(i)) * q.depth * 0.52,
      );
    }
    geom.computeVertexNormals();
    m.geometry = geom;
  }
  if (safari) {
    for (const m of parts.slice(2, -1))
      if (m.isMesh && m.material !== b.material) m.visible = false;
    for (const m of parts)
      if (m.isMesh && m.material === b.material && m !== b) {
        m.geometry = new T.CylinderGeometry(0.12, 0.073, 0.74, 12).translate(
          0,
          -0.37,
          0,
        );
        ball(m, coat, 0, -0.08, 0, 0.139, 0.26, 0.17);
        ball(m, coat, 0, -0.67, 0.04, 0.108, 0.075, 0.15);
      }
  }
  const dims = h.geometry.parameters;
  g.traverse((m) => {
    if (m.isMesh && m.visible) round(m);
  });
  function pattern(m) {
    const old = m.geometry;
    old.computeBoundingBox();
    const size = old.boundingBox.getSize(new T.Vector3());
    const geo = old.parameters.radiusTop
      ? new T.CylinderGeometry(0.22, 0.34, 3.6, 56, 100)
      : new T.SphereGeometry(1, 96, 60).scale(
          size.x * 0.54,
          size.y * 0.54,
          size.z * 0.54,
        );
    const v = geo.attributes.position,
      colors = [];
    for (let i = 0; i < v.count; i++) {
      let x = v.getX(i) / size.x,
        y = v.getY(i) / size.y,
        z = v.getZ(i) / size.z;
      let a = z * 10 + Math.sin(13 * y + z * 9) * 0.27 + y * 0.9,
        ink = false;
      if (k === "tiger" || k === "zebra")
        ink =
          Math.cos(a * (k === "tiger" ? 5 : 8)) >
          (k === "tiger" ? 0.51 - y * 0.8 : 0.04);
      if (k === "hyena" || k === "cheetah")
        ink =
          Math.cos(55 * z + 3 * Math.sin(19 * y)) +
            Math.sin(39 * y + Math.cos(31 * z)) >
          1.22;
      if (k === "giraffe") {
        const u = old.parameters.radiusTop
          ? (Math.atan2(x, z) * 4) / Math.PI
          : z * 7;
        const w = y * (old.parameters.radiusTop ? 14 : 4);
        ink =
          Math.max(
            Math.abs(Math.sin(Math.PI * (u + 0.22 * Math.sin(w * 3)))),
            Math.abs(Math.sin(Math.PI * (w + 0.13 * Math.cos(u * 5)))),
          ) < 0.966;
      }
      const c = new T.Color(
        ink
          ? k === "giraffe"
            ? 0x914821
            : dark
          : k === "giraffe"
            ? 0xffdb91
            : coat,
      );
      if (!old.parameters.radiusTop && y < -0.24)
        c.lerp(new T.Color(0xffedca), Math.min(0.8, (-y - 0.24) * 3));
      colors.push(c.r, c.g, c.b);
    }
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    m.geometry = geo;
    m.material = new T.MeshLambertMaterial({ vertexColors: true });
  }
  pattern(b);
  if (k === "giraffe") pattern(g.userData.neckPivot.children[0]);
  if (!safari) {
    const { width: w, height: t, depth: l } = dims;
    for (const s of [-1, 1]) {
      ball(
        h,
        dark,
        s * w * 0.42,
        t * 0.1,
        l * 0.22,
        w * 0.065,
        t * 0.074,
        w * 0.065,
      );
      if (k !== "elephant")
        ball(
          h,
          coat,
          s * w * 0.43,
          t * 0.47,
          -l * 0.15,
          w * 0.14,
          t * 0.27,
          l * 0.094,
        ).rotation.z = -s * 0.6;
    }
    if (k === "elephant") {
      for (const s of [-1, 1])
        ball(h, 0xfff2d5, s * 0.39, -0.62, 0.91, 0.073, 0.079, 0.6).rotation.x =
          0.4;
      ball(g, coat, 0, 2.83, 1.38, 0.92, 0.91, 0.94);
    } else
      ball(
        h,
        k === "giraffe" ? 0xb67d51 : 0x574038,
        0,
        -t * 0.21,
        l * 0.4,
        w * 0.36,
        t * 0.26,
        l * 0.24,
      );
    if (k !== "elephant" && k !== "giraffe") {
      const y = (b.position.y + h.position.y) / 2;
      ball(
        g,
        coat,
        0,
        y,
        b.position.z + h.position.z * 0.73,
        sizeX(),
        h.position.y - y + 0.23,
        h.position.z * 0.39,
      ).rotation.x = 0.45;
      function sizeX() {
        return dims.width * 0.58;
      }
      for (const leg of parts.slice(2)) {
        leg.scale.y = b.position.y / 0.9;
        leg.position.y = b.position.y / 2;
        ball(
          g,
          dark,
          leg.position.x,
          0.06,
          leg.position.z,
          dims.width * 0.2,
          0.07,
          dims.width * 0.24,
        );
      }
    }
    if (k === "rhino") {
      const horn = new T.Mesh(
        new T.ConeGeometry(0.15, 0.61, 16),
        new T.MeshLambertMaterial({ color: 0xdacbb4 }),
      );
      horn.position.set(0, 0.32, 0.57);
      horn.rotation.x = 0.4;
      h.add(horn);
    }
    if (k === "camel")
      for (const z of [-0.38, 0.38])
        ball(b, coat, 0, 0.54, z, 0.39, 0.45, 0.41);
  }
  if (k === "lion")
    for (let i = 0; i < 14; i++) {
      const a = (i * Math.PI) / 7,
        r = dims.width;
      ball(
        h,
        i % 2 ? 0x764222 : 0x93532a,
        r * 0.57 * Math.sin(a),
        r * 0.56 * Math.cos(a),
        -r * 0.21,
        r * 0.22,
        r * 0.3,
        r * 0.31,
      );
    }
  if (safari)
    for (const s of [-1, 1]) {
      ball(h, 0xffffff, s * 0.12, 0.091, 0.274, 0.009, 0.009, 0.009);
      ball(
        h,
        k === "bear" ? 0x976d50 : 0xf6dfba,
        s * 0.064,
        -0.084,
        0.35,
        0.072,
        0.064,
        0.063,
      );
    }
  return g;
}
