// Real UI + IndexedDB + image encoding. Native/provider replies are deterministic.
// Optionally write transport fixtures to a temporary directory, using sample data only.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict"),
  path = require("node:path"),
  fs = require("node:fs");
const assets = path.resolve(__dirname, "../assets");
const lib = require("esbuild").buildSync({
  stdin: {
    contents:
      'export * from "./album";export {book} from "./guide";export {taxa} from "./field"',
    resolveDir: path.resolve(__dirname, "../src"),
  },
  bundle: true,
  format: "iife",
  write: false,
  globalName: "Lib",
}).outputFiles[0].text;
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage({
      viewport: { width: 393, height: 824 },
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
      window.enabled = localStorage.veraChoice === "true";
      window.Field = {
        onlineActive: () => window.enabled,
        onlineAvailable: () => true,
        needsVeraChoice: () => !("veraChoice" in localStorage),
        setVeraOnline: (value) => {
          window.enabled = value;
          localStorage.veraChoice = String(value);
          window.veraChanged();
        },
        cancel: () => {},
        ask: (id, task, packet, jpeg) => {
          if (task !== "chat" || jpeg) throw Error("unexpected bridge payload");
          const request = JSON.parse(packet);
          window.sent.push(request);
          const call = (name, args, n) => ({
            id: "tool_" + n,
            type: "function",
            function: { name, arguments: JSON.stringify(args) },
          });
          const invoke = (...tool_calls) => ({
            content: "",
            tool_calls,
            reasoning_details: [
              { type: "reasoning.encrypted", data: "mock-signature" },
            ],
          });
          let status = "ok",
            out = { content: "Respuesta de prueba." };
          switch (window.sent.length) {
            case 1:
              out = invoke(call("buscar_coleccion", { texto: "rana" }, 1));
              break;
            case 2: {
              const rows = JSON.parse(
                request.messages.at(-1).content,
              ).registros;
              out = invoke(
                ...rows.map((row, i) =>
                  call("ver_foto", { id: row.id }, 2 + i),
                ),
                call("buscar_guia", { texto: "rana" }, 4),
              );
              break;
            }
            case 3:
              out = { content: "He comparado las dos fotos de prueba." };
              break;
            case 4:
              out = invoke(call("ver_foto", { id: "r0000" }, 5));
              break;
            case 8:
              status = "credit";
              break;
          }
          setTimeout(
            () => window.fieldReply(id, status, JSON.stringify(out)),
            45,
          );
        },
      };
    });
    const button = (a) => p.locator('[data-action="' + a + '"]:visible').last(),
      tap = (a) => button(a).tap();
    const back = () => p.evaluate(() => window.back());
    const question = p.locator("#conversation textarea");
    const ask = async (q) => {
      const before = await p.locator(".modelBubble").count();
      if (q) await question.fill(q);
      await tap("send");
      await p.locator(".modelBubble:not(.pending)").nth(before).waitFor();
    };
    const shot = async (n) => {
      if (process.env.VISTAS)
        await p.screenshot({ path: path.join(process.env.VISTAS, n + ".png") });
    };
    await p.goto("http://localhost/index.html");
    await p.addScriptTag({ content: lib });
    await p.evaluate(async () => {
      await Lib.openLibrary();
      for (let i = 0; i < 2; i++) {
        const photo = await (await fetch("field/" + i + ".jpg")).blob();
        await Lib.write({
          ...Lib.taxa[i],
          stamp: Date.now() + i,
          photo,
          thumb: photo,
        });
      }
    });
    await p.reload();
    await tap("chat");
    await p.locator(".veraDisclosure").waitFor();
    await shot("PrimerChat");
    assert.equal(await p.evaluate(() => window.sent.length), 0);
    assert.equal(await p.locator("input[type=password]").count(), 0);
    await back();
    await p.reload();
    await tap("chat");
    assert.equal(await p.evaluate(() => window.Field.needsVeraChoice()), true);
    assert.equal(await p.evaluate(() => window.sent.length), 0);
    await ask("Compara mis dos últimas fotos de ranas");
    assert.equal(await p.locator(".veraDisclosure").count(), 0);
    assert.equal(await p.locator(".connection").innerText(), "En línea");
    const requests = await p.evaluate(() => window.sent);
    assert.equal(requests.length, 3);
    assert.equal(requests[0].tools.length, 3);
    assert.equal(requests[0].messages[0].content.length, 1);
    assert.equal(JSON.parse(requests[1].messages.at(-1).content).total, 2);
    assert.equal(
      requests[2].messages
        .at(-1)
        .content.filter((o) =>
          o.image_url?.url?.startsWith("data:image/jpeg;base64,/9j/"),
        ).length,
      2,
    );
    assert.equal(
      requests[2].messages[1].reasoning_details[0].data,
      "mock-signature",
    );
    assert.equal(await p.locator(".modelBubble .viewRecord").count(), 2);
    assert.match(
      await p.locator(".photoEvidence").innerText(),
      /fotos consultadas/,
    );
    await p
      .locator(".viewRecord img")
      .evaluateAll((nodes) => Promise.all(nodes.map((img) => img.decode())));
    await shot("ComparacionSimulada");
    await p.locator(".viewRecord").first().tap();
    await p.locator('.inspection img[alt="Mi foto"]').waitFor();
    await back();
    await p.locator(".photoEvidence").waitFor();
    if (process.env.VERA_FIXTURES)
      fs.writeFileSync(
        path.join(process.env.VERA_FIXTURES, "packet.json"),
        JSON.stringify(requests[2]),
      );
    await ask("¿En qué te has fijado?");
    assert.match(
      await p.evaluate(() => window.sent[4].messages.at(-1).content),
      /primero el registro/,
    );
    await tap("addFile");
    const [chooser] = await Promise.all([
      p.waitForEvent("filechooser"),
      tap("pick:photo"),
    ]);
    await chooser.setFiles(path.join(assets, "field/1.jpg"));
    await button("detach").waitFor();
    await ask("");
    await ask("¿Por qué?");
    assert.equal(
      await p.evaluate(
        () => window.sent[5].messages.at(-1).content.at(-1).type,
      ),
      "image_url",
    );
    assert.equal(
      await p.evaluate(
        () =>
          window.sent[6].messages.filter(
            (o) =>
              Array.isArray(o.content) &&
              o.content.some((part) => part.image_url),
          ).length,
      ),
      1,
    );
    await ask("¿Por qué bailan las abejas?");
    assert.match(
      await p.locator(".modelBubble").last().innerText(),
      /saldo compartido/,
    );
    await tap("history");
    await tap("new");
    await ask("¿Dónde vive la rana común?");
    assert.equal(await p.evaluate(() => window.sent.at(-1).messages.length), 1);
    assert.doesNotMatch(
      await p.evaluate(() => JSON.stringify(window.sent.at(-1))),
      /base64|mock-signature/,
    );
    assert.doesNotMatch(
      await p.evaluate(() => localStorage.getItem("brizna.conversations.v1")),
      /base64|mock-signature/,
    );
    await back();
    await tap("settings");
    assert.equal(await p.locator(".veraState").innerText(), "Activada");
    await shot("Ajustes");
    await tap("online");
    await tap("veraOff");
    await back();
    await tap("chat");
    assert.equal(await p.locator(".connection").innerText(), "Guía local");
    await ask("¿Qué come la rana común?");
    assert.equal(await p.evaluate(() => window.sent.length), 9);
    assert.deepEqual(errors, []);
    console.log(
      "OK · settings, tools, comparison, attachments, follow-up, invalid ID, quota, new chat, offline.",
    );
  } finally {
    await browser.close();
  }
})();
