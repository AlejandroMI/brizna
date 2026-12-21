import { en, tr } from "./locale";
import { book } from "./guide";
import { taxa } from "./field";
import { furtherReading } from "./topics";

// Map only search terms and intent, never the displayed question, chat
// history, nickname or the data stored in the user's collection.
const fold = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const nouns = new Map();
const irregular = {
  mice: "raton",
  geese: "ganso",
  fungi: "hongo",
  wolves: "lobo",
  calves: "ternero",
  octopi: "pulpo",
  butterflies: "mariposa",
};
const topics = {
  reddeer: "red deer",
  cuttle: "cuttlefish",
  barnowl: "barn owl",
  toucanette: "kingfisher",
  komodo: "komodo dragon",
  silk: "silkworm",
  trex: "t rex",
  seq: "sequoia",
  darwin: "evolution",
  selection: "natural selection",
  dance: "bee dance",
  hibernate: "hibernation",
  glow: "bioluminescence",
  meta: "metamorphosis",
  germinate: "germination",
  ecology: "ecosystem",
  web: "food chain",
};
function addNoun(word, spanish) {
  if (!word) return;
  const name = fold(word),
    key = fold(spanish);
  if (!name) return;
  nouns.set(name, key);
  const plural = /[^aeiou]y$/.test(name)
    ? name.slice(0, -1) + "ies"
    : name + (/(s|x|z|ch|sh)$/.test(name) ? "es" : "s");
  nouns.set(plural, key);
}
const intents = {
  "how many": "cuantos",
  "what have i": "que he",
  "what did i": "que",
  "what did i see": "que vi",
  "what did i find": "que encontre",
  "did i": "",
  "do i have": "tengo",
  "i have": "tengo",
  "i have a question": "tengo una pregunta",
  "have i": "he",
  "i ve": "he",
  "i saw": "vi",
  "i found": "encontre",
  "have i found": "he encontrado",
  "what s in": "que hay en",
  "did i first see": "vi primer",
  "did i last see": "vi ultimo",
  "did i first find": "encontre primer",
  "did i last find": "encontre ultimo",
  "what should i discover next": "que me queda por descubrir",
  "what can i discover next": "que me queda por descubrir",
  first: "primer",
  latest: "ultimo",
  last: "ultimo",
  "most recent": "ultimo",
  "this week": "esta semana",
  "last week": "semana pasada",
  "this month": "este mes",
  "last month": "mes pasado",
  today: "hoy",
  yesterday: "ayer",
  my: "mi",
  our: "nuestro",
  garden: "jardin",
  backyard: "patio",
  neighbourhood: "barrio",
  neighborhood: "barrio",
  home: "casa",
  area: "zona",
  saw: "vi",
  "did i see": "vi",
  seen: "visto",
  saved: "guardado",
  save: "guarde",
  found: "encontre",
  "did i find": "encontre",
  discover: "descubri",
  discovered: "descubierto",
  scanned: "escanee",
  photographed: "fotografie",
  collection: "coleccion",
  album: "coleccion",
  sighting: "hallazgo",
  sightings: "hallazgos",
  observations: "hallazgos",
  discoveries: "hallazgos",
  favorite: "favorito",
  favourite: "favorito",
  favorites: "favoritos",
  favourites: "favoritos",
  group: "grupo",
  groups: "grupos",
  species: "especies",
  "this group": "este grupo",
  "where did i find": "donde encontre",
  "from this group": "de este grupo",
  "what am i missing": "que me falta",
  undiscovered: "sin descubrir",
  missing: "pendientes",
  left: "me quedan",
  clue: "pista",
  clues: "pistas",
  hint: "pista",
  hints: "pistas",
  "without names": "sin nombres",
  "without revealing": "sin revelar",
  photos: "fotos",
  nickname: "mote",
  name: "nombre",
  color: "color",
  colour: "color",
  breed: "raza",
  age: "edad",
  "how old": "edad",
  coat: "pelaje",
  fur: "pelaje",
  spots: "manchas",
  "tell me about": "hablame de",
  "tell me more": "cuentame mas",
  "what else": "que mas",
  "what is": "que es un",
  "what s": "que es un",
  "what are": "que son los",
  "how do i tell": "como distingo",
  "tell apart": "distinguir",
  "what do they eat": "que comen",
  "what does it eat": "que come",
  "how do they": "como se",
  "how does it": "como se",
  where: "donde",
  when: "cuando",
  why: "por que",
  and: "y",
  compare: "comparar",
  difference: "diferencia",
  differences: "diferencias",
  different: "diferente",
  another: "otro",
  other: "otro",
  versus: "comparar",
  vs: "comparar",
  both: "ambos",
};
function matcher(words) {
  return new RegExp(
    "\\b(?:" +
      [...words].sort((a, b) => b.length - a.length).join("|") +
      ")\\b",
    "g",
  );
}
let names, routing;
function init() {
  for (const [id, words] of Object.entries(furtherReading)) {
    const key = id.slice(1);
    addNoun(topics[key] || key, words[0]);
  }
  for (const [key, name] of Object.entries(irregular)) addNoun(key, name);
  for (const obj of [...taxa, ...Object.values(book)]) {
    if (obj.type) addNoun(tr(obj.type), obj.type);
  }
  for (const obj of [...taxa, ...Object.values(book)]) {
    addNoun(tr(obj.name), obj.name);
  }
  // “Bird” is both a guide card and a class. A plural collection
  // count should include all birds, including ducks and swallows.
  nouns.set("birds", "ave");
  names = matcher(nouns.keys());
  routing = matcher(Object.keys(intents));
}
export function searchTerms(value) {
  if (!en || !value) return value;
  if (!names) init();
  return fold(value).replace(names, (word) => nouns.get(word));
}
export function routeWords(value) {
  if (!en || !value) return value;
  const q = searchTerms(value).replace(
    /\bave\b/g,
    /\b(my|our|collection|have i|i have|saved|sightings?)\b/i.test(value)
      ? "ave"
      : "pajaro",
  );
  return q.replace(routing, (word) => intents[word]);
}
