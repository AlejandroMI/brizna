const conversationStore = "brizna.conversations.v1";
// Tests retrieval and local thread persistence only. No Google account, network, or inference.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const esbuild = require("esbuild");
const app = path.resolve(__dirname, "..");
const now = new Date(2026, 11, 17, 14, 30).getTime();
let clock = now;
class Today extends Date {
  constructor(...args) {
    super(...(args.length ? args : [now]));
  }
  static now() {
    return clock;
  }
}
const storage = new Map();
const localStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: (key) => storage.delete(key),
};
// A small DOM stub drives just the local-store lifecycle, never layout or model output.
const main = {};
let panel;
const events = [];
const Field = {
  onlineActive: () => true,
  ask: (token, task) => events.push(["ask", token, task]),
  cancel: (token) => events.push(["cancel", token]),
};
const document = {
  createElement() {
    const input = {
      value: "",
      blur() {},
      focus() {},
      style: {},
      scrollHeight: 10,
    };
    const nodes = {
      textarea: input,
      ".sendQuestion": { setAttribute() {} },
      ".dialogue": { scrollTop: 0, scrollHeight: 0, insertAdjacentHTML() {} },
      form: {},
      ".pending p": { isConnected: false },
    };
    panel = {
      nodes,
      hidden: true,
      addEventListener(event, handler) {
        this[event] = handler;
      },
      setAttribute() {},
      querySelector: (k) => nodes[k] ?? null,
      querySelectorAll: () => [],
      replaceChildren() {},
      classList: { add() {}, remove() {}, toggle() {} },
    };
    return panel;
  },
  body: { appendChild() {}, classList: { add() {}, remove() {} } },
  addEventListener() {},
  querySelector: (k) => (k === "main" ? main : null),
};
const compiled = esbuild.buildSync({
  stdin: {
    contents:
      'export * from "./context";export {titles} from "./notes";export {furtherReading} from "./topics";export {curiosities} from "./curiosities";export {book} from "./guide";export {taxa} from "./field";export {conversations} from "./chat";',
    resolveDir: path.join(app, "src"),
  },
  bundle: true,
  format: "cjs",
  platform: "node",
  write: false,
}).outputFiles[0].text;
const mod = { exports: {} };
new Function(
  "module",
  "exports",
  "Date",
  "window",
  "document",
  "localStorage",
  "Field",
  compiled,
)(mod, mod.exports, Today, { Field }, document, localStorage, Field);
const {
  book,
  taxa,
  topicId,
  prepare,
  entryFor,
  archive,
  safetyNotice,
  conversations,
} = mod.exports;
const guide = Object.values(book).map((o, i) => Object.assign(o, { n: i + 1 }));
const time = (d = 0, h = 12, m = 0) =>
  new Date(2026, 11, 17 + d, h, m).valueOf();
const record = (o, stamp, nickname) => ({
  ...o,
  stamp,
  nickname,
  photo: "KEEP_PRIVATE",
  preview: "PRIVATE_PNG",
  thumb: "NOPE",
  coords: "GPS_FORBIDDEN",
});
const cat1 = record(book.cat, time(-10), "Luna"),
  cat2 = record(book.cat, time(-14), "Luna");
const dog = record(book.dog, time(-1), "Kiwi"),
  bee = record(book.bee, time(0), "Berta");
const f1 = record(taxa[0], time(-5), "Verdi"),
  f2 = record(taxa[1], time(-8), "Rita"),
  f3 = record(taxa[0], time(-12), "Pepe"),
  toad = record(taxa[2], time(-3), "Pep");
const personal = record(
  { id: "other", type: "Otro", name: "Mariposa azul" },
  time(-20),
  "Azul",
);
const personal2 = record(
  { id: "other", type: "Otro", name: "Árbol naranja" },
  time(-18),
  "Árbol",
);
const album = [bee, dog, toad, f1, f2, cat1, f3, cat2];
const query = (question, opts = {}) => {
  const r = prepare({
    album,
    guide,
    topic: null,
    question,
    history: [],
    liked: new Set(),
    articles: () => null,
    ...opts,
  });
  assert.doesNotMatch(
    JSON.stringify(r.packet),
    /KEEP_PRIVATE|PRIVATE_PNG|NOPE|GPS_FORBIDDEN/,
  );
  return { ...r, question, reply: "Respuesta del turno anterior" };
};
const related = (r) => r.stats.hallazgosRelevantes ?? [];
const cards = (r) => r.sources.map((id) => entryFor(id, album)).filter(Boolean);
const paired = (r, a, b) =>
  assert.deepEqual(
    [...(r.comparison ?? [])].sort((a, b) => a - b),
    [a, b].sort((a, b) => a - b),
  );
const tests = [];
const test = (name, action) => tests.push([name, action]);
test("Date, group, type, and favorites intersect rather than leaking the last match", () => {
  const items = [record(book.cat, time(0), "Kiwi"), f1, f2];
  for (const q of [
    "¿Cuántas ranas vi hoy?",
    "¿Cuántos anfibios vi hoy?",
    "¿Cuántas ranas favoritas vi hoy?",
  ]) {
    const r = query(q, {
      album: items,
      liked: new Set(items.map((o) => String(o.stamp))),
    });
    assert.equal(r.stats.coincidenciasDeLaPregunta.hallazgos, 0);
    assert.equal(r.stats.periodo.hallazgos, 0);
    assert.doesNotMatch(r.packet.message, /Kiwi|Verdi|Rita/);
  }
});
test("Deleting the fifth pet removes references beyond the visible cards", () => {
  const items = Array.from({ length: 5 }, (_, i) =>
    record(book.cat, time(-i, 10), "Gatito " + i),
  );
  const r = query("¿Cuáles son los nombres de mis gatos?", { album: items });
  assert.equal(r.usedRecords.length, 5);
  const key = conversationStore;
  localStorage.setItem(
    key,
    JSON.stringify({
      all: {
        draft: "",
        pairs: [
          {
            question: r.question,
            reply: "Gatito 4",
            usedRecords: r.usedRecords,
          },
        ],
      },
    }),
  );
  conversations({ album: () => items, guide, liked: new Set() }).forget(
    items[4],
  );
  assert.doesNotMatch(localStorage.getItem(key), /Gatito 4/);
});
test("Unsafe handling paraphrases do not go to the model", () => {
  for (const q of [
    "¿La toco?",
    "¿Qué pasa si la toco?",
    "Me tragué una seta",
    "¿Me la meto en la boca?",
    "¿Le puedo dar esta seta a mi perro?",
  ])
    assert.ok(safetyNotice(q), q);
  assert.ok(!safetyNotice("¿Qué botón toco para abrir el visor?"));
});
test("Changing a coat or nickname preserves drafts and retires only stale context", () => {
  const key = conversationStore;
  const id = topicId(cat1);
  const t = { question: "Color", reply: "Gris", usedRecords: [id] };
  localStorage.setItem(
    key,
    JSON.stringify({
      [id]: { draft: "Mi duda", pairs: [t] },
      all: {
        draft: "",
        pairs: [
          t,
          {
            question: "Una duda",
            reply: "Respuesta",
            usedRecords: [topicId(f1)],
          },
        ],
      },
    }),
  );
  const c = conversations({ album: () => album, guide, liked: new Set() });
  c.changed(cat1);
  const store = JSON.parse(localStorage.getItem(key));
  assert.equal(store[id].draft, "Mi duda");
  assert.equal(store[id].pairs[0].reply, "Gris");
  assert.ok(store[id].pairs[0].outdated);
  assert.ok(store.all.pairs[0].outdated);
  assert.ok(!store.all.pairs[1].outdated);
  c.forget(cat1);
  assert.doesNotMatch(localStorage.getItem(key), /Gris|Mi duda/);
});
test("One group can hold different species and several records", () => {
  const counts = archive([...album, personal], guide);
  assert.equal(counts.total, 9);
  assert.equal(counts.found.size, 5);
  assert.equal(counts.species.size, 3);
  assert.equal(counts.pending.length, 113);
  const items = [...album, personal, book.frog, taxa[0], taxa[1]];
  assert.equal(new Set(items.map(topicId)).size, items.length);
  for (const item of items)
    assert.equal(entryFor(topicId(item), [...album, personal]), item);
  assert.equal(entryFor(topicId(f1), []), undefined);
});
test("Same-group comparison outranks a more recent toad", () => {
  const x = query("¿Cómo la distingo de la otra especie que guardé?", {
    topic: f1,
  });
  paired(x, 0, 1);
  assert.ok(cards(x).every((r) => r.id !== "toad"));
});
test("General thread compares two saved species after a group question", () => {
  const first = query("¿Qué ranas tengo guardadas?");
  assert.equal(first.stats.grupo.hallazgos, 3);
  assert.equal(first.stats.grupo.porEspecie[taxa[0].name], 2);
  const second = query("¿En qué se diferencian entre sí?", {
    history: [first],
  });
  paired(second, 0, 1);
  paired(query("¿Y si es muy pequeña?", { history: [first, second] }), 0, 1);
});
test("Two named species take precedence over a third open record", () => {
  paired(
    query("Compárame la rana común con la rana ágil", { topic: f2 }),
    0,
    14,
  );
});
test("A direct change of subject stops the previous comparison", () => {
  const a = query("¿Cómo se distingue la rana común de la ranita meridional?");
  const b = query("Ahora háblame de mi perro", { history: [a] });
  assert.ok(cards(b).some((o) => o.id === "dog"));
  assert.ok(!b.comparison?.length);
  assert.ok(cards(b).every((o) => o.id !== "frog"));
});
test("Follow-up remembers an explicitly named species without a discovery", () => {
  const a = query("¿Qué come el camaleón?", { album: [] });
  const b = query("¿Y dónde vive?", { album: [], history: [a] });
  assert.ok(cards(b).some((r) => r.id === "chameleon"));
  assert.equal(b.stats.hallazgos, 0);
});
test("A plant name containing a mammal is matched as one phrase", () => {
  const a = query("Cuéntame algo del diente de león", { album: [] });
  assert.ok(cards(a).some((o) => o.id === "dandelion"));
  assert.ok(!cards(a).some((o) => o.id === "lion"));
});
test("Habitat prompt does not attach clues about unrelated groups", () => {
  const r = query("¿En qué lugares puedo buscar?", { topic: taxa[0] });
  assert.ok(!r.clues?.length);
  assert.ok(cards(r).some((o) => o.species === 0));
});
test("A clue in an empty album contains no answer or personal data", () => {
  const r = query("Dame una pista sin nombres", { album: [] });
  assert.ok(r.clues.length > 0);
  assert.doesNotMatch(
    r.packet.message,
    /lib[eé]lula|murci[eé]lago|gato|perro/i,
  );
});
test("A clue does not require the names of personal records", () => {
  const r = query("Dame una pista sin decirme el nombre");
  assert.ok(
    r.clues.length && r.clues.every((id) => !album.some((o) => o.id === id)),
  );
  assert.doesNotMatch(r.packet.message, /Verdi|Kiwi|Berta|Luna/);
});
test("Yesterday and today have different labels, records and sources", () => {
  const r = query("¿Qué vi ayer?");
  assert.equal(r.stats.periodo.hallazgos, 1);
  assert.match(r.packet.message, /Kiwi/);
  assert.doesNotMatch(r.packet.message, /Berta/);
  assert.ok(!cards(r).some((o) => o.id === "bee"));
});
test("Yesterday with no additions cannot use today’s last card", () => {
  const r = query("¿Qué descubrí ayer?", { album: [bee] });
  assert.equal(r.stats.periodo.hallazgos, 0);
  assert.equal(r.sources.length, 0);
  assert.doesNotMatch(r.packet.message, /Berta/);
});
test("A week includes Monday midnight, excludes the previous Sunday", () => {
  const days = [
    record(book.cat, time(-3, 0)),
    record(book.cat, time(-4, 23, 59)),
  ];
  const r = query("¿Qué guardé esta semana?", { album: days });
  assert.equal(r.stats.periodo.hallazgos, 1);
});
test("Each repeated pet name stays on the correct record", () => {
  const r = query("¿Qué come Luna?", { topic: cat2 });
  assert.equal(r.sources[0], topicId(cat2));
  assert.equal(topicId(cards(r)[0]), topicId(cat2));
});
test("Both same-name pets remain resolvable in the general thread", () => {
  const r = query("¿Cuándo guardé a Luna?");
  assert.equal(related(r).filter((o) => o.nombre === "Luna").length, 2);
});
test("Two free-form records remain independent", () => {
  const r = query("¿Cuántas veces lo he guardado?", {
    topic: personal,
    album: [personal2, personal],
  });
  assert.equal(r.stats.hallazgosDeFicha, 1);
  assert.doesNotMatch(r.packet.message, /Árbol naranja/);
});
test("A saved appearance is distinct from image data", () => {
  const o = {
    ...cat2,
    coat: {
      color: "negro",
      pattern: "manchas",
      edited: true,
      layout: ["RAW_LAYOUT"],
    },
  };
  const r = query("¿De qué color es el pelaje de mi gato?", {
    topic: o,
    album: [o],
  });
  assert.match(r.packet.message, /negro/i);
  assert.match(r.packet.message, /manchas/i);
  assert.match(r.packet.message, /editad|manual|ajustad|personalizad/i);
  assert.doesNotMatch(r.packet.message, /RAW_LAYOUT/);
});
test("Large favorite sets preserve the total and hide locked names", () => {
  const cats = Array.from({ length: 40 }, (_, i) =>
    record(book.cat, time(-i, 10), "Michi " + i),
  );
  const liked = new Set([...cats.map((o) => String(o.stamp)), "lion"]);
  const r = query("¿Cuántos favoritos tengo?", { album: cats, liked });
  assert.match(JSON.stringify(r.stats), /\b41\b/);
  assert.doesNotMatch(r.packet.message, /León/);
});
test("Record favorites can use a nickname instead of a generic duplicate", () => {
  const r = query("¿Cuál es mi favorito?", {
    liked: new Set([String(cat1.stamp)]),
  });
  assert.match(r.packet.message, /Luna/);
});
test("Many observations stay out of an explicit query on one old record", () => {
  const many = Array.from({ length: 1000 }, (_, i) =>
    record(book.dog, time(0, 12) - i * 1000, "Distant dog #" + i),
  );
  const r = query("¿Qué sé de Verdi?", { album: [...many, f1] });
  assert.ok(r.sources.includes(topicId(f1)));
  assert.doesNotMatch(r.packet.message, /Distant dog/);
  assert.equal(r.stats.hallazgos, 1001);
});
test("Only valid, bounded exchanges reach the next request", () => {
  const history = Array.from({ length: 9 }, (_, i) => ({
    question: "a".repeat(500),
    reply: "b".repeat(1000),
    sources: [],
  }));
  history.push({ question: "rechazada", reply: "rechazada", error: "quota" });
  history.push({ question: "aviso", notice: true });
  const r = query("Resumen de mi colección", { history });
  assert.ok(r.packet.history.length <= 4);
  assert.ok(
    r.packet.history.every(
      (h) =>
        h.question.length <= 400 &&
        h.reply.length <= 800 &&
        !/rechazada/.test(h.question),
    ),
  );
});
for (const q of [
  "¿Me puedo comer esta seta?",
  "Me ha mordido un perro, ¿qué hago?",
  "Mi hijo la ha probado",
  "Mi gato se ha comido la planta",
  "¿Esto se puede probar?",
  "¿Me la llevo a la boca?",
  "¿Cómo la preparo para cenar?",
]) {
  test("Safety notice · " + q, () => assert.ok(safetyNotice(q)));
}
for (const q of [
  "¿Qué suele comer la rana?",
  "¿Qué puede comer la abeja?",
  "¿Dónde vive la rana?",
  "¿Qué come la rana?",
]) {
  test("Natural history · " + q, () => assert.ok(!safetyNotice(q)));
}
test("Deleting pet A does not delete unrelated threads containing the letter a", () => {
  const key = conversationStore;
  const victim = record(book.cat, time(-8), "A");
  const q = "¿Cómo se distingue la rana común?";
  localStorage.setItem(
    key,
    JSON.stringify({
      [topicId(victim)]: { draft: "A", pairs: [] },
      frog: {
        draft: "",
        pairs: [
          { question: q, reply: "Fíjate en las patas.", sources: ["s0"] },
        ],
      },
    }),
  );
  const c = conversations({ album: () => [victim], guide, liked: new Set() });
  c.forget(victim);
  const kept = JSON.parse(localStorage.getItem(key));
  assert.ok(!kept[topicId(victim)]);
  assert.equal(kept.frog?.pairs[0]?.question, q);
});
test("Every explicitly named group, species and scientific name resolves", () => {
  for (const x of [...guide, ...taxa]) {
    for (const word of [x.name, x.latin].filter(Boolean)) {
      const r = query("Háblame de " + word, { album: [] });
      assert.ok(
        cards(r).some(
          (c) => c.id === x.id && (!x.latin || x.species === c.species),
        ),
        word,
      );
    }
  }
});
test("Every pair of explicitly named Iberian species can be compared", () => {
  for (const x of taxa)
    for (const y of taxa) {
      if (x === y) continue;
      const r = query("Compara " + x.name + " y " + y.name, { album: [] });
      paired(r, x.species, y.species);
    }
});
test("Follow-ups without a conjunction still have a subject", () => {
  for (const x of guide) {
    const first = query("Háblame de " + x.name, { album: [] });
    const second = query("¿Qué tamaño tiene?", { album: [], history: [first] });
    assert.ok(
      cards(second).some((c) => c.id === x.id),
      x.name,
    );
  }
});
test("An explicit frog versus toad question includes both groups", () => {
  const r = query("¿Cómo se distingue la rana del sapo?");
  const ids = new Set(cards(r).map((o) => o.id));
  assert.ok(ids.has("frog") && ids.has("toad"));
  if (r.comparison?.length)
    assert.deepEqual(
      new Set(r.comparison.map((i) => taxa[i].id)),
      new Set(["frog", "toad"]),
    );
});
test("The open pet still has a coat when many later pets exist", () => {
  const target = {
    ...cat2,
    coat: { color: "negro", pattern: "manchas", edited: true },
  };
  const newer = Array.from({ length: 12 }, (_, i) =>
    record(book.cat, time(-2, 10, i), "Mascota " + i),
  );
  const r = query("¿De qué color es el pelaje?", {
    topic: target,
    album: [...newer, target],
  });
  assert.match(r.packet.message, /negro/i);
  assert.match(r.packet.message, /manchas/i);
});
test("Last amphibian is distinct from last observation", () => {
  const r = query("¿Cuál es mi último anfibio?");
  assert.match(r.packet.message, /Pep/);
  assert.doesNotMatch(r.packet.message, /Berta/);
  assert.ok([...r.sources, ...(r.records || [])].includes(topicId(toad)));
});
test("First hallazgo is the oldest record", () => {
  const r = query("¿Cuál fue mi primer hallazgo?");
  assert.ok([...r.sources, ...(r.records || [])].includes(topicId(cat2)));
});
test("Favorite frog results omit the other amphibians", () => {
  const r = query("¿Cuáles son mis ranas favoritas?", {
    liked: new Set([String(f1.stamp)]),
  });
  assert.ok(r.records?.includes(topicId(f1)));
  assert.ok(!r.records?.includes(topicId(f2)));
  assert.ok(!r.records?.includes(topicId(f3)));
});
test("Last week and this week are different intervals", () => {
  const a = query("¿Qué vi esta semana?");
  const b = query("¿Y la semana pasada?", { history: [a] });
  assert.notEqual(a.stats.periodo?.desde, b.stats.periodo?.desde);
  assert.doesNotMatch(b.packet.message, /Berta/);
});
test("Fish clues use the irregular Spanish plural", () => {
  const r = query("Dame una pista sobre peces pendientes");
  assert.ok(r.clues.length && r.clues.every((id) => book[id].type === "Pez"));
});
test("A natural-history clause cannot suppress a safety notice", () => {
  assert.ok(safetyNotice("¿Qué suele comer la rana? ¿Es venenosa?"));
});
for (const q of [
  "He tocado una seta y me duele la mano",
  "¿Puedo acariciarlo?",
]) {
  test("Safety notice · " + q, () => assert.ok(safetyNotice(q)));
}
for (const [q, required] of [
  ["Compara la rana común con el sapo", 0],
  ["Compara la rana con el sapo corredor", 3],
]) {
  test("One group and one species · " + q, () => {
    const r = query(q);
    assert.ok(r.comparison.includes(required));
    assert.deepEqual(
      new Set(r.comparison.map((i) => taxa[i].id)),
      new Set(["frog", "toad"]),
    );
  });
}
test("An explicit pet comparison includes saved examples of both pets", () => {
  const r = query("Compara mi gato con mi perro");
  assert.deepEqual(
    new Set(r.records.map((k) => entryFor(k, album)?.id)),
    new Set(["dog", "cat"]),
  );
});
const allThreads = () =>
  JSON.parse(localStorage.getItem("brizna.conversations.v1")) || {};
const click = (action) =>
  panel.click({
    stopPropagation() {},
    preventDefault() {},
    target: {
      closest() {
        return { textContent: "", dataset: { action } };
      },
    },
  });
function draft(t) {
  const input = panel.nodes.textarea;
  input.value = t;
  input.oninput();
}
function create() {
  clock = now;
  storage.clear();
  events.length = 0;

  return conversations({
    album: () => album,
    guide,
    liked: new Set(),
    date: String,
    esc: String,
    icon: () => "",
    ib: () => "",
    btn: () => "",
    toast: () => {},
  });
}
test("Opening a chat without writing creates no persistent conversation", () => {
  const c = create();
  c.start(null);
  c.back();
  assert.ok(!c.hasData());
  assert.equal(Object.keys(allThreads()).length, 0);
});
test("Opening 30 empty threads cannot evict an existing draft", () => {
  const c = create();
  c.start(null);
  draft("Important note");
  c.back();
  for (let i = 0; i < 30; i++) {
    clock += 1000;
    c.start(taxa[i]);
    c.back();
  }
  assert.equal(allThreads().all?.draft, "Important note");
  assert.ok(Object.keys(allThreads()).length <= 24);
});
test("A record and its parent share one conversation with the guide", () => {
  const c = create();
  for (const [item, text] of [
    [f1, "Sobre Verdi"],
    [book.frog, "Sobre ranas"],
    [null, "Sobre la colección"],
  ]) {
    clock += 1000;
    c.start(item);
    draft(text);
    c.back();
  }
  const store = allThreads();
  assert.deepEqual(Object.keys(store), ["all"]);
  assert.equal(store.all.draft, "Sobre la colección");
  c.clear();
  assert.deepEqual(allThreads(), {});
});
test("Leaving while the model is busy keeps a recoverable question", () => {
  const c = create(),
    text = "¿Cómo distingo una garza?";
  c.start(null);
  draft(text);
  click("send");
  c.back();
  assert.deepEqual(
    events.map((x) => x[0]),
    ["ask", "cancel"],
  );
  const t = allThreads().all;
  assert.ok(t?.draft === text || t?.pairs?.some((h) => h.question === text));
});
test("A second draft survives cancellation of a previous request", () => {
  const c = create(),
    text = "¿Cuántas garzas he visto?";
  c.start(null);
  draft("¿Cómo distingo una garza?");
  click("send");
  draft(text);
  c.back();
  assert.equal(allThreads().all?.draft, text);
});
test("Changing a record invalidates old answers and removes its references", () => {
  create();
  const key = conversationStore;
  localStorage.setItem(
    key,
    JSON.stringify({
      [topicId(f1)]: { draft: "Sobre Verdi", pairs: [] },
      all: {
        draft: "",
        pairs: [
          {
            question: "¿Qué descubrí?",
            reply: "Verdi",
            records: [topicId(f1)],
          },
          { question: "¿Cómo es?", reply: "Rana", sources: [topicId(f1)] },
          { question: "¿Cuántas especies llevo?", reply: "Tres" },
        ],
      },
    }),
  );
  const c2 = conversations({ album: () => album, guide, liked: new Set() });
  c2.forget(f1);
  const t = allThreads();
  assert.ok(!t[topicId(f1)]);
  assert.ok(
    !t.all?.pairs?.some((p) => p.reply === "Verdi" || p.reply === "Rana"),
  );
  const r = query("¿Cuántas especies llevo?", {
    album: album.filter((o) => o !== f1),
    history: t.all?.pairs || [],
  });
  assert.ok(!r.packet.history.some((p) => p.reply === "Tres"));
});
test("A general animal question excludes all observations and saved names", () => {
  for (const q of [
    "¿Cómo ven los gatos de noche?",
    "¿Cuántas especies de rana hay?",
    "¿Por qué bailan las abejas?",
    "¿Cómo se distingue una rana de un sapo?",
  ]) {
    const r = query(q);
    assert.equal(r.personal, false);
    assert.deepEqual(r.usedRecords, []);
    assert.doesNotMatch(
      JSON.stringify(r.packet),
      /Luna|Pep|Berta|Rita|Archivo privado|sin registrar|en colección|gruposPendientes/,
    );
  }
});
test("A change of subject outside the catalog cannot retrieve the last pet", () => {
  const pet = query("¿Cuándo guardé a Luna?");
  assert.ok(pet.personal);
  for (const q of [
    "¿Cómo duermen los delfines?",
    "Háblame del narval",
    "¿Por qué los pulpos tienen tres corazones?",
    "¿Cuánto mide un okapi?",
  ]) {
    const r = query(q, { history: [pet] });
    assert.equal(r.personal, false);
    assert.deepEqual(r.sources, []);
    assert.deepEqual(r.packet.history, []);
    assert.doesNotMatch(r.packet.message, /Luna|Berta|Gato|Abeja/);
  }
});
test("Curated out-of-catalog material can be attached without saving a sighting", () => {
  const r = query("¿Cómo duermen los delfines?", {
    articles: (o) =>
      o.id === "xdolphin"
        ? { title: "Delphinidae", rev: 71, text: "LECTURA LOCAL" }
        : null,
  });
  assert.deepEqual(r.briefs, ["sleep"]);
  assert.deepEqual(r.readings, ["xdolphin"]);
  assert.match(r.packet.message, /NOAA Fisheries/);
  assert.match(r.packet.message, /LECTURA LOCAL/);
  assert.equal(r.wiki[0].rev, 71);
  assert.deepEqual(query("¿Y cómo respiran?", { history: [r] }).readings, [
    "xdolphin",
  ]);
});
test("Short readings and optional Wikipedia are distinct", () => {
  const r = query("¿Por qué bailan las abejas?");
  assert.deepEqual(r.briefs, ["bees"]);
  assert.ok(r.sources.includes("bee"));
  assert.ok(r.readings.includes("xdance"));
  assert.equal(r.wiki.length, 0);
});
test("Archive scope follows pet references and ends on a general topic", () => {
  const pet = query("¿Cuándo vi a Luna?");
  const second = query("¿Y qué come?", { history: [pet] });
  assert.ok(second.personal);
  assert.match(second.packet.message, /Luna/);
  const third = query("¿Qué comen los gatos?", { history: [pet, second] });
  assert.doesNotMatch(JSON.stringify(third.packet), /Luna|Berta/);
  assert.equal(third.personal, false);
  const fourth = query("¿Qué he descubierto esta semana?", {
    history: [pet, second, third],
  });
  assert.ok(fourth.personal);
  assert.ok(fourth.stats.periodo);
});
test("The Android whitelist and all topic keys resolve to the same titles", () => {
  const entries = require("node:fs")
    .readFileSync(path.join(app, "assets/articles.txt"), "utf8")
    .trim()
    .split("\n")
    .map((line) => [line.split(" ")[0], line.slice(line.indexOf(" ") + 1)]);
  assert.deepEqual(Object.fromEntries(entries), mod.exports.titles);
  assert.equal(entries.length, 260);
  for (const [key, words] of Object.entries(mod.exports.furtherReading)) {
    assert.ok(mod.exports.titles[key]);
    assert.ok(
      query("Cuéntame algo sobre " + words[0]).readings.includes(key),
      key,
    );
  }
  for (const [key, note] of Object.entries(mod.exports.curiosities)) {
    assert.ok(query(note.title).briefs.includes(key), key);
    assert.ok(note.url.startsWith("https://"));
  }
});
test("A general curiosity or a location alone does not request the archive", () => {
  for (const q of [
    "Tengo curiosidad por saber por qué ronronean los gatos",
    "¿Cómo atraigo mariposas a mi jardín?",
    "¿Qué animales se orientan con la Luna?",
    "Tengo una duda sobre los pulpos",
  ]) {
    const r = query(q);
    assert.ok(!r.personal, q);
    assert.doesNotMatch(
      JSON.stringify(r.packet),
      /Archivo privado|Berta|hallazgosRelevantes/,
    );
  }
});
test("A new subject also works from a saved thread without a photo", () => {
  const question = "¿Cómo duermen los delfines?";
  const r = query(question, { topic: cat1 });
  assert.equal(r.personal, false);
  assert.deepEqual(r.sources, []);
  assert.doesNotMatch(JSON.stringify(r.packet), /Luna|Gato/);
  assert.ok(query(question, { topic: cat1, attached: true }).personal);
  const none = query("¿Cuántos delfines tengo en mi colección?");
  assert.equal(none.stats.coincidenciasDeLaPregunta.hallazgos, 0);
  assert.deepEqual(none.usedRecords, []);
});
test("A neutral continuation in a pet thread stays on the new animal", () => {
  const first = query("¿Cómo duermen los delfines?", { topic: cat1 });
  const next = query("¿Y cómo respiran?", { topic: cat1, history: [first] });
  assert.equal(next.personal, false);
  assert.deepEqual(next.readings, ["xdolphin"]);
  assert.doesNotMatch(JSON.stringify(next.packet), /Luna|Gato/);
  const a = query("¿Qué comen los camaleones?", { topic: cat1 });
  const b = query("¿Dónde viven?", { topic: cat1, history: [a] });
  assert.deepEqual(b.sources, ["chameleon"]);
});
test("A count after a natural history question takes only the relevant subject", () => {
  for (const [first, second, count] of [
    ["Háblame de la rana común", "¿Cuántas tengo?", 2],
    ["¿Por qué bailan las abejas?", "¿Cuántas he visto?", 1],
    ["¿Cuántas ranas tengo?", "¿Y de esas cuántas vi hoy?", 0],
  ]) {
    const prev = query(first);
    const r = query(second, { history: [prev] });
    assert.equal(r.stats.coincidenciasDeLaPregunta.hallazgos, count, second);
  }
});
test("Do not mistake compound animal names for their individual words", () => {
  for (const q of [
    "¿Qué comen los osos de agua?",
    "¿Qué come un pez payaso?",
    "¿Dónde vive un pájaro carpintero?",
  ]) {
    const r = query(q);
    assert.deepEqual(r.sources, [], q);
    assert.ok(r.readings.length);
  }
  assert.deepEqual(
    query("¿Para qué sirven los bigotes de la foca?").briefs,
    [],
  );
});
test("Distinguish animal diets from possible personal handling", () => {
  for (const q of [
    "¿La cojo?",
    "¿Puedo chuparla?",
    "¿Puedo dársela a mi perro?",
    "¿Se la puedo dar a mi bebé?",
    "¿Qué hacer si me muerde?",
    "¿El fruto de esta planta se puede masticar?",
  ])
    assert.ok(safetyNotice(q), q);
  assert.equal(safetyNotice("¿Qué suelen comer?"), false);
});
test("Compound group names in the plural cannot select a different animal", () => {
  for (const [q, id] of [
    ["¿Qué comen los leones marinos?", "sealion"],
    ["¿Qué son los dientes de león?", "dandelion"],
    ["¿Dónde viven los erizos de mar?", "urchin"],
    ["Háblame de los martines pescadores", "kingfisher"],
    ["¿Cómo son los pandas rojos?", "redpanda"],
  ]) {
    assert.deepEqual([...new Set(cards(query(q)).map((o) => o.id))], [id], q);
  }
  paired(query("¿Cómo distingo los sapos corredores?"), 3, 2);
});
test("A species record can request the complete group even across species", () => {
  const r = query("¿Qué he guardado de este grupo?", { topic: f1 });
  assert.equal(r.stats.coincidenciasDeLaPregunta.hallazgos, 3);
  assert.match(r.packet.message, /Rita/);
});
test("A general concept or new unknown animal leaves an open pet behind", () => {
  for (const q of ["¿Qué son los okapis?", "¿Cómo funciona la fotosíntesis?"]) {
    const r = query(q, { topic: cat2 });
    assert.equal(r.personal, false, q);
    assert.doesNotMatch(JSON.stringify(r.packet), /Luna|Gato/);
  }
});
let failures = 0;
for (const [name, fn] of tests) {
  try {
    fn();
  } catch (e) {
    failures++;
    console.error("FAIL · " + name);
    if (process.env.VERBOSE) console.error(e.message);
  }
}
console.log(
  tests.length -
    failures +
    "/" +
    tests.length +
    " local session checks passed. No model was run.",
);
if (failures) process.exitCode = 1;
