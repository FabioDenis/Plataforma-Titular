# Etapa 2e (part 2) — Text adjustments for headline and subtitle, own font for the category

Optional line height, letter spacing, uppercase and italic for the headline and the subtitle, plus an optional font for the category. Defaults reproduce today's render exactly.
Branch `feat/text-adjustments-2e` (from `main` 14cb088, which has 2e part 1 and 2d). One PR, description in Spanish, no screenshots.

## Specs

- **S1** — Feature: "Ajustes nuevos opcionales para titular y bajada: interlineado, espaciado entre letras, mayúsculas, cursiva. Tipografía propia opcional para la categoría."
- **S2** — Compatibility: "Todo campo nuevo en tipos, en HermesTemplateCustomization ... es OPCIONAL y su valor por defecto reproduce exactamente el render y el comportamiento actual." "Las personalizaciones ya guardadas en Firestore (templateCustomizations, activeOfficialTemplateCustomization de cada identidad) tienen que seguir abriendo y viéndose igual que hoy." "Las 4 plantillas oficiales actuales (HERMES_OFFICIAL_TEMPLATES) se tienen que ver igual con sus valores por defecto."
- **S3** — UI: "Lo nuevo va dentro de lo que ya existe: en las pestañas actuales del editor (... Tipografía ...). Las opciones avanzadas van plegadas ("Más opciones") para que la pantalla no se llene."
- **S4** — Export: "La exportación PNG ... tiene que mostrar exactamente lo mismo que el preview, con las tipografías embebidas. Probá cada cambio visual exportando en los 4 formatos (instagram-feed, instagram-story, facebook-feed, square-post)." "useFitScale y el line-clamp tienen que seguir funcionando" (stated for 2a; applies equally to line height/letter spacing on the headline).
- **S5** — Checks: "npm run lint y npm run test:unit pasan; agregá tests unitarios para la lógica pura nueva (parsers, defaults, cálculos) y sumalos al script test:unit."

## Tasks

| ID | Specs | Route | Commit |
|---|---|---|---|
| T1 | S1-S5 | worker — optional fields, canvas render, Tipografía "Más opciones" controls, pure helpers + tests | (this commit) |

## Log

- **L1** (user): "continua con el bloque" — next sub-PR after 2e part 1 (#12) and 2d (#13/#14), both merged and deployed to production on 2026-12-14.
- **L2** (decision, from 2e part 1 review R3-001): the card must never render a font face the browser would synthesize (faux bold) because the PNG export may not reproduce it; the same rule applies to italic (faux oblique) — only offer italic where the font's italic face is loaded, or load it.
- **L3** (user preference): PRs go without screenshots; visual preview-vs-PNG checks stay part of verification.
- **L4** (evidence): defaults unchanged (headline line-height 1.18, letter-spacing -0.025em, no uppercase/italic; subtitle 1.375; category font as today). Browser check: headline Montserrat 800 with line-height 1.4, letter-spacing 0.08em, uppercase and real italic; category "Política" in Anton 400 (no faux bold). Exported PNGs in IG Feed 1080x1350, IG Story 1080x1920, FB Feed 1080x1350 and Cuadrado 1080x1080 match the preview. "Restablecer" restores today's values. lint OK, test:unit 178/178. Pending user decision: load more italic faces (Inter italic would fix today's faux italic in "Noticia breve", but changes how that template looks).
- **L5** (user decision): "Sí, cargar la cursiva de Inter". index.html now loads Inter italic 300-900; the catalog declares it (test pins link vs catalog; RED observed before the link change). Browser: `document.fonts.check('italic 400 20px "Inter"')` is true, so "Noticia breve" renders a real italic subtitle instead of a synthesized one. lint OK, test:unit 179/179.
