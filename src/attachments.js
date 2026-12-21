import { en } from "./locale";
import { crop } from "./framing";
import { identify } from "./guide";
import { matchPhoto } from "./field";
import { considerPet } from "./pets";

// Re-encode pixels only, preserving the full frame. Bound each image before
// crossing the Android bridge, including for comparison of three sightings.
function scene(image, w, h) {
  const canvas = document.createElement("canvas");
  for (const size of [1152, 896, 704, 512, 384]) {
    const scale = Math.min(1, size / Math.max(w, h));
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const url = canvas.toDataURL("image/jpeg", 0.86);
    if (url.startsWith("data:image/jpeg;") && url.length <= 225000) return url;
  }
  throw Error(
    en ? "Couldn’t prepare the photo." : "No se pudo preparar la foto.",
  );
}
export async function albumScene(src) {
  if (!src) return null;
  const image = new Image();
  image.src = src;
  await image.decode();
  return scene(image, image.naturalWidth, image.naturalHeight);
}
// Keep originals out of the conversation store and the network bridge.
export async function readAttachment(file, type) {
  if (type === "text") {
    if (
      !/\.(txt|md)$/i.test(file.name) &&
      !/^text\/(plain|markdown|x-markdown)$/.test(file.type)
    )
      throw Error(
        en ? "Choose a TXT or MD file." : "Elige un archivo TXT o MD.",
      );
    if (file.size > 128 * 1024)
      throw Error(
        en ? "The note is larger than 128 KB." : "La nota supera los 128 KB.",
      );
    let text;
    try {
      text = new TextDecoder("utf-8", { fatal: true })
        .decode(await file.arrayBuffer())
        .trim();
    } catch {
      throw Error(
        en ? "Save the note as UTF-8." : "Guarda la nota en formato UTF-8.",
      );
    }
    if (!text || text.includes("\0"))
      throw Error(
        en
          ? "I couldn’t find any readable text in this note."
          : "No encuentro texto legible en la nota.",
      );
    return { type, text, label: file.name.slice(0, 100) };
  }
  if (file.size > 20 * 1024 * 1024)
    throw Error(
      en ? "The photo is larger than 20 MB." : "La foto supera los 20 MB.",
    );
  if (!/^image\/(jpeg|png|webp|avif|heif|heic)$/i.test(file.type))
    throw Error(
      en
        ? "Choose a JPG, PNG or WebP photo."
        : "Elige una foto JPG, PNG o WebP.",
    );
  let image;
  try {
    image = await createImageBitmap(file);
    const { width: w, height: h } = image;
    return {
      type,
      label: en ? "Photo" : "Foto",
      thumb: crop(image, w, h, 220),
      jpeg: crop(image, w, h, 720),
      scene: window.Field?.onlineAvailable?.() ? scene(image, w, h) : undefined,
    };
  } catch {
    throw Error(
      en
        ? "I couldn’t open the photo. Try a JPG."
        : "No he podido abrir la foto. Prueba con un JPG.",
    );
  } finally {
    image?.close();
  }
}

// The scanner and chat share the Android callback. Reserve a separate range
// so a cancelled request can never resolve a newer question or a scan.
let next = 1_000_000_000;
const requests = new Map();
export function acceptPhotoReply(id, scores, extra, visual, pet) {
  if (id <= 1_000_000_000) return false;
  const finish = requests.get(id);
  if (finish) {
    try {
      const match = matchPhoto(
        scores,
        extra || {},
        visual,
        scores ? identify(scores) : null,
      );
      finish(considerPet(match, pet, visual || []).choice || null);
    } catch {
      finish();
    }
  }
  return true;
}
export function identifyPhoto(jpeg, signal) {
  return new Promise((resolve) => {
    if (!window.Brizna?.detect || signal.aborted) return resolve();
    const id = ++next;
    const stop = () => finish();
    const timer = setTimeout(stop, 12500);
    function finish(card) {
      clearTimeout(timer);
      requests.delete(id);
      signal.removeEventListener("abort", stop);
      resolve(card);
      window.Brizna?.finishScan?.();
    }
    requests.set(id, finish);
    signal.addEventListener("abort", stop, { once: true });
    try {
      window.Brizna.detect(jpeg.split(",")[1], id);
    } catch {
      stop();
    }
  });
}
