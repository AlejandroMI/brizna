import { en } from "./locale";
import { titles } from "./notes";
let seq = 0;
const pending = new Map();
window.fieldReply = (id, status, text) => pending.get(id)?.({ status, text });
export function local(task, prompt = "", jpeg = "", options = {}) {
  return new Promise((resolve) => {
    const id = ++seq;
    const finish = (r) => {
      if (r.status === "partial") {
        options.partial?.(r.text);
        return;
      }
      clearTimeout(timer);
      options.signal?.removeEventListener("abort", cancel);
      pending.delete(id);
      resolve(r);
    };
    function cancel() {
      try {
        window.Field?.cancel(id);
      } catch {}
      finish({ status: "cancelled" });
    }
    options.signal?.addEventListener("abort", cancel, { once: true });
    const timer = setTimeout(
      () => {
        if (task === "chat") {
          try {
            window.Field?.cancel(id);
          } catch {}
        }
        finish({ status: "timeout" });
      },
      task === "install"
        ? 620000
        : task === "status"
          ? 12000
          : task === "chat"
            ? 85000
            : task === "article"
              ? 17000
              : 65000,
    );
    pending.set(id, finish);
    try {
      if (task === "article") Field.article(id, prompt);
      else if (task === "model") Field.model(id, prompt);
      else Field.ask(id, task, prompt, jpeg);
    } catch {
      finish({ status: "unavailable" });
    }
  });
}
// Only a key from the signed article index crosses the bridge. Language,
// article title and revision are verified before caching the plain text.
const loadingArticles = new Map();
export function fetchReading(key) {
  if (!Object.hasOwnProperty.call(titles, key))
    return Promise.resolve(
      en
        ? "There’s no extra reading for this card."
        : "Esta ficha no tiene lectura adicional.",
    );
  if (loadingArticles.has(key)) return loadingArticles.get(key);
  const pending = local("article", key)
    .then((result) => {
      if (result.status !== "ok")
        return en
          ? "Couldn’t reach Wikipedia. The guide is still available."
          : "Sin conexión a Wikipedia. La guía sigue disponible.";
      try {
        const data = JSON.parse(result.text);
        if (
          typeof data.text !== "string" ||
          !data.text.trim() ||
          data.title !== titles[key] ||
          !Number.isInteger(data.rev) ||
          data.rev < 1
        )
          return en
            ? "This article has changed. Open the source to read it."
            : "El artículo ha cambiado. Puedes abrir la fuente para revisarlo.";
        localStorage.setItem(
          "article4." + key,
          JSON.stringify({
            title: data.title,
            rev: data.rev,
            text: data.text.slice(0, 2500),
          }),
        );
        return "";
      } catch {
        return en
          ? "Couldn’t save the article."
          : "No se ha podido guardar la lectura.";
      }
    })
    .finally(() => loadingArticles.delete(key));
  loadingArticles.set(key, pending);
  return pending;
}
