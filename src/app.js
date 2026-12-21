import { en, tr, language, changeLanguage } from "./locale";
import { acceptPhotoReply } from "./attachments";
import { edition, packsInfo, packPanel } from "./downloads";
import { pocket } from "./pocket";
import { curiosities } from "./chatReadings";
import {
  openLibrary,
  write,
  releasePreview,
  groupRecords,
  albumImage,
} from "./album";
import { considerPet, petFrame } from "./pets";
import { fieldNotes } from "./fieldNotes";
import { framing, crop, zoomBar } from "./framing";
import {
  matchPhoto,
  amphibians,
  taxa,
  families,
  refine,
  peers,
  anurans,
} from "./field";
import { local, fetchReading } from "./assistant";
import { estimate, manualCoat, tones, patterns } from "./coat";
import { currentBlaze } from "./cat/markings";
import { ids, renderModel } from "./studio";
import { book, identify, names } from "./guide";
import {
  Search,
  Pencil,
  Crop,
  ChevronDown,
  Globe2,
  Map as MapIcon,
  Circle,
  ArrowUpRight,
  Download,
  Info,
  LayoutGrid,
  Heart,
  Box,
  ScanLine,
  ArrowLeft,
  Check,
  X,
  Images,
  Camera,
  ChevronRight,
  Rotate3d,
  RotateCcw,
  Trash2,
  SlidersHorizontal,
  BookOpen,
  Image,
  Plus,
  MessageCircle,
  Settings2,
  Expand,
  Shrink,
  ZoomIn,
  Sun,
  CheckCircle2,
} from "lucide";
import { notes, titles } from "./notes";
import { cachedArticle, articleKey } from "./context";
import { conversations } from "./chat";
import { credits } from "./credits";
const $ = (q) => document.querySelector(q),
  root = $("main"),
  overlay = $("#overlay");
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const clean = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replaceAll("n\u0303", "ñ")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
const icon = (i, n = 21, fill = false) =>
  '<svg width="' +
  n +
  '" height="' +
  n +
  '" viewBox="0 0 24 24" fill="' +
  (fill ? "currentColor" : "none") +
  '" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  i
    .map(
      ([tag, o]) =>
        "<" +
        tag +
        " " +
        Object.entries(o)
          .map(([k, v]) => k + '="' + v + '"')
          .join(" ") +
        "/>",
    )
    .join("") +
  "</svg>";
const btn = (a, html, style = "", label = "") =>
  '<button data-action="' +
  a +
  '" class="' +
  style +
  '" aria-label="' +
  esc(label || html.replace(/<[^>]*>/g, "")) +
  '">' +
  html +
  "</button>";
const ib = (a, i, label, cls = "icon") => btn(a, icon(i), cls, label);
let lastControl;
function clearOverlay() {
  if (!overlay.childElementCount) return;
  overlay.replaceChildren();
  root.inert = false;
  root.removeAttribute("aria-hidden");
  if (lastControl?.isConnected) lastControl.focus({ preventScroll: true });
  lastControl = null;
}
const close = ib("close", X, tr("Cerrar")),
  goBack = ib("back", ArrowLeft, tr("Volver"));
const art = (id) =>
  '<img loading="lazy" draggable="false" class="fig" alt="" src="art/' +
  id +
  '.webp">';
const date = (t) =>
  new Date(t).toLocaleDateString(en ? "en-US" : "es-ES", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
let mode = "guide",
  page = "home",
  filter = 0,
  q = "",
  search = false,
  album = [],
  savedScroll = 0,
  model,
  selected,
  viewPhoto = false,
  toastTimer,
  stream,
  request = 0,
  photo,
  guess,
  manual,
  paused = false,
  camToken = 0,
  full = false;
const liked = new Set(JSON.parse(localStorage.liked || "[]"));
const saved = (id) => album.some((o) => o.id === id);
const heart = (id, cls = "love") =>
  btn(
    "like:" + id,
    icon(Heart, 20, liked.has(String(id))),
    cls + (liked.has(String(id)) ? " heart" : ""),
    liked.has(String(id)) ? tr("Quitar de favoritos") : tr("Marcar favorito"),
  );
const remote = new Set(
  Object.keys(families).filter(
    (id) =>
      ![
        "bumble",
        "olive",
        "oak",
        "lavender",
        "rosemary",
        "toad",
        "dandelion",
      ].includes(id),
  ),
);
const groups = [
  "Todos",
  "Insectos",
  "Mamíferos",
  "Aves",
  "Anfibios",
  "Reptiles",
  "Plantas",
  "Hongos",
  "Arácnidos",
  "Peces",
  "Moluscos",
  "Invertebrados",
  "Otros",
];
const groupTypes = [
  "",
  "Insecto",
  "Mamífero",
  "Ave",
  "Anfibio",
  "Reptil",
  "Planta",
  "Hongo",
  "Arácnido",
  "Pez",
  "Molusco",
  "Invertebrado",
  "Otro",
];
const common =
  "cat dog pigeon bird bee butterfly ant snail ladybug flower fly spider duck magpie robin frog toad gecko mushroom rabbit squirrel swan lizard dragonfly wasp hedgehog poppy clover dandelion rose".split(
    " ",
  );
const guide = [...new Set([...common, ...ids])].map((id, i) =>
  Object.assign(book[id], { n: i + 1 }),
);
function toast(t) {
  clearTimeout(toastTimer);
  $("#toast").textContent = t;
  $("#toast").style.display = "block";
  toastTimer = setTimeout(() => ($("#toast").style.display = "none"), 2300);
}
function stopCamera() {
  camToken++;
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
}
function screen(name, html) {
  if (
    ["home", "detail"].includes(name) &&
    ["analyzing", "review", "scan"].includes(page)
  ) {
    window.Brizna?.finishScan?.();
    original = frameState = cameraFrame = editorFrame = photo = null;
  }
  stopCamera();
  request++;
  model?.dispose();
  model = null;
  clearOverlay();
  const before = page;
  page = name;
  document.body.className = name;
  root.innerHTML = html;
  if (before !== page && page === "detail")
    $(".hero")?.classList.add("opening");
  if (before !== page && page === "home")
    $(".wrap")?.classList.add("returning");
  scrollTo(0, 0);
}
const choices = (arr, prefix, current) =>
  '<div class="rail">' +
  arr
    .map((v, i) =>
      btn(prefix + ":" + i, tr(v), "chip " + (i === current ? "active" : "")),
    )
    .join("") +
  "</div>";
function home(pos = 0) {
  historyCards.length = 0;
  const area = mode === "area";
  const library = mode === "guide",
    favorites = mode === "fav";
  const explore = area || library;
  const found = guide.filter((o) => saved(o.id)).length;
  const identified = new Set(album.filter((o) => o.latin).map((o) => o.species))
    .size;
  const caption = area
    ? tr("Guía ibérica ·") + " " + identified + "/" + taxa.length
    : library
      ? tr("Mundo ·") + " " + found + "/" + guide.length
      : favorites
        ? countText(liked.size, tr("favorito"), tr("favoritos"))
        : countText(album.length, tr("hallazgo"), tr("hallazgos"));
  const title = explore
    ? '<img class="brand-signature" src="brand-brizna.svg" alt="Brizna">'
    : favorites
      ? tr("Favoritos")
      : tr("Mi colección");
  const visibleFilters = area
    ? fieldGroups
    : groups.slice(0, mode === "guide" ? -1 : undefined);
  screen(
    "home",
    '<div class="wrap"><div class="split top">' +
      ib("settings", Settings2, tr("Ajustes")) +
      '<div class="center index"><h1>' +
      title +
      "</h1>" +
      btn(
        "scope",
        caption + icon(ChevronDown, 14),
        "scope",
        explore
          ? tr("Cambiar guía ·") + " " + caption
          : tr("Ver colección o favoritos ·") + " " + caption,
      ) +
      "</div>" +
      ib(
        "search",
        search ? X : Search,
        search ? tr("Cerrar búsqueda") : tr("Buscar"),
      ) +
      "</div>" +
      (search
        ? '<label class="row search">' +
          icon(Search, 19) +
          '<input autofocus type="search" aria-label="' +
          tr("Buscar") +
          '" placeholder="' +
          (mode === "album"
            ? tr("Nombre, mote o especie")
            : tr("Nombre, especie o grupo")) +
          '" value="' +
          esc(q) +
          '"></label>'
        : "") +
      choices(visibleFilters, "filter", filter) +
      '<div class="searchLinks"></div><section aria-label="' +
      (en ? "Cards" : "Fichas") +
      '"></section></div>' +
      dock(explore ? "guide" : "album"),
  );
  document.body.classList.toggle("searching", search);
  document
    .querySelectorAll(".rail .chip")
    .forEach((chip) =>
      chip.setAttribute("aria-pressed", chip.classList.contains("active")),
    );
  $("nav .current").setAttribute("aria-current", "page");
  const active = $(".rail .active");
  if (active)
    active.parentElement.scrollLeft =
      active.offsetLeft - (innerWidth - active.clientWidth) / 2;
  list();
  if (search) {
    let input = $("input[type=search]");
    input.oninput = () => {
      q = input.value;
      list();
    };
    input.onkeydown = (e) => {
      if (e.key === "Enter") input.blur();
    };
    if (!q) input.focus();
  }
  scrollTo(0, pos);
}
const chat = conversations({
  album: () => album,
  guide,
  liked,
  esc,
  icon,
  btn,
  ib,
  date,
  openSource,
  toast,
  dock,
  navigate() {
    arrive(section(), "chat");
  },
  openClue(id, restore) {
    const o = book[id];
    showClue(o);
    $(".modal").dataset.clue = id;
    $(".modal").restoreChat = restore;
  },
  openEntry(o, restore, pair) {
    const from = { page, ...currentCard() };
    historyCards.push({ from, restore });
    selected = o;
    full = false;
    viewPhoto = !!o.stamp && !!albumImage(o, true);
    detail();
    if (pair?.every(Boolean)) {
      pairSet = { options: pair, four: false, lead: null };
      activeCompare = 0;
      renderComparison();
    }
  },
});
const key = (o) => o.stamp || o.id;
const countText = (n, s, p) => n + " " + (n === 1 ? s : p);
function collection(grouped) {
  return Array.from(grouped.values(), (records) =>
    records.length === 1 ? records[0] : book[records[0].id],
  );
}
function members(id) {
  return regional.filter((t) => t.id === id);
}
function observed(id) {
  return album.filter((o) => o.id === id);
}
function recordName(o) {
  return o.nickname || tr(o.name);
}
function heading(o) {
  return o.stamp ? recordName(o) : tr(book[o.id]?.name) || tr(o.name);
}
function albumCard(o, records) {
  const cover = o.stamp ? o : records[0];
  const image = albumImage(cover);
  const count = o.stamp ? 1 : records.length;
  const title = heading(o);
  const caption =
    cover.nickname && count === 1
      ? tr(cover.name) + " · " + date(cover.stamp)
      : date(cover.stamp);
  return (
    '<article class="card known albumCard">' +
    btn(
      "open:" + key(o),
      '<div class="albumCover">' +
        (image
          ? '<img loading="lazy" decoding="async" alt="" src="' +
            esc(image) +
            '">'
          : icon(Image, 26)) +
        (count > 1
          ? '<span class="albumTotal">' + icon(Images, 14) + count + "</span>"
          : "") +
        "</div>" +
        '<div class="albumLabel"><h3>' +
        esc(title) +
        '</h3><span class="sub">' +
        esc(caption) +
        "</span></div>",
      "open",
      title +
        " · " +
        (count > 1 ? count + " " + tr("fotos ·") + " " : "") +
        caption,
    ) +
    heart(key(o)) +
    "</article>"
  );
}
function recentRows() {
  if (!album.length) return "";
  const groups = new Set(album.filter((o) => book[o.id]).map((o) => o.id));
  const species = new Set(album.filter((o) => o.latin).map((o) => o.species));
  return (
    '<div class="recentRecords"><div class="subhead"><h3>' +
    tr("Recientes") +
    "</h3><small>" +
    countText(groups.size, tr("grupo"), tr("grupos")) +
    " · " +
    countText(species.size, tr("especie"), tr("especies")) +
    "</small></div>" +
    album
      .slice(0, 4)
      .map((r) =>
        btn(
          "open:" + r.stamp,
          photoThumb(r) +
            "<span><b>" +
            esc(recordName(r)) +
            "</b><i>" +
            esc((r.nickname ? tr(r.name) + " · " : "") + date(r.stamp)) +
            "</i></span>" +
            icon(ChevronRight, 17),
          "child",
        ),
      )
      .join("") +
    "</div>"
  );
}
function groupPhotos(records, strip = false) {
  if (!records.length) return "";
  return (
    '<div class="subhead"><h3>' +
    tr("Hallazgos") +
    "</h3><small>" +
    records.length +
    "</small></div>" +
    (strip ? '<div class="albumStrip">' : "") +
    records
      .map((r) =>
        btn(
          "open:" + r.stamp,
          photoThumb(r) +
            "<span><b>" +
            esc(recordName(r)) +
            "</b><i>" +
            date(r.stamp) +
            "</i></span>" +
            (strip ? "" : icon(ChevronRight, 17)),
          "child seen",
          recordName(r) + " · " + date(r.stamp),
        ),
      )
      .join("") +
    (strip ? "</div>" : "")
  );
}
function groupPanel(o, records, strip = false) {
  const children = members(o.id);
  const seen = children.filter((t) =>
    records.some((r) => r.species === t.species),
  );
  const info = children.length
    ? '<div class="subhead"><h3>' +
      tr("Especies") +
      "</h3><small>" +
      seen.length +
      " " +
      tr("de") +
      " " +
      children.length +
      "</small></div>" +
      children
        .map((t) =>
          btn(
            "species:" + t.species,
            icon(seen.includes(t) ? CheckCircle2 : Circle, 18) +
              "<span><b>" +
              tr(t.name) +
              "</b><i>" +
              t.latin +
              "</i></span>" +
              icon(ChevronRight, 17),
            "child" + (seen.includes(t) ? " seen" : ""),
          ),
        )
        .join("")
    : "";
  return (strip ? "" : groupPhotos(records)) + info;
}
function list() {
  const match = clean(q);
  const hits =
    match.length >= 2
      ? regional.filter(
          (t) =>
            (!filter || t.type === groupTypes[filter]) &&
            clean(
              [
                t.name,
                tr(t.name),
                t.type,
                tr(t.type),
                t.latin,
                book[t.id]?.name,
                tr(book[t.id]?.name),
              ].join(" "),
            ).includes(match),
        )
      : [];
  $(".searchLinks").innerHTML =
    mode === "guide" && hits.length
      ? btn(
          "jumpArea",
          icon(MapIcon, 17) +
            countText(hits.length, tr("coincidencia"), tr("coincidencias")) +
            " " +
            tr("en la guía ibérica") +
            icon(ChevronRight, 17),
          "jumpArea",
        )
      : "";
  if (mode === "area") return regionList();
  const grouped = groupRecords(album, book);
  const entries = (
    mode === "guide"
      ? guide
      : mode === "album"
        ? match
          ? album
          : collection(grouped)
        : [...guide, ...album].filter((o) => liked.has(String(key(o))))
  ).filter((o) => {
    let group = groupTypes.indexOf(o.type);
    if (!match)
      return !filter || (group < 0 ? groupTypes.length - 1 : group) === filter;
    return (
      (!filter || (group < 0 ? groupTypes.length - 1 : group) === filter) &&
      clean(
        [o.name, tr(o.name), tr(o.type), tr(book[o.id]?.name)].join(" ") +
          " " +
          (o.latin || "") +
          " " +
          o.type +
          " " +
          (o.nickname || "") +
          " " +
          (book[o.id]?.name || "") +
          " " +
          [notes[o.id]?.title, tr(notes[o.id]?.title)].join(" ") +
          " " +
          (!o.stamp
            ? [...members(o.id), ...observed(o.id)]
                .map((x) => [x.name, tr(x.name), x.latin, x.nickname].join(" "))
                .join(" ")
            : ""),
      ).includes(match)
    );
  });
  $("section").className = entries.length ? "grid" : "empty";
  $("section").innerHTML =
    entries
      .map((o) => {
        const records = grouped.get(o.id);
        if (o.stamp || (mode === "album" && records))
          return albumCard(o, records);
        const specimen = records?.[0];
        const done = !!specimen;
        const locked = !done && !localStorage.colour;
        const thumb =
          '<span class="num">' +
          (done
            ? icon(CheckCircle2, 17)
            : tr("Nº") + " " + String(book[o.id]?.n || 0).padStart(3, "0")) +
          '</span><div class="art">' +
          (specimen?.preview
            ? '<img class="fig" src="' + specimen.preview + '">'
            : art(o.id + (locked ? "-shadow" : ""))) +
          "</div>";
        return (
          '<article class="card ' +
          (locked ? "unseen" : "known") +
          '">' +
          btn(
            "open:" + key(o),
            thumb +
              '<div class="split"><div><h3>' +
              (locked ? esc(tr(notes[o.id].title)) : esc(heading(o))) +
              '</h3><span class="sub">' +
              esc(tr(o.type)) +
              "</span></div>" +
              '<span class="cube">' +
              icon(locked ? ScanLine : Box, 16) +
              "</span>" +
              "</div>",
            "open",
            locked
              ? tr(notes[o.id].title) + " · " + tr(o.type) + " " + o.n
              : heading(o),
          ) +
          heart(key(o)) +
          "</article>"
        );
      })
      .join("") ||
    '<img alt="" src="art/butterfly.webp"><h2>' +
      (filter || q
        ? tr("Sin coincidencias")
        : mode === "album"
          ? tr("Tu primer hallazgo")
          : tr("Tus favoritos")) +
      "</h2><p>" +
      (filter || q
        ? tr("Prueba con otro nombre o grupo.")
        : mode === "album"
          ? tr("Tus fotos aparecerán aquí.")
          : tr("Toca el corazón de una ficha para tenerla siempre a mano.")) +
      "</p>" +
      btn(
        filter || q ? "reset" : mode === "album" ? "camera" : "guide",
        filter || q
          ? tr("Quitar filtros")
          : mode === "album"
            ? icon(Camera) + " " + tr("Escanear")
            : tr("Explorar la guía"),
        "cta",
      );
}
function showClue(o) {
  modal(
    tr("Una pista"),
    '<div class="silhouette">' +
      art(o.id + "-shadow") +
      "</div><h2>" +
      tr(o.type) +
      " " +
      tr("· Nº") +
      " " +
      String(o.n).padStart(3, "0") +
      "</h2><p>" +
      esc(tr(notes[o.id].clue)) +
      "</p>" +
      btn("camera", icon(ScanLine) + " " + tr("Escanear"), "cta wide") +
      btn("preview", tr("Ver ficha"), "wide edit"),
  );
}
function modal(title, content) {
  if (!overlay.childElementCount) lastControl = document.activeElement;
  document.activeElement?.blur();
  root.inert = true;
  root.setAttribute("aria-hidden", "true");
  overlay.innerHTML =
    '<div class="veil"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="modalHeading"><div class="split"><h2 id="modalHeading">' +
    esc(title) +
    "</h2>" +
    close +
    "</div>" +
    content +
    "</div></div>";
  $(".modal [data-action=close]").focus({ preventScroll: true });
  $(".veil").onclick = (e) => {
    if (e.target === $(".veil")) window.back();
  };
}
const warning =
  '<div class="warning">' +
  tr(
    "No uses la app para decidir si algo es comestible. Las identificaciones pueden fallar.",
  ) +
  "</div>";
function petPanel(o) {
  if (!["cat", "dog"].includes(o.id)) return "";
  const tone = tones[o.coat?.color];
  const pattern = patterns[o.coat?.pattern];
  return btn(
    "tailor",
    (tone && pattern
      ? '<span class="dot" style="background:' +
        tone[1] +
        '"></span><span>' +
        tr("Pelaje ·") +
        " " +
        tr(tone[0]) +
        " · " +
        tr(pattern) +
        "</span>"
      : "<span>" + tr("Personalizar pelaje") + "</span>") +
      icon(SlidersHorizontal, 18),
    "ask",
  );
}
function blazeControls(c) {
  if (selected.id !== "cat") return "";
  const marks = currentBlaze(c.markings);
  const slider = (key, label, min, max) =>
    "<label>" +
    tr(label) +
    '<input type="range" min="' +
    min +
    '" max="' +
    max +
    '" value="' +
    Math.round(marks[key] * 100) +
    '" data-zone="' +
    key +
    '"></label>';
  return (
    '<div class="blazeControls" ' +
    (c.pattern === "antifaz" ? "" : "hidden") +
    ">" +
    slider("width", "Franja blanca", 5, 15) +
    slider("flankSize", "Mancha lateral", 0, 100) +
    slider("coverage", "Blanco del cuerpo", 8, 92) +
    "</div>"
  );
}
function tailor() {
  const c = selected.coat || {};
  modal(
    tr("Pelaje"),
    '<div class="swatches">' +
      Object.entries(tones)
        .map(([id, [label, color]]) =>
          btn(
            "tone:" + id,
            '<i style="background:' + color + '"></i>' + tr(label),
            id === (tones[c.color] ? c.color : "gris") ? "chosen" : "",
          ),
        )
        .join("") +
      '</div><div class="patterns">' +
      Object.entries(patterns)
        .filter(([id]) => id !== "antifaz" || selected.id === "cat")
        .map(([id, label]) =>
          btn(
            "pattern:" + id,
            tr(label),
            id === (patterns[c.pattern] ? c.pattern : "liso") ? "chosen" : "",
          ),
        )
        .join("") +
      "</div>" +
      blazeControls(c) +
      btn("restore", tr("Detectar con mi foto"), "entry") +
      btn("apply", tr("Guardar cambios"), "cta wide"),
  );
}
async function setRecord(o) {
  await write(o);
  if (selected.coat !== o.coat) viewPhoto = false;
  if (selected.nickname !== o.nickname || selected.coat !== o.coat)
    chat.changed(selected);
  if (selected.preview !== o.preview) releasePreview(selected);
  album = album.map((x) => (x.stamp === o.stamp ? o : x));
  selected = o;
  detail();
}
function photoThumb(o) {
  const image = albumImage(o);
  return image
    ? '<img class="photoThumb" alt="" loading="lazy" decoding="async" src="' +
        esc(image) +
        '">'
    : icon(Image, 22);
}
const pendingModels = new Map();
async function mountModel(id, host, coat) {
  if (window.Field && (edition || remote.has(id)) && !Field.present(id)) {
    const label = $(".hint") || $(".renderKind"),
      tools = $(".tools");
    const initial = label.innerHTML;
    label.textContent = tr("Cargando 3D…");
    if (tools) tools.hidden = true;
    if (!pendingModels.has(id))
      pendingModels.set(
        id,
        local("model", id).finally(() => pendingModels.delete(id)),
      );
    const result = await pendingModels.get(id);
    if (!host.isConnected) return;
    if (result.status !== "ok") {
      const blocked = ["disabled", "metered"].includes(result.status);
      label.innerHTML = blocked
        ? btn("pack:open", tr("3D en pausa · Ajustes"), "retry3d")
        : btn(
            "download",
            icon(RotateCcw, 16) + " " + tr("Reintentar 3D"),
            "retry3d",
          );
      return;
    }
    label.innerHTML = initial;
    if (tools) tools.hidden = false;
  }
  try {
    return await renderModel(id, host, false, coat);
  } catch (error) {
    if (host.isConnected) {
      const label = $(".hint") || $(".renderKind");
      if (label) label.textContent = tr("Vista fija · 3D no disponible");
      if ($(".tools")) $(".tools").hidden = true;
    }
    return null;
  }
}
function personalPhoto(src) {
  return (
    '<div class="inspection personalPhoto"><img draggable="false" alt="' +
    tr("Mi foto") +
    '" class="fullphoto" src="' +
    esc(src) +
    '">' +
    ib("zoomPhoto", ZoomIn, tr("Ampliar foto")) +
    "</div>"
  );
}
function detail(stripLeft = 0) {
  const o = selected,
    b = o.latin ? taxa[o.species] : book[o.id],
    has = !!o.stamp,
    exact = !!o.latin,
    group = book[o.id],
    show = group && !viewPhoto;
  const relatives = group
    ? observed(o.id).filter((r) => !exact || r.species === o.species)
    : [];
  const subject = has ? o : relatives[0];
  const strip = !has && !exact && mode === "album" && !!subject;
  const cover = albumImage(subject, true);

  const head =
    '<div class="split top">' +
    goBack +
    '<span class="label">' +
    (has
      ? date(o.stamp)
      : exact
        ? tr("Guía ibérica")
        : tr("Brizna · Nº") + " " + String(group?.n || 0).padStart(3, "0")) +
    "</span>" +
    (exact && !has
      ? ib("camera", ScanLine, tr("Escanear"))
      : heart(key(o), "icon")) +
    "</div>";
  let stage = show
    ? '<div class="stage"><img src="art/' +
      o.id +
      '.webp"></div><div class="center hint">' +
      icon(Rotate3d, 18) +
      (o.latin ? " " + tr("3D del grupo") : " " + tr("Gira y amplía")) +
      "</div>"
    : (viewPhoto || !group) && cover
      ? '<div class="snap">' + personalPhoto(cover) + "</div>"
      : '<div class="snap center">' + icon(BookOpen, 62) + "</div>";
  let tools = show
    ? '<div class="tools">' +
      ib("full", full ? Shrink : Expand, tr("Ampliar")) +
      ib("zoom", ZoomIn, tr("Acercar detalle")) +
      ib("center", RotateCcw, tr("Restablecer")) +
      "</div>"
    : "";
  screen(
    "detail",
    '<div class="' +
      (full ? "expanded" : "") +
      '"><div class="hero">' +
      head +
      (show
        ? stage.replace(
            '<div class="center hint">',
            '<div class="bar"><div class="center hint">',
          ) +
          tools +
          "</div>"
        : stage) +
      "</div>" +
      '<div class="sheet"><div class="split"><h1>' +
      esc(o.nickname || tr(group?.name || o.name)) +
      '</h1><span class="tag">' +
      tr(o.type) +
      "</span></div>" +
      (exact
        ? '<div class="identity"><b>' +
          tr(o.name) +
          "</b><i>" +
          o.latin +
          "</i></div>"
        : o.nickname
          ? '<div class="identity"><b>' + esc(tr(o.name)) + "</b></div>"
          : "") +
      (has
        ? btn(
            "nickname",
            icon(Pencil, 14) +
              (o.nickname ? tr("Cambiar nombre") : tr("Ponerle nombre")),
            "rename",
          )
        : "") +
      (strip ? groupPhotos(relatives, true) : "") +
      ((has || strip) && group && cover
        ? btn(
            "switch",
            (viewPhoto ? icon(Box) : photoThumb(subject)) +
              (viewPhoto
                ? " " + tr("Ver figura 3D")
                : strip
                  ? " " + tr("Ver última foto")
                  : " " + tr("Ver mi foto")) +
              icon(ChevronRight, 18),
            "ask switchPhoto",
          )
        : "") +
      (exact && !has
        ? btn(
            "reference:" + o.species,
            '<img class="photoThumb" alt="" src="field/' +
              o.species +
              '.jpg">' +
              tr("Fotos de referencia") +
              icon(ChevronRight, 18),
            "ask switchPhoto",
          )
        : "") +
      (has ? petPanel(o) : "") +
      '<div id="askAbout">' +
      conversationButton(o) +
      "</div>" +
      (!has && !exact ? groupPanel(o, relatives, strip) : "") +
      (peers(o).length && (exact || ["frog", "toad"].includes(o.id) || has)
        ? btn(
            "compare",
            (peers(o).length === 1 && !o.latin
              ? tr("Ver en la guía ibérica")
              : tr("Comparar especies")) + icon(ChevronRight),
            "ask",
          )
        : "") +
      (exact && !has && relatives.length
        ? btn(
            "group:" + o.id,
            tr("Mis hallazgos de") +
              " " +
              (en ? tr(group.name) : group.name.toLowerCase()) +
              icon(ChevronRight, 18),
            "ask",
          )
        : "") +
      (b ? "<p>" + tr(b.fact) + "</p>" : "") +
      (["Hongo", "Planta"].includes(o.type) ? warning : "") +
      (has && exact
        ? btn(
            "reference:" + o.species,
            icon(Images, 17) +
              " " +
              tr("Ver fotos de referencia") +
              icon(ChevronRight, 16),
            "entry",
          )
        : "") +
      (b ? reading(o, b) : "") +
      (has
        ? btn("edit", tr("Cambiar identificación"), "cta wide edit") +
          btn(
            "delete",
            icon(Trash2, 18) + " " + tr("Borrar hallazgo"),
            "danger",
          )
        : btn(
            "camera",
            icon(ScanLine) + " " + tr("Escanear"),
            "cta wide edit",
          )) +
      "</div></div>",
  );
  if (strip && stripLeft) $(".albumStrip").scrollLeft = stripLeft;
  if ($(".hero .personalPhoto")) inspectPhoto($(".hero .personalPhoto"));
  if (show) {
    const host = $(".stage");
    mountModel(o.id, host, subject?.coat)
      .then((m) => {
        if (!host.isConnected || !m) return;
        model = m;
        const oldBlaze =
          o.id === "cat" &&
          subject?.coat?.pattern === "antifaz" &&
          !Number.isFinite(subject.coat.markings?.flankSize);
        if (oldBlaze || (has && o.coat && !o.preview)) {
          const source = host.querySelector("canvas"),
            out = document.createElement("canvas"),
            edge = Math.min(source.width, source.height);
          out.width = out.height = 430;
          out
            .getContext("2d")
            .drawImage(
              source,
              (source.width - edge) / 2,
              (source.height - edge) / 2,
              edge,
              edge,
              0,
              0,
              430,
              430,
            );
          if (oldBlaze) {
            subject.coat = {
              ...subject.coat,
              markings: currentBlaze(subject.coat.markings),
            };
            releasePreview(subject);
          }
          subject.preview = out.toDataURL("image/webp", 0.94);
          write(subject).catch(() => {});
        }
      })
      .catch((e) => {
        console.error(e);
        if (host.isConnected) {
          $(".hint").textContent = tr("3D no disponible");
          $(".tools").remove();
        }
      });
  }
}
const veraAvailable = () => window.Field?.onlineAvailable?.() === true;
function enterChat() {
  clearOverlay();
  const context = page === "detail" ? selected : null;
  // Collapse a source detour before asking to avoid Back loops.
  if (context && historyCards[historyCards.length - 1]?.restore) window.back();
  chat.start(context);
}
function veraConsent() {
  const active = Field.onlineActive();
  modal(
    active ? tr("Vera en línea") : tr("Pregunta a Vera"),
    '<p class="veraIntro">' +
      tr(
        "Vera puede identificar especies, buscar en tu colección y comparar fotos.",
      ) +
      "</p>" +
      "<p>" +
      tr(
        "Para responder, comparte con OpenRouter y el proveedor del modelo tu pregunta, los adjuntos, el contexto reciente y las fotos y hallazgos que consulte.",
      ) +
      "</p>" +
      btn(
        active ? "veraOff" : "veraOn",
        active ? tr("Desactivar Vera en línea") : tr("Activar Vera en línea"),
        "cta wide",
      ) +
      (active ? "" : btn("veraOff", tr("Usar la guía local"), "wide edit")),
  );
}
window.veraChanged = () => {
  const active = window.Field?.onlineActive?.() === true;
  const label = $("#conversation .connection");
  if (label) label.textContent = active ? tr("En línea") : tr("Guía local");
  const state = $(".preferences .veraState");
  if (state) state.textContent = active ? tr("Activada") : tr("Desactivada");
};
function settings() {
  const item = (id, symbol, label, value = "") =>
    btn(
      id,
      icon(symbol, 20) +
        "<span>" +
        label +
        "</span>" +
        value +
        icon(ChevronRight, 17),
      "pref",
    );
  modal(
    tr("Ajustes"),
    '<div class="preferences">' +
      item("fav", Heart, tr("Favoritos")) +
      item("reader", BookOpen, tr("Lecturas")) +
      btn(
        "color",
        icon(Sun, 20) + "<span>" + tr("Revelar siluetas") + "</span><i></i>",
        "pref togglePref",
      ) +
      (edition ? item("pack:open", Download, tr("Descargas")) : "") +
      (veraAvailable()
        ? item(
            "online",
            MessageCircle,
            tr("Vera en línea"),
            '<small class="veraState">' +
              (Field.needsVeraChoice?.()
                ? en
                  ? "First message"
                  : "Primer envío"
                : Field.onlineActive()
                  ? tr("Activada")
                  : tr("Desactivada")) +
              "</small>",
          )
        : "") +
      item(
        "language",
        Globe2,
        tr("Idioma"),
        "<small>" + (en ? "English" : "Español") + "</small>",
      ) +
      item("privacy", SlidersHorizontal, tr("Datos y privacidad")) +
      item("about", Info, tr("Acerca de Brizna")) +
      "</div>",
  );
  $(".togglePref").setAttribute("aria-pressed", String(!!localStorage.colour));
}
function privacy() {
  modal(
    tr("Datos y privacidad"),
    "<h3>" +
      tr("En este móvil") +
      "</h3><p>" +
      tr(
        "El escáner analiza tus fotos aquí. Al borrar la app también se eliminan tus fotos, hallazgos y conversaciones.",
      ) +
      "</p>" +
      "<h3>" +
      tr("Conexiones") +
      "</h3><p>" +
      tr(
        "Mint y Hugging Face reciben tu IP y el archivo que descargas. Al consultar Wikipedia, se envía el título del artículo.",
      ) +
      "</p>" +
      (veraAvailable()
        ? "<h3>" +
          tr("Vera en línea") +
          "</h3><p>" +
          tr(
            "OpenRouter y el proveedor reciben tu pregunta, los adjuntos, hasta cuatro turnos recientes y los hallazgos y fotos que Vera consulte. Puedes desactivarla en Ajustes. El escáner funciona en el móvil.",
          ) +
          "</p>"
        : "") +
      (chat.hasData()
        ? btn(
            "eraseChats",
            tr("Borrar conversaciones") + icon(Trash2, 18),
            "ask",
          )
        : "") +
      btn("settings", tr("Volver a ajustes"), "wide edit"),
  );
}
let original, frameState, cameraFrame, editorFrame;
function camera() {
  original = frameState = cameraFrame = editorFrame = null;
  pendingPetName = "";
  full = false;
  screen(
    "scan",
    '<div class="camera"><div class="top split">' +
      ib("back", X, tr("Cerrar cámara")) +
      "<h3>" +
      tr("Escanear") +
      "</h3>" +
      '<span class="cameraSpace"></span>' +
      '</div><div class="viewfinder"><video autoplay muted playsinline></video><div class="frame"></div><div id="msg">' +
      tr("Abriendo cámara…") +
      '</div></div><div class="cameraZoom">' +
      zoomBar +
      '</div><div class="split controls">' +
      btn("gallery", icon(Images, 25) + tr("Galería")) +
      '<button disabled data-action="snap" class="shutter" aria-label="' +
      tr("Fotografiar") +
      '"></button>' +
      btn("tips", icon(ScanLine, 25) + tr("Consejos")) +
      "</div></div>",
  );
  startCamera();
}
async function startCamera() {
  let token = ++camToken;
  let video = $("video");
  $(".cameraZoom .zoomBar").hidden = true;
  try {
    let s = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: "environment" },
        width: { ideal: 1600 },
        height: { ideal: 1200 },
      },
      audio: false,
    });
    if (token !== camToken) {
      s.getTracks().forEach((t) => t.stop());
      return;
    }
    stream = s;
    video.srcObject = s;
    await video.play();
    if (token !== camToken) return;
    $("#msg").textContent = "";
    cameraFrame = framing(
      $(".viewfinder"),
      video,
      video.videoWidth,
      video.videoHeight,
      {},
      $(".cameraZoom .zoomBar"),
    );
    $(".cameraZoom .zoomBar").hidden = false;
    $(".shutter").disabled = false;
  } catch (e) {
    if (token === camToken) {
      $("#msg").innerHTML = tr(
        "No se pudo abrir la cámara. Revisa el permiso en Ajustes o elige una foto de la galería.",
      );
    }
  }
}
window.suspendCamera = () => {
  paused = true;
  if (page === "scan") {
    stopCamera();
    $(".shutter").disabled = true;
  }
};
window.resumeCamera = () => {
  if (paused && page === "scan") startCamera();
  paused = false;
};
function frameEditor(start = frameState) {
  if (!original) return;
  modal(
    tr("Encuadrar"),
    '<div class="editFrame"><canvas></canvas><div class="frame"></div></div>' +
      zoomBar +
      "<p>" +
      tr(
        "Mueve la imagen o amplía con dos dedos. La foto original no cambiará.",
      ) +
      "</p>" +
      btn(
        "applyFrame",
        icon(ScanLine, 19) + " " + tr("Volver a identificar"),
        "cta wide",
      ),
  );
  const c = $(".editFrame canvas");
  c.width = original.width;
  c.height = original.height;
  c.getContext("2d").drawImage(original, 0, 0);
  editorFrame = framing(
    $(".editFrame"),
    c,
    c.width,
    c.height,
    start,
    $(".modal .zoomBar"),
  );
}
$("#file").onchange = async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  e.target.value = "";
  const token = request;
  try {
    let img = await createImageBitmap(f);
    if (page === "scan" && request === token)
      processPhoto(img, img.width, img.height);
    img.close();
  } catch {
    toast(tr("No se pudo leer la imagen. Prueba otra foto."));
  }
};
function processPhoto(img, w, h, state = {}) {
  if (!w || !h) return;
  if (img !== original) {
    original = document.createElement("canvas");
    const scale = Math.min(1, 2600 / Math.max(w, h));
    original.width = Math.max(1, Math.round(w * scale));
    original.height = Math.max(1, Math.round(h * scale));
    original
      .getContext("2d")
      .drawImage(img, 0, 0, original.width, original.height);
  }
  frameState = state;
  photo = {
    photo: crop(original, original.width, original.height, 1100, state),
    thumb: crop(original, original.width, original.height, 340, state),
  };
  screen(
    "analyzing",
    '<div class="wrap result"><div class="top split">' +
      goBack +
      '</div><div class="scanProgress"><img class="fullphoto" alt="' +
      tr("Foto en análisis") +
      '" src="' +
      photo.photo +
      '"></div><h2 class="center edit" role="status">' +
      tr("Identificando…") +
      "</h2></div>",
  );
  const id = request;
  historyCards.length = 0;
  clearTimeout(detectionTimer);
  detectionTimer = setTimeout(() => window.result(id, null), 12500);
  if (window.Brizna) Brizna.detect(photo.photo.split(",")[1], id);
  else window.result(id, null);
}
let detectionTimer,
  inferred,
  currentHeads,
  alternativesForPhoto = [],
  detectedPet,
  proposedFrame,
  pendingPetName = "";
window.result = async (id, scores, extra, visual, pet) => {
  if (acceptPhotoReply(id, scores, extra, visual, pet)) return;
  if (id !== request || page !== "analyzing") return;
  clearTimeout(detectionTimer);
  currentHeads = extra || {};
  const match = considerPet(
    matchPhoto(scores, currentHeads, visual, scores ? identify(scores) : null),
    pet,
    visual,
  );
  detectedPet = match.focus;
  proposedFrame = petFrame(detectedPet, frameState);
  guess = match.choice;
  inferred = null;
  if (
    scores &&
    ((!guess && !visual?.length) || guess?.id === "cat" || guess?.id === "dog")
  ) {
    const sample = proposedFrame
      ? crop(original, original.width, original.height, 680, proposedFrame)
      : photo.photo;
    if (guess && $(".scanProgress h2"))
      $(".scanProgress h2").textContent = tr("Analizando el pelaje…");
    const analysis = await estimate(sample, guess?.id);
    if (id !== request || page !== "analyzing") return;
    inferred = analysis;
    if (!guess && analysis?.label) guess = book[analysis.label];
  }
  alternativesForPhoto = match.options;
  manual = false;
  review(!scores);
};
function review(failed = false) {
  const group = book[guess?.id];
  const matchedCoat =
    inferred && inferred.label === group?.id ? inferred : null;
  screen(
    "review",
    '<div class="wrap result"><div class="top split">' +
      goBack +
      "<h3>" +
      tr("Tu hallazgo") +
      "</h3>" +
      ib("frame", Crop, tr("Ajustar encuadre")) +
      "</div>" +
      (group
        ? '<div class="matchArt"><div class="matchHost">' +
          art(group.id) +
          '</div><span class="renderKind">' +
          tr(matchedCoat ? "Pelaje estimado" : "Modelo del grupo") +
          "</span>" +
          btn(
            "capturePhoto",
            photoThumb(photo) + " " + tr("Mi foto"),
            "capture",
          ) +
          "</div>"
        : '<img class="fullphoto" src="' + photo.photo + '">') +
      '<div class="tag">' +
      icon(manual ? Check : ScanLine, 16) +
      (manual
        ? tr("Elegido por ti")
        : guess
          ? tr("Posible coincidencia")
          : tr("Sin identificar")) +
      "</div><h1>" +
      esc(tr(group?.name || guess?.name) || tr("¿Qué has visto?")) +
      "</h1><p>" +
      (guess
        ? guess.latin
          ? "<b>" + tr(guess.name) + "</b> · <i>" + guess.latin + "</i>"
          : tr(guess.type) +
            (matchedCoat
              ? " · " +
                tr(tones[matchedCoat.color][0]) +
                " · " +
                tr(patterns[matchedCoat.pattern])
              : group
                ? " " + tr("· 3D del grupo")
                : " " + tr("· Sin figura disponible"))
        : failed
          ? tr("No se pudo analizar la foto. Puedes identificarla a mano.")
          : tr("No lo veo claro. Prueba otra foto o elige un nombre.")) +
      "</p>" +
      (["Planta", "Hongo"].includes(guess?.type) ? warning : "") +
      (proposedFrame && detectedPet?.id === guess?.id
        ? btn(
            "autoFrame",
            icon(Crop, 18) +
              " " +
              tr("Centrar en") +
              " " +
              (guess.id === "cat" ? "el gato" : "el perro") +
              icon(ChevronRight, 17),
            "ask autoFrame",
          )
        : "") +
      (guess && peers(guess).length
        ? btn(
            "compare",
            (peers(guess).length === 1 && !guess.latin
              ? tr("Ver en la guía ibérica")
              : tr("Comparar especies")) + icon(ChevronRight),
            "ask",
          )
        : "") +
      btn(
        "choose",
        (guess ? tr("Cambiar identificación") : tr("Identificar a mano")) +
          icon(ChevronRight),
        "ask",
      ) +
      (guess && ["cat", "dog"].includes(guess.id)
        ? '<label class="row search"><input aria-label="' +
          tr("Nombre opcional") +
          '" maxlength="22" id="petname" placeholder="' +
          tr("Su nombre (opcional)") +
          '"></label>'
        : "") +
      (group && guess.latin
        ? btn(
            "basic",
            tr("Quedarme solo con «") + tr(group.name) + tr("»"),
            "basic",
          )
        : "") +
      '</div><div class="saveDock">' +
      (guess
        ? btn(
            "save",
            icon(Plus) + " " + tr("Añadir a mi colección"),
            "cta wide",
          )
        : btn(
            "camera",
            icon(Camera) + " " + tr("Probar otra vez"),
            "cta wide",
          )) +
      "</div>",
  );
  if ($("#petname")) {
    $("#petname").value = pendingPetName;
    $("#petname").oninput = (e) => {
      pendingPetName = e.target.value;
    };
  }
  if (group) {
    const host = $(".matchHost");
    mountModel(group.id, host, matchedCoat)
      .then((m) => {
        if (host.isConnected && m) model = m;
      })
      .catch(() => {});
  }
}
function choose() {
  modal(
    tr("Identificar"),
    '<label class="row search">' +
      icon(Search) +
      '<input aria-label="' +
      tr("Identificación") +
      '" maxlength="40" placeholder="' +
      tr("Buscar o escribir un nombre") +
      '"></label><div class="choices"></div>',
  );
  const alternatives =
    page === "review"
      ? alternativesForPhoto.filter((g) => g.id !== guess?.id)
      : [];
  const reviewOther = alternatives.length
    ? '<div class="otherOptions"><h3>' +
      tr("Otros grupos para revisar") +
      "</h3><div>" +
      alternatives
        .map((o) =>
          btn(
            "pick:" + names.indexOf(o),
            art(o.id) +
              "<span>" +
              esc(tr(o.name)) +
              "</span>" +
              icon(ChevronRight, 15),
            "optionTile",
          ),
        )
        .join("") +
      "</div></div>"
    : "";
  const amphibian =
    page === "review" &&
    (!guess ||
      guess.type === "Anfibio" ||
      alternatives.some((o) => o.type === "Anfibio"));
  const four = btn(
    "four",
    tr("¿Rana o sapo? · Comparar 4 especies") + icon(ChevronRight, 17),
    "ask",
  );
  let input = $(".modal input");
  input.oninput = () => {
    let val = clean(input.value);
    $(".choices").scrollTop = 0;
    $(".choices").innerHTML =
      (!val ? reviewOther : "") +
      (page === "review" &&
      ((!val && amphibian) ||
        /^(rana|sapo|ranita|anfibio|frog|toad|amphibian)/.test(val))
        ? four
        : "") +
      (val &&
      !names.some((o) => clean(o.name) === val || clean(tr(o.name)) === val)
        ? btn(
            "custom",
            icon(Plus, 17) +
              " " +
              tr("Usar «") +
              esc(input.value.trim()) +
              tr("»"),
            "entry",
          )
        : "") +
      names
        .map((o, i) =>
          clean(
            [
              o.name,
              tr(o.name),
              o.latin,
              book[o.id]?.name,
              tr(book[o.id]?.name),
            ].join(" "),
          ).includes(val)
            ? btn(
                "pick:" + i,
                esc(
                  (o.latin ? tr(book[o.id].name) + "  ›  " : "") + tr(o.name),
                ) + icon(book[o.id] ? Box : ChevronRight, 17),
                "entry",
              )
            : "",
        )
        .join("");
  };
  input.oninput();
  if (!alternatives.length && !amphibian) input.focus();
}
async function persist(k, overwrite = false) {
  try {
    const record = overwrite
      ? {
          ...k,
          stamp: selected.stamp,
          thumb: selected.thumb,
          photo: selected.photo,
        }
      : { ...k, ...photo, stamp: Date.now() };
    record.nickname = overwrite
      ? selected.nickname
      : $("#petname")?.value.trim();
    if (["cat", "dog"].includes(k.id)) {
      const token = request;
      if (overwrite || !inferred || inferred.label !== k.id)
        toast(tr("Preparando el pelaje…"));
      record.coat =
        !overwrite && inferred && inferred.label === k.id
          ? inferred
          : await estimate(record.photo, k.id);
      if (request !== token) return;
    }
    const unlocked = !overwrite && book[k.id] && !saved(k.id);
    const newSpecies =
      !overwrite && k.latin && !album.some((r) => r.species === k.species);
    await write(record);

    positions.delete("album");
    if (overwrite) {
      chat.forget(selected);
      releasePreview(selected);
    }
    album = album
      .filter((x) => x.stamp !== record.stamp)
      .concat(record)
      .sort((a, b) => b.stamp - a.stamp);
    if (!overwrite) {
      historyCards.length = 0;
      mode = "album";
      filter = 0;
      q = "";
      search = false;
      savedScroll = 0;
    }
    original = frameState = cameraFrame = editorFrame = null;
    selected = record;
    viewPhoto = false;
    full = false;
    detail();
    if (!overwrite && book[k.id]) $(".hero").classList.add("found");
    if (unlocked || newSpecies) {
      const label = unlocked ? tr("Grupo descubierto") : tr("Nueva especie");
      const n = unlocked
        ? guide.filter((o) => saved(o.id)).length
        : new Set(album.filter((o) => o.latin).map((o) => o.species)).size;
      const total = unlocked ? guide.length : taxa.length;
      const head = $(".hero .top .label");
      if (head) {
        const prev = head.textContent;
        head.classList.add("savedLabel");
        head.setAttribute("role", "status");
        head.innerHTML =
          icon(CheckCircle2, 15) + label + " · " + n + "/" + total;
        setTimeout(() => {
          if (head.isConnected) {
            head.textContent = prev;
            head.classList.remove("savedLabel");
          }
        }, 3800);
      }
    } else
      toast(
        overwrite
          ? tr("Identificación actualizada")
          : tr("Guardado en tu colección"),
      );
  } catch {
    toast(tr("No se pudo guardar. Comprueba el espacio libre."));
  }
}
window.back = () => {
  if (chat.visible()) {
    chat.back();
    return;
  }
  if (overlay.innerHTML) {
    const restoreChat = $(".modal")?.restoreChat;
    if (restoreChat) {
      clearOverlay();
      restoreChat();
      return;
    }
    if ($(".modal")?.dataset.fromCompare) {
      renderComparison(compareScroll);
      return;
    }
    clearOverlay();
    return;
  }
  if (full) {
    $(".tools [data-action=full]")?.click();
    return;
  }
  if (page === "detail" && historyCards.length) {
    const prev = historyCards.pop();
    if (prev.restore) {
      selected = prev.from.selected?.stamp
        ? album.find((x) => x.stamp === prev.from.selected.stamp)
        : prev.from.selected;
      viewPhoto = prev.from.viewPhoto;
      if (prev.from.page !== "home" && !selected) {
        home(savedScroll);
        prev.restore();
        return;
      }
      if (prev.from.page === "home") home(prev.from.y);
      else {
        detail(prev.from.stripLeft);
        scrollTo(0, prev.from.y);
      }
      prev.restore();
      return;
    }
    selected = prev.selected?.stamp
      ? album.find((x) => x.stamp === prev.selected.stamp)
      : prev.selected;
    viewPhoto = prev.viewPhoto;
    detail(prev.stripLeft);
    scrollTo(0, prev.y);
    return;
  }
  if (page === "home" && (search || filter)) {
    search = false;
    filter = 0;
    q = "";
    home();
    return;
  }
  if (page === "home" && mode === "fav") {
    mode = "album";
    home();
    return;
  }
  if (page === "home" && mode === "guide") {
    window.Brizna?.exit();
    return;
  }
  if (page === "home") {
    mode = "guide";
    home();
    return;
  }
  if (["review", "analyzing"].includes(page)) {
    camera();
    return;
  }
  home(savedScroll);
};
document.addEventListener("keydown", (e) => {
  if (
    e.key === "Escape" &&
    (overlay.childElementCount ||
      chat.visible() ||
      full ||
      search ||
      page !== "home")
  ) {
    e.preventDefault();
    window.back();
  }
});
document.addEventListener("click", async (e) => {
  const target = e.target.closest("button");
  if (!target) return;
  if (!target.dataset.action) return;
  const [a, k] = target.dataset.action.split(":");
  switch (a) {
    case "close":
      window.back();
      break;
    case "back":
      window.back();
      break;
    case "species":
      remember();
      selected = taxa[+k];
      viewPhoto = full = false;
      detail();
      break;
    case "group":
      remember();
      selected = book[k];
      viewPhoto = full = false;
      detail();
      break;
    case "language":
      modal(
        en ? "Language" : "Idioma",
        ["es", "en", "system"]
          .map((code) =>
            btn(
              "locale:" + code,
              {
                es: "Español",
                en: "English",
                system: en ? "Use device language" : "Idioma del dispositivo",
              }[code] + (code === language ? " ✓" : ""),
              "wide edit",
            ),
          )
          .join(""),
      );
      break;
    case "locale":
      if (k === language) settings();
      else if (!changeLanguage(k))
        toast(en ? "Couldn’t change language" : "No se pudo cambiar el idioma");
      break;
    case "chat":
      enterChat();
      break;
    case "veraOn":
    case "veraOff":
      Field.setVeraOnline(a === "veraOn");
      settings();
      break;
    case "eraseChats":
      modal(
        tr("¿Borrar conversaciones?"),
        "<p>" +
          tr(
            "Se eliminarán los mensajes y borradores de Brizna guardados en este móvil.",
          ) +
          "</p>" +
          btn("eraseNow", tr("Borrar conversaciones"), "cta wide"),
      );
      break;
    case "eraseNow":
      chat.clear();
      settings();
      break;
    case "article":
      await loadArticle();
      break;
    case "reference": {
      const [n, i, back] = k.split(".").map(Number);
      if ($(".compareModal")) compareScroll = $(".compareModal").scrollTop;
      gallery(n, i, !!back);
      break;
    }
    case "credit":
    case "license": {
      const [n, i] = k.split(".").map(Number);
      const c = credits[n][i];
      openSource(a === "credit" ? c.url : c.link);
      break;
    }
    case "focus":
      activeCompare = +k;
      renderComparison();
      break;
    case "backCompare":
      renderComparison(compareScroll);
      break;
    case "autoFrame":
      if (proposedFrame) frameEditor(proposedFrame);
      break;
    case "frame":
      frameEditor();
      break;
    case "applyFrame":
      if (original && editorFrame)
        processPhoto(original, original.width, original.height, editorFrame());
      break;
    case "capturePhoto":
      modal(
        tr("Tu foto"),
        personalPhoto(photo.photo) +
          btn("frame", icon(Crop, 18) + " " + tr("Ajustar encuadre"), "ask"),
      );
      inspectPhoto($(".modal .personalPhoto"));
      break;
    case "basic":
      guess = book[guess.id];
      manual = true;
      review();
      break;
    case "four":
      compare(guess || book.frog, true);
      break;
    case "compare":
      compare(page === "review" ? guess : selected);
      break;
    case "source": {
      const o = selected;
      const url = {
        expert: fieldNotes[o.species]?.url,
        wiki: wikiLink(o),
        revision:
          "https://es.wikipedia.org/w/index.php?oldid=" + cachedArticle(o)?.rev,
        license: "https://creativecommons.org/licenses/by-sa/4.0/",
        gbif:
          "https://www.gbif.org/species/search?q=" +
          encodeURIComponent(o.latin),
        seo: "https://seo.org/guia-de-aves-de-espana/",
      }[k];
      openSource(url);
      break;
    }
    case "privacy":
      privacy();
      break;
    case "online":
      veraConsent();
      break;
    case "pack":
      if (k === "settings") settings();
      else panel?.act(k);
      break;
    case "reader":
      pocket({ modal, btn, esc, guide, album, warning });
      break;
    case "brief":
      if (curiosities[k]?.url) openSource(curiosities[k].url);
      break;
    case "readShort": {
      modal(
        tr("Lecturas breves"),
        "<p>" +
          tr(
            "Doce historias de naturaleza para leer sin conexión. Los enlaces abren las fuentes originales en inglés.",
          ) +
          "</p>" +
          Object.entries(curiosities)
            .map(
              ([id, n]) =>
                '<details class="quickReading"><summary>' +
                esc(n.title) +
                "</summary><p>" +
                esc(n.text) +
                "</p>" +
                btn(
                  "brief:" + id,
                  esc(n.source) + icon(ArrowUpRight, 13),
                  "citation",
                ) +
                "</details>",
            )
            .join(""),
      );
      break;
    }
    case "browseGuide":
      clearOverlay();
      mode = "guide";
      filter = 0;
      q = "";
      search = true;
      home();
      break;
    case "download":
      if (page === "review") review();
      else detail();
      break;
    case "scope": {
      const explore = mode === "area" || mode === "guide";
      const item = (id, symbol, label, sub) =>
        btn(
          id,
          icon(symbol, 22) +
            "<span><b>" +
            label +
            "</b><i>" +
            sub +
            "</i></span>" +
            icon(id === mode ? Check : ChevronRight, 18),
          "child scopeItem",
        );
      modal(
        explore ? tr("Explorar") : tr("Mi colección"),
        explore
          ? item(
              "guide",
              Globe2,
              tr("Mundo"),
              guide.filter((o) => saved(o.id)).length +
                " " +
                tr("de") +
                " " +
                guide.length +
                " " +
                tr("grupos descubiertos"),
            ) +
              item(
                "area",
                MapIcon,
                tr("Guía ibérica"),
                taxa.length +
                  " " +
                  tr("especies con fotos y claves para distinguirlas"),
              )
          : item(
              "album",
              Images,
              tr("Mis hallazgos"),
              countText(album.length, tr("observación"), tr("observaciones")),
            ) +
              item(
                "fav",
                Heart,
                tr("Favoritos"),
                countText(
                  liked.size,
                  tr("ficha marcada"),
                  tr("fichas marcadas"),
                ),
              ) +
              recentRows(),
      );
      break;
    }
    case "jumpArea": {
      const current = groupTypes[filter];
      filter = Math.max(0, fieldTypes.indexOf(current));
      mode = "area";
      home();
      break;
    }
    case "area":
    case "guide":
    case "album":
    case "fav":
      if (target.closest(".dock") && (a === "guide" || a === "album")) {
        visitTab(a);
        break;
      }
      mode = a;
      filter = 0;
      q = "";
      search = false;
      home();
      break;
    case "filter":
      filter = +k;
      home();
      break;
    case "reset":
      filter = 0;
      search = false;
      q = "";
      home();
      break;
    case "search":
      search = !search;
      q = "";
      home();
      break;
    case "like":
      if (liked.has(k)) liked.delete(k);
      else liked.add(k);
      localStorage.liked = JSON.stringify([...liked]);
      if (mode === "fav" && page === "home") home(scrollY);
      else target.outerHTML = heart(k, page === "home" ? "love" : "icon");
      break;
    case "settings":
      settings();
      break;
    case "color":
      if (localStorage.colour) delete localStorage.colour;
      else localStorage.colour = "1";
      home(scrollY);
      settings();
      break;
    case "about":
      modal(
        "Brizna 0.7.0",
        "<p>" +
          tr(
            "Modelado propio de gato, camaleón, abeja, abejorro, libélula, mariposa, margarita y cuatro plantas mediterráneas. Diente de león de Rico Cilliers y Rob Tuytel (Poly Haven, CC0). Otros modelos de Mint (mint.gg, CC0). Visualización con Three.js y d3-delaunay. Iconos de Lucide. Tipografías Manrope.",
          ) +
          "</p><p>" +
          tr(
            "Reconocimiento local con SigLIP 2, EfficientNet-Lite2, EfficientDet-Lite2, DeepLab v3 y LiteRT. Modelos de especies de Google AIY y Michael Graham. Fotografías de Wikimedia Commons e iNaturalist. Toca una foto de referencia para ver su autor, fuente y licencia. Lecturas de Wikipedia en español bajo CC BY-SA 4.0.",
          ) +
          "</p>" +
          warning +
          btn("settings", tr("Volver a ajustes"), "wide edit"),
      );
      break;
    case "open":
      remember();
      selected = book[k] || album.find((o) => o.stamp === +k);
      if (!selected.stamp && !saved(selected.id) && !localStorage.colour) {
        showClue(selected);
        return;
      }
      viewPhoto = !!albumImage(
        selected.stamp
          ? selected
          : mode === "album"
            ? observed(selected.id)[0]
            : null,
        true,
      );
      if (page === "home") savedScroll = scrollY;
      full = false;
      detail();
      break;
    case "preview":
      if ($(".modal")?.dataset.clue) {
        const current = $(".modal");
        if (current.restoreChat)
          historyCards.push({
            from: { page, ...currentCard() },
            restore: current.restoreChat,
          });
        else remember();
        selected = book[current.dataset.clue];
      }
      if (page === "home") savedScroll = scrollY;
      viewPhoto = false;
      full = false;
      detail();
      break;
    case "nickname":
      modal(
        tr("Nombre"),
        '<label class="row search"><input aria-label="' +
          tr("Nombre opcional") +
          '" maxlength="22" placeholder="' +
          esc(tr(selected.name)) +
          '" value="' +
          esc(selected.nickname || "") +
          '"></label>' +
          btn("rename", tr("Guardar"), "cta wide"),
      );
      $(".modal input").focus();
      break;
    case "rename":
      await setRecord({
        ...selected,
        nickname: $(".modal input").value.trim(),
      });
      break;
    case "tailor":
      tailor();
      break;
    case "tone":
    case "pattern":
      for (let el of target.parentNode.children)
        el.classList.toggle("chosen", el === target);
      if (a === "pattern" && $(".blazeControls"))
        $(".blazeControls").hidden = k !== "antifaz";
      break;
    case "restore":
    case "apply": {
      const token = request;
      const current = selected;
      let coat;
      if (a === "restore") {
        const editor = overlay.querySelector(".swatches");
        const buttons = overlay.querySelectorAll(
          ".swatches button, .patterns button, .blazeControls input, [data-action=apply], [data-action=restore]",
        );
        buttons.forEach((b) => (b.disabled = true));
        coat = await estimate(current.photo, current.id);
        buttons.forEach((b) => (b.disabled = false));
        if (token !== request || !editor?.isConnected || selected !== current)
          break;
        if (!coat) {
          toast(tr("No se distingue el pelaje en esta foto."));
          break;
        }
      } else {
        coat = manualCoat(
          current.coat,
          $(".swatches .chosen").dataset.action.split(":")[1],
          $(".patterns .chosen").dataset.action.split(":")[1],
        );
        if (coat.pattern === "antifaz") {
          coat.markings = { ...coat.markings };
          for (const input of overlay.querySelectorAll(".blazeControls input"))
            coat.markings[input.dataset.zone] = Number(input.value) / 100;
          coat.white = coat.markings.coverage;
        }
      }
      await setRecord({ ...current, coat, preview: null });
      break;
    }
    case "switch":
      viewPhoto = !viewPhoto;
      detail($(".albumStrip")?.scrollLeft);
      // The control stays under the thumb while only the subject changes.
      $(".sheet").style.animation = "none";
      break;
    case "full":
      full = !full;
      $(".hero").parentElement.classList.toggle("expanded", full);
      target.innerHTML = icon(full ? Shrink : Expand);
      target.setAttribute("aria-label", full ? tr("Reducir") : tr("Ampliar"));
      scrollTo(0, 0);
      break;
    case "zoom":
      model?.magnify();
      break;
    case "center":
      model?.reset();
      break;
    case "camera":
      if (page === "home") savedScroll = scrollY;
      camera();
      break;
    case "tips":
      modal(
        tr("Una buena foto"),
        "<p>" +
          tr(
            "Enfoca un solo animal, planta o seta. Intenta que ocupe el centro de la foto, sin molestarle. Si está lejos, amplía y recorta la foto antes de importarla.",
          ) +
          "</p><p>" +
          tr("Puedes probar con la foto de un gato o un perro desde Galería.") +
          "</p>" +
          warning,
      );
      break;
    case "gallery":
      $("#file").click();
      break;
    case "snap": {
      let v = $("video");
      processPhoto(v, v.videoWidth, v.videoHeight, cameraFrame?.());
      break;
    }
    case "choose":
    case "edit":
      choose();
      break;
    case "custom":
    case "pick": {
      const o =
        a === "custom"
          ? {
              name: $(".modal input").value.trim(),
              id: "other",
              type: "Otro",
              color: "#e4e8df",
            }
          : names[+k];
      if (!o.name) return;
      if (page === "detail") await persist(o, true);
      else {
        manual = true;
        guess = o;
        review();
      }
      break;
    }
    case "save":
      target.disabled = true;
      await persist(guess);
      target.disabled = false;
      break;
    case "delete":
      modal(
        tr("¿Borrar hallazgo?"),
        "<p>" +
          tr(
            "Se eliminará esta entrada de Brizna. La foto original de tu galería se conservará.",
          ) +
          "</p>" +
          btn("remove", tr("Borrar de mi colección"), "cta wide"),
      );
      break;
    case "remove":
      try {
        await write(selected, true);
        chat.forget(selected);
        album = album.filter((o) => o !== selected);
        liked.delete(String(selected.stamp));
        localStorage.liked = JSON.stringify([...liked]);
        home(savedScroll);
      } catch {
        toast(tr("No se pudo borrar"));
      }
      break;
  }
});
function visionStatus() {
  const state = window.Brizna?.visualStatus?.();
  const p = packsInfo();
  if (p && (!p.capable || p.vision === "absent"))
    return tr("Reconocimiento básico sin conexión");
  if (p && state !== "memory" && state !== "failed")
    return tr("Reconocimiento avanzado instalado");
  return state === "ready"
    ? tr("SigLIP 2 y especialistas locales")
    : state === "memory"
      ? tr("Reconocimiento básico por falta de memoria")
      : state === "limited" || state === "failed"
        ? tr("Especialistas locales")
        : tr("Reconocimiento sin conexión");
}
const fieldGroups = [
  "Todos",
  "Anfibios",
  "Reptiles",
  "Aves",
  "Insectos",
  "Plantas",
  "Mamíferos",
];
const fieldTypes = [
  "",
  "Anfibio",
  "Reptil",
  "Ave",
  "Insecto",
  "Planta",
  "Mamífero",
];
const order = [
  15, 18, 20, 16, 27, 28, 21, 0, 1, 2, 3, 6, 9, 24, 17, 19, 29, 30, 39, 40,
];
const regional = [...new Set([...order.map((i) => taxa[i]), ...taxa])];
function regionList() {
  const available = regional.filter(
    (o) => !filter || o.type === fieldTypes[filter],
  );
  const items = [...new Set(available.map((t) => t.id))]
    .map((id) => book[id])
    .filter((o) =>
      [o, ...members(o.id)].some((t) =>
        clean(
          [t.name, tr(t.name), t.type, tr(t.type), t.latin].join(" "),
        ).includes(clean(q)),
      ),
    );
  $("section").className = "regional";
  $("section").innerHTML =
    items
      .map((o) => {
        const children = members(o.id);
        const hits = children.filter(
          (t) =>
            q &&
            clean([t.name, tr(t.name), t.latin].join(" ")).includes(clean(q)),
        );
        const list =
          hits.length &&
          !clean([o.name, tr(o.name)].join(" ")).includes(clean(q))
            ? hits
            : children;
        const sub =
          children.length > 1
            ? countText(children.length, tr("especie"), tr("especies"))
            : children[0].latin;
        return (
          btn(
            "group:" + o.id,
            art(o.id) +
              "<span><b>" +
              tr(o.name) +
              "</b><i>" +
              sub +
              "</i></span>" +
              icon(saved(o.id) ? CheckCircle2 : ChevronRight, 18),
            "taxon",
          ) +
          (q
            ? list
                .map((t) =>
                  btn(
                    "species:" + t.species,
                    "<span>" + tr(t.name) + "</span>" + icon(ChevronRight, 16),
                    "hit",
                  ),
                )
                .join("")
            : "")
        );
      })
      .join("") ||
    '<p class="center">' +
      tr("No hay coincidencias en la guía.") +
      "</p>" +
      btn("reset", tr("Quitar filtros"), "cta wide");
}
function openSource(url) {
  if (!url) return;
  if (window.Field) Field.source(url);
  else window.open(url, "_blank", "noopener");
}
function wikiLink(o) {
  return (
    "https://es.wikipedia.org/wiki/" +
    encodeURIComponent(titles[articleKey(o)].replaceAll(" ", "_"))
  );
}
function wikiBlock(o) {
  const copy = cachedArticle(o);
  return copy
    ? '<details class="reading"><summary>' +
        tr("Lectura de Wikipedia") +
        "</summary><p>" +
        esc(copy.text) +
        '</p><div class="rights">' +
        btn(
          "source:revision",
          "Wikipedia · " + esc(copy.title) + icon(ArrowUpRight, 14),
        ) +
        btn("source:license", "CC BY-SA 4.0" + icon(ArrowUpRight, 14)) +
        "</div>" +
        btn("article", tr("Actualizar lectura"), "updateWiki") +
        "</details>"
    : btn(
        "article",
        icon(BookOpen, 19) +
          "<span>" +
          tr("Leer un extracto de Wikipedia") +
          "<small>" +
          tr("Se guardará en tu móvil") +
          "</small></span>" +
          icon(ChevronRight, 17),
        "child",
      );
}
async function loadArticle() {
  const o = selected,
    target = $("#wiki");
  const key = articleKey(o);
  const control = target.querySelector("button[data-action=article]");
  control.disabled = true;
  control.textContent = tr("Abriendo Wikipedia…");
  const error = await fetchReading(key);
  if (!target.isConnected) return;
  target.innerHTML = wikiBlock(o);
  const details = target.querySelector("details");
  if (details) details.open = true;
  if (error) toast(error);
  else
    target.scrollIntoView({
      block: "start",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
}
function conversationButton(o) {
  return btn(
    "chat",
    icon(MessageCircle, 19) + tr("Preguntar a Vera") + icon(ChevronRight, 17),
    "ask conversationEntry",
  );
}
function reading(o, b) {
  const note = fieldNotes[o.species] || notes[o.id];
  const info = [
    [o.latin ? tr("Dónde observarlo") : tr("Hábitat"), b.where],
    [o.type === "Planta" ? "Cómo obtiene energía" : "Alimentación", b.food],
    [b.q, b.a],
  ].filter(([, t]) => t);
  return (
    '<div class="naturalist"><h3>' +
    tr("En qué fijarte") +
    "</h3><p>" +
    esc(tr(note.note)) +
    "</p>" +
    info
      .map(
        ([label, txt]) =>
          "<details><summary>" +
          esc(tr(label)) +
          "</summary><p>" +
          esc(tr(txt)) +
          "</p></details>",
      )
      .join("") +
    '</div><div id="wiki">' +
    wikiBlock(o) +
    "</div>" +
    sources(o)
  );
}
let pairSet,
  activeCompare = 0,
  compareScroll = 0;
function gallery(species, index = 0, fromCompare = false) {
  const t = taxa[species],
    rows = credits[species];
  const sample = page === "review" ? photo : selected?.stamp ? selected : null;
  const personal = index === 2;
  const credit = rows?.[index];
  if (!t || !rows || (personal ? !sample?.photo : !credit)) return;
  const label = credit?.url?.includes("wikimedia.org")
    ? "Wikimedia Commons"
    : "iNaturalist";
  const path = personal ? sample.photo : credit.path;
  modal(
    tr(t.name),
    '<i class="latin">' +
      esc(t.latin) +
      "</i>" +
      '<div class="fieldGallery"><div class="inspection"><img draggable="false" class="portrait" alt="' +
      esc(tr(index === 2 ? "Mi foto" : t.name)) +
      '" src="' +
      path +
      '">' +
      ib("zoomPhoto", ZoomIn, tr("Ampliar foto")) +
      "</div>" +
      '<div class="photoChoices">' +
      rows
        .concat(sample ? [{ path: sample.thumb || sample.photo }] : [])
        .map((r, j) =>
          btn(
            "reference:" + species + "." + j + "." + Number(fromCompare),
            '<img src="' +
              r.path +
              '" alt="">' +
              (j === 2 ? "<small>" + tr("Mi foto") + "</small>" : ""),
            index === j ? "chosen" : "",
            j === 2 ? tr("Mi foto") : tr("Foto") + " " + (j + 1),
          ),
        )
        .join("") +
      "</div></div>" +
      "<p>" +
      esc(tr(t.fact)) +
      "</p>" +
      (index !== 2
        ? '<div class="rights">' +
          btn(
            "credit:" + species + "." + index,
            esc(
              credit.author === "no rights reserved" ? label : credit.author,
            ) + icon(ArrowUpRight, 13),
          ) +
          btn(
            "license:" + species + "." + index,
            esc(credit.license) + icon(ArrowUpRight, 13),
          ) +
          '</div><small class="photoTitle">' +
          esc(credit.title) +
          "</small>"
        : "") +
      (fromCompare
        ? btn(
            "backCompare",
            icon(ArrowLeft, 17) + " " + tr("Volver a comparar"),
            "entry backCompare",
          )
        : ""),
  );
  if (fromCompare) $(".modal").dataset.fromCompare = "1";
  inspectPhoto($(".inspection"));
}
function inspectPhoto(container) {
  const picture = container.querySelector("img");
  const button = container.querySelector("button");
  const touches = new Map();
  let scale = 1,
    dx = 0,
    dy = 0,
    last;
  function paint() {
    const x = (scale - 1) * picture.clientWidth * 0.5,
      y = (scale - 1) * picture.clientHeight * 0.5;
    dx = Math.max(-x, Math.min(x, dx));
    dy = Math.max(-y, Math.min(y, dy));
    picture.style.transform =
      "translate(" + dx + "px," + dy + "px) scale(" + scale + ")";
    button.innerHTML = icon(scale > 1 ? RotateCcw : ZoomIn, 18);
    button.setAttribute(
      "aria-label",
      scale > 1 ? tr("Restablecer foto") : tr("Ampliar foto"),
    );
  }
  function change(next, from, to = from) {
    const rect = container.getBoundingClientRect();
    const x = from.x - rect.x - rect.width * 0.5,
      y = from.y - rect.y - rect.height * 0.5;
    next = Math.min(5, Math.max(1, next));
    dx = x - ((x - dx) * next) / scale + to.x - from.x;
    dy = y - ((y - dy) * next) / scale + to.y - from.y;
    scale = next;
    paint();
  }
  function pair() {
    const [a, b] = touches.values();
    return {
      x: (a.x + b.x) * 0.5,
      y: (a.y + b.y) * 0.5,
      d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
    };
  }
  container.onpointerdown = (e) => {
    if (e.target.closest("button") || touches.size >= 2) return;
    container.setPointerCapture(e.pointerId);
    touches.set(e.pointerId, e);
    if (touches.size === 2) last = null;
    else if (
      last &&
      e.timeStamp - last.timeStamp < 300 &&
      Math.hypot(e.x - last.x, e.y - last.y) < 25
    ) {
      change(scale > 1 ? 1 : 2.5, e);
      last = null;
    } else last = e;
  };
  container.onpointermove = (e) => {
    const prev = touches.get(e.pointerId);
    if (!prev) return;
    const before = touches.size === 2 ? pair() : prev;
    touches.set(e.pointerId, e);
    if (touches.size === 2) {
      const after = pair();
      change((scale * after.d) / before.d, before, after);
    } else change(scale, prev, e);
  };
  container.onpointercancel =
    container.onlostpointercapture =
    container.onpointerup =
      (e) => touches.delete(e.pointerId);
  button.onclick = (e) => {
    e.stopPropagation();
    scale = scale > 1 ? 1 : 2.2;
    paint();
  };
}
function sources(o) {
  return (
    '<div class="sources">' +
    (fieldNotes[o.species]
      ? btn(
          "source:expert",
          esc(tr(fieldNotes[o.species].title)) + " " + icon(ArrowUpRight, 14),
        )
      : "") +
    btn("source:wiki", "Wikipedia " + icon(ArrowUpRight, 14)) +
    (o.latin ? btn("source:gbif", "GBIF " + icon(ArrowUpRight, 14)) : "") +
    (o.type === "Ave" && !o.latin
      ? btn("source:seo", "SEO/BirdLife " + icon(ArrowUpRight, 14))
      : "") +
    "</div>"
  );
}
function compare(o, four = false) {
  const options = four
    ? taxa.slice(0, 4)
    : [...(o.latin ? [taxa[o.species]] : []), ...peers(o)];
  if (!options.length) return;
  pairSet = {
    options,
    four,
    lead: four ? amphibians(currentHeads)?.item : null,
  };
  activeCompare = 0;
  renderComparison();
}
function renderComparison(pos = 0) {
  const { options, four, lead } = pairSet;
  const focus = options[activeCompare];
  const anuran = anurans.includes(options[0].species);
  const own = page === "review" ? photo : selected?.stamp ? selected : null;
  const side = own ? null : options[activeCompare === 0 ? 1 : 0];
  const picture = (o, i) => {
    const source = o ? "field/" + o.species + ".jpg" : own.photo;
    const name = o ? tr(o.name) : tr("Mi foto");
    return btn(
      "reference:" + (o ? o.species + ".0" : focus.species + ".2") + ".1",
      '<span class="comparePic"><img alt="" src="' +
        source +
        '">' +
        icon(Expand, 14) +
        "</span><b>" +
        esc(name) +
        "</b>",
      "compareShot",
      tr("Ampliar") + " " + name,
    );
  };
  modal(
    four
      ? tr("¿Rana o sapo?")
      : options.length === 1
        ? tr("Ficha ibérica")
        : tr("Cómo distinguirlos"),
    '<div class="duo">' +
      (own ? picture(null) : side ? picture(side) : "") +
      picture(focus) +
      "</div>" +
      (options.length > 1
        ? '<div class="compareRail">' +
          options
            .map((t, i) =>
              btn(
                "focus:" + i,
                '<img alt="" src="field/' + t.species + '.jpg">',
                i === activeCompare ? "chosen" : "",
                tr(t.name),
              ),
            )
            .join("") +
          "</div>"
        : "") +
      '<div class="compared">' +
      options
        .map(
          (t, i) =>
            '<div class="pair" ' +
            (activeCompare === i ? "" : "hidden") +
            "><div><i>" +
            esc(t.latin) +
            "</i><p>" +
            esc(tr(t.fact)) +
            "</p>" +
            (page === "review"
              ? btn(
                  "pick:" + names.indexOf(t),
                  tr("Elegir") +
                    " " +
                    (en ? tr(t.name) : t.name.toLowerCase()) +
                    icon(Check, 17),
                  "cta wide",
                )
              : btn(
                  "species:" + t.species,
                  tr("Ver ficha") + icon(ChevronRight, 17),
                  "ask",
                )) +
            "</div></div>",
        )
        .join("") +
      "</div>" +
      (four
        ? '<p class="compareNote">' +
          (lead
            ? tr("Entre estas cuatro, el análisis apunta a") +
              " " +
              (en ? tr(lead.name) : lead.name.toLowerCase()) +
              tr(". Podría ser otra especie.")
            : tr("No hay una coincidencia clara entre las cuatro.")) +
          "</p>"
        : "") +
      (anuran
        ? '<p class="compareNote">' +
          tr(
            "Una rana pequeña también puede ser joven. Mira los dedos, el ojo y la piel. Si faltan detalles, guarda solo el grupo.",
          ) +
          "</p>"
        : "") +
      (page === "review" && !four && anuran
        ? btn(
            "four",
            tr("Acotar a cuatro especies") + icon(ChevronRight, 17),
            "entry",
          )
        : "") +
      (options.length > 1
        ? '<div class="otherSpecies">' +
          options
            .map((t, i) =>
              btn(
                "focus:" + i,
                '<img alt="" src="field/' +
                  t.species +
                  '.jpg"><span><b>' +
                  esc(tr(t.name)) +
                  "</b><i>" +
                  esc(t.latin) +
                  "</i></span>" +
                  icon(activeCompare === i ? Check : ChevronRight, 17),
                "child",
              ),
            )
            .join("") +
          "</div>"
        : ""),
  );
  $(".modal").classList.add("compareModal");
  $(".modal").scrollTop = pos;
}
// The same three destinations and scanner occupy the same rail on every tab.
function dock(current, composer = "") {
  const name = (key) => (composer ? "go:" + key : key);
  const tab = (key, glyph, label) =>
    btn(
      name(key),
      icon(glyph, 21) + "<span>" + label + "</span>",
      key === current ? "current" : "",
    );
  return (
    '<div class="dock focus" data-tab="' +
    current +
    '"><nav aria-label="' +
    tr("Principal") +
    '"' +
    (composer ? ' inert aria-hidden="true"' : "") +
    ">" +
    tab("guide", LayoutGrid, tr("Explorar")) +
    tab("chat", MessageCircle, "Chat") +
    tab("album", Images, tr("Colección")) +
    "</nav>" +
    (composer || btn("camera", icon(ScanLine, 27), "scan", tr("Escanear"))) +
    "</div>"
  );
}

let keyboardNav = false;
document.addEventListener(
  "keydown",
  (e) => {
    if (e.key === "Tab") keyboardNav = true;
  },
  true,
);
document.addEventListener(
  "pointerdown",
  () => {
    keyboardNav = false;
  },
  true,
);
const positions = new Map();

const section = () => (mode === "album" || mode === "fav" ? "album" : "guide");
function visitTab(tab) {
  const old = section();
  if (page === "home")
    positions.set(old, {
      mode,
      filter,
      q,
      search,
      y: scrollY,
      rail: $(".rail")?.scrollLeft,
    });
  if (old !== tab || page !== "home") {
    const saved = positions.get(tab);
    mode = saved?.mode || tab;
    filter = saved?.filter || 0;
    search = !!saved?.search;
    q = saved?.q || "";
    home(saved?.y || 0);
    if (saved && $(".rail")) $(".rail").scrollLeft = saved.rail || 0;
  } else if (mode !== tab || search || filter) {
    mode = tab;
    q = "";
    search = false;
    filter = 0;
    home();
    return;
  } else {
    scrollTo({
      top: 0,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
    return;
  }
  arrive(tab, old);
}
function arrive(to, from) {
  const bar = $("main .dock");
  if (bar) {
    bar.querySelector(".oldPrompt")?.remove();
    if (
      from === "chat" &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      // A visual echo only. Never copy a private draft or duplicate focusable controls.
      const echo = document.createElement("div");
      echo.className = "oldPrompt";
      echo.setAttribute("aria-hidden", "true");
      echo.innerHTML =
        "<span>" + icon(Plus, 22) + "</span>" + tr("Pregunta a Vera…");
      bar.appendChild(echo);
      echo.addEventListener("animationend", () => echo.remove(), {
        once: true,
      });
      setTimeout(() => echo.remove(), 450);
    }
    bar.dataset.from = from;
    clearTimeout(bar.motionTimer);
    bar.motionTimer = setTimeout(() => delete bar.dataset.from, 460);
  }
  const wrap = $("main .wrap") || $("main .hero");
  if (from === "chat" && keyboardNav)
    $("main [data-action=chat]")?.focus({ preventScroll: true });
  if (!wrap || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const shift = to === "album" ? 20 : -20;
  wrap.animate(
    [
      { transform: "translate3d(" + shift + "px,0,0)", opacity: 0.2 },
      { transform: "none", opacity: 1 },
    ],
    { duration: 280, easing: "cubic-bezier(.18,.76,.22,1)" },
  );
}
const historyCards = [];
function currentCard() {
  return {
    selected,
    viewPhoto,
    y: scrollY,
    stripLeft: $(".albumStrip")?.scrollLeft,
  };
}
function remember() {
  if (page === "home") {
    savedScroll = scrollY;
    historyCards.length = 0;
  } else if (page === "detail") historyCards.push(currentCard());
}
const panel = packPanel({
  btn,
  modal,
  close: clearOverlay,
  esc,
  toast,
  vision: visionStatus,
});
openLibrary()
  .then((records) => {
    album = records.map((o) =>
      o.latin && taxa[o.species] ? { ...o, id: taxa[o.species].id } : o,
    );
    if (page === "home" && !overlay.innerHTML && !chat.visible()) home();
  })
  .catch(() => toast(tr("No se pudo abrir la colección")));
home();
