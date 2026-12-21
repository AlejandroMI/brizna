// Exercise the WebView build with deterministic network, memory and API states.
// Actual APK, HTTP, and storage checks are separate from this UI suite.
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const path = require("node:path");
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const errors = [];
    for (const test of ["standard", "metered", "limited", "disabled"]) {
      const page = await browser.newPage({
        viewport: {
          width: test === "limited" ? 320 : 390,
          height: test === "limited" ? 590 : 830,
        },
      });
      page.setDefaultTimeout(4000);
      page.on("pageerror", (e) => errors.push(e.message));
      await page.route("http://localhost/**", (r) =>
        r.fulfill({
          path: path.join(
            __dirname,
            "../assets",
            new URL(r.request().url()).pathname,
          ),
        }),
      );
      await page.addInitScript((test) => {
        const fixed = false;
        window.state = {
          adult: false,
          capable: test !== "limited",
          vision: fixed ? "included" : "absent",
          optional: fixed ? 0 : 98,
          regionBytes: fixed ? 0 : 34776796,
          regionLeft: fixed ? 0 : 19,
          total: fixed ? 0 : 196051460,
          installed: 0,
          saved: 0,
          visionBytes: fixed ? 0 : 185437744,
          mode: test === "disabled" ? "never" : "wifi",
          active: "",
          last: "",
          result: "",
          free: 2200000000,
          network: test === "metered" ? "metered" : "free",
          memory: 4050,
          api: 35,
          name: "Test device",
        };
        window.calls = [];
        window.Packs = {
          info: () => JSON.stringify(state),
          mode: (v) => (state.mode = v),
          start: (key) => {
            state.active = key;
            state.expected = 185437744;
            state.done = 95000000;
            calls.push(key);
          },
          cancel: () => {
            state.active = "";
            state.result = "cancelled";
          },
          remove: () => true,
        };
        window.Field = {
          onlineActive: () => false,
          ask: () => calls.push("online"),
        };
      }, test);
      await page.goto("http://localhost/index.html");
      const button = (act) =>
        page.locator('[data-action="' + act + '"]').last();
      const tap = (act) => button(act).click();
      const text = () => page.locator(".modal").textContent();
      const calls = () => page.evaluate(() => window.calls);
      await button("chat").waitFor();
      assert.equal(await page.locator(".packWelcome,.modal").count(), 0);
      assert.deepEqual(await calls(), []);
      await tap("settings");
      assert.doesNotMatch(await text(), /Gemini|Nano|pruebas|modelo|instalar/i);
      await tap("pack:open");
      assert.equal(
        await button("pack:vision").count(),
        test === "limited" ? 0 : 1,
      );
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        page.viewportSize().width,
      );
      await tap("pack:iberia");
      if (["metered", "disabled"].includes(test)) {
        assert.deepEqual(await calls(), []);
        await tap(
          test === "metered" ? "pack:mode-all-iberia" : "pack:mode-wifi-iberia",
        );
      }
      assert.deepEqual(await calls(), ["iberia"]);
      await tap("pack:cancel");
      assert.match(await text(), /cancelada/);
      await tap("pack:settings");
      await tap("reader");
      for (const word of [
        "delfines",
        "¿Cómo se echa una siesta un delfín?",
        "bigotes",
      ]) {
        await page.fill("#pocketQuery", word);
        assert.ok(await page.locator(".quickReading[open]").count(), word);
      }
      await tap("close");
      await tap("chat");
      await tap("prompt:0");
      assert.match(
        await page.locator(".modelBubble p").first().innerText(),
        /colmena/,
      );
      assert.deepEqual(await calls(), ["iberia"]);
      await page.close();
    }
    assert.deepEqual(errors, []);
    console.log(
      "OK · Single Android app, first run, metered networks, cancellation, limited RAM, readings and offline conversation.",
    );
  } finally {
    await browser.close();
  }
})();
