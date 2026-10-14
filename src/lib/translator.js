// Multilingual Translation Service for Admin Portal
// Translates content to Spanish (es), French (fr), Portuguese (pt), and Catalan (ca).

const cache = new Map();

export const SUPPORTED_LANGUAGES = [
  { code: "es", label: "Spanish", flag: "🇪🇸", storeCode: "ESP" },
  { code: "fr", label: "French", flag: "🇫🇷", storeCode: "FRA" },
  { code: "pt", label: "Portuguese", flag: "🇵🇹", storeCode: "PORT" },
  { code: "ca", label: "Catalan", flag: "🇦🇩", storeCode: "CAT" },
];

export function normalizeLangCode(lang) {
  if (!lang) return "en";
  const l = String(lang).trim().toLowerCase();
  if (l === "esp" || l === "spanish" || l === "es") return "es";
  if (l === "fra" || l === "french" || l === "fr") return "fr";
  if (l === "port" || l === "portuguese" || l === "pt") return "pt";
  if (l === "cat" || l === "catalan" || l === "ca") return "ca";
  return "en";
}

async function fetchFromGoogleSingle(text, targetLang, sourceLang = "en") {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sourceLang}&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
  if (!res.ok) throw new Error(`Google Single failed with ${res.status}`);
  const data = await res.json();
  if (Array.isArray(data) && Array.isArray(data[0])) {
    const translated = data[0].map(part => part && part[0] ? part[0] : "").join("");
    if (translated) return translated;
  }
  throw new Error("Invalid response format from Google Single");
}

async function fetchFromClients5(text, targetLang, sourceLang = "en") {
  const url = `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=${sourceLang}&tl=${targetLang}&q=${encodeURIComponent(text)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
  if (!res.ok) throw new Error(`Clients5 failed with ${res.status}`);
  const data = await res.json();
  if (Array.isArray(data) && data[0]) {
    const v = data[0];
    if (typeof v === "string") return v;
    if (Array.isArray(v) && typeof v[0] === "string") return v[0];
  }
  throw new Error("Invalid response format from Clients5");
}

async function fetchFromMyMemory(text, targetLang, sourceLang = "en") {
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${sourceLang}|${targetLang}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
  if (!res.ok) throw new Error(`MyMemory failed with ${res.status}`);
  const data = await res.json();
  if (data?.responseData?.translatedText) {
    const txt = data.responseData.translatedText;
    if (!txt.toUpperCase().includes("QUERY LENGTH LIMIT") && !txt.toUpperCase().includes("MYMEMORY WARNING")) {
      return txt;
    }
  }
  throw new Error("MyMemory translation error or quota exceeded");
}

export async function translateText(text, targetLang, sourceLang = "en") {
  if (!text || typeof text !== "string") return text || "";
  const trimmed = text.trim();
  if (!trimmed) return "";

  const target = normalizeLangCode(targetLang);
  if (target === "en") return trimmed;

  const cacheKey = `${sourceLang}:${target}:${trimmed}`;
  if (cache.has(cacheKey)) {
    return cache.get(cacheKey);
  }

  // If text is very long, split into chunks by newlines
  if (trimmed.length > 500 && trimmed.includes("\n")) {
    const paragraphs = trimmed.split(/\r?\n/);
    const translatedParas = [];
    for (const para of paragraphs) {
      if (!para.trim()) {
        translatedParas.push("");
      } else {
        const trans = await translateText(para, target, sourceLang);
        translatedParas.push(trans);
      }
    }
    const result = translatedParas.join("\n");
    cache.set(cacheKey, result);
    return result;
  }

  // Multi-provider attempt
  const providers = [fetchFromGoogleSingle, fetchFromClients5, fetchFromMyMemory];
  for (const provider of providers) {
    try {
      const translated = await provider(trimmed, target, sourceLang);
      if (translated && typeof translated === "string" && translated.trim()) {
        cache.set(cacheKey, translated.trim());
        return translated.trim();
      }
    } catch {
      // Continue to next provider
    }
  }

  return trimmed;
}

export async function translateTour(tourData, targetLang) {
  const target = normalizeLangCode(targetLang);
  if (target === "en") {
    return {
      title: tourData.title || "",
      city: tourData.city || tourData.destination || "",
      destination: tourData.city || tourData.destination || "",
      description: tourData.description || "",
      highlights: tourData.highlights || [],
      seo_title: tourData.seo_title || null,
      seo_description: tourData.seo_description || null,
    };
  }

  const [title, city, description, seo_title, seo_description] = await Promise.all([
    tourData.title ? translateText(tourData.title, target) : Promise.resolve(""),
    (tourData.city || tourData.destination)
      ? translateText(tourData.city || tourData.destination, target)
      : Promise.resolve(""),
    tourData.description ? translateText(tourData.description, target) : Promise.resolve(""),
    tourData.seo_title ? translateText(tourData.seo_title, target) : Promise.resolve(null),
    tourData.seo_description ? translateText(tourData.seo_description, target) : Promise.resolve(null),
  ]);

  let highlights = [];
  if (Array.isArray(tourData.highlights) && tourData.highlights.length > 0) {
    highlights = await Promise.all(
      tourData.highlights.map(h => {
        const str = typeof h === "string" ? h : h?.label || h?.title || "";
        return str ? translateText(str, target) : Promise.resolve("");
      })
    );
  }

  return {
    title,
    city,
    destination: city,
    description,
    highlights: highlights.filter(Boolean),
    seo_title,
    seo_description,
  };
}

export async function translateTourAllLanguages(tourData, onProgress) {
  const languages = ["es", "fr", "pt", "ca"];
  const results = {};

  for (let i = 0; i < languages.length; i++) {
    const lang = languages[i];
    if (onProgress) {
      onProgress(lang, i + 1, languages.length);
    }
    try {
      results[lang] = await translateTour(tourData, lang);
    } catch {
      results[lang] = {
        title: tourData.title || "",
        city: tourData.city || tourData.destination || "",
        destination: tourData.city || tourData.destination || "",
        description: tourData.description || "",
        highlights: tourData.highlights || [],
        seo_title: tourData.seo_title || null,
        seo_description: tourData.seo_description || null,
      };
    }
  }

  return results;
}
