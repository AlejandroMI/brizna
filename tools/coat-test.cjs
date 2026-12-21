// Exercise the exact RGB+class contract used by Main.fur, with no ML runtime.
const path = require("node:path"),
  assert = require("node:assert/strict");
const code = require("esbuild").buildSync({
  entryPoints: [path.resolve(__dirname, "../src/coat.js")],
  nodePaths: require.resolve.paths("three"),
  platform: "node",
  bundle: true,
  format: "cjs",
  write: false,
}).outputFiles[0].text;
const mod = { exports: {} },
  w = {};
new Function("module", "window", code)(mod, w);
const { analyzeCoat, estimate, manualCoat, tones, patterns, tint } =
  mod.exports;
const gray = (v, kind = 8) => [v, v, v, kind],
  orange = [226, 145, 78, 8],
  brown = [132, 69, 32, 8];
function mask(sample) {
  const bytes = Buffer.alloc(64 * 64 * 4);
  for (let y = 0; y < 64; y++)
    for (let x = 0; x < 64; x++) bytes.set(sample(x, y), 4 * (x + y * 64));
  return bytes.toString("latin1");
}
function check(label, sample, color, pattern, kind = "cat") {
  const c = analyzeCoat(mask(sample), kind);
  assert.deepEqual(
    c ? [c.color, c.pattern] : [],
    color ? [color, pattern] : [],
    label,
  );
  if (c) {
    assert.equal(c.label, kind);
    assert.ok(c.segmented);
    assert.equal(c.layout.length, 9);
    assert.ok(c.layout.every((p) => Number.isFinite(p) && p >= 0 && p <= 1));
    assert.ok(Number.isFinite(c.median));
    assert.deepEqual(c, analyzeCoat(mask(sample), kind));
  }
  return c;
}
check("black", () => gray(30), "negro", "liso");
const pale = check("white", () => gray(228), "nieve", "liso");
check("cool gray", () => [127, 129, 134, 8], "gris", "liso");
check("ginger", () => orange, "cobre", "liso");
check("chestnut", () => brown, "cafe", "liso");
check(
  "warm side light",
  (x) => (x < 24 ? [117, 87, 64, 8] : [248, 235, 204, 8]),
  "nieve",
  "liso",
);
check("diffuse shade", (x) => gray(71 + x * 2), "gris", "liso");
check("striped", (x) => gray(x % 8 < 3 ? 48 : 141), "gris", "rayas");
check("ginger tabby", (x) => (x % 8 < 3 ? brown : orange), "cobre", "rayas");
check(
  "white bib",
  (x, y) => gray(x > 21 && x < 43 && y > 31 ? 226 : 37),
  "negro",
  "esmoquin",
);
const patch = check(
  "white dominant",
  (x) => gray(x < 16 ? 32 : 223),
  "negro",
  "manchas",
);
assert.ok(patch.shift > 0 && patch.layout[2] > patch.layout[0]);
assert.equal(patch.median, 32);
check(
  "orange and white",
  (x) => (x < 15 ? orange : gray(219)),
  "cobre",
  "manchas",
);
check(
  "three colors",
  (x) => (x < 21 ? gray(226) : x < 42 ? orange : gray(28)),
  "negro",
  "tricolor",
);
check(
  "edge contamination",
  (x, y) =>
    x < 12 || x > 51 || y < 12 || y > 51
      ? gray(246, 0)
      : x === 12 || x === 51 || y === 12 || y === 51
        ? gray(246)
        : gray(36),
  "negro",
  "liso",
);
const together = (x) => (x < 26 ? gray(43) : gray(227, 12));
check("cat with dog", together, "negro", "liso");
check("dog with cat", together, "nieve", "liso", "dog");
assert.equal(analyzeCoat(mask(together)), undefined);
check("two cats", (x) => (x < 29 ? orange : x > 34 ? gray(32) : gray(143, 0)));
check(
  "small disconnected speck",
  (x, y) =>
    x > 18 && x < 46 && y > 18 && y < 46
      ? gray(210)
      : x === 63 && y === 63
        ? gray(18)
        : gray(45, 0),
  "nieve",
  "liso",
);
check("dog-only mask", () => gray(45, 12));
check("missing mask", () => gray(255, 0));
check("small cat", (x, y) => (x < 9 && y < 9 ? orange : gray(23, 0)));
check("scattered mask", (x, y) => ((x + y) % 2 ? orange : gray(33, 0)));
assert.equal(analyzeCoat(mask(() => orange)).label, "cat");
assert.equal(analyzeCoat("bad", "cat"), undefined);
// A cat under warm light. The brightest region is below the old white
// cutoff. The blaze and chin are bounded by dark cheeks above the bib.
for (const light of [0.68, 1, 1.15]) {
  const tux = check(
    "indoor blaze",
    (x, y) => {
      const cheek = Math.abs(x - 32);
      const white =
        (y >= 17 && cheek < Math.min(20, (y - 16) * 0.76)) || y > 32;
      return (white ? [154, 136, 119] : [16, 13, 12])
        .map((v) => Math.round(light * v))
        .concat(8);
    },
    "negro",
    "antifaz",
  );
  assert.ok(tux.markings.width > 0 && tux.markings.width < 0.16);
  assert.ok(tux.markings.flankSize >= 0 && tux.markings.flankSize <= 1);
  assert.deepEqual(manualCoat(tux, "negro", "antifaz").markings, tux.markings);
  assert.equal(manualCoat(tux, "negro", "liso").markings, undefined);
  check(
    "indoor brown tabby",
    (x) =>
      (x % 8 < 3 ? [31, 24, 17] : [114, 90, 66])
        .map((v) => Math.round(light * v))
        .concat(8),
    "cafe",
    "rayas",
  );
}
// The old darkest-band estimate must not become a black chest again.
const legacy = {
  pattern: "antifaz",
  color: "negro",
  markings: { width: 0.081, coverage: 0.72, height: 0.12, drift: 0.01, bib: 1 },
};
const converted = manualCoat(legacy, "negro", "antifaz");
assert.equal(converted.markings.bib, undefined);
assert.equal(converted.markings.width, legacy.markings.width);
assert.equal(converted.markings.coverage, legacy.markings.coverage);
assert.equal(legacy.markings.bib, 1);
assert.ok(converted.markings.flankSize > 0);
const preset = manualCoat(undefined, "negro", "antifaz");
assert.ok(preset.markings.coverage > 0.5);
assert.equal(Object.keys(patterns).indexOf("tricolor"), 4);
const manual = manualCoat(pale, "negro", "manchas");
assert.equal(manual.white, 0.34);
assert.equal(manual.median, 46);
assert.equal(pale.white, 1);
assert.deepEqual(manualCoat(patch, "cobre", "manchas").layout, patch.layout);
for (const color of Object.keys(tones))
  for (const pattern of Object.keys(patterns)) {
    const c = manualCoat(undefined, color, pattern);
    assert.ok(
      [c.seed, c.white, c.shift, c.median, ...c.layout].every(Number.isFinite),
    );
    assert.ok(c.edited);
  }
// A manually selected dog coat used to pass missing brightness to the
// shader when segmentation had failed. Verify the uniforms without a GPU.
const T = require("three");
for (const c of [
  manualCoat(undefined, "gris", "manchas"),
  { color: "negro", pattern: "liso" },
]) {
  const mesh = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial());
  tint(mesh, c, "dog");
  const shader = {
    uniforms: {},
    vertexShader: "#include <begin_vertex>",
    fragmentShader: "#include <map_fragment>",
  };
  mesh.material.onBeforeCompile(shader);
  for (const key of ["coatBase", "details", "zones"]) {
    assert.ok(shader.uniforms[key].value.toArray().every(Number.isFinite));
  }
  mesh.geometry.dispose();
  mesh.material.dispose();
}
(async () => {
  // Missing bridge, invalid mask and out-of-order replies.
  const src = "data:image/jpeg;base64,abc";
  assert.equal(await estimate(src, "cat"), undefined);
  w.Brizna = {
    fur() {
      throw new Error("gone");
    },
  };
  assert.equal(await estimate(src, "cat"), undefined);
  const calls = [];
  w.Brizna.fur = (_, id) => calls.push(id);
  const first = estimate(src, "cat"),
    second = estimate(src, "cat"),
    third = estimate(src, "cat");
  w.furResult(calls[2], "malformed%%");
  w.furResult(calls[1], btoa(mask(() => gray(29))));
  w.furResult(calls[0], btoa(mask(() => orange)));
  w.furResult(calls[0], null);
  assert.equal((await first).color, "cobre");
  assert.equal((await second).color, "negro");
  assert.equal(await third, undefined);
  console.log(
    "OK · coats, connected components, absent / mixed masks, 30 manual combinations, out-of-order replies",
  );
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
