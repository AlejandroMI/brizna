// Bundle just the conversation UI in memory. All navigation and native
// callbacks stay inside a single isolated page, with no external requests.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const path = require("node:path");
const source = require("esbuild").buildSync({
  stdin: {
    contents:
      'export {conversations} from "./chat";export {book} from "./guide";',
    resolveDir: path.resolve(__dirname, "../src"),
  },
  bundle: true,
  write: false,
  globalName: "Vera",
  nodePaths: (process.env.NODE_PATH || "")
    .split(path.delimiter)
    .filter(Boolean),
}).outputFiles[0].text;
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({
      viewport: { width: 393, height: 824 },
    });
    const errors = [];
    page.setDefaultTimeout(2500);
    page.on("pageerror", (err) => errors.push(err.message));
    await page.route("**/*", (route) =>
      route.request().url() === "http://localhost/"
        ? route.fulfill({ contentType: "text/html", body: "<main></main>" })
        : route.abort(),
    );
    for (const mode of ["first", "off", "safety", "typed", "decline"]) {
      await page.goto("http://localhost/");
      await page.evaluate((mode) => {
        localStorage.clear();
        localStorage.briznaLanguage = mode === "typed" ? "es" : "en";
        let choice = mode === "off" ? false : null;
        window.events = [];
        window.Field = {
          onlineAvailable: () => true,
          onlineActive: () => choice === true,
          needsVeraChoice: () => choice === null,
          setVeraOnline: (value) => {
            events.push("set:" + value);
            choice = value;
          },
          ask(id, task, payload) {
            events.push(task + ":" + JSON.parse(payload).language);
            window.fieldReply(
              id,
              "ok",
              JSON.stringify({ content: "Test reply." }),
            );
          },
        };
      }, mode);
      await page.addScriptTag({ content: source });
      await page.evaluate(() => {
        const btn = (action, text, classes = "") =>
          '<button type="button" class="' +
          classes +
          '" data-action="' +
          action +
          '">' +
          text +
          "</button>";
        Vera.conversations({
          album: () => [],
          guide: Object.values(Vera.book),
          liked: new Set(),
          esc: String,
          icon: () => "",
          btn,
          ib: (a, i, t, c) => btn(a, t, c),
          date: String,
          toast: () => {},
        }).start();
      });
      const notice = page.locator(".veraDisclosure");
      assert.equal(await notice.count(), mode === "off" ? 0 : 1);
      assert.deepEqual(await page.evaluate(() => events), []);
      if (mode === "decline") {
        await page.click('[data-action="offlineOnly"]');
        assert.equal(await notice.count(), 0);
        await page.click('[data-action="prompt:0"]');
        await page.waitForSelector(".modelBubble:not(.pending)");
        assert.deepEqual(await page.evaluate(() => events), ["set:false"]);
        continue;
      }
      if (mode === "typed" || mode === "safety") {
        await page.fill(
          "textarea",
          mode === "typed" ? "¿Dónde viven las ranas?" : "Can I eat this?",
        );
        assert.deepEqual(await page.evaluate(() => events), []);
        await page.click('[data-action="send"]');
      } else await page.click('[data-action="prompt:0"]');
      await page.waitForSelector(
        mode === "safety" ? ".safetyNotice" : ".modelBubble:not(.pending)",
      );
      assert.equal(await notice.count(), mode === "safety" ? 1 : 0);
      assert.deepEqual(
        await page.evaluate(() => events),
        mode === "off" || mode === "safety"
          ? []
          : ["set:true", mode === "typed" ? "chat:es" : "chat:en"],
      );
      if (mode === "first")
        assert.equal(await page.textContent(".connection"), "Online");
      if (mode === "off")
        assert.match(await page.textContent(".modelBubble"), /hive/);
    }
    assert.deepEqual(errors, []);
    console.log(
      "Vera disclosure passed. First use, explicit send, suggestion, offline preference and safety notice.",
    );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
