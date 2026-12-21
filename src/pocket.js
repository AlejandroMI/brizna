import { tr } from "./locale";
import { curiosities } from "./chatReadings";
import { prepare, entryFor, safetyNotice } from "./context";

// A browsable reader, also useful on devices with no generative runtime.
export function pocket({ modal, btn, esc, guide, album, warning }) {
  modal(
    tr("Lecturas"),
    '<label class="row search"><input id="pocketQuery" type="search" maxlength="160" placeholder="' +
      tr("Animal, tema o mote") +
      '" aria-label="' +
      tr("Buscar en la guía") +
      '"></label>' +
      '<section id="pocketResults" aria-live="polite"></section>',
  );
  const input = document.querySelector("#pocketQuery");
  const results = document.querySelector("#pocketResults");
  const story = (key, opened = false) => {
    const o = curiosities[key];
    return (
      '<details class="quickReading"' +
      (opened ? " open" : "") +
      "><summary>" +
      esc(o.title) +
      "</summary><p>" +
      esc(o.text) +
      "</p>" +
      btn("brief:" + key, esc(o.source) + " ↗", "citation") +
      "</details>"
    );
  };
  function render() {
    const question = input.value.trim();
    if (!question) {
      results.innerHTML =
        "<h3>" +
        tr("Para leer en un minuto") +
        "</h3>" +
        Object.keys(curiosities)
          .map((k) => story(k))
          .join("");
      return;
    }
    if (safetyNotice(question)) {
      results.innerHTML = warning;
      return;
    }
    const r = prepare({
      album,
      guide,
      question,
      topic: null,
      articles: () => null,
    });
    const clean = (s) =>
      s
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
    const keys = new Set([...r.records, ...r.sources]);
    if (question.length >= 2) {
      for (const o of guide)
        if (clean(tr(o.name)).startsWith(clean(question))) keys.add(o.id);
    }
    let html = "";
    const q = clean(question)
      .replace(/[¿?¡!.,]/g, "")
      .trim();
    const prefix =
      q.length > 3
        ? q.replace(/(delfin|tiburon)es$/, "$1").replace(/s$/, "")
        : q;
    const readings = new Set(r.briefs);
    if (prefix.length >= 3)
      for (const [key, item] of Object.entries(curiosities)) {
        if (
          clean(item.title + " " + item.text)
            .split(/[^a-z0-9]+/)
            .some((word) => word.startsWith(prefix))
        )
          readings.add(key);
      }
    if (readings.size)
      html +=
        "<h3>" +
        tr("Lecturas relacionadas") +
        "</h3>" +
        [...readings].map((k, i) => story(k, i === 0)).join("");
    if (keys.size) {
      html += "<h3>" + tr("Fichas relacionadas") + "</h3>";
      for (const key of [...keys].slice(0, 6)) {
        const o = entryFor(key, album);
        if (!o) continue;
        const action = o.stamp
          ? "open:" + o.stamp
          : o.latin
            ? "species:" + o.species
            : "group:" + o.id;
        const pic = o.thumb || "art/" + o.id + ".webp";
        html += btn(
          action,
          '<img alt="" src="' +
            esc(pic) +
            '"><span>' +
            esc(o.nickname || tr(o.name)) +
            "<small>" +
            esc(o.stamp ? tr("Tu colección") : o.latin || tr(o.type)) +
            "</small></span><i>›</i>",
          "packSetting",
        );
      }
    }
    results.innerHTML =
      html ||
      "<p>" +
        tr(
          "No tenemos una lectura para ese tema. Prueba con «delfines», «ranita» o «abejas».",
        ) +
        "</p>" +
        btn("browseGuide", tr("Buscar en el índice"), "ask");
  }
  input.addEventListener("input", render);
  render();
}

// Optional probes use a bundled photo and fixed prompts. Nothing is added to
// conversation history. Human review is required for correctness and language.
