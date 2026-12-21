import { notes } from "./notes";
import { searchTerms } from "./chatLang";
import { en, tr } from "./locale";
// Vera can ask for read-only tools. Only the native transport
// can see the API key. Model responses never become URLs, DOM or app actions.
import { local } from "./assistant";
import { albumImage } from "./album";
import { albumScene } from "./attachments";
import { articleKey, entryFor, passage, topicId, asText } from "./context";
import { book } from "./guide";
import { taxa } from "./field";
import { curiosities } from "./chatReadings";

export const connected = () =>
  window.Field?.onlineAvailable?.() === true &&
  window.Field?.onlineActive?.() === true;
const clean = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
const day = (ms) => {
  const d = new Date(ms);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};
const recordInfo = (o, liked) => ({
  id: topicId(o),
  nombre: asText(tr(o.name)),
  mote: asText(o.nickname) || undefined,
  grupo: tr(book[o.id]?.name),
  tipo: tr(o.type),
  fecha: day(o.stamp),
  favorito: liked.has(String(o.stamp)),
  foto: !!albumImage(o, true),
});
const guideInfo = (o) => ({
  nombre: tr(o.name),
  cientifico: o.latin,
  tipo: tr(o.type),
  rasgos: tr(o.fact),
  habitat: tr(o.where),
  dieta: tr(o.food),
});
const tool = (name, description, properties, required = []) => ({
  type: "function",
  function: {
    name,
    description,
    parameters: { type: "object", properties, required },
  },
});
const str = (description) => ({ type: "string", description });
const tools = [
  tool(
    "buscar_coleccion",
    en
      ? "Search saved sightings. Returns the exact total and up to 8 records with IDs. Omit unused filters. To compare sightings, look them up and call ver_foto for each ID."
      : "Busca observaciones guardadas. Devuelve total exacto y hasta 8 registros con sus ID. Omite filtros innecesarios. Para comparar, pide los ejemplares y luego llama a ver_foto por cada ID.",
    {
      texto: str(
        en
          ? "Nickname, species, group or type, singular. Leave empty for all records."
          : "Mote, especie, grupo o tipo en singular. Vacío para todos.",
      ),
      desde: str(
        en ? "Inclusive date YYYY-MM-DD" : "Fecha inclusiva AAAA-MM-DD",
      ),
      hasta: str(
        en ? "Inclusive date YYYY-MM-DD" : "Fecha inclusiva AAAA-MM-DD",
      ),
      favoritos: { type: "boolean" },
      primeros: {
        type: "boolean",
        description: en
          ? "Oldest first. Defaults to most recent."
          : "Orden más antiguo primero. Por defecto recientes.",
      },
      inicio: {
        type: "integer",
        description: en ? "Zero-based offset." : "Desplazamiento, desde cero.",
      },
    },
  ),
  tool(
    "ver_foto",
    en
      ? "View a sighting’s photo for visible traits. Only use IDs from the collection. Run in parallel to compare photos."
      : "Mira la foto de un hallazgo real cuando necesites rasgos visuales. Solo ID obtenido del álbum. Para comparar puedes llamar varias veces en paralelo.",
    {
      id: str(
        en ? "Record ID starting with r" : "ID del registro, empieza por r",
      ),
    },
    ["id"],
  ),
  tool(
    "buscar_guia",
    en
      ? "Look up species and distinguishing traits in the public guide. Does not search the user’s sightings."
      : "Busca fichas públicas para confirmar especies y diferencias. No devuelve observaciones del usuario.",
    {
      texto: str(
        en
          ? "Animal, plant, fungus or group, singular"
          : "Animal, planta, hongo o grupo en singular",
      ),
    },
    ["texto"],
  ),
];
function matches(o, term) {
  const hay = clean(
    [
      o.name,
      o.nickname,
      o.type,
      o.latin,
      book[o.id]?.name,
      tr(o.name),
      tr(o.type),
      tr(book[o.id]?.name),
    ]
      .filter(Boolean)
      .join(" "),
  );
  const tokenize = (text) =>
    clean(text)
      .split(/[^\p{L}\p{N}]+/u)
      .filter(Boolean);
  if (!term) return true;
  const tokens = new Set(tokenize(hay));
  const matchesAll = (words) => {
    const query = tokenize(words);
    return (
      query.length > 0 &&
      query.every(
        (word) =>
          tokens.has(word) ||
          (word.length > 3 &&
            word.endsWith("s") &&
            tokens.has(word.slice(0, -1))),
      )
    );
  };
  return matchesAll(term) || (en && matchesAll(searchTerms(term)));
}
function findRecords(album, liked, args) {
  const rows = album.filter(
    (o) =>
      matches(o, args.texto) &&
      (!args.favoritos || liked.has(String(o.stamp))) &&
      (!args.desde || day(o.stamp) >= args.desde) &&
      (!args.hasta || day(o.stamp) <= args.hasta),
  );
  rows.sort((a, b) => (args.primeros ? a.stamp - b.stamp : b.stamp - a.stamp));
  const start = Math.max(0, Number(args.inicio) || 0);
  return {
    total: rows.length,
    registros: rows.slice(start, start + 8).map((o) => recordInfo(o, liked)),
  };
}
const textPart = (text) => ({ type: "text", text });
const imagePart = (url) => ({ type: "image_url", image_url: { url } });
const add = (array, id) => {
  if (!array.includes(id)) array.push(id);
};
const failed = (status) => ({ status });
export async function consultVera({
  p,
  question,
  history,
  album,
  guide,
  liked,
  signal,
  file,
  scenes,
  progress,
}) {
  const messages = [],
    opened = new Set(),
    allowed = new Set(),
    photos = new Map();
  let imageCount = 0;
  const index = new Map(album.map((o) => [topicId(o), o]));
  const allow = (id) => {
    if (index.has(id)) allowed.add(id);
  };
  const turns = [];
  for (const h of history.slice(-4).reverse()) {
    if (h.source !== "online" || !h.reply || h.outdated || h.error || h.notice)
      break;
    turns.unshift(h);
  }
  // Keep one recent user attachment available for visual follow-ups, in this
  // thread only. Retrieved album images are reopened by record ID on demand.
  const previous =
    (!file ||
      /compar|anterior|otra foto|diferenc|parec|previous|earlier|other photo|differ|similar/.test(
        clean(question),
      )) &&
    [...turns].reverse().find((h) => h.previewId && scenes.has(h.previewId));
  for (const h of turns) {
    const parts = [textPart(h.question)];
    if (h === previous) {
      parts.push(imagePart(scenes.get(h.previewId)));
      imageCount++;
    }
    const records = (h.opened?.length ? h.opened : h.records || [])
      .filter((id) => index.has(id))
      .slice(0, 3);
    records.forEach(allow);
    if (records.length)
      parts.push(
        textPart(
          (en ? "Earlier records: " : "Referencias anteriores: ") +
            JSON.stringify(
              records.map((id) => recordInfo(index.get(id), liked)),
            ),
        ),
      );
    messages.push(
      { role: "user", content: parts },
      { role: "assistant", content: h.reply.slice(0, 1500) },
    );
  }
  const attachment = file?.recordId && index.get(file.recordId);
  const context = {
    idiomaRespuesta: en ? "English" : "Español",
    fecha: day(Date.now()),
    pregunta: question,
  };
  if (p.personal) {
    context.coleccion = p.stats;
    p.usedRecords.forEach(allow);
    if (p.clues?.length) {
      context.soloPistas = true;
      context.pistas = p.clues.map((id) => tr(notes[id]?.clue)).filter(Boolean);
    }
  }
  if (attachment) {
    context.ficha = recordInfo(attachment, liked);
    allow(file.recordId);
  }
  if (file?.text) context.fragmentoDeNota = passage(file.text, question, 3600);
  const cards = [...new Set([p.subject, ...p.sources])]
    .map((id) => entryFor(id, []))
    .filter(Boolean);
  context.guia = cards.slice(0, 3).map(guideInfo);
  context.lecturas = p.briefs
    .map((id) => curiosities[id]?.text)
    .filter(Boolean);
  const content = [textPart(JSON.stringify(context))];
  if (file?.scene || (attachment && albumImage(attachment, true))) {
    const jpeg = file.scene || (await albumScene(albumImage(attachment, true)));
    if (!jpeg) return failed("photo");
    content.push(imagePart(jpeg));
    imageCount++;
    if (attachment) opened.add(file.recordId);
  }
  messages.push({ role: "user", content });
  const track = (id) => {
    allow(id);
    add(p.usedRecords, id);
    p.personal = true;
  };
  async function run(name, args) {
    switch (name) {
      case "buscar_coleccion": {
        progress(
          en ? "Searching your collection…" : "Buscando en tu colección…",
        );
        const found = findRecords(album, liked, args);
        found.registros.forEach((row) => track(row.id));
        for (const row of found.registros.slice(0, 3)) add(p.records, row.id);
        return found;
      }
      case "buscar_guia": {
        progress(en ? "Checking the guide…" : "Consultando la guía…");
        const entries = [...taxa, ...guide]
          .filter((o) => matches(o, args.texto))
          .slice(0, 5);
        entries.forEach((o) => add(p.sources, articleKey(o)));
        return entries.map(guideInfo);
      }
      case "ver_foto": {
        if (!allowed.has(args.id))
          return {
            error: en
              ? "Look up the sighting in the collection first."
              : "Busca primero el registro en la colección.",
          };
        if (opened.has(args.id)) return { id: args.id, yaIncluida: true };
        if (imageCount >= 3)
          return {
            error: en
              ? "Three photos already included. Answer using those."
              : "Ya se han incluido tres fotos. Responde con las disponibles.",
          };
        const o = index.get(args.id);
        progress(
          (en ? "Looking at the photo of " : "Mirando la foto de ") +
            (asText(o.nickname || tr(o.name)) ||
              (en ? "your collection" : "tu colección")) +
            "…",
        );
        const jpeg = await albumScene(albumImage(o, true)).catch(() => null);
        if (!jpeg)
          return { error: en ? "Photo unavailable." : "Foto no disponible." };
        track(args.id);
        opened.add(args.id);
        photos.set(args.id, jpeg);
        imageCount++;
        return {
          id: args.id,
          imagen: en
            ? "Attached in the next message"
            : "Adjunta en el siguiente mensaje",
        };
      }
      default:
        return { error: en ? "Action unavailable" : "Acción no disponible" };
    }
  }
  // Max three tool rounds plus a final answer. Never run arbitrary requests,
  // accept unknown record IDs, or save model reasoning in the conversation.
  for (let round = 0; round < 4; round++) {
    if (signal.aborted) return failed("cancelled");
    const payload = JSON.stringify({
      language: en ? "en" : "es",
      messages,
      tools: round < 3 ? tools : [],
    });
    if (payload.length > 820000) return failed("size");
    const response = await local("chat", payload, "", { signal });
    if (signal.aborted) return failed("cancelled");
    if (response.status !== "ok") return response;
    const reply = JSON.parse(response.text);
    if (!reply.tool_calls?.length) {
      if (!reply.content?.trim()) return failed("empty");
      p.records = [...new Set([...opened, ...p.records])].slice(0, 3);
      return {
        status: "ok",
        source: "online",
        text: reply.content.trim(),
        opened: [...opened],
        prior: turns.flatMap((h) => h.usedRecords || []),
      };
    }
    if (round === 3 || reply.tool_calls.length > 5)
      return failed("unavailable");
    messages.push({ role: "assistant", ...reply });
    photos.clear();
    for (const call of reply.tool_calls) {
      if (signal.aborted) return failed("cancelled");
      let result;
      try {
        result = await run(
          call.function.name,
          JSON.parse(call.function.arguments || "{}"),
        );
      } catch {
        result = {
          error: en ? "Invalid arguments." : "Parámetros no válidos.",
        };
      }
      messages.push({
        role: "tool",
        tool_call_id: call.id,
        content: JSON.stringify(result),
      });
    }
    if (photos.size) {
      const parts = [];
      for (const [id, url] of photos)
        parts.push(
          textPart((en ? "Photo for record " : "Foto del registro ") + id),
          imagePart(url),
        );
      messages.push({ role: "user", content: parts });
    }
    progress(
      photos.size
        ? en
          ? "Comparing details…"
          : "Comparando los detalles…"
        : en
          ? "Checking…"
          : "Consultando…",
    );
  }
  return failed("unavailable");
}
