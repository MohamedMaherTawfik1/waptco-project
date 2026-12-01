import { getLocale } from "@/lib/locale";
import { en } from "@/locales/ui.en";
import { ar } from "@/locales/ui.ar";

const catalogs = { en, ar };

/**
 * Converts a raw technical key (e.g., "overview.newEnquiries" or "common.saveChanges")
 * into a clean, human-readable Title Case fallback.
 * Ensures that even if a key is completely absent from translation files,
 * the user NEVER sees raw dot-notation code identifiers.
 *
 * @param {string} key
 * @returns {string}
 */
export function humanizeKey(key) {
  if (!key || typeof key !== "string") return "";
  // Extract the leaf segment if key is namespaced (e.g. "overview.newEnquiries" -> "newEnquiries")
  const leaf = key.includes(".") ? key.split(".").pop() : key;
  // Convert camelCase, PascalCase, kebab-case, snake_case to separated words
  return leaf
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[-_]/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

/**
 * @param {"en"|"ar"|string} locale
 * @param {string} key
 * @param {Record<string, string|number>|string|undefined} [vars]
 * @param {string} [fallback]
 */
export function translate(locale, key, vars, fallback) {
  if (!key || typeof key !== "string") return "";

  // Support t("key", "Default Fallback")
  let actualVars = vars;
  let actualFallback = fallback;
  if (typeof vars === "string" && fallback === undefined) {
    actualFallback = vars;
    actualVars = undefined;
  }

  const lang = locale === "ar" ? "ar" : "en";
  let text = catalogs[lang]?.[key];

  // If not found in active locale and active locale is Arabic, fallback to English
  if (text == null && lang !== "en") {
    text = catalogs.en?.[key];
  }

  // If still not found, use explicit fallback or clean humanized string
  if (text == null) {
    if (actualFallback != null && actualFallback !== "") {
      text = actualFallback;
    } else {
      text = humanizeKey(key);
    }
  }

  // Interpolate variables
  if (actualVars && typeof text === "string" && typeof actualVars === "object") {
    for (const [name, value] of Object.entries(actualVars)) {
      text = text.replaceAll(`{${name}}`, value == null ? "" : String(value));
    }
  }

  return text;
}

/** Read the active locale at call time (toasts, confirms). */
export function t(key, vars, fallback) {
  return translate(getLocale(), key, vars, fallback);
}

/** Translate a fixed enum label. API/filter values stay in English. */
export function statusLabel(locale, value) {
  if (value == null || value === "") return "";
  const key = `status.${value}`;
  const translated = translate(locale, key);
  return translated === key ? String(value) : translated;
}

/**
 * Prefer the active language on a `{en, ar}` value.
 * Does not change how forms save those fields.
 */
export function pickLocaleText(value, locale, fallback = "") {
  if (value == null || value === "") return fallback;
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return fallback;
  if (typeof value === "object") {
    if (locale === "ar") return value.ar || value.en || fallback;
    return value.en || value.ar || fallback;
  }
  return fallback;
}
