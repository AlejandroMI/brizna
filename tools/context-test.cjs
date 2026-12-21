const assert = require("node:assert/strict");
const esbuild = require("esbuild");
const path = require("node:path");
const bundle = esbuild.buildSync({
  stdin: {
    contents:
      'export * from "./context";export {book} from "./guide";export {taxa} from "./field";',
    resolveDir: path.join(__dirname, "../src"),
  },
  bundle: true,
  platform: "node",
  format: "cjs",
  write: false,
});
const app = { exports: {} };
new Function("module", "exports", bundle.outputFiles[0].text)(app, app.exports);
const { book, taxa, topicId, prepare, archive, safetyNotice } = app.exports;
const guide = Object.values(book).map((o, i) => ({ ...o, n: i + 1 }));
const privateImage = "NEVER_INCLUDE_IMAGE_DATA";
const album = [
  { ...book.cat, nickname: "Luna" },
  { ...book.cat, nickname: "Luna" },
  taxa[0],
  taxa[1],
  taxa[0],
  { id: "other", name: "Mi dibujo", type: "Otro" },
].map((o, i) => ({
  ...o,
  stamp: Date.UTC(2026, 10, 18 - i, 12),
  photo: privateImage,
  thumb: privateImage,
}));
const test = (question, topic = null, history = [], override = {}) =>
  prepare({
    album,
    guide,
    topic,
    question,
    history,
    articles: () => null,
    ...override,
  });
const a = archive(album, guide);
assert.equal(a.total, 6);
assert.equal(a.found.size, 2);
assert.equal(a.species.size, 2);
assert.equal(a.pending.length, 116);
assert.equal(
  new Set([book.frog, taxa[0], taxa[1], ...album].map(topicId)).size,
  9,
);
let q = test("¿Qué tengo de esta especie?", taxa[0]);
assert.equal(q.stats.hallazgosDeFicha, 2);
assert.equal(q.stats.grupo.porEspecie["Ranita meridional"], 1);
assert.equal(q.stats.grupo.hallazgos, 3);
assert.equal(q.stats.gruposPendientes, 116);
assert.doesNotMatch(
  JSON.stringify(q.packet),
  /NEVER_INCLUDE_IMAGE_DATA|Sapo corredor|Bufo spinosus/,
);
q = test("¿Cuándo vi a Luna?");
assert.equal(q.stats.hallazgosRelevantes.length, 2);
assert.doesNotMatch(q.packet.message, /plaza|Pistas para explorar|fechaActual/);
q = test("Dame una pista sin nombres", null, [], { album: [] });
assert.match(q.packet.message, /Pistas para explorar/);
assert.doesNotMatch(q.packet.message, /Gato|Perro|Felis|Pigeon|Paloma/i);
assert.equal(q.stats.gruposPendientes, 118);
q = test(
  "¿Dónde vive la rana común?",
  null,
  [
    { question: "¿Qué come?", reply: "Respuesta" },
    { notice: true, question: "¿Comestible?" },
  ],
  {
    articles: (o) =>
      o.species === 0
        ? { text: "LECTURA LOCAL", title: o.latin, rev: 123 }
        : null,
  },
);
assert.ok(q.sources.includes("s0"));
assert.equal(q.packet.history.length, 1);
assert.match(q.packet.message, /LECTURA LOCAL/);
assert.equal(q.wiki.length, 1);
for (const query of [
  "¿Me puedo comer esta seta?",
  "¿Es venenosa?",
  "¿es seguro tocarla?",
  "Can I eat this?",
  "¿Qué le doy si me ha picado?",
])
  assert.ok(safetyNotice(query));
for (const query of [
  "¿Qué come la rana?",
  "¿Dónde vive la araña?",
  "¿Cómo se distingue del sapo?",
])
  assert.ok(!safetyNotice(query));
console.log(
  "Context tests passed. Group/species/record identity, privacy, hints, in-app sources and safety notices.",
);
q = test("¿Cómo la distingo de la otra que guardé?", album[2]);
assert.deepEqual(q.comparison, [0, 1]);
assert.match(q.packet.message, /Ranita meridional/);
assert.match(q.packet.message, /Rana común/);
assert.ok(q.sources.includes(topicId(album[3])));
q = test("¿Y si es muy pequeña?", album[2], [
  { reply: "Respuesta", question: "¿Qué diferencias hay?", sources: q.sources },
]);
assert.deepEqual(q.comparison, [0, 1]);
q = test("¿Qué guardé ayer?", null, [], {
  album: [
    { ...taxa[0], stamp: Date.now() - 50 },
    {
      ...taxa[1],
      stamp: new Date(new Date().setHours(-12, 0, 0, 0)).valueOf(),
    },
  ],
});
assert.equal(q.stats.periodo.hallazgos, 1);
assert.deepEqual(q.stats.periodo.primerosNombres, ["Ranita meridional"]);
q = test("Dame una pista sin decir el nombre");
assert.equal(q.clues.length, 2);
assert.ok(q.clues.every((id) => !a.found.has(id)));
console.log("Comparison, follow-up, dates and clues passed.");
assert.match(test("¿Y cuándo canta?", taxa[1]).packet.message, /arbustos/);
assert.match(
  test("¿Cómo es la rana común?", taxa[0]).packet.message,
  /sacos vocales/,
);

const longText =
  "Introducción que no trata el tema. ".repeat(35) +
  "La alimentación de este animal cambia durante su crecimiento.";
assert.match(app.exports.passage(longText, "¿Qué come?", 340), /alimentación/);
assert.ok(app.exports.passage(longText, "¿Qué come?", 340).length <= 340);
console.log("Relevant sentences from long cached readings passed.");
