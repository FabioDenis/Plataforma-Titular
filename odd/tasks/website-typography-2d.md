# Etapa 2d — Typography of the outlet link in the card footer

Make the footer link (websiteText) typography configurable, with defaults that reproduce today's render exactly.
Branch `feat/website-typography-2d`, stacked on `feat/fonts-2e` (uses the grouped font catalog). One PR, description in Spanish.

## Specs

- **S1** — Feature: "2d. Tipografía del link del medio. Hoy el link del pie (websiteText) está fijo en font-mono 9.5px en mayúsculas. Agregá opcionales websiteFontFamily, websiteSize, websiteWeight, websiteUppercase, websiteColor. Sin tocar nada, se ve como hoy."
- **S2** — Compatibility: "Todo campo nuevo en tipos, en HermesTemplateCustomization ... es OPCIONAL y su valor por defecto reproduce exactamente el render y el comportamiento actual." "Las personalizaciones ya guardadas en Firestore (templateCustomizations, activeOfficialTemplateCustomization de cada identidad) tienen que seguir abriendo y viéndose igual que hoy." "Las 4 plantillas oficiales actuales (HERMES_OFFICIAL_TEMPLATES) se tienen que ver igual con sus valores por defecto."
- **S3** — UI placement: "Lo nuevo va dentro de lo que ya existe: en las pestañas actuales del editor (... Tipografía ...). Las opciones avanzadas van plegadas ("Más opciones") para que la pantalla no se llene."
- **S4** — Export: "La exportación PNG (src/utils/imageExportHelper.ts, html-to-image + src/utils/fontEmbed.ts) tiene que mostrar exactamente lo mismo que el preview, con las tipografías embebidas. Probá cada cambio visual exportando en los 4 formatos (instagram-feed, instagram-story, facebook-feed, square-post)."
- **S5** — Checks: "npm run lint y npm run test:unit pasan; agregá tests unitarios para la lógica pura nueva (parsers, defaults, cálculos) y sumalos al script test:unit."

## Tasks

| ID | Specs | Route | Commit |
|---|---|---|---|
| T1 | S1-S5 | worker — optional customization fields, canvas footer render, Tipografía "Más opciones" controls, pure defaults + tests | (this commit) |

## Log

- **L1** (user): "okey, sigamos con el bloque 2" — next sub-PR in the recommended order (2e → 2d → 2a → 2b → 2c → 2f); 2e part 1 is ready locally on `feat/fonts-2e`, not pushed.
- **L2** (evidence): default link unchanged (classes `font-mono text-[9.5px] tracking-wide uppercase`, no style attribute; computed monospace 9.5px weight 500 uppercase white/90). In the browser, link set to Roboto Slab 13px Bold #F5B700 without uppercase: preview and exported PNGs (IG Feed 1080x1350, IG Story 1080x1920, FB Feed 1080x1350, Cuadrado 1080x1080) show it. "Restablecer" returns to the default look. Decisions: a custom color is fully opaque (default stays white/90); weights offered 300-900. lint OK, test:unit 162/162.
