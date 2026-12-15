# Etapa 2b — More graphic elements on the card

Line style/length/position, vertical accent bar, card frame and an optional highlighted tag (badge), all optional and off by default so every card renders as today.
Branch `feat/graphic-elements-2b` (from `main` 2031b11). One PR against `main`, description in Spanish, no screenshots.

## Specs

- **S1** — Feature: "2b. Más elementos gráficos (no solo la línea y su grosor). Hoy existen showDividerLine y dividerLineThickness. Sumá, todo opcional y apagado por defecto:"
- **S2** — Line: "Línea: estilo (sólida, doble, punteada), largo (corta como hoy, media, ancho completo) y posición (arriba del titular como hoy, debajo del titular o arriba del pie)."
- **S3** — Accent bar: "Barra de acento vertical al costado del bloque de texto."
- **S4** — Frame: "Marco/borde de la placa (grosor y color)."
- **S5** — Tag: "Etiqueta destacada opcional con texto editable (por ejemplo "ÚLTIMO MOMENTO", "EXCLUSIVO", "EN VIVO") con estilo de badge."
- **S6** — UI simplicity: "Mantené una lista corta y clara; cada elemento con un interruptor y 1 o 2 ajustes." "Lo nuevo va dentro de lo que ya existe: en las pestañas actuales del editor ... Las opciones avanzadas van plegadas ("Más opciones") para que la pantalla no se llene."
- **S7** — Compatibility: "Todo campo nuevo ... es OPCIONAL y su valor por defecto reproduce exactamente el render y el comportamiento actual." "Las personalizaciones ya guardadas en Firestore ... tienen que seguir abriendo y viéndose igual que hoy." "Las 4 plantillas oficiales actuales ... se tienen que ver igual con sus valores por defecto."
- **S8** — Export: "La exportación PNG ... tiene que mostrar exactamente lo mismo que el preview ... Probá cada cambio visual exportando en los 4 formatos."
- **S9** — Checks: "npm run lint y npm run test:unit pasan; agregá tests unitarios para la lógica pura nueva (parsers, defaults, cálculos) y sumalos al script test:unit."

## Tasks

| ID | Specs | Route | Commit |
|---|---|---|---|
| T1 | S1-S9 | worker — optional fields, pure style helpers + tests, canvas render, editor controls | (this commit) |

## Log

- **L1** (user): "bien segui con eso" — continue with 2b after 2e part 2 (#15) and 2a (#16), both merged and deployed.
- **L2** (user preference): PRs go without screenshots; preview-vs-PNG checks stay part of verification.
- **L3** (evidence): defaults keep today's divider (editorial 3px #2563eb, breaking 4px #dc2626, minimal hidden, magazine 3px #d97706; 48px wide, above the headline). Browser check with all elements on (double line, full width, below the headline; accent bar; frame; tag "EXCLUSIVO"): exported PNGs in IG Feed 1080x1350, IG Story 1080x1920, FB Feed 1080x1350 and Cuadrado 1080x1080 match the preview; the square text block fits. "Restablecer" removes the tag and returns the line to 3px x 48px above the headline. lint OK, test:unit 217/217. Placements: accent bar left (right for right-aligned text), tag above the category inside the text panel, frame drawn inside the card bounds.
