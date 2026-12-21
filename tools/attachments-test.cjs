// Exercise actual file inputs, local matching and privacy with a stub for
// the Android model callback. This is not a recognition accuracy test.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict"),
  path = require("node:path"),
  fs = require("node:fs");
const assets = path.resolve(__dirname, "../assets");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage({
      viewport: { width: 360, height: 740 },
      hasTouch: true,
      isMobile: true,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(4500);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("**/*", (route) => {
      const u = new URL(route.request().url());
      if (u.origin !== "http://localhost") {
        errors.push(u.origin);
        return route.abort();
      }
      const file = path.join(assets, u.pathname);
      return fs.existsSync(file)
        ? route.fulfill({ path: file })
        : route.fulfill({ status: 404 });
    });
    await p.addInitScript(() => {
      window.sent = [];
      window.Field = {
        onlineActive: () => true,
        ask: (...parts) => window.sent.push(parts),
      };
      window.Brizna = {
        detect(data, id) {
          if (!data.startsWith("/9j/")) throw Error("not jpeg");
          window.lastToken = id;
          if (window.hold) return;
          const votes = Array(1000).fill(0);
          votes[30] = 215;
          setTimeout(
            () => window.result(id, votes, { herps: { 54: 221 } }),
            50,
          );
        },
      };
    });
    const button = (a) => p.locator('[data-action="' + a + '"]:visible').last(),
      tap = (a) => button(a).tap();
    const back = () => p.evaluate(() => window.back());
    const question = p.locator("#conversation textarea");
    async function attach(type, source) {
      await tap("addFile");
      const [chooser] = await Promise.all([
        p.waitForEvent("filechooser"),
        tap("pick:" + type),
      ]);
      await chooser.setFiles(source);
      await button("detach").waitFor();
    }
    const photo = path.join(assets, "field/1.jpg");
    await p.goto("http://localhost/index.html");
    await tap("chat");
    assert.equal(await p.locator("#conversation .scan").count(), 0);
    const glyph = await button("send").innerHTML();
    await question.fill("¿Qué come?");
    await attach("photo", photo);
    await tap("detach");
    assert.equal(await question.inputValue(), "¿Qué come?");
    await attach("photo", photo);
    await back();
    await tap("chat");
    await p.locator(".queued img").waitFor();
    assert.equal(await question.inputValue(), "¿Qué come?");
    await tap("send");
    await p.locator(".modelBubble:not(.pending)").first().waitFor();
    const reply = await p.locator(".modelBubble").first().innerText();
    console.log(reply);
    assert.match(reply, /Ranita meridional/);
    assert.match(reply, /insect|invertebrad|araña/i);
    assert.equal(await button("send").innerHTML(), glyph);
    assert.ok(await button("send").isDisabled());
    await p.evaluate(() => (window.hold = true));
    await attach("photo", photo);
    await tap("send");
    await button("cancel").waitFor();
    assert.equal(await button("send").innerHTML(), glyph);
    await tap("cancel");
    await button("detach").waitFor();
    await p.evaluate(() => window.result(window.lastToken, null));
    assert.equal(await p.locator(".modelBubble").count(), 1);
    await tap("detach");
    const note = {
      name: "mi-nota.md",
      mimeType: "text/markdown",
      buffer: Buffer.from(
        "Nidos cerca del río. <b>Trino</b>. " +
          "Anotación. ".repeat(80) +
          "FINAL PRIVADO.",
      ),
    };
    await attach("text", note);
    await tap("send");
    assert.match(
      await p.locator(".modelBubble p").last().innerText(),
      /Nidos cerca del río/,
    );
    assert.equal(await p.locator(".modelBubble p b").count(), 0);
    assert.doesNotMatch(
      await p.evaluate(() => localStorage.getItem("brizna.conversations.v1")),
      /base64|FINAL PRIVADO/,
    );
    await p.evaluate(() => {
      window.Brizna.detect = (image, id) => window.result(id, null);
    });
    await attach("photo", photo);
    await tap("send");
    assert.match(
      await p.locator(".modelBubble p").last().innerText(),
      /suficiente seguridad/,
    );
    assert.deepEqual(await p.evaluate(() => window.sent), []);
    assert.deepEqual(errors, []);
    console.log(
      "OK · Images, file picker, draft, send, cancel, late results, escaped note, no remote chat requests.",
    );
  } finally {
    await browser.close();
  }
})();
