const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const lib = require("esbuild").buildSync({
  stdin: {
    contents: 'export * from "./album"; export {book} from "./guide";',
    resolveDir: path.join(root, "src"),
  },
  bundle: true,
  format: "iife",
  globalName: "Data",
  write: false,
}).outputFiles[0].text;
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const page = await b.newPage({
      viewport: { width: 360, height: 756 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: "reduce",
    });
    const errors = [];
    page.setDefaultTimeout(5000);
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/*", (route) => {
      const u = new URL(route.request().url());
      if (u.origin !== "http://localhost") return route.abort();
      return route.fulfill({ path: path.join(root, "assets", u.pathname) });
    });
    await page.addInitScript(() => {
      window.Field = {
        deviceLanguage: () => "en",
        ...window.Field,
        onlineAvailable: () => true,
        onlineActive: () => false,
        needsVeraChoice: () => true,
        present: () => true,
      };
    });
    const tap = (k) =>
      page
        .locator('[data-action="' + k + '"]:visible')
        .last()
        .tap();
    const body = () => page.locator("body").innerText();
    const shot = async (n) => {
      if (n.startsWith("First")) {
        await page.locator(".veraArt").evaluate((img) => img.decode());
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(140);
      }
      if (process.env.VISTAS)
        await page.screenshot({
          path: path.join(process.env.VISTAS, n + ".png"),
        });
    };
    const check = async (lang) => {
      await page.waitForSelector("html[lang=" + lang + "] .card");
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
      );
    };
    await page.goto("http://localhost/index.html");
    await check("en");
    await page.addScriptTag({ content: lib });
    await page.evaluate(async () => {
      await Data.openLibrary();
      const photo = await (await fetch("field/1-b.jpg")).blob();
      await Data.write({
        ...Data.book.frog,
        photo,
        thumb: photo,
        stamp: Date.now(),
        nickname: "Abeja",
      });
    });
    await page.reload();
    await check("en");
    assert.match(await body(), /World · 1\/118/);
    await tap("search");
    await page.fill("input[type=search]", "frog");
    assert.match(
      await page.locator('[data-action="open:frog"]').innerText(),
      /Frog/,
    );
    await tap("search");
    await tap("chat");
    await page.locator(".veraDisclosure").waitFor();
    await shot("First-EN");
    assert.match(
      await page.locator("#conversation").innerText(),
      /Use offline guide/,
    );
    await tap("leave");
    await tap("settings");
    await shot("Settings-EN");
    await tap("language");
    await tap("locale:es");
    await check("es");
    assert.match(await body(), /Mundo · 1\/118/);
    await tap("chat");
    await page.locator(".veraDisclosure").waitFor();
    await shot("First-ES");
    assert.match(
      await page.locator("#conversation").innerText(),
      /Usar guía local/,
    );
    await tap("leave");
    await tap("settings");
    await tap("language");
    await tap("locale:en");
    await check("en");
    await tap("album");
    assert.match(await body(), /My collection/);
    assert.match(await body(), /Abeja/);
    await tap("guide");
    await tap("scope");
    await tap("area");
    await tap("search");
    await page.fill("input[type=search]", "tree frog");
    await tap("species:1");
    assert.match(await body(), /Mediterranean tree frog/);
    assert.match(await body(), /What to look for/);
    assert.match(await body(), /Habitat|Where to look/);
    // Upgrade the same collection from the WebView-only preference to the
    // native picker. Keep its state separate from localStorage in this test.
    await page.addInitScript(() => {
      const field = window.Field || (window.Field = {});
      field.deviceLanguage = () => "es-ES";
      field.languageSetting = (legacy) =>
        (sessionStorage.choice ||= legacy || "system");
      field.changeLanguage = (code) => {
        sessionStorage.choice = code;
        location.reload();
        return true;
      };
    });
    await page.reload();
    await check("en");
    assert.equal(
      await page.evaluate(() => localStorage.briznaLanguage),
      undefined,
    );
    assert.equal(await page.evaluate(() => sessionStorage.choice), "en");
    await tap("settings");
    await tap("language");
    await shot("Language-EN");
    await tap("locale:system");
    await check("es");
    await tap("settings");
    await tap("language");
    await shot("Language-ES");
    await tap("locale:en");
    await check("en");
    await page.reload();
    await check("en");
    // Simulate changing the app language in Android settings.
    await page.evaluate(() => (sessionStorage.choice = "es"));
    await page.reload();
    await check("es");
    await tap("album");
    assert.match(await body(), /Abeja/);
    assert.deepEqual(errors, []);
    console.log(
      "OK · English Android default, first message in both languages, ES/EN switch, photos, nickname, English guide and species search.",
    );
  } finally {
    await b.close();
  }
})();
