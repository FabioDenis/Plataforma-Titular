import {
  HERMES_CARD_FORMATS,
  HERMES_OFFICIAL_TEMPLATES,
  HermesCardFormat,
  HermesTemplateCustomization,
} from '../data/hermesOfficialTemplates';

/**
 * What was changed by hand on the card of a publication. Unset = not touched: the generated text, or the template of
 * the outlet, which keeps following the identity.
 */
export interface CardEdits {
  headline?: string;
  subtitle?: string;
  category?: string;
  format?: HermesCardFormat;
  showStrip?: boolean;
  /** Set together with the customization. */
  templateId?: string;
  customization?: HermesTemplateCustomization;
}

const TEXTS = ['headline', 'subtitle', 'category'] as const;

export function readCardEdits(data: unknown): CardEdits {
  if (!data || typeof data !== 'object') return {};
  const stored = data as Record<string, unknown>;
  const edits: CardEdits = {};
  TEXTS.forEach((field) => {
    const value = stored[field];
    if (typeof value === 'string') edits[field] = value;
  });
  const format = HERMES_CARD_FORMATS.find(({ id }) => id === stored.format);
  if (format) edits.format = format.id;
  if (typeof stored.showStrip === 'boolean') edits.showStrip = stored.showStrip;
  const template = HERMES_OFFICIAL_TEMPLATES.find(({ id }) => id === stored.templateId);
  if (template && stored.customization && typeof stored.customization === 'object' && !Array.isArray(stored.customization)) {
    edits.templateId = template.id;
    // As it is: filling the gaps with the defaults would bring back what the user took out.
    edits.customization = stored.customization as HermesTemplateCustomization;
  }
  return edits;
}

/** Writes only the changed fields, so two people editing different things keep both changes. */
export function cardEditsUpdate(changes: CardEdits): Record<string, unknown> {
  // Firestore rejects undefined values; JSON drops them.
  const clean = JSON.parse(JSON.stringify(changes)) as Record<string, unknown>;
  return Object.fromEntries(Object.entries(clean).map(([field, value]) => [`cardEdits.${field}`, value]));
}
