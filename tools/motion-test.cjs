// Exercise the WebView layout and Back routes. Android itself manages the IME.
// Use a shorter viewport for the usable area above an open keyboard.
const assert = require("node:assert/strict");
const path = require("node:path"),
  fs = require("node:fs");
const { chromium } = require("playwright-core");
const assets = path.resolve(__dirname, "../assets");
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await b.newPage({
      viewport: { width: 393, height: 824 },
      isMobile: true,
      hasTouch: true,
    });
    p.setDefaultTimeout(4500);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("**/*", (r) => {
      const url = new URL(r.request().url());
      const file = path.join(assets, url.pathname);
      if (url.origin !== "http://localhost" || !fs.existsSync(file))
        return r.abort();
      return r.fulfill({ path: file });
    });
    const button = (a) => p.locator('[data-action="' + a + '"]:visible').last(),
      tap = (a) => button(a).tap();
    const back = () => p.evaluate(() => window.back());
    const draft = p.locator("#conversation textarea");
    const frame = (sel) => p.locator(sel).boundingBox();
    const visible = async (sel) => {
      const box = await frame(sel);
      assert.ok(
        box &&
          box.x >= -1 &&
          box.x + box.width <= p.viewportSize().width + 1 &&
          box.y + box.height <= p.viewportSize().height + 1 &&
          box.y >= 0,
        sel + JSON.stringify(box),
      );
      return box;
    };
    await p.goto("http://localhost/index.html");
    await button("chat").waitFor();
    await p.evaluate(() => scrollTo(0, 535));
    const y = await p.evaluate(() => scrollY);
    await tap("album");
    await tap("guide");
    assert.equal(await p.evaluate(() => scrollY), y);
    await tap("chat");
    await tap("addFile");
    await button("pick:photo").waitFor();
    await back();
    await draft.waitFor();
    await tap("leave");
    assert.equal(await p.evaluate(() => scrollY), y);
    await tap("search");
    await p.fill("input[type=search]", "rana");
    await tap("chat");
    await back();
    assert.equal(await p.locator("input[type=search]").inputValue(), "rana");
    await tap("search");
    for (const [width, height] of [
      [320, 600],
      [360, 720],
      [393, 824],
      [430, 884],
      [768, 980],
    ]) {
      await p.emulateMedia({
        reducedMotion: width === 393 ? "no-preference" : "reduce",
      });
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(100);
      const origin = await visible("main nav"),
        scanner = await visible("main .dock .scan");
      await tap("chat");
      await p.waitForTimeout(width === 393 ? 500 : 60);
      assert.equal(await p.locator("#conversation nav:visible").count(), 0);
      const field = await visible(".composer"),
        scan = await visible("#conversation .sendQuestion");
      assert.equal(await p.locator("#conversation .scan").count(), 0);
      for (const dim of ["x", "y", "height", "width"]) {
        assert.ok(
          Math.abs(origin[dim] - field[dim]) < 1.1,
          dim + " " + JSON.stringify({ origin, field }),
        );
        assert.ok(
          Math.abs(scanner[dim] - scan[dim]) < 1.1,
          dim + JSON.stringify({ scanner, scan }),
        );
      }
      await tap("addFile");
      await p
        .locator(".attachMenu")
        .evaluate((node) =>
          Promise.all(node.getAnimations().map((anim) => anim.finished)),
        );
      await visible(".attachMenu");
      // The fixed dock must stay below the sheet, even over its last row.
      assert.ok(
        await button("pick:text").evaluate((node) => {
          const { x, y, width, height } = node.getBoundingClientRect();
          return node.contains(
            document.elementFromPoint(x + width / 2, y + height / 2),
          );
        }),
      );
      await back();
      await draft.fill("¿Dónde vive la rana común y de qué se alimenta?");
      await p.setViewportSize({ width, height: 358 });
      await p.waitForTimeout(310);
      await visible(".composer");
      await visible(".sendQuestion");
      await visible("#conversation [data-action=leave]");
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
      await p.setViewportSize({ width, height });
      await tap("leave");
      await tap("chat");
      assert.match(await draft.inputValue(), /rana común/);
      await tap("send");
      await p.locator(".modelBubble").first().waitFor();
      await visible(".sendQuestion");
      assert.ok(await button("send").isDisabled());
      await tap("history");
      await back();
      await draft.waitFor();
      await back();
      console.log(
        width,
        "px, aligned navigation, Back, history, draft, send and IME viewport OK",
      );
    }
    await tap("chat");
    await back();
    await tap("chat");
    await back();
    assert.ok(await p.evaluate(() => !document.querySelector("main").inert));
    assert.deepEqual(errors, []);
    console.log(
      "OK · Chat → attachments → chat, search, list scroll, rapid changes and reduced motion.",
    );
  } finally {
    await b.close();
  }
})();
