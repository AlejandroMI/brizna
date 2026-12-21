const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  // Cover the static cards on devices without WebGL. journey-test exercises a
  // real WebGL canvas and the download/retry path separately.
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--disable-webgl"],
  });
  try {
    const page = await b.newPage({
      viewport: { width: 360, height: 770 },
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("http://localhost/**", (route) => {
      const file = require("node:path").join(
        __dirname,
        "../assets",
        new URL(route.request().url()).pathname,
      );
      // Exercise the same static fallback used before a model pack is downloaded.
      if (!require("node:fs").existsSync(file) && file.endsWith(".glb"))
        return route.fulfill({ status: 404, body: "" });
      return route.fulfill({ path: file });
    });
    const click = (k) =>
      page
        .locator('[data-action="' + k + '"]')
        .first()
        .click();
    const query = async (q) => {
      await click("search");
      await page.locator("input[type=search]").fill(q);
    };
    await page.goto("http://localhost/index.html");
    await page.locator(".open").first().waitFor();
    await page.waitForTimeout(120);
    await query("rana");
    assert.equal(await page.locator(".open").count(), 1);
    assert.equal(await page.locator(".open h3").innerText(), "Gran salto");
    await click("scope");
    await click("area");
    assert.equal(await page.locator(".taxon").count(), 34);
    await query("hyla");
    await click("species:1");
    await click("compare");
    assert.equal(await page.locator(".pair").count(), 6);
    await click("close");
    await click("chat");
    await page.fill("#conversation textarea", "¿Dónde vive?");
    await click("send");
    await page.locator(".modelBubble:not(.pending)").waitFor();
    assert.match(
      await page.locator(".modelBubble p").innerText(),
      /Ranita meridional/,
    );
    await click("leave");
    await page.locator(".naturalist summary").first().click();
    assert.match(
      await page.locator(".naturalist details[open]").innerText(),
      /juncos/,
    );
    await click("back");
    await click("settings");
    assert.equal(
      await page.locator("#cap,.packWelcome,[data-action=lab]").count(),
      0,
    );
    await click("close");
    for (const [file, name] of [
      ["1", "hyla"],
      ["0", "perezi"],
    ]) {
      await click("camera");
      await page
        .locator("#file")
        .setInputFiles(process.env.APP + "/assets/field/" + file + ".jpg");
      await click("choose");
      await page.fill(".modal input", name);
      await page.locator('.choices [data-action^="pick:"]').first().click();
      await click("save");
      await page.locator(".sheet").waitFor();
      await click("back");
      assert.equal(await page.locator(".albumCard").count(), 1);
    }
    await click("open:frog");
    await page.locator(".snap img").waitFor();
    assert.equal(await page.locator(".albumStrip .child").count(), 2);
    await click("back");
    await click("guide");
    assert.equal(await page.locator("article.known").count(), 1);
    assert.equal(await page.locator("article.known h3").innerText(), "Rana");
    await click("scope");
    await click("area");
    const groups = await page
      .locator(".taxon")
      .evaluateAll((nodes) => nodes.map((el) => el.dataset.action));
    let visited = 0;
    for (const g of groups) {
      await click(g);
      const children = await page
        .locator('.child[data-action^="species:"]')
        .evaluateAll((nodes) => nodes.map((el) => el.dataset.action));
      for (const action of children) {
        await click(action);
        await page.locator(".stage img").first().waitFor();
        await click("back");
        visited++;
      }
      await click("back");
    }
    assert.equal(visited, 46);
    console.log("2 species in 1 unlocked group, 46 detail views");
    assert.deepEqual(errors, []);
    console.log(
      "Search, silhouettes, field guide, fallback and photo-first collection and local chat OK",
    );
  } finally {
    await b.close();
  }
})();
