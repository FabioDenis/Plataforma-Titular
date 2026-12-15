# Etapa 2a — Highlight words in the headline and subtitle

Let the user highlight one or more words of the headline (and subtitle) with a different style. Stored as a simple marker in the text that never shows in the card or the PNG.
Branch `feat/highlight-words-2a`, stacked on `feat/text-adjustments-2e` (PR #15, not merged yet; same canvas/editor files). One PR, description in Spanish, no screenshots.

## Specs

- **S1** — Feature: "2a. Remarcar texto por separado. Poder resaltar una o varias palabras del titular (y de la bajada) con un estilo distinto al resto."
- **S2** — Interaction and storage: "En el campo de titular del editor: el usuario selecciona palabras y toca "Resaltar" (y "Quitar resaltado"). Internamente se guarda con un marcador simple en el texto (por ejemplo [[palabras]]), que nunca se ve en la placa ni en el PNG."
- **S3** — Styles: "Estilos de resaltado (en customization, opcionales): highlightStyle = color de texto | fondo tipo marcador | subrayado grueso, más highlightColor (por defecto el primaryColor)."
- **S4** — Parser and fitting: "Escribí el parser como función pura en src/utils/ con tests. useFitScale y el line-clamp tienen que seguir funcionando con los spans."
- **S5** — Default: "Los titulares que genera la IA llegan sin marcadores, así que nada cambia si el usuario no resalta."
- **S6** — Compatibility and export: "Todo campo nuevo ... es OPCIONAL y su valor por defecto reproduce exactamente el render y el comportamiento actual." "Las 4 plantillas oficiales actuales ... se tienen que ver igual con sus valores por defecto." "La exportación PNG ... tiene que mostrar exactamente lo mismo que el preview ... Probá cada cambio visual exportando en los 4 formatos."
- **S7** — Checks: "npm run lint y npm run test:unit pasan; agregá tests unitarios para la lógica pura nueva (parsers, defaults, cálculos) y sumalos al script test:unit."

## Tasks

| ID | Specs | Route | Commit |
|---|---|---|---|
| T1 | S1-S7 | worker — marker parser + tests, canvas spans, editor Resaltar/Quitar resaltado, highlight style fields | (this commit) |

## Log

- **L1** (user): "si arranca" — start 2a after 2e part 2 (PR #15).
- **L2** (user preference): PRs go without screenshots; preview-vs-PNG checks stay part of verification.
- **L3** (constraint): the marker must never leak into exported text other than the card — check every place the headline/subtitle text is used (captions copy, history list titles, CSV/stats if any, alt text, file names) and strip markers there too.
- **L4** (evidence): browser check with a real selection in the headline field: "Resaltar" turned "Milei llegó a Miami para participar del G20" into "Milei llegó a [[Miami para participar]] del G20"; the card shows no brackets; Color style uses the primary color. Marcador exported in IG Feed 1080x1350, IG Story 1080x1920, FB Feed 1080x1350 and Cuadrado 1080x1080: the background wraps across lines exactly as in the preview; Subrayado (Feed) draws the thick bar on both lines. "Quitar resaltado" removes the whole highlight and the headline renders as plain text with no spans. lint OK, test:unit 197/197.
