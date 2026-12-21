import { en, tr } from "./locale";
import { entryFor, passage, cachedArticle, safetyNotice } from "./context";
import { curiosities } from "./chatReadings";
import { notes } from "./notes";
import { fieldNotes } from "./fieldNotes";
import { taxa } from "./field";
import { book } from "./guide";
import { local } from "./assistant";

const fold = (s) =>
  (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const count = (n, a, b) => n + " " + (n === 1 ? a : b);
export const online = () => window.Field?.onlineActive?.() === true;
export const privateText =
  /sk-or-|[a-zA-Z0-9_-]{32,}|@|https?:|\d(?:[ .+-]*\d){5}|\b(my (?:name is|address|school|phone number|password|email)|i live (?:at|in)|home address|ubicaci[oó]n|direcci[oó]n|cole(gio)?|vivo en|tel[eé]fono|me llamo|calle|mi casa|mis datos|contrase[nñ]a|correo)\b/i;

function albumReply(p, q) {
  const s = p.stats;
  const entries = s.hallazgosRelevantes || [];
  const one = entries[0];
  const filter = s.periodo || s.coincidenciasDeLaPregunta || s.tipo || s.grupo;
  if (
    /\b(faltan?|pendientes?|me quedan?|por descubrir|no he descubierto)\b/.test(
      q,
    ) &&
    !/\bpistas?\b/.test(q)
  ) {
    const n = s.tipo?.gruposPendientes ?? s.gruposPendientes;
    if (!n) return "Ya has descubierto todos los grupos de esta selección.";
    return (
      (n === 1 ? "Te queda un grupo" : "Te quedan " + n + " grupos") +
      " por descubrir." +
      (p.clues.length && !q.includes("cuant")
        ? " Una pista. " + notes[p.clues[0]].clue
        : "")
    );
  }
  if (p.clues.length)
    return "Una pista para tu próximo hallazgo. " + notes[p.clues[0]].clue;
  if (/\b(raza|edad|anos tiene)\b/.test(q))
    return "No hay datos de raza ni edad en este registro.";
  if (/\b(lugar|donde (vi|guarde|encontre|fotografie))\b/.test(q))
    return "La colección no guarda ubicaciones.";
  if (s.totalFavoritos != null && !s.periodo)
    return (
      "Tienes " +
      count(s.totalFavoritos, "favorito", "favoritos") +
      "." +
      (s.favoritos?.length ? "\n" + s.favoritos.slice(0, 5).join("\n") : "")
    );
  if (one && /\b(pelaje|color|manchas|figura)\b/.test(q)) {
    const c = one.figuraAproximada;
    return c
      ? "La figura de " +
          (one.nombre || one.identificacion) +
          " tiene pelaje " +
          c.color +
          " (" +
          c.patron +
          "). " +
          (c.ajustadoPorUsuario
            ? "Lo ajustaste a mano."
            : "Es una aproximación a la foto.")
      : "Este hallazgo no tiene pelaje guardado.";
  }
  if (
    one &&
    /\b(ultimo|ultima|primero|primera|primer|cuando|nombre|mote|como se llama)\b/.test(
      q,
    )
  )
    return [one.nombre, one.identificacion, one.fechaDeRegistro]
      .filter(Boolean)
      .join(" · ");
  if (
    /\bespecies?\b/.test(q) &&
    /\b(cuantas?|llevo|tengo|identificadas?|distintas?|diferentes?)\b/.test(q)
  ) {
    const n = filter?.especies ?? s.especiesIdentificadas;
    const total = filter?.hallazgos ?? s.hallazgos;
    return (
      "Has identificado " +
      count(n, "especie", "especies") +
      " en " +
      count(total, "hallazgo", "hallazgos") +
      "." +
      (n < total
        ? " Solo cuentan las identificaciones a nivel de especie."
        : "")
    );
  }
  if (/\bgrupos?\b/.test(q) && /\b(cuantos?|llevo|descubiertos?)\b/.test(q))
    return (
      "Has descubierto " +
      count(filter?.grupos ?? s.gruposDescubiertos, "grupo", "grupos") +
      "."
    );
  const total = filter?.hallazgos ?? s.hallazgos;
  if (!total)
    return s.hallazgos
      ? "No hay hallazgos que coincidan en tu colección."
      : "Todavía no has guardado ningún hallazgo.";
  const list = [...new Set(entries.map((o) => o.nombre || o.identificacion))];
  const label = s.periodo
    ? "En ese periodo"
    : s.grupo
      ? "En " + s.grupo.nombre
      : "En tu colección";
  const n = filter?.grupos ?? (!filter ? s.gruposDescubiertos : 0);
  return (
    label +
    " hay " +
    count(total, "hallazgo", "hallazgos") +
    (n > 1 ? " de " + n + " grupos" : "") +
    "." +
    (list.length
      ? "\n" + list.slice(0, 5).join(" · ") + (list.length > 5 ? "…" : "")
      : "")
  );
}

function englishAlbum(p, q) {
  const s = p.stats;
  const entries = s.hallazgosRelevantes || [],
    one = entries[0];
  const filter = s.periodo || s.coincidenciasDeLaPregunta || s.tipo || s.grupo;
  const n = filter?.hallazgos ?? s.hallazgos;
  if (
    /\b(missing|left|undiscovered|yet to discover)\b/.test(q) &&
    !/\b(clues?|hints?)\b/.test(q)
  ) {
    const left = s.tipo?.gruposPendientes ?? s.gruposPendientes;
    return left
      ? "You still have " + count(left, "group", "groups") + " to discover."
      : "You’ve discovered every group in this selection.";
  }
  if (p.clues.length)
    return (
      "Here’s a clue for your next sighting. " + tr(notes[p.clues[0]].clue)
    );
  if (/\b(age|breed|how old)\b/.test(q))
    return "This record doesn’t include age or breed.";
  if (/\b(location|where did i|where have i)\b/.test(q))
    return "Your collection doesn’t store locations.";
  if (s.totalFavoritos != null && !s.periodo)
    return (
      "You have " +
      count(s.totalFavoritos, "favorite", "favorites") +
      "." +
      (s.favoritos?.length ? "\n" + s.favoritos.slice(0, 5).join("\n") : "")
    );
  if (one && /\b(coat|fur|spots|colou?r)\b/.test(q)) {
    const c = one.figuraAproximada;
    if (!c) return "This sighting has no saved coat details.";
    const colours = {
      blanco: "white",
      canela: "ginger",
      castaño: "brown",
      negro: "black",
      gris: "grey",
    };
    const patterns = {
      liso: "solid",
      atigrado: "tabby",
      "pecho blanco": "white chest",
      manchas: "spotted",
      tricolor: "calico",
      antifaz: "white blaze",
    };
    return (
      [one.nombre || one.identificacion, colours[c.color], patterns[c.patron]]
        .filter(Boolean)
        .join(" · ") +
      ". " +
      (c.ajustadoPorUsuario
        ? "You adjusted the model by hand."
        : "The model is an estimate based on the photo.")
    );
  }
  if (
    one &&
    /\b(first|latest|last sighting|most recent|when|name|nickname|called)\b/.test(
      q,
    )
  )
    return [one.nombre, one.identificacion, one.fechaDeRegistro]
      .filter(Boolean)
      .join(" · ");
  if (/\bspecies\b/.test(q) && /\b(how many|different|identified)\b/.test(q))
    return (
      "You’ve identified " +
      (filter?.especies ?? s.especiesIdentificadas) +
      " species across " +
      count(n, "sighting", "sightings") +
      "."
    );
  if (/\bgroups\b/.test(q) && /\b(how many|discovered)\b/.test(q))
    return (
      "You’ve discovered " +
      count(filter?.grupos ?? s.gruposDescubiertos, "group", "groups") +
      "."
    );
  if (!n)
    return s.hallazgos
      ? "No sightings in your collection match that search."
      : "You haven’t saved any sightings yet.";
  const list = entries.slice(0, 5).map((o) => o.nombre || o.identificacion);
  const groups = filter?.grupos ?? (!filter ? s.gruposDescubiertos : 0);
  return (
    "You’ve saved " +
    count(n, "sighting", "sightings") +
    (groups > 1 ? " across " + groups + " groups" : "") +
    "." +
    (list.length
      ? "\n" + list.join(" · ") + (entries.length > 5 ? "…" : "")
      : "")
  );
}

function englishGuide(p, q, card, reading) {
  const asksAboutAnimal =
    /\b(eats?|diet|food|habitat|energy|feed on|identify|recogni[sz]e|why|behaviour|behavior)\b/.test(
      q,
    ) && !/\b(sightings?|collection|how many|saved|photos?)\b/.test(q);
  if (
    !asksAboutAnimal &&
    p.personal &&
    (p.clues.length ||
      !card ||
      /\b(my|our|collection|album|sightings?|observations?|discoveries|discovered|saved|save|found|did i|have i|i have|i ve|favourites?|favorites?|missing|left|undiscovered|coat|fur|nickname|first|last|latest|most recent)\b/.test(
        q,
      ))
  )
    return englishAlbum(p, q);
  const exact = p.briefs.find((id) => fold(curiosities[id]?.title) === q);
  if (exact) return curiosities[exact].text;
  const fact = (o) => tr(o.name) + " · " + tr(o.fact);
  if (card && /\b(species|types|kinds|varieties) of\b/.test(q)) {
    const family = taxa.filter((t) => t.id === card.id);
    if (family.length) return family.map(fact).join("\n\n");
  }
  if (p.comparison.length >= 2 && !p.briefs.includes("amphibians"))
    return p.comparison.map((i) => fact(taxa[i])).join("\n\n");
  if (card) {
    const reply = (s) => tr(card.name) + " · " + tr(s);
    if (card.a && card.q) {
      // The guide’s questions address the animal directly. Match common
      // equivalents like “Why do cats purr?” using the distinctive terms.
      const prompt = fold(tr(card.q));
      const key = prompt
        .split(" ")
        .filter(
          (word) =>
            word.length >= 4 &&
            !/^(where|what|when|your|have|does|with|always|there|they|from|that|other|others)$/.test(
              word,
            ),
        );
      if (
        q === prompt ||
        (key.length && key.every((word) => q.split(" ").includes(word)))
      )
        return reply(card.a);
    }
    if (card.food && /\b(eats?|diet|food|energy|feed on)\b/.test(q))
      return reply(card.food);
    if (card.where && /\b(where|habitat|lives?|find|spot)\b/.test(q))
      return reply(card.where);
    if (
      /\b(recogni[sz]e|identify|tell it apart|traits|look for|details|more|look like|marks)\b/.test(
        q,
      )
    )
      return reply(reading?.note || card.fact);
  }
  if (p.briefs.length) return curiosities[p.briefs[0]].text;
  if (
    card &&
    (/^(what (is|are|s)|tell me|describe|what do you know)/.test(q) ||
      q === fold(tr(card.name)))
  )
    return fact(card);
  return null;
}

function guideReply(p, question, album) {
  const q = fold(question),
    obj =
      entryFor(p.subject, []) ||
      entryFor(p.sources[0], en && p.personal ? album : []);
  const card = obj?.latin ? taxa[obj.species] : book[obj?.id];
  const reading = fieldNotes[card?.species] || notes[card?.id];
  if (en) return englishGuide(p, q, card, reading);
  if (
    p.personal &&
    (p.clues.length ||
      /\b(mis|coleccion|tengo|me faltan?|me quedan?|pendientes?|por descubrir|he encontrado|he fotografiado|he escaneado|llevo|descubri|he visto|vi|visto|guarde|guardado|guardados|descubierto|hallazgos?|favoritos?|primer[ao]?|ultim[oa]|registre|encontre|fotos|pelaje|figura|mote|raza|cuando lo|cuando la|como se llama)\b/.test(
        q,
      ))
  )
    return albumReply(p, q);
  if (p.briefs.length) {
    const key = p.briefs[0];
    return curiosities[key].text;
  }
  if (card && /\b(especies|tipos|variedades|clases) (de|hay)\b/.test(q)) {
    const family = taxa.filter((t) => t.id === card.id);
    if (family.length)
      return (
        "En la guía ibérica aparecen estas especies del grupo " +
        book[card.id].name +
        ".\n\n" +
        family.map((t) => t.name + " · " + t.fact).join("\n\n")
      );
  }
  if (p.comparison.length >= 2)
    return p.comparison
      .map((i) => taxa[i].name + " · " + taxa[i].fact)
      .join("\n\n");
  if (card) {
    // Match distinctive words in the question printed on a card, including
    // common third-person forms such as “ronronean” / “ronroneas”.
    const words = fold(card.q)
      .split(" ")
      .filter(
        (word) =>
          word.length >= 4 &&
          !/^(como|donde|tienes|tiene|siempre|puedes|todos|todas|eres|haces|cuando|tenido|estas|para|estan|consigues|aprendes)$/.test(
            word,
          ),
      );
    if (
      card.a &&
      (fold(card.q) === q ||
        words.some((word) =>
          q
            .split(" ")
            .some(
              (w) =>
                w === word ||
                (word.length > 5 && w.startsWith(word.slice(0, -2))),
            ),
        ))
    )
      return card.name + " · " + card.a;
    if (
      /\b(come|comen|aliment\w*|dieta|comida|nutr\w*|energia)\b/.test(q) &&
      card.food
    )
      return card.name + " · " + card.food;
    if (
      /\b(donde|habitat|busc\w*|vive|viven|observ\w*)\b/.test(q) &&
      card.where
    )
      return card.name + " · " + card.where;
    if (
      /\b(rasg\w*|reconoc\w*|disting\w*|identific\w*|fijo|curios\w*|mas|pista)\b/.test(
        q,
      )
    )
      return card.name + " · " + (reading?.note || card.fact);

    if (
      /^(que es|que son|hablame|cuentame|dime algo|que sabes)/.test(q) ||
      q === fold(card.name)
    )
      return card.name + " · " + card.fact;
  }
  const source = p.wiki
    .map((w) => cachedArticle({ id: w.key }))
    .find((w) => w?.text);
  if (source) return passage(source.text, question, 530);
  if (p.personal && p.stats.hallazgosRelevantes?.length && !card)
    return albumReply(p, q);
  return null;
}
export async function answer({
  p,
  question,
  history,
  album,
  signal,
  offlineOnly = false,
}) {
  const result = (text, source = "guide") => ({ status: "ok", text, source });
  if (privateText.test(question))
    return result(
      en
        ? "Describe what you see and keep personal information private."
        : "Para observar la naturaleza basta con describir lo que ves. Evita compartir datos personales.",
    );
  if (
    /^(hola|buenas|hola vera|que tal|hello|hi|hey|hello vera|hi vera)$/.test(
      fold(question),
    )
  )
    return result(
      en
        ? "Hi! What caught your eye today?"
        : "¡Hola! ¿Qué te ha llamado la atención hoy?",
    );
  const fromGuide = guideReply(p, question, album);
  const sensitive =
    offlineOnly ||
    p.personal ||
    safetyNotice(question) ||
    album.some(
      (o) =>
        o.nickname &&
        fold(o.nickname) &&
        fold(question).includes(fold(o.nickname)),
    );
  if (
    fromGuide &&
    (sensitive || !online() || p.briefs.length || p.comparison.length)
  )
    return result(fromGuide);
  if (!sensitive && online()) {
    // Build a fresh request from public cards. Never forward prepare().packet,
    // photo data, local history, Wikipedia text or previous private turns.
    const cards = [...new Set([p.subject, ...p.sources])]
      .filter(Boolean)
      .map((k) => entryFor(k, []))
      .filter(Boolean);
    const context = cards
      .slice(0, 3)
      .map((c) =>
        [tr(c.name), c.latin, tr(c.fact), tr(c.where), tr(c.food)]
          .filter(Boolean)
          .join(". "),
      )
      .join("\n")
      .slice(0, 4000);
    const prior = [];
    for (const item of history.slice(-4).reverse()) {
      if (
        !item.reply ||
        item.source !== "online" ||
        item.personal ||
        item.error ||
        item.outdated ||
        item.notice ||
        privateText.test(item.question + item.reply)
      )
        break;
      prior.unshift(
        { role: "user", content: item.question },
        { role: "assistant", content: item.reply.slice(0, 1500) },
      );
    }
    const r = await local(
      "chat",
      JSON.stringify({
        question,
        context: en ? "Answer in English. " + context : context,
        history: prior,
      }),
      "",
      { signal },
    );
    if (r.status === "ok" && r.text?.trim()) return result(r.text, "online");
    if (r.status === "cancelled" || !fromGuide)
      return r.status === "ok" ? { status: "empty" } : r;
  }
  if (fromGuide) return result(fromGuide);
  return result(
    en
      ? p.sources.length || p.readings.length
        ? "The offline guide doesn’t cover that detail. You can explore the sources below."
        : "I couldn’t find that in the offline guide. Try asking about an animal, plant or fungus."
      : p.sources.length || p.readings.length
        ? "La guía no incluye ese detalle. Puedes consultar las fuentes de abajo."
        : "No encuentro esa respuesta en la guía. Prueba con un animal, una planta o un hongo.",
    "missing",
  );
}
