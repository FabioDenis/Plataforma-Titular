# TITULAR design system (synced from source)

Sources read: `src/index.css` (Tailwind v4 `@theme`). `server/services/meta/tokens.ts`
was listed as a design source but holds Meta OAuth tokens, not design tokens; ignored.

Artboards must use system font stacks only, so `Raleway` is rendered with its
declared fallback `ui-sans-serif, system-ui, sans-serif`.

## Colors

| Token | Value | Usage | Source |
|---|---|---|---|
| `--color-brand-primary` | `#E98E5D` | Primary actions, active tab, accents | `src/index.css` |
| `--color-brand-primary-hover` | `#DC8051` | Primary hover / pressed | `src/index.css` |
| `--color-brand-primary-deep` | `#C96C3B` | Links, text on soft primary | `src/index.css` |
| `--color-brand-primary-soft` | `#FBEEE5` | Soft primary backgrounds, selected chips | `src/index.css` |
| `--color-brand-navy` | `#343C52` | Secondary text, theme color, borders at low opacity | `src/index.css` |
| `--color-brand-light` | `#E3E3E3` | Light borders, dividers | `src/index.css` |
| `--color-brand-ink` | `#1C1C1C` | Body and heading text | `src/index.css` |
| `--color-brand-base` | `#FAFAF9` | App background | `src/index.css` |
| `--color-brand-accent` | `#E98E5D` | Accent (same as primary) | `src/index.css` |
| `--color-brand-gray` | `#E3E3E3` | Neutral surfaces | `src/index.css` |

## Typography

| Token | Value | Source |
|---|---|---|
| `--font-sans` | `'Raleway', ui-sans-serif, system-ui, sans-serif` | `src/index.css` |
| `--font-primary` | `'Raleway', ui-sans-serif, system-ui, sans-serif` | `src/index.css` |
| `--font-editorial` | `'Mongolian Baiti', Georgia, 'Times New Roman', serif` | `src/index.css` |

## Shadows

| Token | Value | Source |
|---|---|---|
| `--shadow-card` | `0 1px 2px rgba(28, 28, 28, 0.04), 0 10px 28px rgba(52, 60, 82, 0.08)` | `src/index.css` |
| `--shadow-raised` | `0 6px 16px rgba(52, 60, 82, 0.1), 0 24px 56px rgba(52, 60, 82, 0.14)` | `src/index.css` |

## Layout

| Token | Value | Source |
|---|---|---|
| `--shell-header-height` | `80px` (64px on small screens) | `src/index.css` |

## Component rules (observed in the app)

- Primary button: filled `--color-brand-primary`, ink text, rounded (~10px).
- Cards: white surface, `--shadow-card`, rounded (~16px), navy/10 borders.
- Selected segmented option: filled primary; unselected: white with light border.
- Hashtag chips: white, light border, monospace-like blue text.
