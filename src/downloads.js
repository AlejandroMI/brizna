import { en, tr } from "./locale";
// Download controls only exist when the matching Android bridge is installed.
export function packsInfo() {
  try {
    const p = JSON.parse(window.Packs.info());
    if (typeof p.adult === "boolean") return p;
  } catch {}
  return null;
}
export const edition = packsInfo();

const mb = (n) =>
  (n / 1e6).toLocaleString(en ? "en-US" : "es-ES", {
    maximumFractionDigits: 1,
  }) + " MB";
const gb = (n) =>
  (n / 1e9).toLocaleString(en ? "en-US" : "es-ES", {
    maximumFractionDigits: 1,
  }) + " GB";
const names = {
  vision: tr("Reconocimiento avanzado"),
  iberia: tr("Guía ibérica en 3D"),
  models: tr("Todas las figuras"),
};
export const problems = {
  metered: tr(
    "Red con límite de datos. Conéctate a una red sin límite o cambia tu preferencia.",
  ),
  disabled: tr("Las descargas están desactivadas."),
  offline: tr("Sin conexión. Lo que ya tienes sigue disponible."),
  failed: tr(
    "No se ha podido completar. Comprueba tu conexión e inténtalo de nuevo.",
  ),
  space: tr("No hay espacio suficiente en el móvil."),
  source: tr("No se pudo acceder al archivo original."),
  integrity: tr("El archivo ha cambiado. Por seguridad, se ha descartado."),
  cancelled: tr(
    "Descarga cancelada. Conservas las figuras que ya se habían guardado.",
  ),
  busy: tr("Hay una descarga en curso."),
  ok: tr("Descarga completada."),
};
export function packPanel({
  btn,
  modal,
  close,
  esc,
  toast,

  vision,
}) {
  if (!edition) return null;
  let timer, watcher;
  function watch() {
    clearTimeout(watcher);
    const p = packsInfo();
    if (!p) return;
    if (p.active) {
      watcher = setTimeout(watch, 900);
      return;
    }
    if (!document.getElementById("packRows") && p.result && !document.hidden)
      toast(
        p.result === "ok"
          ? p.last === "vision"
            ? tr("Reconocimiento avanzado listo")
            : tr("Figuras descargadas")
          : tr("Descarga interrumpida · Revisa Descargas"),
      );
  }
  const control = (key, title, style = "packAction") =>
    btn("pack:" + key, title, style);
  function open() {
    modal(tr("Descargas"), '<div id="packRows"></div>');
    update();
  }
  function update() {
    clearTimeout(timer);
    const target = document.getElementById("packRows");
    if (!target) return;
    const p = packsInfo();
    if (!p) return;
    const n = 118 - p.optional + p.installed;
    const modeNames = {
      never: tr("No descargar"),
      wifi: tr("Solo redes sin límite de datos"),
      all: tr("Cualquier red, incluidos datos móviles"),
    };
    const fixed = p.optional === 0;
    const choice = p.mode === "ask" ? "never" : p.mode;
    const state = p.active;
    const row = (id, desc, bytes, available, remove, restricted = false) => {
      let action = "";
      if (state === id) {
        const pct = Math.min(
          100,
          Math.floor((p.done / Math.max(1, p.expected)) * 100),
        );
        action =
          '<progress value="' +
          pct +
          '" max="100"></progress><div class="packLine"><span>' +
          mb(p.done) +
          " " +
          tr("de") +
          " " +
          mb(p.expected) +
          "</span>" +
          control("cancel", tr("Cancelar")) +
          "</div>";
      } else if (!state) {
        if (!available && !restricted)
          action = control(id, tr("Descargar ·") + " " + mb(bytes));
        if (remove)
          action += control(
            "remove-" + id,
            tr("Liberar") + " " + mb(remove),
            "packAction secondaryAction",
          );
      }
      return (
        '<div class="packRow"><b>' +
        names[id] +
        "</b><p>" +
        desc +
        "</p>" +
        action +
        "</div>"
      );
    };
    const previous = target.parentNode.scrollTop;
    const focus = document.activeElement?.dataset.action;
    target.innerHTML =
      '<div class="packTop"><span>' +
      n +
      " " +
      tr("de 118 figuras") +
      "</span><span>" +
      gb(p.free) +
      " " +
      tr("libres") +
      "</span></div>" +
      (fixed
        ? "<p>" +
          tr("La edición completa incluye todos los recursos de la guía.") +
          "</p>"
        : "<p>" +
          tr("Las figuras se guardan al abrirlas.") +
          "</p>" +
          control(
            "network",
            "<span>" +
              tr("Red para descargas") +
              "<small>" +
              modeNames[choice] +
              "</small></span><i>›</i>",
            "packSetting",
          )) +
      (p.result && !state
        ? '<div role="status" class="packNote">' +
          esc(problems[p.result] || "") +
          "</div>"
        : "") +
      row(
        "vision",
        !p.capable
          ? tr("Este móvil usa el escáner básico.")
          : p.vision === "absent"
            ? tr("Ayuda a distinguir especies parecidas.")
            : p.vision === "included"
              ? tr("Incluido con la app.")
              : tr("Instalado en este móvil."),
        p.visionBytes,
        p.vision !== "absent",
        p.vision === "saved" ? p.visionBytes : 0,
        !p.capable,
      ) +
      row(
        "iberia",
        p.regionLeft
          ? 34 -
              p.regionLeft +
              " " +
              tr("de 34 grupos disponibles sin conexión.")
          : tr("Los 34 grupos están listos para salir sin cobertura."),
        p.regionBytes,
        !p.regionLeft,
        0,
      ) +
      row(
        "models",
        n === 118
          ? tr("Todas disponibles sin conexión.")
          : 118 -
              n +
              " " +
              tr("figuras pendientes, incluidas las de la guía ibérica."),
        p.total - p.saved,
        n === 118,
        p.saved,
      ) +
      control(
        "device",
        "<span>" + tr("Capacidades del móvil") + "</span><i>›</i>",
        "packSetting",
      ) +
      control("settings", tr("Volver a ajustes"), "wide edit") +
      (fixed
        ? ""
        : '<small class="packLegal">' +
          tr(
            "Las figuras se obtienen de Mint y el reconocimiento avanzado de Hugging Face. Reciben tu IP y el nombre del archivo.",
          ) +
          "</small>");
    if (focus === "pack:cancel")
      target
        .querySelector('[data-action="pack:cancel"]')
        ?.focus({ preventScroll: true });
    target.parentNode.scrollTop = previous;
    if (state) timer = setTimeout(update, 650);
  }
  function connection(next = "") {
    const p = packsInfo();
    modal(
      tr("Red para descargas"),
      "<p>" +
        tr("Se aplica a las figuras y los paquetes.") +
        "</p>" +
        [
          [
            "wifi",
            tr("Solo redes sin límite de datos"),
            tr("Normalmente wifi"),
          ],
          ["all", tr("Cualquier red"), tr("Puede consumir tu tarifa móvil")],
          ["never", tr("No descargar"), tr("Usar solo lo guardado")],
        ]
          .map(([key, title, subtitle]) =>
            control(
              "mode-" + key + "-" + next,
              "<span>" +
                title +
                "<small>" +
                subtitle +
                "</small></span>" +
                ((p.mode === "ask" ? "never" : p.mode) === key ? "✓" : ""),
              "packSetting",
            ),
          )
          .join("") +
        control("open", tr("Volver a descargas"), "wide edit"),
    );
  }
  function start(key) {
    const p = packsInfo();
    if (
      p.mode === "ask" ||
      p.mode === "never" ||
      (p.mode === "wifi" && p.network === "metered")
    )
      return connection(key);
    if (p.active) {
      open();
      return;
    }
    Packs.start(key);
    open();
    watch();
  }
  function device() {
    const p = packsInfo();
    modal(
      tr("En este móvil"),
      '<p class="deviceId">' +
        esc(p.name) +
        " · Android " +
        (p.api === 26
          ? "8"
          : p.api === 27
            ? "8.1"
            : p.api === 28
              ? "9"
              : p.api === 29
                ? "10"
                : p.api === 30
                  ? "11"
                  : p.api === 31
                    ? "12"
                    : p.api === 32
                      ? "12L"
                      : p.api - 20) +
        " · " +
        gb(p.memory * 1048576) +
        " " +
        tr("de memoria del sistema") +
        "</p>" +
        '<div class="packRow"><b>' +
        tr("Escáner") +
        "</b><p>" +
        esc(vision()) +
        tr(". Las imágenes se analizan aquí.") +
        "</p></div>" +
        '<div class="packRow"><b>' +
        tr("Figuras en 3D") +
        "</b><p>" +
        (118 - p.optional + p.installed) +
        " " +
        tr(
          "disponibles sin conexión. Si el visor falla se conserva la imagen de la ficha.",
        ) +
        "</p></div>" +
        control("open", tr("Volver a descargas"), "wide edit"),
    );
  }
  function act(key) {
    if (key === "open") open();
    else if (key === "network") connection();
    else if (key === "device") device();
    else if (key === "cancel") {
      Packs.cancel();
      update();
    } else if (key.startsWith("mode-")) {
      const [, value, next] = key.split("-");
      Packs.mode(value);
      if (
        next &&
        value !== "never" &&
        !(value === "wifi" && packsInfo().network === "metered")
      )
        start(next);
      else open();
    } else if (key.startsWith("remove-")) {
      const id = key.slice(7);
      modal(
        tr("Liberar espacio"),
        "<p>" +
          (id === "models"
            ? tr(
                "Se quitarán todas las figuras descargadas, incluidas las de la guía ibérica. Las figuras iniciales seguirán disponibles.",
              )
            : tr("El escáner volverá a usar el reconocimiento básico.")) +
          " " +
          tr("Tus hallazgos y fotos se conservan.") +
          "</p>" +
          control("forget-" + id, tr("Liberar espacio"), "cta wide") +
          control("open", tr("Cancelar"), "packSkip"),
      );
    } else if (key.startsWith("forget-")) {
      if (!Packs.remove(key.slice(7))) toast(tr("Hay una descarga en curso."));
      open();
    } else if (names[key]) start(key);
  }
  return { act, open };
}
