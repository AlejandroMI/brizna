import { catalogEnglish } from "./catalogEnglish";
import { uiEnglish } from "./uiEnglish";

const valid = (code) => code === "en" || code === "es";
function preference() {
  if (typeof window === "undefined") return "system";
  let saved;
  try {
    saved = window.localStorage.briznaLanguage;
  } catch {}
  if (window.Field?.languageSetting) {
    const current = window.Field.languageSetting(valid(saved) ? saved : "");
    if (saved) {
      try {
        window.localStorage.removeItem("briznaLanguage");
      } catch {}
    }
    return valid(current) ? current : "system";
  }
  return valid(saved) ? saved : "system";
}
export const language = preference();
const effective =
  language === "system" && typeof window !== "undefined"
    ? window.Field?.deviceLanguage?.() || "es"
    : language;
export const en = /^en($|[-_])/i.test(effective);
export function changeLanguage(code) {
  if (!valid(code) && code !== "system") return false;
  try {
    if (window.Field?.changeLanguage) return window.Field.changeLanguage(code);
    if (code === "system") window.localStorage.removeItem("briznaLanguage");
    else window.localStorage.briznaLanguage = code;
    window.location.reload();
    return true;
  } catch {
    return false;
  }
}
export const tr = (text) =>
  en && typeof text === "string"
    ? Object.prototype.hasOwnProperty.call(catalogEnglish, text)
      ? catalogEnglish[text]
      : Object.prototype.hasOwnProperty.call(uiEnglish, text)
        ? uiEnglish[text]
        : text
    : text;
if (typeof document !== "undefined" && document.documentElement)
  document.documentElement.lang = en ? "en" : "es";
