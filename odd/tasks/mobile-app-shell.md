# Mobile app shell

On screens narrower than 1024px TITULAR behaves like a phone app: a publications inbox (artboard 03) and a card-first editor (artboard 02). Desktop keeps its current layout.
Branch `feat/mobile-app-shell` (from `main` 11231aa). Design: `design/mobile-app-shell/`.

## Specs

- **S1** — Goal: "quiero mejorar y perfeccionar la vista desde el celular, que sea una vista de app digamos, super claro y intuitivo y manejable para el celular" and "que usar desde el celular o la compu sea igual de comodo".
- **S2** — Chosen direction, proposed as "la bandeja de la 03 con el editor de la 02" and approved with "si me gusta, podes armarlo". Artboard 03: inbox with status filters, "+" button, "Nueva publicación desde…" sheet, bottom tab bar. Artboard 02: card always visible, tool strip below it, panels rising from the bottom edge, share sheet.
- **S3** — The generator stays: "tambien seguir manteniendo esto de la generacion de publicaciones con las plantillas tal cual".
- **S4** — Audit defects to remove on phones: the menu does not fit; the result appears out of sight; editing without seeing the card; tabs cut off; ISO dates; "Vaciar todo el historial" one tap away.
- **S5** — Checks: `npm run lint` and `npm run test:unit` pass; new pure logic has unit tests listed in `test:unit`.
- **S6** — PWA: "antes de subir esto, me gustaria hacer de titular una pwa". Installable, opens without connection, announces a new version, and keeps no newsroom data in the device cache.
- **S7** — Sign-in: "el login mejoralo, al ingresar si no estas logeado, dice pega un link nosq y ahi ingresar, no es muy pantalla de presentacion eso".

## Tasks

| ID | Specs | Route | Commit |
|---|---|---|---|
| T1 | S2, S4, S5 | inline — pure logic: publication status, filters, relative and article dates, card fit; persisted "published" mark | 46f1c9b |
| T2 | S1-S4 | inline — inbox, new-publication sheet, tab bar, account sheet, back button | 70e0840 |
| T3 | S1-S4 | inline — card-first editor, fixed-width card scaled to fit, tool sheets, share sheet | e1fd14f |
| T4 | S1 | inline — installable app: manifest and icons | 014567a |
| T5 | S6 | inline — service worker, offline states, update notice, install option | 148d6c6 |
| T6 | S7 | inline — welcome screen with the sign-in, on phones and desktop | (this commit) |

## Log

- **L1** (user): "si me gusta, podes armarlo"
- **L2** (evidence): the card did not look the same on a phone: its text uses `cqi` without a query container, so it follows the window width (24px headline on a phone, 31px on desktop), and its spacing uses `sm:`. The exported PNG inherited both. T3 lays the card out in a desktop-sized container and scales it.
- **L3** (decision): the artboard states "Borrador / Lista / Publicada" become "Lista / Publicada". Card edits are not persisted today, so a draft state would be untrue. "Publicada" is a mark the user sets, because publishing is manual (download or native share) and the app cannot know its result.
- **L4** (decision): the artboard button "Publicar en Instagram y Facebook · Conectado" is not built: direct Meta publishing is disabled in the app. The share sheet uses the existing manual handoff and the phone's native share.
- **L5** (constraint): the local server uses the production Firebase project, so checks must not write to the user's newsroom.
- **L6** (evidence): delegated workers are unavailable (no API key for their provider); work runs inline.
- **L7** (evidence): the PNG exported at 390px and at 1300px is pixel-equal (0.000% differing pixels) in the 4 formats. Dragging the photo on the scaled card moves it by the finger distance.
- **L8** (evidence): browser check at 390px: headline edits show on the card at once and survive going back; caption edits reach the share sheet; a failed generation keeps the typed link; the back button closes sheets and the editor without leaving the app. A full generation and the "Publicada" mark were run with simulated API answers and Firestore blocked, so nothing was written to the newsroom.
- **L9** (behavior change on desktop): "Publicar" now copies the caption shown on screen, edits included; before, it copied the generated one. Article dates in ISO format are shown as readable dates.
- **L10** (not verified): a real phone (native share menu, on-screen keyboard, installing the app) and a real Gemini generation from the phone screens.
- **L11** (evidence): lint clean, test:unit 244/244, test:emulator 113/113, build OK. Review assessment for main..HEAD: medium, not due (under_budget).
- **L12** (user): "ahora te doy acceso y permisos, para que pruebes de punta a punta la plataforma, genera publicaciones, mira los formatos, verifica errores si los hay y corregilos"
- **L13** (evidence): 10 real generations (Infobae, Página|12, MisionesOnline, La Nación, Primera Edición, Ámbito and a pasted press release), 1 long caption, and the 4 templates exported in the 4 formats. Figures and names were checked against three of the notes. The 9 test publications were deleted; the 6 previous ones are intact.
- **L14** (fixed, 7ac38f7): notes without a visible body were generated from the summary (13 words for Página|12) and the AI invented the rest; sections and home pages were accepted as notes; the AI search fallback always failed when storing its result; missing notes were sent to the AI; garbage or empty hashtags were published.
- **L15** (fixed, cd181f6): the exported PNG had smaller text than the preview (html-to-image rounds font sizes down); long headlines could end in "…" or shrink more than needed after a template change.
- **L16** (fixed, ae3073c, 985a28b): hidden photo upload on phones, sign-in flash, result out of view on desktop, previous link kept in the new-publication sheet.
- **L17** (limits): outlets that block automated access (La Voz answers 403) need the text pasted; impersonating another client was ruled out. The news photo is never fetched, by an existing platform policy. Identity > Templates keeps the old layout on phones.
- **L18** (user): "antes de subir esto, me gustaria hacer de titular una pwa"
- **L19** (decision): hand-written service worker, no new dependency. It caches only the build files; /api, Firebase and other origins always go to the network, which keeps the existing rule that newsroom data is never stored in the browser. Pages are network-first, so a deploy is never hidden by the cache.
- **L20** (evidence): with the server stopped the app still opens; the cache holds 9 build files and no data; a second build replaced the cache and showed the update notice on the open pages; a cold start without any network explains itself; the install card and the iPhone steps were checked with simulated browser events. test:unit 277/277, build OK.
- **L21** (not verified): installing on a real iPhone or Android, and saving to Photos from the installed app.
- **L22** (user): "el login mejoralo, al ingresar si no estas logeado, dice pega un link nosq y ahi ingresar, no es muy pantalla de presentacion eso"
- **L23** (decision): the welcome screen replaces the sign-in modal everywhere, because nothing works without an account and access is by invitation. The public generator form is no longer shown to visitors on desktop.
- **L24** (evidence): checked at 390x780, 375x600, 430x800 and 1280x800; wrong password, password email form (not sent), install button on iPhone, and a device with a session never shows the sign-in. A successful sign-in was not repeated (it needs the user's password).
- **L25** (user): "fijate que en el celu al descargar la publicacion no esta descargando bien el formato y tampoco sale con la imagen , verifica eso"
- **L26** (evidence): reproduced with the WebKit engine: cards were exported without photo or logo. After the fix, 4 templates x 4 formats and 4 logo positions export complete in WebKit, also with a 12 MP photo; Chrome output matches the previous one except for letter edges. Not verified on a real iPhone.
- **L27** (user, on a real iPhone): "bien ahora si funciona"; both pull requests approved for publishing.
- **L28** (user): "no se usa muy bien el esapcio, el costado donde se carga el correo y contraseña esta muy blanco podria usarse un tono claro pero mas acorde a la paleta"; "el boton instalar no me  gusta ahi, dejalo que estee donde el navegador lo pone nada mas"; "el logo es muy chico, tiene q ser el protagonista, el logo y el nombre"; "la version desktop y tablet tambien verifica y corregi"
- **L29** (decision): installing is left to the browser; the in-app card, menu options and iPhone steps were removed.
- **L30** (evidence): welcome screen checked in WebKit at 8 sizes (375 to 1920); signed-in screens in Chrome at 768, 1024, 1366, 1536 and 1920 without horizontal overflow; the export from the enlarged tablet card is complete at 1080x1350.
- **L31** (user): "el de desktop me encanto"; "capaz que en celu saquemos las publis de ejemplo, y sea solo logo nombre descrip conlos colores tal cual y los input". Phones show the brand band, the logo, the tagline and the form; the sample cards stay from 768px up.
- **L32** (evidence): same layout in WebKit and Chrome at 10 sizes, without overflow except a 27px scroll at 375x560.
