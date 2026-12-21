import { en, tr } from "./locale";
import { readAttachment, identifyPhoto } from "./attachments";
import { albumImage } from "./album";
import { curiosities } from "./chatReadings";
import { answer, online, privateText } from "./vera";
import { connected, consultVera } from "./veraAgent";
import {
  Plus,
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  ChevronRight,
  ImagePlus,
  Images,
  FileText,
  MessageCircle,
  Trash2,
  X,
  History,
  RotateCcw,
  Columns2,
  ChevronDown,
  Check,
  Lightbulb,
} from "lucide";
import {
  cachedArticle,
  articleKey,
  archive,
  prepare,
  passage,
  topicId,
  entryFor,
  safetyNotice,
} from "./context";
import { fetchReading } from "./assistant";
import { titles } from "./notes";
import { taxa } from "./field";
import { book } from "./guide";

const errors = {
  photo: en
    ? "Couldn’t open the photo. Attach it again."
    : "No se ha podido abrir la foto. Vuelve a adjuntarla.",
  size: en
    ? "That’s too much to send. Try fewer photos."
    : "La consulta es demasiado grande. Prueba con menos fotos.",
  key: en
    ? "Beta access has ended. Switch to the offline guide in Settings."
    : "El acceso de la beta ya no está disponible. Puedes usar la guía local en Ajustes.",
  credit: en
    ? "The beta has run out of credit. You can still use the offline guide."
    : "Se ha agotado el saldo compartido de la beta. Puedes seguir usando la guía local.",
  route: en
    ? "Vera is unavailable right now. Try again later."
    : "Vera no está disponible ahora. Prueba de nuevo más tarde.",
  quota: en
    ? "You’ve reached the question limit. Try again later."
    : "Límite de consultas alcanzado. Inténtalo más tarde.",
  unavailable: en
    ? "Couldn’t connect to Vera."
    : "No se pudo conectar con Vera.",
  unauthorized: en
    ? "Beta access has expired."
    : "El acceso de la beta ha caducado.",
  timeout: en
    ? "Vera is taking too long to reply."
    : "La respuesta está tardando demasiado.",
  empty: en ? "Vera didn’t send a reply." : "No se recibió una respuesta.",
  cancelled: en ? "Reply stopped." : "Respuesta detenida.",
};
const STORE = "brizna.conversations.v1";
function read() {
  try {
    return JSON.parse(localStorage.getItem(STORE)) || {};
  } catch {
    return {};
  }
}

export function conversations({
  album,
  guide,
  liked,
  esc,
  icon,
  btn,
  ib,
  date,
  dock = (_, composer) => composer,
  navigate,
  openEntry,
  openClue,
  openSource,
  toast,
}) {
  let threads = read(),
    key,
    topic,
    active =
      Object.entries(threads)
        .filter(([id]) => id === "all" || /^v[0-9]+$/.test(id))
        .sort((a, b) => b[1].time - a[1].time)[0]?.[0] || "all",
    abort,
    pendingQuestion = "",
    restoring = false;
  const panel = document.createElement("aside");
  panel.setAttribute("aria-label", en ? "Chat with Vera" : "Chat con Vera");
  panel.id = "conversation";
  panel.hidden = true;
  document.body.appendChild(panel);
  const el = (q) => panel.querySelector(q);
  const record = () =>
    threads[key] || (threads[key] = { pairs: [], draft: "" });
  const name = (o) =>
    o?.nickname || tr(o?.name) || (en ? "Nature" : "Naturaleza");
  function save() {
    for (const [id, t] of Object.entries(threads)) {
      if (
        !t.pairs.length &&
        !t.draft?.trim() &&
        !drafts.has(id) &&
        !(id === key && abort)
      )
        delete threads[id];
    }
    const keys = Object.keys(threads).sort(
      (a, b) => (threads[b].time || 0) - (threads[a].time || 0),
    );
    for (const id of keys.slice(24))
      if (id !== key) {
        delete threads[id];
        drafts.delete(id);
      }
    try {
      localStorage.setItem(STORE, JSON.stringify(threads));
    } catch {
      toast(
        en
          ? "There’s no space left to save this conversation."
          : "No hay espacio para conservar la conversación.",
      );
    }
  }
  let draftTimer;
  function scheduleSave() {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(keep, 400);
  }
  function keep() {
    clearTimeout(draftTimer);
    if (!key || panel.hidden) return;
    const t = record();
    t.draft = el("textarea")?.value || pendingQuestion || "";
    t.scroll = el(".dialogue").scrollTop;
    t.time = Date.now();
    save();
  }
  let flowObserver,
    pinBottom = true;
  function dismiss() {
    flowObserver?.disconnect();
    keep();
    clearTimeout(panel.revealTimer);
    if (panel.dataset) delete panel.dataset.from;
    abort?.abort();
    abort = null;

    pendingQuestion = "";
    panel.hidden = true;
    document.body.classList.remove("withConversation");
    document.querySelector("main").inert = false;
    panel.replaceChildren();
  }
  function leave() {
    dismiss();
    navigate?.();
  }
  function availableLinks(keys = []) {
    return keys
      .map((k) => [k, entryFor(k, album())])
      .filter(([, o]) => o)
      .map(([k, o]) =>
        btn("read:" + k, esc(name(o)) + icon(ChevronRight, 14), "citation"),
      )
      .join("");
  }
  function sightings(keys = [], action = "read") {
    return keys
      .map((k) => [k, entryFor(k, album())])
      .filter(([, o]) => o?.stamp)
      .map(([k, o]) =>
        btn(
          action + ":" + k,
          (o.thumb ? '<img alt="" src="' + o.thumb + '">' : icon(Images, 20)) +
            "<span><b>" +
            esc(name(o)) +
            "</b><small>" +
            esc(o.nickname ? tr(o.name) + " · " : "") +
            date(o.stamp) +
            "</small></span>" +
            icon(ChevronRight, 17),
          "threadChoice chatRecord",
        ),
      )
      .join("");
  }
  function extras(h) {
    const links = (h.clues || [])
      .filter((id) => book[id] && !album().some((o) => o.id === id))
      .map((id) =>
        btn(
          "clue:" + id,
          icon(Lightbulb, 15) +
            (en ? "Show clue · No. " : "Ver pista · Nº ") +
            book[id].n,
          "citation",
        ),
      )
      .join("");
    const [a, b] = h.comparison || [];
    return (
      links +
      (taxa[a] && taxa[b]
        ? btn(
            "versus:" + a + "." + b,
            icon(Columns2, 14) +
              (h.opened?.length
                ? en
                  ? "Compare cards"
                  : "Comparar fichas"
                : en
                  ? "Compare photos"
                  : "Comparar fotos"),
            "citation",
          )
        : "")
    );
  }
  // File bytes and photo previews live only in this session. Persist album
  // references by stamp so deleting an observation removes the linked turn.
  const drafts = new Map(),
    previews = new Map(),
    scenes = new Map(),
    failedFiles = new Map();
  let loading = false,
    returnTo = "history";
  function sentImage(h) {
    const src = h.recordId
      ? albumImage(entryFor(h.recordId, album()))
      : previews.get(h.previewId);
    if (src)
      return (
        '<img class="sentPhoto" alt="' +
        (en ? "Attached photo" : "Foto adjunta") +
        '" src="' +
        esc(src) +
        '">'
      );
    return h.fileLabel ? "<small>" + esc(h.fileLabel) + "</small>" : "";
  }
  function showAttachment() {
    const slot = el(".queued");
    if (!slot) return;
    const file = drafts.get(key);
    const start = el(".startChat");
    if (start) start.hidden = !!file || loading;
    if (start && start.hidden) {
      if (slot.parentNode !== start.parentNode) start.before(slot);
    } else if (slot.parentNode !== el("footer")) el("footer").prepend(slot);
    slot.hidden = !file && !loading;
    slot.innerHTML = loading
      ? en
        ? "Preparing…"
        : "Preparando…"
      : file
        ? (file.thumb
            ? '<img alt="" src="' + esc(file.thumb) + '">'
            : icon(FileText, 22)) +
          "<b>" +
          esc(file.label) +
          "</b>" +
          ib("detach", X, en ? "Remove attachment" : "Quitar adjunto")
        : "";
  }
  function stage(file) {
    if (file) {
      topic = null;
      el(".contextBar")?.remove();
      if (
        !record().pairs.length &&
        el(".startChat") &&
        !el(".startChat .veraArt")
      )
        el(".startChat").outerHTML = starters();
      drafts.set(key, file);
    } else drafts.delete(key);
    showAttachment();
    resizeInput();
  }
  function attachMenu(records = false) {
    if (abort || loading) return;
    returnTo = "addFile";
    el("textarea").blur();
    el(".threadList")?.remove();
    for (const node of panel.children) node.inert = true;
    const row = (action, glyph, label) =>
      btn(
        action,
        icon(glyph, 22) + "<span>" + label + "</span>" + icon(ChevronRight, 17),
        "attachRow",
      );
    const title = records
      ? en
        ? "My collection"
        : "Mi colección"
      : en
        ? "Attach"
        : "Adjuntar";
    panel.insertAdjacentHTML(
      "beforeend",
      '<div class="threadList attachSheet" role="dialog" aria-modal="true" aria-label="' +
        title +
        '"><section class="attachMenu"><div class="split">' +
        (records
          ? ib(
              "addFile",
              ArrowLeft,
              en ? "Back to attachments" : "Volver a adjuntar",
            )
          : "") +
        "<h2>" +
        title +
        "</h2>" +
        ib("hideList", X, en ? "Close" : "Cerrar") +
        '</div><div class="scrollThreads">' +
        (records
          ? sightings(album().map(topicId), "selectRecord")
          : row(
              "pick:photo",
              ImagePlus,
              en ? "Photo from device" : "Foto del móvil",
            ) +
            (album().length
              ? row("records", Images, en ? "My collection" : "Mi colección")
              : "") +
            row(
              "pick:text",
              FileText,
              en
                ? "Text file <small>TXT · MD</small>"
                : "Archivo de texto <small>TXT · MD</small>",
            )) +
        "</div></section></div>",
    );
    el('[data-action="hideList"]').focus({ preventScroll: true });
  }
  function pick(type) {
    hideList();
    const picker = el("#pick-" + type);
    picker.value = "";
    picker.onchange = async () => {
      const file = picker.files?.[0];
      if (!file || !picker.isConnected || abort) return;
      picker.value = "";
      loading = true;
      showAttachment();
      resizeInput();
      try {
        const data = await readAttachment(file, type);
        if (picker.isConnected) {
          loading = false;
          stage(data);
        }
      } catch (error) {
        if (picker.isConnected) toast(error.message);
      } finally {
        if (picker.isConnected) {
          loading = false;
          showAttachment();
          resizeInput();
        }
      }
    };
    picker.click();
  }
  const references = (p, id) =>
    [
      p.context,
      ...(p.sources || []),
      ...(p.records || []),
      ...(p.usedRecords || []),
      ...(p.previousRecords || []),
    ].includes(id);
  function citationLinks(keys = []) {
    return keys
      .filter((k) => Object.hasOwnProperty.call(curiosities, k))
      .map((k) =>
        btn(
          "brief:" + k,
          esc(curiosities[k].source) + icon(ArrowUpRight, 13),
          "citation",
        ),
      )
      .join("");
  }
  function answerLinks(h, i) {
    const cards = (h.sources || []).filter((k) => !h.records?.includes(k));
    const links = (h.wiki || []).map((x) =>
      btn(
        "wiki:" + x.rev,
        (en ? "Wikipedia (Spanish) · " : "Wikipedia · ") +
          esc(x.title) +
          icon(ArrowUpRight, 13),
        "citation",
      ),
    );
    const inline =
      extras(h) +
      citationLinks(h.briefs?.slice(0, 1)) +
      availableLinks(cards.slice(0, h.comparison?.length >= 2 ? 0 : 1));
    const grouped =
      cards.length > 1 ||
      h.briefs?.length ||
      h.readings?.length ||
      cards.some((k) => titles[k]) ||
      h.comparison?.length >= 2 ||
      links.length > 1 ||
      (h.source === "missing" && (h.readings?.length || cards.length));
    return (
      inline +
      (grouped
        ? btn(
            "more:" + i,
            (en ? "Sources" : "Fuentes") + icon(ChevronRight, 15),
            "citation",
          )
        : links.join(""))
    );
  }
  function evidence(h) {
    if (!h.opened?.length)
      return (
        (h.source === "online"
          ? en
            ? "<small>AI-generated</small>"
            : "<small>Generado por IA</small>"
          : online()
            ? en
              ? "<small>Offline guide</small>"
              : "<small>Guía local</small>"
            : "") + sightings(h.records)
      );
    const photos = h.opened
      .map((id) => {
        const o = entryFor(id, album());
        const src = albumImage(o, true);
        if (!src) return "";
        return btn(
          "read:" + id,
          '<img alt="" loading="lazy" src="' +
            esc(src) +
            '"><b>' +
            esc(name(o)) +
            "</b><small>" +
            esc(date(o.stamp)) +
            "</small>",
          "viewRecord",
        );
      })
      .join("");
    return (
      (en
        ? '<small class="photoEvidence">AI-generated · '
        : '<small class="photoEvidence">Generado por IA · ') +
      (h.opened.length === 1
        ? en
          ? "1 photo reviewed"
          : "Foto consultada"
        : h.opened.length + (en ? " photos reviewed" : " fotos consultadas")) +
      '</small><div class="recordPhotos">' +
      photos +
      "</div>"
    );
  }
  function exchange(h, i) {
    if (h.notice)
      return (
        '<div class="userBubble">' +
        esc(h.question) +
        (en
          ? '</div><div class="safetyNotice"><b>Safety notice</b><p>Brizna can’t tell you if something is safe to touch or eat. Don’t rely on a photo or an identification to decide. If you’ve already been exposed, seek professional medical advice.</p></div>'
          : '</div><div class="safetyNotice"><b>Aviso de seguridad</b><p>Brizna no puede determinar si es seguro tocar o consumir un ejemplar. No te guíes por la foto o la identificación para tomar esa decisión. Si ha habido exposición, consulta a un profesional sanitario.</p></div>')
      );
    return (
      '<div class="userBubble">' +
      (h.context
        ? "<small>" + esc(name(entryFor(h.context, album()))) + "</small>"
        : "") +
      sentImage(h) +
      esc(h.question) +
      '</div><div class="modelBubble">' +
      (h.edited
        ? en
          ? "<small>Reply from before you edited this card</small>"
          : "<small>Respuesta anterior al cambio de ficha</small>"
        : "") +
      (h.error
        ? "<p>" +
          esc(
            errors[h.error] ||
              (en
                ? "Couldn’t finish the reply on this device."
                : "No se pudo completar la respuesta en el móvil."),
          ) +
          "</p>" +
          btn(
            "retry:" + i,
            icon(RotateCcw, 15) +
              (h.image
                ? en
                  ? " Review question"
                  : " Revisar la pregunta"
                : en
                  ? " Try again"
                  : " Volver a intentar"),
            "citation",
          )
        : "<p>" +
          esc(h.reply) +
          "</p>" +
          evidence(h) +
          '<div class="citations">' +
          answerLinks(h, i) +
          "</div>") +
      "</div>"
    );
  }
  function stats() {
    const a = archive(album(), guide);
    return (
      '<div class="chatStats">' +
      [
        [
          a.total,
          a.total === 1
            ? en
              ? "sighting"
              : "hallazgo"
            : en
              ? "sightings"
              : "hallazgos",
        ],
        [
          a.found.size,
          a.found.size === 1
            ? en
              ? "group"
              : "grupo"
            : en
              ? "groups"
              : "grupos",
        ],
        [
          a.species.size,
          a.species.size === 1
            ? en
              ? "species"
              : "especie"
            : en
              ? "species"
              : "especies",
        ],
      ]
        .map(([n, s]) => "<span><strong>" + n + "</strong> " + s + "</span>")
        .join("") +
      "</div>"
    );
  }
  function starters() {
    const one = album()[0];
    const prompts = topic
      ? [
          en ? "How can I recognize it?" : "¿En qué me fijo para reconocerlo?",
          en ? "Where does it live?" : "¿Dónde vive?",
          topic.stamp
            ? en
              ? "What have I saved from this group?"
              : "¿Qué he guardado de este grupo?"
            : topic.type === "Planta"
              ? en
                ? "How does it get energy?"
                : "¿Cómo obtiene energía?"
              : en
                ? "What does it eat?"
                : "¿Qué come?",
        ]
      : [
          en ? "Why do bees dance?" : "¿Por qué bailan las abejas?",
          en
            ? "How do I tell a frog from a toad?"
            : "¿Cómo distingo una rana de un sapo?",
          one
            ? en
              ? "What have I discovered this week?"
              : "¿Qué he descubierto esta semana?"
            : en
              ? "How do dolphins sleep?"
              : "¿Cómo duermen los delfines?",
        ];
    return (
      '<div class="startChat">' +
      (topic?.thumb
        ? '<img class="topicThumb" alt="" src="' + topic.thumb + '">'
        : topic && book[topic.id]
          ? '<img class="topicArt" alt="" src="art/' + topic.id + '.webp">'
          : '<img alt="" class="veraArt" src="art/bee.webp">') +
      "<h2>" +
      (topic
        ? esc(name(topic))
        : en
          ? "What would you like to discover?"
          : "¿Qué quieres descubrir?") +
      "</h2>" +
      (topic?.nickname
        ? '<div class="chatSpecies">' + esc(tr(topic.name)) + "</div>"
        : "") +
      prompts
        .map((q, i) =>
          btn("prompt:" + i, esc(q) + icon(ArrowUpRight, 16), "suggestion"),
        )
        .join("") +
      "</div>"
    );
  }
  function resolveQuestion(question, t) {
    return prepare({
      album: album(),
      guide,
      topic,
      attached: false,
      question,
      history: topic ? [] : t.pairs.filter((h) => !h.outdated),
      liked,
    });
  }
  function readingControls(sources, wiki, readings = []) {
    const choices = readings.map((k) => ({ titleKey: k, title: titles[k] }));

    for (const source of sources) {
      if (choices.length >= 2) break;
      const o = entryFor(source, album());
      if (!o || !book[o.id]) continue;
      const titleKey = articleKey(o);
      const title = titles[titleKey];
      if (title && !choices.some((c) => c.title === title))
        choices.push({ title, titleKey });
      if (choices.length === 2) break;
    }
    const add = choices.filter(
      (c) =>
        !wiki.some((w) => w.title === c.title) &&
        !cachedArticle({ id: c.titleKey }),
    );
    if (!add.length) return "";
    return (
      (en
        ? '<div class="moreReadings"><h3>More on Wikipedia (Spanish)</h3>'
        : '<div class="moreReadings"><h3>Ampliar con Wikipedia</h3>') +
      (en
        ? "<p>Only the title is sent. The excerpt is saved on your device.</p>"
        : "<p>Se consulta solo el título. El extracto se guarda en el móvil para futuras preguntas.</p>") +
      add
        .map((c) =>
          btn(
            "include:" + c.titleKey,
            icon(FileText, 17) +
              "<span>" +
              esc(c.title) +
              (en ? "</span> Add" : "</span> Añadir"),
            "threadChoice includeTitle",
            (en ? "Add article about " : "Añadir lectura de ") + c.title,
          ),
        )
        .join("") +
      '<small role="status"></small></div>'
    );
  }
  async function includeReading(button, k) {
    const sheet = button.closest(".evidence");
    if (!sheet || button.disabled) return;
    const label = button.innerHTML;
    button.textContent = en ? "Opening Wikipedia…" : "Abriendo Wikipedia…";
    sheet.querySelectorAll(".includeTitle").forEach((b) => (b.disabled = true));
    const error = await fetchReading(k);
    if (!sheet.isConnected) return;
    if (error) {
      button.innerHTML = label;
      sheet
        .querySelectorAll(".includeTitle")
        .forEach((b) => (b.disabled = false));
      sheet.querySelector(".moreReadings small").textContent = error;
      return;
    }
    const article = cachedArticle({ id: k });
    sheet
      .querySelectorAll(".includeTitle")
      .forEach((b) => (b.disabled = false));
    if (!article) {
      button.innerHTML = label;
      return;
    }
    button.insertAdjacentHTML(
      "beforebegin",
      '<details open class="quickReading"><summary>' +
        esc(article.title) +
        "</summary><p>" +
        esc(article.text) +
        "</p>" +
        btn(
          "wiki:" + article.rev,
          (en ? "Wikipedia (Spanish)" : "Wikipedia") + icon(ArrowUpRight, 14),
          "citation",
        ) +
        "</details>",
    );
    button.remove();
  }
  function inspect(preview) {
    keep();
    returnTo = "more:" + record().pairs.indexOf(preview);
    const question = preview.question;
    const records = [
      ...new Set([
        ...(preview.records || []),
        ...(preview.usedRecords || []),
        ...(preview.sources || []).filter((k) => /^r[0-9]+$/.test(k)),
      ]),
    ];
    const cards = (preview.sources || []).filter((k) => !records.includes(k));
    const wiki = preview.wiki || [];
    const rows = cards
      .map((k) => {
        const o = entryFor(k, album());
        if (!o || !book[o.id]) return "";
        const art = Number.isInteger(o.species)
          ? "field/" + o.species + ".jpg"
          : "art/" + o.id + ".webp";
        return btn(
          "read:" + k,
          '<img alt="" src="' +
            art +
            '"><span><b>' +
            esc(tr(o.name)) +
            "</b><small>" +
            esc(o.latin || tr(o.type)) +
            "</small></span>" +
            icon(ChevronRight, 17),
          "threadChoice contextCard",
        );
      })
      .join("");
    const extra = preview ? extras(preview) : "";
    const localBriefs = (preview?.briefs || [])
      .filter((k) => curiosities[k])
      .map((k) => {
        const note = curiosities[k];
        return (
          '<details class="quickReading"><summary>' +
          esc(note.title) +
          "</summary><p>" +
          esc(note.text) +
          "</p>" +
          citationLinks([k]) +
          "</details>"
        );
      })
      .join("");
    const links = wiki
      .map((x) =>
        btn(
          "wiki:" + x.rev,
          (en ? "Wikipedia (Spanish) · " : "Wikipedia · ") +
            esc(x.title) +
            icon(ArrowUpRight, 14),
          "citation",
        ),
      )
      .join("");
    const scope = en ? "Sources" : "Fuentes";
    for (const node of panel.children) node.inert = true;
    panel.insertAdjacentHTML(
      "beforeend",
      '<div class="threadList evidence" role="dialog" aria-modal="true" aria-label="' +
        scope +
        '"><div class="split"><h2>' +
        scope +
        "</h2>" +
        ib("hideList", X, en ? "Close sources" : "Cerrar contexto") +
        "</div>" +
        '<div class="scrollThreads">' +
        '<div class="userBubble">' +
        sentImage(preview) +
        esc(question) +
        "</div>" +
        (preview.personal ? stats() : "") +
        (records.length
          ? (en ? "<h3>In your collection</h3>" : "<h3>En tu colección</h3>") +
            sightings(records)
          : "") +
        (localBriefs
          ? (en ? "<h3>Short reads</h3>" : "<h3>Lecturas breves</h3>") +
            localBriefs
          : "") +
        (rows
          ? (en ? "<h3>Guide cards</h3>" : "<h3>Fichas de la guía</h3>") + rows
          : "") +
        (extra || links
          ? '<div class="citations">' + extra + links + "</div>"
          : "") +
        (!abort
          ? readingControls(preview.sources || [], wiki, preview?.readings)
          : "") +
        "</div></div>",
    );
    el('[data-action="hideList"]').focus({ preventScroll: true });
  }
  function choose() {
    returnTo = "history";
    keep();
    const rows = Object.entries(threads)
      .filter(([id, t]) => t.pairs.length || t.draft || drafts.has(id))
      .sort((a, b) => b[1].time - a[1].time)
      .map(([id, t]) => {
        const subject = entryFor(id, album());
        if (!subject && id !== "all" && !/^v[0-9]+$/.test(id)) return "";
        const title = subject
          ? name(subject)
          : t.pairs[0]?.question || t.draft || drafts.get(id)?.label;
        const sub =
          t.draft || drafts.has(id)
            ? en
              ? "Draft"
              : "Borrador"
            : date(t.time);
        return btn(
          "thread:" + id,
          icon(MessageCircle, 18) +
            "<span><b>" +
            esc(title) +
            "</b><small>" +
            esc(sub) +
            "</small></span>" +
            (id === key ? icon(Check, 18) : icon(ChevronRight, 17)),
          "threadChoice",
        );
      })
      .join("");
    for (const node of panel.children) node.inert = true;
    panel.insertAdjacentHTML(
      "beforeend",
      (en
        ? '<div class="threadList" role="dialog" aria-modal="true" aria-label="Conversations"><div class="split"><h2>Conversations</h2>'
        : '<div class="threadList" role="dialog" aria-modal="true" aria-label="Conversaciones"><div class="split"><h2>Conversaciones</h2>') +
        ib("hideList", X, en ? "Close" : "Cerrar") +
        '</div><div class="scrollThreads">' +
        btn(
          "new",
          icon(Plus, 18) + (en ? "New conversation" : "Nueva conversación"),
          "cta wide",
        ) +
        rows +
        (record().pairs.length || record().draft || drafts.has(key)
          ? btn(
              "clear",
              (en ? "Delete this conversation" : "Borrar conversación actual") +
                icon(Trash2, 16),
              "danger",
            )
          : "") +
        "</div></div>",
    );
    el('[data-action="hideList"]').focus({ preventScroll: true });
  }
  function hideList() {
    const trigger = returnTo;
    el(".threadList")?.remove();
    for (const node of panel.children) node.inert = false;
    el('[data-action="' + trigger + '"]')?.focus({ preventScroll: true });
  }
  if (typeof window.addEventListener === "function") {
    window.addEventListener("resize", () => {
      if (!panel.hidden) resizeInput();
    });
  }
  const needsChoice = () => window.Field?.needsVeraChoice?.() === true;
  const connectionLabel = () =>
    needsChoice()
      ? en
        ? "AI assistant"
        : "Asistente de IA"
      : online()
        ? en
          ? "Online"
          : "En línea"
        : en
          ? "Offline guide"
          : "Guía local";
  function draw() {
    const t = record();
    panel.hidden = false;
    document.querySelector("main").inert = true;
    document.body.classList.add("withConversation");
    panel.innerHTML =
      "<header>" +
      ib("leave", ArrowLeft, en ? "Back" : "Volver") +
      '<div><b>Vera</b><small class="connection">' +
      connectionLabel() +
      "</small></div>" +
      '<div class="chatActions">' +
      ib("history", History, en ? "Conversations" : "Conversaciones") +
      "</div>" +
      "</header>" +
      (topic
        ? '<div class="contextBar">' +
          btn(
            "context",
            esc(name(topic)) + icon(X, 14),
            "contextTag",
            en ? "Remove card from question" : "Quitar ficha de la pregunta",
          ) +
          "</div>"
        : "") +
      '<div class="dialogue" role="log">' +
      (t.pairs.length ? t.pairs.map(exchange).join("") : starters()) +
      "</div>" +
      '<footer><input hidden type="file" id="pick-photo" accept="image/*"><input hidden type="file" id="pick-text" accept="text/plain,text/markdown,.txt,.md"><div class="queued" hidden role="status"></div>' +
      (needsChoice()
        ? '<small class="veraDisclosure">' +
          (en
            ? "Sending shares your message, attachments, chat context and photos Vera checks with OpenRouter and its AI provider."
            : "Al enviar, compartes tu mensaje, adjuntos, contexto y fotos consultadas con OpenRouter y su proveedor de IA.") +
          " " +
          btn(
            "offlineOnly",
            en ? "Use offline guide" : "Usar guía local",
            "offlineOnly",
          ) +
          "</small>"
        : "") +
      dock(
        "chat",
        '<form class="composer">' +
          ib("addFile", Plus, en ? "Attach" : "Adjuntar", "attachButton") +
          (en
            ? '<textarea rows="1" maxlength="400" aria-label="Question" placeholder="Ask Vera…" enterkeyhint="send"></textarea>'
            : '<textarea rows="1" maxlength="400" aria-label="Pregunta" placeholder="Pregunta a Vera…" enterkeyhint="send"></textarea>') +
          "</form>" +
          ib(
            "send",
            ArrowUp,
            en ? "Send question" : "Enviar pregunta",
            "sendQuestion",
          ),
      ) +
      "</footer>";
    const input = el("textarea");
    input.value = t.draft;
    loading = false;
    showAttachment();

    resizeInput();
    const flow = el(".dialogue");
    flow.scrollTop = restoring
      ? t.scroll || 0
      : t.pairs.length
        ? flow.scrollHeight
        : 0;
    restoring = false;
    pinBottom = flow.scrollHeight - flow.scrollTop - flow.clientHeight < 32;
    flow.onscroll = () => {
      pinBottom = flow.scrollHeight - flow.scrollTop - flow.clientHeight < 32;
    };
    if (typeof ResizeObserver !== "undefined") {
      flowObserver?.disconnect();
      flowObserver = new ResizeObserver(() => {
        if (pinBottom && flow.isConnected) flow.scrollTop = flow.scrollHeight;
      });
      flowObserver.observe(flow);
    }
    el("form").onclick = (e) => {
      if (e.target === el("form")) input.focus({ preventScroll: true });
    };
    input.onfocus = input.onblur = () => {
      if (!panel.hidden && input.isConnected) resizeInput();
    };
    input.oninput = () => {
      if (/sk-or-v1-/i.test(input.value)) {
        input.value = "";
        toast(
          en
            ? "Keep private keys out of the chat."
            : "Evita compartir claves en el chat.",
        );
      }
      t.draft = input.value;
      resizeInput();
      scheduleSave();
    };
    input.onkeydown = (e) => {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        submit();
      }
    };
    el("form").onsubmit = (e) => {
      e.preventDefault();
      submit();
    };
  }
  function resizeInput() {
    const input = el("textarea");

    const footer = el("footer");
    if (footer) {
      el(".attachButton").disabled = !!abort || loading;
      if (!input.isConnected) return;
      input.style.height = "auto";
      const height = Math.max(
        42,
        Math.min(innerHeight < 490 ? 68 : 100, input.scrollHeight),
      );
      input.style.height = height + "px";
      footer.style.setProperty("--field-height", height + "px");
    }
    el(".sendQuestion").disabled =
      !!abort || loading || (!input.value.trim() && !drafts.has(key));
    panel
      .querySelectorAll(".suggestion")
      .forEach(
        (s) => (s.hidden = !!input.value.trim() || drafts.has(key) || loading),
      );
  }
  function start(o) {
    if (!panel.hidden) dismiss();
    topic = o || null;
    key = active;
    if (topic) drafts.delete(key);
    restoring = !topic && Number.isFinite(record().scroll);
    draw();
    const from = document.querySelector("main .dock")?.dataset?.tab;
    if (panel.dataset) {
      panel.dataset.from = from || "card";
      clearTimeout(panel.revealTimer);
      panel.revealTimer = setTimeout(() => delete panel.dataset.from, 440);
    }
  }
  function newConversation() {
    dismiss();
    active = key = "v" + Date.now();
    topic = null;
    draw();
  }
  async function submit(value) {
    const t = record(),
      input = el("textarea");
    const file = drafts.get(key);
    const typed = (value || input.value).trim();
    const canShare = !privateText.test(typed);
    const firstUse = canShare && needsChoice() && !!el(".veraDisclosure");
    const question =
      typed ||
      (file?.type === "text"
        ? firstUse || (canShare && connected())
          ? en
            ? "What stands out in this note?"
            : "¿Qué destaca en esta nota?"
          : en
            ? "Show excerpt"
            : "Mostrar extracto"
        : file
          ? en
            ? "What is it?"
            : "¿Qué es?"
          : "");
    if (
      abort ||
      loading ||
      !question ||
      (value && (input.value.trim() || file))
    )
      return;
    if (safetyNotice(question)) {
      drafts.delete(key);
      t.pairs.push({ notice: true, question });
      t.pairs = t.pairs.slice(-30);
      t.draft = "";
      t.time = Date.now();
      save();
      draw();
      return;
    }
    // Only a valid, explicit send may opt into online replies. Opening the
    // chat, choosing a photo, and local safety notices leave settings alone.
    if (firstUse) {
      window.Field.setVeraOnline(true);
      if (!needsChoice()) el(".veraDisclosure")?.remove();
      el(".connection").textContent = connectionLabel();
    }
    const useAgent = canShare && !needsChoice() && connected();
    const meta = {};
    if (file) {
      if (file.recordId) meta.recordId = file.recordId;
      else if (file.thumb) {
        meta.previewId = Date.now();
        previews.set(meta.previewId, file.thumb);
        if (file.scene) {
          scenes.set(meta.previewId, file.scene);
          if (scenes.size > 4) scenes.delete(scenes.keys().next().value);
        }
        if (previews.size > 30) previews.delete(previews.keys().next().value);
      }
      meta.fileLabel = file.label;
    }
    const control = new AbortController();
    abort = control;

    pendingQuestion = typed;
    input.value = t.draft = "";
    keep();
    input.blur();
    resizeInput();
    if (file) {
      el(".queued").hidden = true;
      el("footer").prepend(el(".queued"));
    }
    const flow = el(".dialogue");
    if (!t.pairs.length) flow.innerHTML = "";
    flow.insertAdjacentHTML(
      "beforeend",
      '<div class="userBubble">' +
        sentImage(meta) +
        esc(question) +
        '</div><div class="modelBubble pending"><p aria-live="polite">' +
        (file?.jpeg
          ? en
            ? "Identifying…"
            : "Identificando…"
          : en
            ? "Checking…"
            : "Consultando…") +
        "</p>" +
        btn("cancel", en ? "Cancel" : "Cancelar", "citation") +
        "</div>",
    );
    flow.scrollTop = flow.scrollHeight;
    const bubble = el(".pending p");
    const current = () => bubble.isConnected && abort === control;
    const signal = control.signal;
    let card = file?.recordId ? entryFor(file.recordId, album()) : null;
    let direct;
    if (!useAgent && file?.jpeg) {
      card = await identifyPhoto(file.jpeg, signal);
      if (!current()) return;
      if (!card)
        direct =
          card === null
            ? en
              ? "I can’t identify it confidently. Try a closer photo with the subject in the center."
              : "No distingo el ejemplar con suficiente seguridad. Prueba con una foto más cercana y centrada."
            : en
              ? "I couldn’t analyze the photo on this device."
              : "No he podido analizar la foto en este dispositivo.";
    } else if (!useAgent && file?.text) {
      direct =
        (en ? "From your note\n\n" : "Extracto de la nota\n\n") +
        passage(file.text, question, 440);
    }
    const resolved = direct
      ? {
          personal: true,
          packet: { history: [] },
          sources: [],
          usedRecords: [],
          records: [],
        }
      : card
        ? prepare({
            album: album(),
            guide,
            topic: card,
            attached: true,
            question,
            history: [],
            liked,
          })
        : file
          ? prepare({
              album: album(),
              guide,
              topic: null,
              question,
              history: [],
              liked,
            })
          : resolveQuestion(question, t);
    const {
      subject,
      readings,
      briefs,
      packet,
      sources,
      wiki,
      comparison,
      clues,
      usedRecords,
    } = resolved;
    if (file?.recordId && !usedRecords.includes(file.recordId))
      usedRecords.push(file.recordId);
    const r = direct
      ? { status: "ok", text: direct, source: "guide" }
      : useAgent
        ? await consultVera({
            p: resolved,
            question,
            history: topic ? [] : t.pairs,
            album: album(),
            guide,
            liked,
            signal,
            file,
            scenes,
            progress: (message) => {
              if (current()) bubble.textContent = message;
            },
          }).catch(() => ({ status: "unavailable" }))
        : await answer({
            p: resolved,
            question,
            history: topic || file ? [] : t.pairs,
            album: album(),
            signal,
            offlineOnly: !!file || needsChoice(),
          }).catch(() => ({ status: "unavailable" }));
    if (!current()) return;
    abort = null;
    pendingQuestion = "";
    if (signal.aborted) {
      if (!input.value) input.value = typed;
      keep();
      draw();
      return;
    }
    drafts.delete(key);
    showAttachment();
    if (file && r.status !== "ok") {
      meta.failedId = Date.now();
      failedFiles.set(meta.failedId, file);
      if (failedFiles.size > 3)
        failedFiles.delete(failedFiles.keys().next().value);
    }
    if (!useAgent && file?.jpeg && card && r.status === "ok") {
      const prefix = tr(card.name) + " · ";
      r.text =
        (en ? "Possible match · " : "Posible identificación · ") +
        tr(card.name) +
        "\n\n" +
        (r.text.startsWith(prefix) ? r.text.slice(prefix.length) : r.text);
    }
    const previousRecords = [
      ...new Set(
        t.pairs
          .filter((p) => p.reply && !p.outdated && !p.error)
          .slice(-packet.history.length)
          .filter(() => packet.history.length)
          .flatMap((p) => p.usedRecords || []),
      ),
    ];
    t.pairs.push({
      ...meta,
      context:
        topic &&
        (usedRecords.includes(topicId(topic)) || subject === articleKey(topic))
          ? topicId(topic)
          : null,
      previousRecords: [...new Set([...previousRecords, ...(r.prior || [])])],
      personal: resolved.personal,
      opened: r.opened,
      subject,
      readings,
      briefs,
      source: r.source,
      question,
      reply: r.status === "ok" ? r.text.trim() : "",
      sources,
      wiki,
      comparison,
      clues,
      records: resolved.records,
      usedRecords,
      error: r.status === "ok" ? null : r.status,
    });
    t.pairs = t.pairs.slice(-30);
    t.time = Date.now();
    const follow = flow.scrollHeight - flow.clientHeight - flow.scrollTop < 75;
    const prev = flow.scrollTop;
    flow.innerHTML = t.pairs.map(exchange).join("");
    flow.scrollTop = follow ? flow.scrollHeight : prev;
    resizeInput();
    if (topic && !r.error && r.status === "ok") {
      topic = null;
      el(".contextBar")?.remove();
    }
    keep();
  }
  panel.addEventListener("click", (e) => {
    e.stopPropagation();
    const button = e.target.closest("button");
    if (!button) {
      if (e.target === el(".attachSheet")) hideList();
      return;
    }
    e.preventDefault();
    const [action, arg] = button.dataset.action.split(":");
    switch (action) {
      case "addFile":
        attachMenu();
        break;
      case "records":
        attachMenu(true);
        break;
      case "pick":
        pick(arg);
        break;
      case "selectRecord": {
        const o = entryFor(arg, album());
        hideList();
        if (o) stage({ recordId: arg, label: name(o), thumb: albumImage(o) });
        break;
      }
      case "detach":
        stage(null);
        break;
      case "cancel":
        abort?.abort();
        break;
      case "leave":
        leave();
        break;
      case "include":
        includeReading(button, arg);
        break;
      case "new":
        newConversation();
        break;
      case "more":
        inspect(record().pairs[+arg]);
        break;
      case "history":
        choose();
        break;
      case "hideList":
        hideList();
        break;
      case "thread": {
        if (key === arg) {
          hideList();
          break;
        }
        const target = entryFor(arg, album());
        if (!target && arg !== "all" && !/^v[0-9]+$/.test(arg)) break;
        dismiss();
        topic = target || null;
        key = active = arg;
        draw();
        break;
      }
      case "clue":
        if (book[arg]) {
          dismiss();
          openClue(arg, () => {
            restoring = true;
            draw();
          });
        }
        break;
      case "clear":
        if (el(".threadList")) hideList();
        if (!el(".chatConfirm"))
          el("header").insertAdjacentHTML(
            "afterend",
            (en
              ? '<div class="chatConfirm">Delete this conversation?'
              : en
                ? '<div class="chatConfirm">¿Delete esta conversación?'
                : '<div class="chatConfirm">¿Borrar esta conversación?') +
              btn("no", en ? "Cancel" : "Cancelar") +
              btn("yes", en ? "Delete" : "Borrar") +
              "</div>",
          );
        break;
      case "no":
        el(".chatConfirm")?.remove();
        break;
      case "yes":
        dismiss();
        drafts.delete(key);
        for (const h of record().pairs) {
          previews.delete(h.previewId);
          scenes.delete(h.previewId);
          failedFiles.delete(h.failedId);
        }
        delete threads[key];
        active = key = "v" + Date.now();
        topic = null;
        save();
        draw();
        break;
      case "offlineOnly":
        if (needsChoice()) {
          window.Field.setVeraOnline(false);
          el(".veraDisclosure")?.remove();
          el(".connection").textContent = connectionLabel();
        }
        break;
      case "send":
        submit();
        break;
      case "context":
        if (abort) break;
        keep();
        topic = null;
        if (!record().pairs.length) draw();
        else el(".contextBar")?.remove();
        break;
      case "versus":
      case "read": {
        const pair =
          action === "versus" ? arg.split(".").map((i) => taxa[+i]) : null;
        const o = pair ? pair[0] : entryFor(arg, album());
        if (!o) return;
        const snapshot = { topic, key };
        dismiss();
        openEntry(
          o,
          () => {
            ({ topic, key } = snapshot);
            if (topic?.stamp) topic = entryFor(topicId(topic), album()) || null;
            active = key;
            restoring = true;
            draw();
          },
          pair,
        );
        break;
      }
      case "brief":
        if (curiosities[arg]?.url) openSource(curiosities[arg].url);
        break;
      case "wiki":
        if (/^\d+$/.test(arg))
          openSource("https://es.wikipedia.org/w/index.php?oldid=" + arg);
        break;
      case "retry": {
        if (abort) return;
        if (el("textarea").value.trim() || drafts.has(key)) {
          toast(
            en
              ? "Finish your question before trying again."
              : "Termina tu pregunta antes de reintentar.",
          );
          return;
        }
        const pair = record().pairs.splice(+arg, 1)[0];
        if (pair.fileLabel) {
          const file = failedFiles.get(pair.failedId);
          failedFiles.delete(pair.failedId);
          record().draft = pair.question;
          if (file) drafts.set(key, file);
          else
            toast(
              en ? "Attach the file again." : "Vuelve a adjuntar el archivo.",
            );
          draw();
          if (file) submit();
        } else if (pair.image) {
          record().draft = pair.question;

          save();
          draw();
        } else {
          draw();
          submit(pair.question);
        }
        break;
      }
      case "prompt":
        submit(button.textContent);
        break;
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) keep();
  });
  return {
    start,
    visible: () => !panel.hidden,
    back() {
      if (el(".attachMenu [data-action=addFile]")) attachMenu();
      else if (el(".threadList")) hideList();
      else if (el(".chatConfirm")) el(".chatConfirm").remove();
      else leave();
    },
    changed(o) {
      // An edit keeps the thread (including unsent drafts), but a fact from
      // before a change must not be sent back as if it were current.
      const id = topicId(o);
      for (const [k, t] of Object.entries(threads)) {
        for (const p of t.pairs) {
          if (!p.notice && (k === id || references(p, id))) {
            p.outdated = true;
            p.edited = true;
          }
        }
      }
      save();
    },
    forget(o) {
      const id = topicId(o);
      delete threads[id];
      for (const [k, f] of failedFiles)
        if (f.recordId === id) failedFiles.delete(k);
      for (const [k, f] of drafts) if (f.recordId === id) drafts.delete(k);
      for (const [k, t] of Object.entries(threads)) {
        t.pairs = t.pairs.filter((p) => !references(p, id));
        for (const pair of t.pairs) pair.outdated = true;
        if (!t.pairs.length && !t.draft) delete threads[k];
      }
      save();
    },
    clear() {
      if (!panel.hidden) dismiss();
      threads = {};
      drafts.clear();
      previews.clear();
      scenes.clear();
      failedFiles.clear();
      active = "all";
      localStorage.removeItem(STORE);
    },
    hasData: () => Object.keys(threads).length > 0,
  };
}
