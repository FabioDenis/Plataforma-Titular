# Etapa 1 — Captions in three lengths (short, medium, long)

Instagram and Facebook captions in three lengths. Short comes in the same /api/generate-posts call; long is generated on demand (user decision: option B).
Branch `feat/caption-lengths` (from `main`). One PR for this stage, description in Spanish.

## Specs

- **S1** — Compatibility: "No cambies ni borres campos existentes del JSON de /api/generate-posts (feed, story, instagram.caption, facebook.caption, hashtags, etc.). Solo agregá." and "Todo campo nuevo en tipos ... o en el JSON de Gemini es OPCIONAL y su valor por defecto reproduce exactamente el render y el comportamiento actual." Also: "instagram.caption y facebook.caption se siguen llenando con la versión media."
- **S2** — Field: "Agregá al schema un campo opcional, por ejemplo captionLengths: { instagram: { short, medium, long }, facebook: { short, medium, long } }." `medium` is the existing caption (copied server-side, not requested twice from Gemini).
- **S3** — Lengths: "Corto: 1 o 2 oraciones con el dato principal (aprox. hasta 280 caracteres)." "Medio: 2 o 3 párrafos breves (aprox. 500–700 caracteres). Es el estilo de hoy." "Largo: 4 a 6 párrafos con más contexto tomado SOLO del texto fuente (aprox. 1000–1500 caracteres)." "Los tres respetan tono, emojis y CTA de la identidad editorial."
- **S4** — Cost decision (option B, replaces "En la MISMA llamada a Gemini (no sumar llamadas ni consumir publicaciones extra)" for the long version only): "Corto en la llamada, largo a pedido". Short is requested inside the existing generate-posts call. Long is generated only when the user picks "Largo", with a separate lightweight call that does not consume a publication (`commercial: false`), goes through `runTrackedGeminiOperation`, keeps the journalistic rules and the mandatory CTA. The main generate-posts call is otherwise unchanged (no model/thinking changes): user chose "Solo B".
- **S5** — Journalistic rules: "mantené las reglas periodísticas actuales del systemInstruction (no inventar, no cambiar cifras, nombres ni fechas, sin clickbait) y el CTA obligatorio. Toda llamada nueva pasa por runTrackedGeminiOperation (consumo y costo quedan registrados en aiGenerations y aiUsageMonthly)."
- **S6** — UI: "UI en CaptionsTabs: un selector simple "Corto / Medio / Largo" (por defecto Medio) junto a las pestañas de red. La edición inline, el contador y el botón Copiar (que agrega CTA y hashtags) funcionan igual con la versión elegida. Si la respuesta no trae captionLengths (generaciones viejas), se muestra el caption de siempre y el selector se oculta."
- **S7** — Security: "endpoints nuevos con verifyAuth/verifyFirebaseAuth".
- **S8** — Checks: "npm run lint y npm run test:unit pasan; agregá tests unitarios para la lógica pura nueva (parsers, defaults, cálculos) y sumalos al script test:unit." "Ajustá server/gemini.test.ts o agregá un test para el schema/normalización."

## Tasks

| ID | Specs | Route | Commit |
|---|---|---|---|
| T1 | S1-S8 | worker — server (short in schema + normalization + long endpoint) and CaptionsTabs UI, with tests | — |

## Log

- **L1** (user, brief, Etapa 1 verbatim): "ETAPA 1 — Redacciones en 3 largos: corto, medio y largo. Hoy /api/generate-posts (en server.ts) devuelve un solo caption por red y src/components/CaptionsTabs.tsx lo muestra con pestañas Instagram/Facebook. En la MISMA llamada a Gemini (no sumar llamadas ni consumir publicaciones extra) pedí tres versiones del caption para Instagram y para Facebook. Agregá al schema un campo opcional, por ejemplo captionLengths: { instagram: { short, medium, long }, facebook: { short, medium, long } }. Corto: 1 o 2 oraciones con el dato principal (aprox. hasta 280 caracteres). Medio: 2 o 3 párrafos breves (aprox. 500–700 caracteres). Es el estilo de hoy. Largo: 4 a 6 párrafos con más contexto tomado SOLO del texto fuente (aprox. 1000–1500 caracteres). Los tres respetan tono, emojis y CTA de la identidad editorial. Compatibilidad: instagram.caption y facebook.caption se siguen llenando con la versión media. UI en CaptionsTabs: un selector simple "Corto / Medio / Largo" (por defecto Medio) junto a las pestañas de red. La edición inline, el contador y el botón Copiar (que agrega CTA y hashtags) funcionan igual con la versión elegida. Si la respuesta no trae captionLengths (generaciones viejas), se muestra el caption de siempre y el selector se oculta. Ajustá server/gemini.test.ts o agregá un test para el schema/normalización."
- **L2** (user): "me parece mucho costo por generacion, hay alguna manera de hacer lo mismo o algo similar con un costo mas bajo?" → chose option B "Corto en la llamada, largo a pedido" ("Solo B": the main call's reasoning/model stays untouched).
- **L3** (evidence): production average per generate-posts: 1,705 input, 645 output, 1,330 thinking tokens. Old history items lack captionLengths and must render as today.
