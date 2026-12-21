// UI acceptance test. Only use public examples in an isolated offline session.
const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const app = path.resolve(__dirname, ".."),
  dir = process.env.VISTAS;
const helpers = require("esbuild").buildSync({
  stdin: {
    contents:
      'export * from "./album";export {book} from "./guide";export {taxa} from "./field"',
    resolveDir: app + "/src",
  },
  bundle: true,
  format: "iife",
  write: false,
  globalName: "Lib",
}).outputFiles[0].text;
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 393, height: 824 },
      deviceScaleFactor: dir ? 2 : 1,
      isMobile: true,
      hasTouch: true,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(30000);
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message.slice(0, 140));
    });
    await p.route("**/*", (r) => {
      const u = new URL(r.request().url());
      if (u.origin !== "http://localhost") {
        errors.push(u.origin);
        return r.abort();
      }
      const file = path.join(app, "assets", u.pathname);
      return fs.existsSync(file)
        ? r.fulfill({ path: file })
        : r.fulfill({ status: 404, body: "" });
    });
    await p.addInitScript(() => {
      window.Packs = {
        info: () =>
          JSON.stringify({
            adult: false,
            mode: "wifi",
            optional: 98,
            installed: 0,
            total: 196051460,
            regionBytes: 34776796,
            regionLeft: 19,
            free: 2e9,
            vision: "absent",
            capable: true,
            visionBytes: 185437744,
            saved: 0,
          }),
      };
    });
    const act = (a) => p.locator('[data-action="' + a + '"]:visible').last(),
      tap = (a) => act(a).tap(),
      back = () => p.evaluate(() => window.back());
    const shot = async (n) => {
      await p.waitForTimeout(300);
      assert.ok(
        await p.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            Array.from(
              document.querySelectorAll(".dialogue,.modal,.dock"),
            ).every((e) => e.scrollWidth <= e.clientWidth + 1),
        ),
        n,
      );
      if (dir) {
        fs.mkdirSync(dir, { recursive: true });
        await p.screenshot({ path: path.join(dir, n + ".png") });
      }
    };
    const reply = async (q, regex) => {
      const before = await p.locator(".modelBubble").count();
      await p.fill("#conversation textarea", q);
      await tap("send");
      const text = await p
        .locator(".modelBubble:not(.pending) p")
        .nth(before)
        .innerText();
      console.log(q, text.slice(0, 98));
      assert.match(text, regex);
    };
    await p.goto("http://localhost/index.html");
    await act("chat").waitFor();
    await p.addScriptTag({ content: helpers });
    const photos = [];
    await p.evaluate(async (photos) => {
      await Lib.openLibrary();
      let when = Date.now() - 15;
      for (const [idx, species, name] of [
        [150, "dog", "Roma"],
        [138, "cat", "Nube"],
        [3, 1],
        [143, "cat", "Milo"],
        [87, 29],
        [38, 12],
        [84, 28],
        [0, 0],
        [81, 27],
      ]) {
        const item =
          typeof species === "number" ? Lib.taxa[species] : Lib.book[species];
        const base = photos.find(([i]) => i === idx)?.[1];
        const blob = await fetch(
          base
            ? "data:image/jpeg;base64," + base
            : "field/" + (item.species ?? 1) + ".jpg",
        ).then((r) => r.blob());
        await Lib.write({
          ...item,
          stamp: when++,
          nickname: name || "",
          thumb: blob,
          photo: blob,
        });
      }
    }, photos);
    console.log("Fuentes locales", photos.length);
    await p.reload();
    await p.locator(".known").first().waitFor();
    await shot("Explorar");
    await tap("album");
    await p.locator(".albumCover img").first().waitFor();
    await shot("Coleccion");
    await tap("open:frog");
    await p.locator(".snap img").waitFor();
    await shot("Hallazgo");
    await back();
    await tap("settings");
    await shot("Ajustes");
    await back();
    await tap("chat");
    await shot("Chat");
    await reply("¿Por qué bailan las abejas?", /sol|colmena|danz/i);
    await reply("¿Cómo distingo una rana de un sapo?", /sapo/i);
    await shot("Conversacion");
    await reply("¿Qué he descubierto esta semana?", /9 hallazgos/);
    await tap("history");
    await tap("new");
    await reply("¿Qué comen los gatos?", /gato/i);
    await reply("¿Y dónde viven?", /gato/i);
    await tap("read:cat");
    await p.locator(".sheet").waitFor();
    await back();
    assert.equal(await p.locator(".modelBubble").count(), 2);
    await back();
    await tap("open:cat");
    await tap("chat");
    await act("context").waitFor();
    await reply("¿Qué come?", /gato/i);
    assert.equal(await act("context").count(), 0);
    await reply("¿Dónde vive la rana común?", /rana común/i);
    await reply("¿Y qué come?", /rana común/i);
    await reply("¿Cuántas especies llevo?", /6 especies en 9 hallazgos/);
    await reply("¿Cuántos grupos me quedan?", /111 grupos/);
    await reply("¿Cuántos gatos he encontrado?", /2 hallazgos/);
    await reply("¿Qué tipos de ranas hay?", /Ranita meridional/);
    await reply("¿Por qué ronronean los gatos?", /calmarme/);
    await reply("¿Qué tengo en favoritos?", /0 favoritos/);
    await reply("Dame una pista sin decir el nombre", /pista/i);
    await p.locator('.modelBubble [data-action^="clue:"]').first().tap();
    await back();
    await act("history").waitFor();
    await tap("history");
    await tap("thread:all");
    assert.equal(await p.locator(".modelBubble").count(), 3);
    await back();
    await back();
    for (const [width, height] of [
      [320, 585],
      [430, 884],
    ]) {
      await p.setViewportSize({ width, height });
      await tap("chat");
      await tap("history");
      await tap("new");
      await shot("Chat-" + width);
      await tap("addFile");
      await act("pick:photo").waitFor();
      await act("records").waitFor();
      await act("pick:text").waitFor();
      await tap("records");
      await p
        .locator(".attachMenu .chatRecord")
        .filter({ hasText: "Rana común" })
        .first()
        .tap();
      await p.locator(".queued img").waitFor();
      assert.equal(await p.locator(".startChat:visible").count(), 0);
      await reply("¿Qué come?", /insectos/i);
      await p.locator(".userBubble .sentPhoto").waitFor();
      assert.equal(await p.locator("#conversation .scan").count(), 0);
      await back();
      await tap("settings");
      await shot("Ajustes-" + width);
      await back();
    }
    assert.deepEqual(errors, []);
    console.log(
      "OK · 3 widths, local Q&A, personal history, topic changes, navigation and settings.",
    );
  } finally {
    await browser.close();
  }
})();
