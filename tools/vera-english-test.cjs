const assert = require("node:assert/strict");
const path = require("node:path");
const source = require("esbuild").buildSync({
  stdin: {
    contents:
      'export * from "./context";export * from "./vera";export * from "./veraAgent";export * from "./chatReadings";export * from "./chatLang";export {book} from "./guide";export {taxa} from "./field";export {tr} from "./locale";',
    resolveDir: path.resolve(__dirname, "../src"),
  },
  bundle: true,
  write: false,
  platform: "node",
  format: "cjs",
}).outputFiles[0].text;
const mod = { exports: {} };
global.window = global;
global.localStorage = { briznaLanguage: "en" };
new Function("module", "exports", source)(mod, mod.exports);
const {
  book,
  taxa,
  prepare,
  answer,
  consultVera,
  curiosities,
  safetyNotice,
  routeWords,
  tr,
} = mod.exports;
const guide = Object.values(book);
const album = [
  { ...book.cat, stamp: Date.now(), nickname: "Luna" },
  { ...taxa[0], stamp: Date.now() - 1 },
];
const create = (question, topic = null, history = []) =>
  prepare({ question, guide, topic, album, history, articles: () => null });
async function check(question, pattern, topic = null, history = []) {
  const p = create(question, topic, history);
  const a = await answer({ p, question, history, album, offlineOnly: true });
  assert.equal(a.status, "ok");
  assert.match(
    a.text,
    pattern,
    JSON.stringify({
      question,
      route: routeWords(question),
      text: a.text,
      subject: p.subject,
    }),
  );
  return { ...p, question, reply: a.text };
}
(async () => {
  for (const [id, entry] of Object.entries(curiosities)) {
    const p = create(entry.title);
    assert.ok(p.briefs.includes(id), entry.title);
    const response = await answer({
      p,
      question: entry.title,
      history: [],
      album,
      offlineOnly: true,
    });
    assert.equal(response.text, entry.text);
  }
  for (const card of [...guide, ...taxa]) {
    const p = create("Tell me about " + tr(card.name));
    if (card.latin) assert.equal(p.subject, "s" + card.species, card.name);
    else
      assert.ok(
        p.subject === card.id || taxa[p.subject?.slice(1)]?.id === card.id,
        card.name,
      );
  }
  await check("Why do bees dance?", /hive/);
  await check("How do I tell a frog from a toad?", /skin/);
  await check("How do dolphins sleep?", /brain/);
  await check("What have I discovered this week?", /2 sightings/);
  await check("What have I saved from this group?", /1 sighting/, album[0]);
  const cat = await check("Tell me about cats", /^Cat · /);
  await check("Where does it live?", /^Cat · /, null, [cat]);
  await check("What does it eat?", /^Cat · /, book.cat);
  await check("What does my cat eat?", /^Cat · /);
  await check("What does Luna eat?", /^Cat · /);
  await check("Why do cats purr?", /^Cat · /);
  await check("When did I first see a cat?", /Luna · Cat/);
  await check("What should I discover next?", /clue/);
  await check("How can I recognise it?", /^Cat · /, book.cat);
  await check("How many mammals do I have?", /1 sighting/);
  await check("How many species have I discovered?", /1 species/);
  await check("What was my latest sighting?", /Luna · Cat/);
  assert.equal(create("Why do dolphins sleep?").personal, false);
  assert.equal(create("What do cats eat?").personal, false);
  assert.equal(create("Tell me about " + tr(taxa[0].name)).subject, "s0");
  assert.equal(safetyNotice("Is it safe for my cat to eat this?"), true);
  assert.equal(safetyNotice("Can I touch it?"), true);
  assert.equal(safetyNotice("What do cats eat?"), false);
  assert.equal(safetyNotice("What does my cat eat?"), false);
  assert.equal(safetyNotice("Can my cat eat mushrooms?"), true);
  let rounds = 0;
  const payloads = [];
  global.Field = {
    ask(id, task, payload) {
      payloads.push(JSON.parse(payload));
      const reply = rounds++
        ? { content: "One cat." }
        : {
            tool_calls: [
              {
                id: "lookup",
                type: "function",
                function: {
                  name: "buscar_coleccion",
                  arguments: JSON.stringify({ texto: "cats" }),
                },
              },
            ],
          };
      global.fieldReply(id, "ok", JSON.stringify(reply));
    },
  };
  const question = "How many cats do I have?";
  const result = await consultVera({
    p: create(question),
    question,
    album,
    guide,
    signal: new AbortController().signal,
    liked: new Set(),
    scenes: new Map(),
    progress: () => {},
    history: [
      { source: "online", question: "Mi pregunta", reply: "Mi respuesta" },
    ],
  });
  assert.equal(result.text, "One cat.");
  assert.equal(payloads[0].language, "en");
  const messages = payloads[1].messages;
  assert.equal(messages[0].content[0].text, "Mi pregunta");
  assert.equal(messages[1].content, "Mi respuesta");
  assert.equal(JSON.parse(messages[2].content[0].text).pregunta, question);
  const tool = JSON.parse(messages.at(-1).content);
  assert.equal(tool.total, 1);
  assert.equal(tool.registros[0].nombre, "Cat");
  assert.equal(tool.registros[0].mote, "Luna");
  console.log(
    "English Vera passed. Starters, readings, catalogue, follow-ups, counts, safety, tool calls and original history.",
  );
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
