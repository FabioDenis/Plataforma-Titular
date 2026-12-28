# Brand strip ("zócalo") owned by the identity

Branch `feat/brand-strip`. Replaces the first version (commit 54d9814), where the strip lived in the template customization. Never released, so no migration.

## Specs

- **S1** — "deberia tener mas opciones de edicion, tomar la identidad del medio, nombre logo y jugar con eso".
- **S2** — "el que esta actualmente es iogual a la referencia y justamente es lo q no quiere, que sea igual": remove the `diagonals` and `dots` ornaments and any look of orange diagonals with dots on white.
- **S3** — "agreguemos el zocalo como opcion en identidad, en la generacion solo dejemos para activarlo o no, pero que la carga del zocalo edicion y modificacion quede en la identidad".
- **S4** — Data: optional `brandStrip?: BrandStripFields` on `OrganizationIdentity` (src/types.ts). Remove the fields from `HermesTemplateCustomization`. Invalid stored values fall back to defaults. Off by default: without it every card renders as today.
- **S5** — Styles, all drawn from the outlet name, logo, `visual.primaryColor` and `visual.secondaryColor`: `solid` (full primary band), `split` (secondary block with the logo, primary block with name and link), `cut` (as split with one slanted edge), `echo` (the name repeated large, tone on tone, behind the content), `minimal` (light band with a thick primary line on top), `wave` (curved top edge in two tones), `capsule` (rounded floating pill, transparent around).
- **S6** — Options: style; three colors (background, accent, text; text automatic by default, readable); show logo, light tile behind the logo, show name (editable text), show link (editable text); alignment left / center / spread; uppercase; height; upload own image (existing `readStripImage`); reset.
- **S7** — Identity section: new tab "Zócalo" with the controls and a live preview card, saved through `onUpdateIdentity`. Text and color inputs must not write to Firestore on every keystroke: edit a local draft and save with a button "Guardar zócalo". A switch sets whether new cards show it.
- **S8** — Generator (desktop and phone): the "Zócalo" tool only has the switch "Mostrar zócalo" (initial value from the identity, applies to the open card) and, when the identity has none, a line telling to create it in Identidad → Zócalo.
- **S9** — UI copy in Rioplatense Spanish. Exported PNG equals the preview; Safari draws `<img>` separately (src/utils/imageExportHelper.ts), so use plain CSS / inline SVG and `<img>` only for logo and own image, never under other content.

## Tasks

| ID | Specs | Route | Commit |
|---|---|---|---|
| T1 | S1-S9 | gentle-ai-worker; corrections inline by the parent | the commit that adds this line |

## Log

- **L1** (user): "bien, me gusta, deberia tener mas opciones de edicion, tomar la identidad del medio, nombre logo y jugar con eso / el que esta actualmente es iogual a la referencia y justamente es lo q no quiere, que sea igual, otra cosa agreguemos el zocalo como opcion en identidad, en la generacion solo dejemos para activarlo o no, pero que la carga del zocalo edicion y modificacion quede en la identidad"
- **L2** (evidence): built by the worker; `npm run lint`, 296 unit tests and the frontend build pass. The seven styles and an own image were exported in Chrome and Playwright WebKit and match the preview. Parent corrections: a saved strip shows by default, the preview fits the window, the capsule sits inside the card panel, and `corner-*` styles are left out of the export because recent Safari lost every rounded corner. Not exercised: saving to Firestore and the generator switch with a saved strip (local uses the production database).
