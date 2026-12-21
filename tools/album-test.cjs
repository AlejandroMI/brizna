// Exercise old data URLs and new Blobs together, in an isolated browser storage partition.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const path = require("node:path");
const esbuild = require("esbuild");
const app = path.resolve(__dirname, "..");
const helpers = esbuild.buildSync({
  bundle: true,
  format: "iife",
  write: false,
  globalName: "Lib",
  stdin: {
    contents: 'export * from "./album";export {book} from "./guide";',
    resolveDir: app + "/src",
  },
}).outputFiles[0].text;
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await b.newPage({
      viewport: { width: 360, height: 720 },
      hasTouch: true,
      isMobile: true,
    });
    p.setDefaultTimeout(15000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("http://localhost/**", (r) =>
      r.fulfill({
        path: path.join(app, "assets", new URL(r.request().url()).pathname),
      }),
    );
    await p.goto("http://localhost/index.html");
    await p.addScriptTag({ content: helpers });
    const result = await p.evaluate(async () => {
      await Lib.openLibrary();
      const cat = Lib.book.cat;
      const sample = await fetch("field/1.jpg").then((r) => r.blob());
      const legacy = await new Promise((resolve) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result);
        r.readAsDataURL(sample);
      });
      const thumb = await fetch("field/0.jpg").then((r) => r.blob());
      const seed = await new Promise((resolve) => {
        const r = indexedDB.open("brizna", 1);
        r.onsuccess = () => resolve(r.result);
      });
      const t = seed.transaction("photos", "readwrite");
      const store = t.objectStore("photos");
      for (let i = 1; i <= 240; i++) {
        store.put({
          ...cat,
          stamp: i,
          nickname: "Prueba " + i,
          photo: i === 1 ? legacy : sample,
          thumb: i === 1 ? legacy : thumb,
        });
      }
      await new Promise((ok, fail) => {
        t.oncomplete = ok;
        t.onabort = fail;
      });
      const start = performance.now(),
        rows = await Lib.openLibrary();
      const ms = performance.now() - start;
      const newest = rows[0],
        oldest = rows[rows.length - 1];
      const same = (await Lib.photoData(newest.photo)) === legacy;
      await Lib.write({ ...newest, nickname: "Gato Zeta" });
      await Lib.write({ ...oldest, nickname: "Gato Alfa" });
      const after = await Lib.openLibrary();
      return {
        ms,
        same,
        count: rows.length,
        oldest: oldest.stamp,
        newest: newest.stamp,
        blobCount: after.filter((r) => r.photo.startsWith("blob:")).length,
        migrated: (await Lib.photoData(after.at(-1).photo)) === legacy,
      };
    });
    assert.equal(result.count, 240);
    assert.equal(result.blobCount, 240);
    assert.ok(result.same && result.migrated);
    assert.equal(result.oldest, 1);
    assert.equal(result.newest, 240);
    console.log(
      "240 mixed observations, exact preservation of photo bytes and legacy import.",
      Math.round(result.ms),
      "ms to retrieve",
    );
    const tap = (k) =>
      p
        .locator('[data-action="' + k + '"]')
        .first()
        .tap();
    const back = () => p.evaluate(() => window.back());
    await p.reload();
    await p.locator(".known").first().waitFor();
    await tap("album");
    assert.equal(await p.locator(".card").count(), 1);
    assert.equal(await p.locator(".albumTotal").innerText(), "240");
    const cover = p.locator(".albumCover img");
    await cover.evaluate((el) => el.decode());
    const coverUrl = await cover.getAttribute("src");
    assert.match(coverUrl, /^blob:/);
    assert.equal(await cover.getAttribute("loading"), "lazy");
    assert.equal(await p.locator(".card .fig").count(), 0);
    await tap("open:cat");
    const image = p.locator(".snap img");
    await image.evaluate((el) => el.decode());
    assert.notEqual(await image.getAttribute("src"), coverUrl);
    assert.equal(await p.locator(".albumStrip .child").count(), 240);
    assert.equal(
      await p.locator(".albumStrip img").first().getAttribute("src"),
      coverUrl,
    );
    await tap("open:120");
    await p.locator(".sheet h1", { hasText: "Prueba 120" }).waitFor();
    await image.waitFor();
    await back();
    await p.locator(".albumStrip").waitFor();
    assert.ok(await p.locator(".albumStrip").evaluate((el) => el.scrollLeft > 0));
    await back();
    await tap("scope");
    assert.equal(await p.locator(".recentRecords .child").count(), 4);
    await back();
    await tap("search");
    await p.fill("input[type=search]", "alfa");
    assert.equal(await p.locator(".card").count(), 1);
    await tap("open:1");
    await image.evaluate((el) => el.decode());
    assert.match(await image.getAttribute("src"), /^blob:/);
    await tap("nickname");
    await p.fill(".modal input", "Nina");
    await tap("rename");
    await p.locator(".sheet h1", { hasText: "Nina" }).waitFor();
    await image.waitFor();
    await p.reload();
    await p.locator(".known").first().waitFor();
    await tap("album");
    await tap("search");
    await p.fill("input[type=search]", "nina");
    await tap("open:1");
    assert.ok(
      await image.evaluate(async (el) => {
        await el.decode();
        return el.naturalWidth > 0;
      }),
    );
    await tap("delete");
    await tap("remove");
    await p.locator("section.empty").waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "OK · Grouping, recents, search by nickname, preview, rename, restart and deletion",
    );
  } finally {
    await b.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
