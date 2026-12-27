const key = "play-everland:wardrobe:v1";
export const hats = {
  panda_band: "🐼 판다 머리띠",
  tiger_band: "🐯 호랑이 머리띠",
  rabbit_band: "🐰 토끼 머리띠",
  fox_hat: "🦊 사막여우 털모자",
};
export function readWear() {
  let data = {};
  try {
    data = JSON.parse(localStorage.getItem(key)) || {};
  } catch {}
  const owned = Object.keys(hats).filter(
    (id) => Array.isArray(data.owned) && data.owned.includes(id),
  );
  return { owned, active: owned.includes(data.active) ? data.active : null };
}
export function wear(id, paid = []) {
  const w = readWear();
  for (const item of paid)
    if (
      item.wearable &&
      Object.hasOwn(hats, item.id) &&
      !w.owned.includes(item.id)
    )
      w.owned.push(item.id);
  if (!id || w.owned.includes(id)) w.active = id || null;
  try {
    localStorage.setItem(key, JSON.stringify(w));
    return true;
  } catch {
    return false;
  }
}
export function outfit(T, root, id = readWear().active) {
  const cap = root.getObjectByName("cap"),
    old = root.getObjectByName("souvenir");
  if (old) old.parent.remove(old);
  cap.visible = !id;
  if (!id) return;
  const hat = new T.Group();
  hat.name = "souvenir";
  hat.position.set(0, 1.38, 0.13);
  cap.parent.add(hat);
  function add(geo, c, x, y, z, tilt = 0) {
    const m = new T.Mesh(geo, new T.MeshLambertMaterial({ color: c }));
    m.position.set(x, y, z);
    m.rotation.z = tilt;
    hat.add(m);
  }
  const fox = id === "fox_hat",
    rabbit = id === "rabbit_band",
    panda = id === "panda_band";
  if (fox)
    add(
      new T.SphereGeometry(0.646, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
      0xe6ccb2,
      0,
      0.18,
      0,
    );
  else
    add(
      new T.TorusGeometry(0.608, 0.095, 10, 24, Math.PI),
      panda ? 0x222222 : rabbit ? 0xf472b6 : 0xf97316,
      0,
      0,
      0,
    );
  for (const s of [-1, 1]) {
    if (panda)
      add(new T.SphereGeometry(0.247, 14, 12), 0x20232c, s * 0.456, 0.608, 0);
    else if (rabbit) {
      for (const inner of [false, true])
        add(
          new T.CylinderGeometry(
            inner ? 0.076 : 0.133,
            inner ? 0.095 : 0.16,
            inner ? 0.684 : 0.912,
            12,
          ),
          inner ? 0xf9a8d4 : 0xffffff,
          s * 0.304,
          0.95,
          inner ? 0.07 : 0,
          -s * 0.12,
        );
    } else
      for (const inner of [false, true])
        add(
          new T.ConeGeometry(
            inner ? 0.13 : 0.25,
            inner ? 0.38 : fox ? 0.68 : 0.42,
            12,
          ),
          fox ? (inner ? 0xfff1e6 : 0xddb892) : inner ? 0x222222 : 0xf97316,
          s * 0.46,
          fox ? 0.84 : 0.68,
          inner ? 0.09 : 0,
          -s * (fox ? 0.35 : 0),
        );
  }
}
