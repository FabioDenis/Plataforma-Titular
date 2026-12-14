# Etapa 2e (part 1) — Fonts: Roboto Slab bug and more fonts in the selector

Fix the Roboto Slab loading bug and offer more fonts, grouped Sans / Serif / Display. Text adjustments of 2e (line height, letter spacing, uppercase, italic, category font) are a later PR.
Branch `feat/fonts-2e` (from `main`). One PR, description in Spanish.

## Specs

- **S1** — Bug: "'Roboto Slab' está en AVAILABLE_FONTS pero no se carga en el <link> de Google Fonts de index.html."
- **S2** — Fonts: "Sumá a AVAILABLE_FONTS las que ya se cargan en index.html y no se ofrecen (Anton, Bebas Neue, Oswald, Archivo, Raleway, Lato, Roboto, DM Sans, Manrope) y 2 o 3 serif editoriales nuevas (por ejemplo Lora, Libre Baskerville, Source Serif 4) agregándolas al link. Agrupalas en el selector por "Sans / Serif / Display"." Instrument Sans is also loaded and not offered; include it.
- **S3** — Export: "Verificá que fontEmbed.ts las embeba al exportar (hay tests en fontEmbed.test.ts)." and "La exportación PNG ... tiene que mostrar exactamente lo mismo que el preview, con las tipografías embebidas."
- **S4** — Compatibility: "Las 4 plantillas oficiales actuales (HERMES_OFFICIAL_TEMPLATES) se tienen que ver igual con sus valores por defecto." and "Las personalizaciones ya guardadas en Firestore ... tienen que seguir abriendo y viéndose igual que hoy." Existing font ids must keep working unchanged.
- **S5** — Checks: "npm run lint y npm run test:unit pasan; agregá tests unitarios para la lógica pura nueva ... y sumalos al script test:unit."

## Tasks

| ID | Specs | Route | Commit |
|---|---|---|---|
| T1 | S1-S5 | worker — index.html, AVAILABLE_FONTS + grouping, selector UI, fontEmbed tests | 6d9c21b |
| T2 | S2-S5 | worker — fix review advisories R2-001..R2-004, R3-001, R3-002 (see L5) | (this commit) |

## Log

- **L1** (user): "Lo que encontré en el código / El bug de 2e: el editor ofrece Roboto Slab, pero esa fuente no se carga en index.html. ... Fuentes que se cargan y nadie puede elegir ... esto lo podemos resolver?" → chose "Solo 2e ahora (bug + fuentes)" ("Un PR chico; después seguimos con la línea y la posición arriba en sus PRs").
- **L2** (brief, 2e verbatim): "2e. Más tipografías y más ajustes de texto. Bug a corregir: 'Roboto Slab' está en AVAILABLE_FONTS pero no se carga en el <link> de Google Fonts de index.html. Sumá a AVAILABLE_FONTS las que ya se cargan en index.html y no se ofrecen (Anton, Bebas Neue, Oswald, Archivo, Raleway, Lato, Roboto, DM Sans, Manrope) y 2 o 3 serif editoriales nuevas (por ejemplo Lora, Libre Baskerville, Source Serif 4) agregándolas al link. Agrupalas en el selector por "Sans / Serif / Display". Verificá que fontEmbed.ts las embeba al exportar (hay tests en fontEmbed.test.ts). Ajustes nuevos opcionales para titular y bajada: interlineado, espaciado entre letras, mayúsculas, cursiva. Tipografía propia opcional para la categoría." (the text adjustments are deferred to the next PR).
- **L3** (evidence): AVAILABLE_FONTS (src/data/hermesOfficialTemplates.ts:336) offers Montserrat, Inter, Poppins, Merriweather, Playfair Display, Roboto Slab. index.html loads Instrument Sans, DM Sans, Manrope, Anton, Archivo, Bebas Neue, Inter, Lato, Merriweather, Montserrat, Oswald, Playfair Display, Poppins, Roboto, Raleway — no Roboto Slab.
- **L5** (user): "corregilo" — fix all advisories of the 2e native review:
  - R2-001 (src/utils/fonts.ts:8): `FontOption.category` typed `FontCategory | string` collapses to `string`; category typos are not caught.
  - R2-002 (src/data/hermesOfficialTemplates.ts:340): AVAILABLE_FONTS duplicates the `FontOption` shape inline instead of reusing it.
  - R2-003 (src/utils/fontEmbed.test.ts:73): OFFERED_FAMILIES re-implements family-name parsing instead of using `primaryFontFamily`.
  - R2-004 (HermesUnifiedEditorControls.tsx:523-531): the 'Fuente guardada' option is a `<button>` with no onClick, styled as interactive.
  - R3-001 (hermesOfficialTemplates.ts:357-358): Anton and Bebas Neue ship only a 400 face (index.html loads only that), yet the headline weight control can request heavier weights; the preview may synthesize faux bold and the PNG export may not, breaking "export identical to preview".
  - R3-002 (HermesUnifiedEditorControls.tsx:521-533): after picking a listed font, the saved out-of-list font disappears and cannot be re-selected in that session.
- **L4** (evidence): Google Fonts accepts the new link (HTTP 200; faces for Roboto Slab, Lora, Libre Baskerville, Source Serif 4, Anton, Bebas Neue, Oswald). In local with real login: selector shows Sans / Serif / Display with 19 fonts; exported PNGs keep the chosen font embedded — Roboto Slab (IG Feed 1080x1350), Anton (IG Story 1080x1920), Lora (FB Feed 1080x1350), Source Serif 4 (Cuadrado 1080x1080). The editor does not persist customizations (only the templates gallery saves), so the checks touched no stored data. lint OK, test:unit 144/144, build OK.
- **L6** (evidence): advisories fixed. Per-font weights match the index.html link (tested); unavailable weights are disabled in the editor; picking a font without the current weight moves to the nearest one using CSS font-matching tie-breaking (keeps the Merriweather template category at its current face); the canvas never renders a weight lighter face as faux bold. Browser check: Black + Anton → Regular selected, other weights disabled, headline 400; exported PNG 1080x1350 shows Anton's real face. lint OK, test:unit 152/152.
