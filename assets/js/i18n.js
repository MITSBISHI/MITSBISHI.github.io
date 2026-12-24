import { ENGLISH } from "./english.js";

export const RTL_LANGUAGES = ["ur", "ks", "sd"];

// Bodo (brx) and Manipuri (mni) are left out until their days, months and
// times of day are translated. Their files are in config/languages.
export const LANGUAGES = [
  "en", "gu", "hi", "bn", "te", "mr", "ta", "ur", "kn", "or",
  "pa", "as", "ml", "sa", "ks", "ne", "kok", "mai", "doi", "sd"
];

async function fetchDictionary(code) {
  if (code === "en") return ENGLISH;
  const r = await fetch(`config/languages/${code}.json`);
  if (!r.ok) throw new Error(`Could not load language: ${code}`);
  return await r.json();
}

/** Starts in English straight away. Call setLanguage to switch. */
export function createI18n() {
  let lang = "en";
  let dict = ENGLISH;
  let latestRequest = 0;

  return {
    t: (key) => dict[key] ?? ENGLISH[key] ?? key,
    /** The language that t(key) will come back in. */
    langOf: (key) => (key in dict ? lang : "en"),
    getLanguage: () => lang,
    getDirection: () => (RTL_LANGUAGES.includes(lang) ? "rtl" : "ltr"),

    /** Returns false, leaving the current language in place, if it cannot load. */
    async setLanguage(code) {
      const request = ++latestRequest;
      if (!LANGUAGES.includes(code)) return false;
      try {
        const next = await fetchDictionary(code);
        if (request !== latestRequest) return false;
        dict = next;
        lang = code;
        return true;
      } catch (e) {
        console.warn(e);
        return false;
      }
    }
  };
}
