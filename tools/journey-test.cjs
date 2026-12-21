// Exercise the WebView UI with deterministic bridge replies. This does not
// measure on-device inference, camera accuracy or the online provider.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const assets = path.resolve(__dirname, "../assets");
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 360, height: 740 },
      hasTouch: true,
      isMobile: true,
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.text().includes("Shader Error"))
        errors.push(m.text().slice(0, 200));
    });
    // CPU-only CI runners compile shaders synchronously on the first frame.
    p.setDefaultTimeout(30000);
    await p.route("http://localhost/**", (r) => {
      const file = new URL(r.request().url()).pathname;
      let target = path.join(assets, file);
      // A local stand-in for an already verified model isolates the bridge test
      // from network availability. Full model checks run separately.
      if (file === "/models/pigeon.glb")
        target = path.join(assets, "models/bird.glb");
      if (!fs.existsSync(target)) return r.fulfill({ status: 404, body: "" });
      return r.fulfill({ path: target });
    });
    await p.addInitScript(() => {
      window.requests = [];
      const cached = new Set();

      window.Field = {
        onlineActive: () => true,
        present: (k) => cached.has(k),
        model: (token, k) => {
          window.requests.push(["model", k]);
          setTimeout(() => {
            if (k === "pigeon") cached.add(k);
            window.fieldReply(token, k === "pigeon" ? "ok" : "failed", "");
          }, 320);
        },
        article: (token, key) => {
          window.requests.push(["article", key]);
          setTimeout(
            () =>
              window.fieldReply(
                token,
                "ok",
                JSON.stringify({
                  text: "LECTURA LOCAL <img onerror=alert(1)>",
                  rev: key === "s0" ? 124 : 123,
                  title:
                    key === "xdolphin"
                      ? "Delphinidae"
                      : key === "s0"
                        ? "Pelophylax perezi"
                        : "Hyla meridionalis",
                }),
              ),
            35,
          );
        },
        cancel: (id) => window.requests.push(["cancel", id]),
        ask: (id, task, text, jpeg) => {
          if (task === "chat") {
            window.requests.push(["chat", JSON.parse(text), jpeg?.length || 0]);
            setTimeout(() => window.fieldReply(id, "partial", "Datos de "), 10);
            setTimeout(
              () =>
                window.fieldReply(id, "ok", "Datos de prueba <b>sin HTML</b>."),
              250,
            );
          }
        },
      };
      window.Brizna = {
        detect: (jpeg, token) => {
          const scores = Array(1000).fill(0);
          scores[30] = 215;
          setTimeout(
            () => window.result(token, scores, { herps: { 54: 221 } }),
            25,
          );
        },
      };
    });
    const button = (k) => p.locator('[data-action="' + k + '"]').first();
    const tap = (k) => button(k).tap();
    const back = () => p.evaluate(() => window.back());
    const req = (k) =>
      p.evaluate((k) => window.requests.filter((r) => r[0] === k), k);
    const question = async (q) => {
      await p.fill("#conversation textarea", q);
      await tap("send");
      await p.locator(".pending").waitFor({ state: "detached" });
    };
    await p.goto("http://localhost/index.html");
    await button("chat").waitFor();
    await p.waitForTimeout(100);
    assert.equal(await p.locator("nav button").count(), 3);
    const originalViewport = p.viewportSize();
    await tap("search");
    await p.fill(".search input", "ranita");
    for (const [width, height] of [
      [320, 320],
      [360, 372],
      [393, 405],
      [412, 465],
    ]) {
      await p.setViewportSize({ width, height });
      assert.equal(await p.locator(".dock").isVisible(), false);
      const row = await button("open:frog").boundingBox();
      assert.ok(row.width > width * 0.8 && row.y + row.height <= height);
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
    }
    await tap("search");
    await p.setViewportSize(originalViewport);
    await p.locator(".dock").waitFor();
    await tap("open:pigeon");
    await tap("preview");
    await back();
    await tap("open:pigeon");
    await tap("preview");
    await p.locator(".stage canvas").waitFor();
    assert.equal((await req("model")).length, 1);
    await tap("full");
    await tap("zoom");
    await back();
    assert.equal(await p.locator(".expanded").count(), 0);
    await tap("center");
    await back();
    await tap("open:hedgehog");
    await tap("preview");
    await button("download").waitFor();
    assert.equal(await p.locator(".stage img").count(), 1);
    await back();
    await tap("search");
    await p.fill("input[type=search]", "ranita");
    await tap("jumpArea");
    await tap("species:1");
    assert.equal(
      await p.locator(".identity i").innerText(),
      "Hyla meridionalis",
    );
    await tap("reference:1");
    await tap("reference:1.1.0");
    assert.match(await p.locator(".portrait").getAttribute("src"), /1-b.jpg/);
    await tap("zoomPhoto");
    assert.match(
      await p.locator(".portrait").getAttribute("style"),
      /scale\(2.2\)/,
    );
    await back();
    await tap("compare");
    await tap("focus:3");
    await tap("reference:3.0.1");
    await back();
    await p.locator(".compareModal").waitFor();
    await back();
    await tap("article");
    await p.locator("#wiki .reading[open]").waitFor();
    assert.equal(await p.locator("#wiki img").count(), 0);
    assert.deepEqual(await req("article"), [["article", "s1"]]);
    await tap("chat");
    await question("¿Cómo la distingo de la rana común?");
    await tap("more:0");
    await p.locator('.evidence [data-action="versus:1.0"]').waitFor();
    assert.equal((await req("chat")).length, 0);
    assert.equal(await p.locator(".evidence .contextCard").count(), 2);
    assert.equal(
      await p.locator('.evidence [data-action="wiki:123"]').count(),
      1,
    );
    await tap("include:s0");
    await p.locator('.evidence [data-action="wiki:124"]').waitFor();
    assert.deepEqual(await req("article"), [
      ["article", "s1"],
      ["article", "s0"],
    ]);
    assert.equal((await req("chat")).length, 0);
    await back();
    assert.equal(await p.inputValue("#conversation textarea"), "");
    await question("¿Cómo identifico la ranita meridional?");
    const first = (await req("chat"))[0][1];
    assert.match(first.context, /Hyla meridionalis/);
    assert.doesNotMatch(JSON.stringify(first), /LECTURA LOCAL|base64/);
    assert.equal(await p.locator(".modelBubble b").count(), 0);
    await question("¿Y de qué se alimenta?");
    assert.equal((await req("chat"))[1][1].history.length, 2);
    await p.fill("#conversation textarea", "Borrador");
    await tap("read:s1");
    await back();
    assert.equal(await p.inputValue("#conversation textarea"), "Borrador");
    await question("¿La puedo comer?");
    await p.locator(".safetyNotice").waitFor();
    assert.equal((await req("chat")).length, 2);
    await tap("history");
    await tap("clear");
    await tap("yes");
    await back();
    await back();
    await tap("camera");
    await p.locator("#file").setInputFiles(path.join(assets, "field/1.jpg"));
    await button("capturePhoto").waitFor();
    assert.equal(await p.locator(".capture .photoThumb").count(), 1);
    await tap("capturePhoto");
    await p.locator('.modal [data-action="frame"]').tap();
    await p.locator(".modal .zoomBar [value='2']").tap();
    await tap("applyFrame");
    await button("save").waitFor();
    const box = await button("save").boundingBox();
    assert.ok(box.y > 610 && box.y + box.height < 740);
    await tap("compare");
    assert.match(await p.locator(".duo").innerText(), /Mi foto/);
    await p.locator('.duo [aria-label="Ampliar Mi foto"]').tap();
    await p.locator('.inspection img[alt="Mi foto"]').waitFor();
    assert.equal(await p.locator(".rights").count(), 0);
    await p.locator(".photoChoices button").first().tap();
    await p.locator(".rights").waitFor();
    await p.locator(".photoChoices button").last().tap();
    await p.locator('.inspection img[alt="Mi foto"]').waitFor();
    await tap("zoomPhoto");
    await back();
    await p.locator(".duo").waitFor();
    await back();
    await tap("save");
    await p.locator(".switchPhoto .photoThumb").first().waitFor();
    await p.locator('.hero [data-action^="like:"]').tap();
    await p.waitForTimeout(550);
    const switchY = await button("switch").evaluate(
      (el) => el.getBoundingClientRect().top + scrollY,
    );
    await tap("switch");
    await p.locator(".snap img").waitFor();
    await p.waitForTimeout(550);
    assert.equal(
      await button("switch").evaluate(
        (el) => el.getBoundingClientRect().top + scrollY,
      ),
      switchY,
    );
    await tap("zoomPhoto");
    assert.match(
      await p.locator(".snap img").getAttribute("style"),
      /scale\(2.2\)/,
    );
    assert.equal(await p.locator(".hero .heart").count(), 1);
    await tap("switch");
    await tap("nickname");
    await p.fill(".modal input", "Luna");
    await tap("rename");
    await p.locator(".sheet h1", { hasText: "Luna" }).waitFor();
    await tap("chat");
    await question("¿Qué vi?");
    await p.locator(".chatRecord").first().waitFor();
    const all = await req("chat");
    assert.equal(all.length, 2);
    assert.match(await p.locator(".chatRecord").first().innerText(), /Luna/);
    assert.doesNotMatch(JSON.stringify(all), /base64|data:image/);
    await back();
    await back();
    assert.equal(await p.locator(".known").count(), 1);
    await p.reload();
    await p.locator(".known").waitFor();
    await tap("album");
    await p.locator(".albumCard .open").first().tap();
    await p.locator(".snap img").waitFor();
    assert.equal(await p.locator(".sheet h1").innerText(), "Luna");
    await tap("chat");
    assert.equal(await p.locator(".attachedPhoto").count(), 0);
    assert.equal(await button("attach").count(), 0);
    assert.doesNotMatch(
      await p.evaluate(() => localStorage["brizna.conversations.v1"]),
      /blob:|data:image|base64/,
    );
    await tap("context");
    await back();
    await tap("delete");
    await tap("remove");
    await p.locator(".empty").waitFor();
    assert.doesNotMatch(
      await p.evaluate(() => localStorage["brizna.conversations.v1"]),
      /Luna/,
    );
    for (const width of [320, 360, 393, 420, 600, 768]) {
      await p.setViewportSize({ width, height: 710 });
      await tap("guide");
      const dock = await p.evaluate(() =>
        Array.from(document.querySelectorAll(".dock button"), (b) => {
          const { x, y, width, height } = b.getBoundingClientRect();
          return [
            b.getAttribute("aria-label"),
            x,
            y + height / 2,
            width,
            height,
          ];
        }),
      );
      assert.deepEqual(
        dock.map((a) => a[0]),
        ["Explorar", "Chat", "Colección", "Escanear"],
      );
      for (let i = 0; i < 4; i++) {
        const [, x, y, w, h] = dock[i];
        assert.ok(
          x >= 0 &&
            x + w <= width &&
            w >= 44 &&
            h >= 44 &&
            Math.abs(y - dock[0][2]) < 2,
        );
        if (i) assert.ok(x >= dock[i - 1][1] + dock[i - 1][3] - 0.1);
      }
      assert.ok(dock[3][1] - dock[2][1] - dock[2][3] > 8);
      await tap("scope");
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
      await tap("area");
      await tap("group:frog");
      await tap("species:0");
      await tap("compare");
      assert.equal(
        await p.evaluate(() => document.querySelector(".modal").scrollWidth),
        await p.evaluate(() => document.querySelector(".modal").clientWidth),
      );
      await back();
      await back();
      await back();
    }
    await tap("guide");
    await tap("open:cat");
    await tap("preview");
    assert.equal(await button("portrait").count(), 0);
    await back();
    await tap("chat");
    await question("¿Cómo duermen los delfines?");
    await p.locator('.modelBubble [data-action^="more:"]').last().tap();
    await p.locator(".evidence .quickReading summary").tap();
    assert.match(
      await p.locator(".evidence .quickReading").innerText(),
      /hemisferio/,
    );
    await back();
    await back();
    await p.evaluate(() => {
      window.Brizna.detect = (jpeg, token) => {
        const scores = Array(1000).fill(0);
        const ranks = [
          ["cat", 0.103],
          ["dog", 0.1],
          ["bird", 0.09],
        ];
        const spot = {
          id: "cat",
          score: 0.87,
          x: 0.65,
          y: 0.45,
          side: 0.28,
          detail: ["cat", 0.14],
        };
        setTimeout(() => window.result(token, scores, {}, ranks, spot), 20);
      };
    });
    await tap("camera");
    await p.locator("#file").setInputFiles(path.join(assets, "field/1.jpg"));
    await button("autoFrame").waitFor();
    await p.fill("#petname", "Milu");
    await tap("autoFrame");
    assert.notEqual(await p.locator(".modal output").innerText(), "1×");
    await tap("applyFrame");
    await button("save").waitFor();
    assert.equal(await p.inputValue("#petname"), "Milu");
    assert.deepEqual(errors, []);
    console.log(
      "OK · Download/retry, focus, reading cache, chat, source links, safety, framing, scan, save, offline persistence, delete, six widths",
    );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
