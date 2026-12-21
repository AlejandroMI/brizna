// Coordinates are in fractions of the shorter side of the original photo.
// The display and the classifier use exactly the same square.
export function framing(
  host,
  source,
  width,
  height,
  { zoom = 1, x = 0, y = 0 } = {},
  controls,
) {
  const shortest = Math.min(width, height);
  const w = width / shortest,
    h = height / shortest;
  const touches = new Map();
  let last;
  const clamp = (n, limit) => Math.max(-limit, Math.min(limit, n));
  function paint() {
    x = clamp(x, (w - 1 / zoom) / 2);
    y = clamp(y, (h - 1 / zoom) / 2);
    source.style.width = 100 * w * zoom + "%";
    source.style.height = 100 * h * zoom + "%";
    source.style.left = (0.5 - (w * 0.5 + x) * zoom) * 100 + "%";
    source.style.top = (0.5 - (h * 0.5 + y) * zoom) * 100 + "%";
    if (controls) {
      const adjusted = controls.querySelector("output");
      adjusted.textContent = Number(zoom.toFixed(1)) + "×";
      controls
        .querySelectorAll("button")
        .forEach((b) =>
          b.classList.toggle(
            "current",
            Math.abs(zoom - Number(b.value)) < 0.06,
          ),
        );
    }
  }
  function change(value, from, to = from) {
    const rect = host.getBoundingClientRect();
    const next = Math.max(1, Math.min(5, value));
    if (from) {
      x +=
        ((from.x - rect.left) / rect.width - 0.5) / zoom -
        ((to.x - rect.left) / rect.width - 0.5) / next;
      y +=
        ((from.y - rect.top) / rect.height - 0.5) / zoom -
        ((to.y - rect.top) / rect.height - 0.5) / next;
    }
    zoom = next;
    paint();
  }
  function pair() {
    const [a, b] = touches.values();
    return {
      x: (a.x + b.x) * 0.5,
      y: (a.y + b.y) * 0.5,
      d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
    };
  }
  host.onpointerdown = (e) => {
    if (touches.size >= 2) return;
    host.setPointerCapture(e.pointerId);
    touches.set(e.pointerId, e);
    if (touches.size > 1) last = null;
    else if (
      last &&
      e.timeStamp - last.timeStamp < 290 &&
      Math.hypot(e.x - last.x, e.y - last.y) < 24
    ) {
      change(zoom > 1 ? 1 : 2, e);
      last = null;
    } else last = e;
  };
  host.onpointermove = (e) => {
    const prev = touches.get(e.pointerId);
    if (!prev) return;
    const before = touches.size === 2 ? pair() : prev;
    touches.set(e.pointerId, e);
    if (touches.size === 2) {
      const after = pair();
      change((zoom * after.d) / before.d, before, after);
    } else change(zoom, prev, e);
  };
  host.onpointerup =
    host.onpointercancel =
    host.onlostpointercapture =
      (e) => touches.delete(e.pointerId);
  if (controls)
    controls.onclick = (e) => {
      const button = e.target.closest("button");
      if (!button) return;
      e.stopPropagation();
      if (button.value === "1") x = y = 0;
      change(Number(button.value));
    };
  paint();
  return () => ({ x, y, zoom });
}
export function crop(img, w, h, n, { zoom = 1, x = 0, y = 0 } = {}) {
  const c = document.createElement("canvas"),
    shortest = Math.min(w, h),
    side = shortest / zoom;
  c.width = c.height = Math.max(1, Math.round(Math.min(side, n)));
  c.getContext("2d").drawImage(
    img,
    (w - side) * 0.5 + x * shortest,
    (h - side) * 0.5 + y * shortest,
    side,
    side,
    0,
    0,
    c.width,
    c.height,
  );
  return c.toDataURL("image/jpeg", 0.91);
}
export const zoomBar =
  '<div class="zoomBar"><button value="1">1×</button><button value="2">2×</button><button value="3">3×</button><output></output></div>';
