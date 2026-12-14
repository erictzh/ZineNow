// Finding the font file behind a text box's font, so Export can embed it in the PDF.
//
// A browser draws text with fonts it already has; a PDF has to carry the font
// file. Two places have the bytes: fonts the user uploaded (kept for the project
// file) and the system fonts, which the browser only hands over through the Local
// Font Access API after the user allowed it ("Load Local System Fonts" in the
// font menu). Anything else (a web font, a font that wasn't loaded) has no
// file we can reach, so its text stays a picture.

import { base64ToArrayBuffer } from "./base64.js";
import { customFontStore } from "./customFonts.js";
import { isOnDemandFont, onDemandBytes } from "./onDemandFonts.js";

// A face's style name ("Bold Italic", "Regular", "Oblique"...) as { italic, weight }.
function parseStyle(style) {
  const words = (style || "regular").toLowerCase().replace(/[-_]/g, " ").split(/\s+/).filter(Boolean);
  const italic = words.some((w) => w === "italic" || w === "oblique");
  const rest = words.filter((w) => w !== "italic" && w !== "oblique");
  const weight = rest.length === 0 || (rest.length === 1 && ["regular", "normal", "roman", "book"].includes(rest[0])) ? "regular" : rest.join(" ");
  return { italic, weight };
}

// Fonts that ship with the app (SIL OFL), so their text can be real text without the user uploading anything.
const BUILT_IN = { "abril fatface": "AbrilFatface", "amatic sc": "AmaticSC", "anton": "Anton", "bangers": "Bangers", "bebas neue": "BebasNeue", "caveat": "Caveat", "comic neue": "ComicNeue", "cormorant garamond": "CormorantGaramond", "cousine": "Cousine", "dm serif display": "DMSerifDisplay", "dancing script": "DancingScript", "gelasio": "Gelasio", "ibm plex mono": "IBMPlexMono", "inter": "Inter", "jetbrains mono": "JetBrainsMono", "lobster": "Lobster", "lora": "Lora", "merriweather": "Merriweather", "montserrat": "Montserrat", "nunito": "Nunito", "open sans": "OpenSans", "oswald": "Oswald", "pacifico": "Pacifico", "permanent marker": "PermanentMarker", "playfair display": "PlayfairDisplay", "poppins": "Poppins", "press start 2p": "PressStart2P", "raleway": "Raleway", "roboto": "Roboto", "shadows into light": "ShadowsIntoLight", "space mono": "SpaceMono", "special elite": "SpecialElite" };
async function builtInBytes(family, bold, italic) {
  if (isOnDemandFont(family)) return onDemandBytes(family, bold, italic);
  const name = BUILT_IN[(family || "").toLowerCase()];
  if (!name) return null;
  try {
    const res = await fetch(`fonts/${name}-${bold ? 700 : 400}-${italic ? "italic" : "normal"}.ttf`);
    return res.ok ? await res.arrayBuffer() : null;
  } catch (err) { return null; }
}

// Can text in this font go into a PDF as real text? True for the fonts built into the app, the downloadable Chinese fonts,
// fonts kept in the project (uploaded or embedded), and, when given, the system fonts loaded through Local Font Access
// (`localFamilies`: a Set of lowercase family names). Anything else (Georgia, Courier New...) stays a picture.
export function isEmbeddableFamily(family, localFamilies) {
  const name = (family || "").toLowerCase();
  return Boolean(BUILT_IN[name]) || isOnDemandFont(family) || customFontStore.some((f) => f.family.toLowerCase() === name) || Boolean(localFamilies && localFamilies.has(name));
}

// One per Export: remembers the list of system fonts and the bytes already read.
export function createFontResolver() {
  let localFontsPromise = null;
  const bytesCache = new Map();

  // The system's font faces, only if the user has already allowed access (this never prompts).
  function localFonts() {
    if (!localFontsPromise) {
      localFontsPromise = (async () => {
        try {
          if (!("queryLocalFonts" in window) || !navigator.permissions || !navigator.permissions.query) return [];
          const state = await navigator.permissions.query({ name: "local-fonts" });
          return state.state === "granted" ? await window.queryLocalFonts() : [];
        } catch (err) {
          return [];
        }
      })();
    }
    return localFontsPromise;
  }

  // The exact face (family + bold + italic), or null. `key` names the face itself.
  async function lookup(family, bold, italic) {
    const key = `${family}|${bold ? "b" : ""}${italic ? "i" : ""}`;
    // A font file kept in the project (uploaded, or a system font embedded by an earlier save): the exact face if it has it.
    // An uploaded font is one file, so it only stands in for the regular style; an uploaded family does not fall back to this computer's fonts (a system font embedded earlier may: a style it does not carry is read from this computer).
    const exact = customFontStore.find((f) => f.family === family && Boolean(f.bold) === Boolean(bold) && Boolean(f.italic) === Boolean(italic));
    const keptUploaded = customFontStore.some((f) => f.family === family && f.source !== "system"); // an uploaded font is the family's only source
    if (exact) return { key, bytes: base64ToArrayBuffer(exact.data) };
    if (keptUploaded) return null;
    const own = await builtInBytes(family, bold, italic);
    if (own) return { key, bytes: own, whole: isOnDemandFont(family) }; // the Chinese font files are already trimmed; pdf-lib's subsetter garbles their large glyph tables, so they go in whole
    const wantWeight = bold ? "bold" : "regular";
    const faces = (await localFonts()).filter((f) => f.family.toLowerCase() === family.toLowerCase());
    const face = faces.find((f) => { const st = parseStyle(f.style); return st.italic === Boolean(italic) && st.weight === wantWeight; });
    if (face) {
      try { return { key, bytes: await (await face.blob()).arrayBuffer() }; } catch (err) { return null; }
    }
    return null;
  }

  // { key, bytes, whole?, fakeBold?, fakeItalic? } for the face a box needs (family + bold + italic), or null.
  // A font with no bold (or no italic) face is shown by the browser with a made-up (synthetic) bold or slant; the regular face is
  // returned with `fakeBold` / `fakeItalic` so the PDF can make the same (see makeBoldWidth / FAKE_ITALIC_SKEW below).
  async function find(family, bold, italic) {
    if (!family) return null;
    const cacheKey = `${family}|${bold ? "b" : ""}${italic ? "i" : ""}`;
    if (bytesCache.has(cacheKey)) return bytesCache.get(cacheKey);
    let found = null;
    const tries = [[Boolean(bold), Boolean(italic)]];
    if (bold) tries.push([false, Boolean(italic)]);
    if (italic) tries.push([Boolean(bold), false]);
    if (bold && italic) tries.push([false, false]);
    for (const [b, i] of tries) {
      const face = await lookup(family, b, i);
      if (face) { found = { ...face, fakeBold: Boolean(bold) && !b, fakeItalic: Boolean(italic) && !i }; break; }
    }
    bytesCache.set(cacheKey, found);
    return found;
  }

  return { find };
}
