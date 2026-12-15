# Etapa 2c — Social handles on the card

The outlet's social accounts (Instagram reuses instagramHandle; plus Facebook, X, TikTok, YouTube, WhatsApp/channel) stored in the identity and optionally shown on the card footer with inline SVG icons.
Branch `feat/social-handles-2c` (from `main` 3249f3c). One PR against `main`, description in Spanish, no screenshots.

## Specs

- **S1** — Identity data: "En la identidad del medio (OrganizationIdentity en src/types.ts, editable en IdentitySection.tsx) agregá un campo opcional socialHandles (Instagram ya existe como instagramHandle: reutilizalo) para Facebook, X, TikTok, YouTube, WhatsApp/canal."
- **S2** — Card: "En el editor: interruptor "Mostrar redes", elegir cuáles, estilo "ícono + usuario" o "solo íconos", y ubicación (pie de la placa, junto al link)."
- **S3** — Export: "Íconos como SVG inline para que salgan en el PNG (lucide tiene Instagram, Facebook y YouTube; para X y TikTok usá SVG propios simples)." "La exportación PNG ... tiene que mostrar exactamente lo mismo que el preview ... Probá cada cambio visual exportando en los 4 formatos."
- **S4** — Compatibility: "Todo campo nuevo en tipos ... es OPCIONAL y su valor por defecto reproduce exactamente el render y el comportamiento actual." "Las personalizaciones ya guardadas en Firestore ... tienen que seguir abriendo y viéndose igual que hoy." "Las 4 plantillas oficiales ... se tienen que ver igual con sus valores por defecto." "Si tocás Firestore, actualizá firestore.rules y sus tests."
- **S5** — Checks: "npm run lint y npm run test:unit pasan; agregá tests unitarios para la lógica pura nueva (parsers, defaults, cálculos) y sumalos al script test:unit."

## Tasks

| ID | Specs | Route | Commit |
|---|---|---|---|
| T1 | S1-S5 | worker — identity field + IdentitySection inputs, handle normalization + tests, card footer render with SVG icons, editor controls | (this commit) |

## Log

- **L1** (user): "si" — start 2c after 2b (#17), merged and deployed.
- **L2** (user preference): PRs go without screenshots; preview-vs-PNG checks stay part of verification.
- **L3** (decision): HermesTemplatesGallery.tsx (the editor that persists template customizations) also receives the identity's handles so the option can be saved in the template (2 lines).
- **L4** (evidence): unset fields render the same markup as the base (48/48 static renders). Browser check with the test identity (Instagram @tumedio only; no test handles were saved to production): "Ícono + usuario" in the footer exported in IG Feed 1080x1350, IG Story 1080x1920, FB Feed 1080x1350 and Cuadrado 1080x1080 with the inline SVG icon, matching the preview; "Solo íconos" + "Junto al link" puts the icon beside the link. "Restablecer" removes the handles from the card. Multi-network wrapping was covered by static renders, not by a browser export. lint OK, test:unit 237/237.
