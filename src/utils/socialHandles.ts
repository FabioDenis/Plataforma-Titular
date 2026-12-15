/**
 * The outlet's social accounts (stored in its identity) and their optional row on the card footer.
 *
 * Identity: Instagram keeps using `instagramHandle`; Facebook, X, TikTok, YouTube and WhatsApp live in
 * `socialHandles`. The text is stored as typed and normalized only for display, so typing or pasting a
 * link in the identity form is never rewritten under the cursor. A cleared field removes its key (and an
 * empty `socialHandles` is removed), so the saved document is the same as before the field existed.
 *
 * Display rules (normalizeSocialHandle):
 * - Instagram, Facebook, X, TikTok, YouTube: trimmed, a single leading "@". A pasted profile link gives its
 *   handle (instagram.com/x, facebook.com/x, x.com/x or twitter.com/x, tiktok.com/@x, youtube.com/@x).
 *   YouTube legacy links (/c/, /user/, /channel/) show the name or id without "@". A link that is not a
 *   profile (a post, profile.php, another site) shows the text without protocol and "www.". A value with
 *   spaces is a name, shown as typed (spaces collapsed) without "@".
 * - WhatsApp: the text as typed (trimmed, spaces collapsed): a phone number or channel name. A wa.me or
 *   api.whatsapp.com/send?phone= link shows "+<number>", a whatsapp.com/channel/ link "Canal de WhatsApp"
 *   and any other WhatsApp link "WhatsApp".
 * - Everything is capped at SOCIAL_HANDLE_MAX_LENGTH characters (an ellipsis marks the cut). Non-text or
 *   blank values give '' (nothing shown); no input throws.
 *
 * Card: every field is optional. Unset (and in the official templates) = no socials element at all.
 */

export type SocialNetwork = 'instagram' | 'facebook' | 'x' | 'tiktok' | 'youtube' | 'whatsapp';
export type IdentitySocialNetwork = Exclude<SocialNetwork, 'instagram'>;
export type SocialHandles = Partial<Record<IdentitySocialNetwork, string>>;

export interface SocialHandleSource {
  instagramHandle?: string;
  socialHandles?: SocialHandles;
}

export type SocialStyle = 'icon-handle' | 'icon-only';
export type SocialPlacement = 'footer' | 'beside-link';

export interface SocialCardFields {
  showSocialHandles?: boolean;
  socialNetworks?: SocialNetwork[];
  socialStyle?: SocialStyle;
  socialPlacement?: SocialPlacement;
}

export const SOCIAL_NETWORKS: readonly SocialNetwork[] = ['instagram', 'facebook', 'x', 'tiktok', 'youtube', 'whatsapp'];
export const IDENTITY_SOCIAL_NETWORKS: readonly IdentitySocialNetwork[] = ['facebook', 'x', 'tiktok', 'youtube', 'whatsapp'];

export const SOCIAL_NETWORK_LABELS: Record<SocialNetwork, string> = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  x: 'X',
  tiktok: 'TikTok',
  youtube: 'YouTube',
  whatsapp: 'WhatsApp',
};

export const SOCIAL_STYLES: readonly SocialStyle[] = ['icon-handle', 'icon-only'];
export const SOCIAL_PLACEMENTS: readonly SocialPlacement[] = ['footer', 'beside-link'];
export const SOCIAL_DEFAULTS: { style: SocialStyle; placement: SocialPlacement } = {
  style: 'icon-handle',
  placement: 'footer',
};

export const SOCIAL_CARD_FIELDS = [
  'showSocialHandles',
  'socialNetworks',
  'socialStyle',
  'socialPlacement',
] as const satisfies readonly (keyof SocialCardFields)[];

export const SOCIAL_HANDLE_MAX_LENGTH = 32;

type AtNetwork = Exclude<SocialNetwork, 'whatsapp'>;

const PROFILE_HOSTS: Record<AtNetwork, RegExp> = {
  instagram: /^(?:[a-z0-9-]+\.)*(?:instagram\.com|instagr\.am)$/,
  facebook: /^(?:[a-z0-9-]+\.)*(?:facebook\.com|fb\.com|fb\.me)$/,
  x: /^(?:[a-z0-9-]+\.)*(?:x\.com|twitter\.com)$/,
  tiktok: /^(?:[a-z0-9-]+\.)*tiktok\.com$/,
  youtube: /^(?:[a-z0-9-]+\.)*youtube\.com$/,
};

/** First path segments that are not a profile (posts, search, app pages). */
const NOT_PROFILE: Record<AtNetwork, readonly string[]> = {
  instagram: ['p', 'reel', 'reels', 'stories', 'explore', 'tv', 'accounts'],
  facebook: ['profile.php', 'watch', 'events', 'share', 'sharer', 'story.php', 'permalink.php', 'photo.php'],
  x: ['i', 'home', 'intent', 'share', 'search', 'hashtag', 'explore'],
  tiktok: ['video', 'tag', 'discover', 'music'],
  youtube: ['watch', 'shorts', 'playlist', 'results', 'feed'],
};

const URL_LIKE = /^(?:https?:\/\/)?((?:[a-z0-9-]+\.)+[a-z]{2,})(?::\d+)?([/?#].*)?$/i;

interface ParsedLink {
  host: string;
  segments: string[];
  params: URLSearchParams;
}

function safeDecode(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

/** A host with a path, query or protocol; plain words with a dot (a handle like "tu.medio") are not links. */
function parseLink(text: string): ParsedLink | null {
  const match = URL_LIKE.exec(text);
  if (!match) return null;
  const hasProtocol = /^https?:\/\//i.test(text);
  const rest = match[2] || '';
  if (!hasProtocol && !rest && !/^www\./i.test(text)) return null;
  const host = match[1].toLowerCase().replace(/^www\./, '');
  const [pathAndQuery] = rest.split('#');
  const queryIndex = pathAndQuery.indexOf('?');
  const path = queryIndex >= 0 ? pathAndQuery.slice(0, queryIndex) : pathAndQuery;
  const query = queryIndex >= 0 ? pathAndQuery.slice(queryIndex + 1) : '';
  let params: URLSearchParams;
  try {
    params = new URLSearchParams(query);
  } catch {
    params = new URLSearchParams();
  }
  const segments = path
    .split('/')
    .map((segment) => safeDecode(segment).trim())
    .filter(Boolean);
  return { host, segments, params };
}

function withoutProtocol(text: string): string {
  return text.replace(/^https?:\/\//i, '').replace(/^www\./i, '');
}

function cap(text: string): string {
  const chars = Array.from(text);
  return chars.length > SOCIAL_HANDLE_MAX_LENGTH ? `${chars.slice(0, SOCIAL_HANDLE_MAX_LENGTH - 1).join('')}…` : text;
}

function clean(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().replace(/\s+/g, ' ') : '';
}

/** Handle from a profile link of the network, `{ plain }` for a name without "@", or null if not a profile. */
function handleFromLink(network: AtNetwork, link: ParsedLink): { handle: string; plain?: boolean } | null {
  if (!PROFILE_HOSTS[network].test(link.host)) return null;
  const [first, second] = link.segments;
  if (!first) return null;
  if (network === 'facebook' && ['pages', 'groups', 'people'].includes(first.toLowerCase())) {
    return second ? { handle: second } : null;
  }
  if (network === 'youtube') {
    if (first.startsWith('@')) return { handle: first };
    if (['c', 'user', 'channel'].includes(first.toLowerCase())) return second ? { handle: second, plain: true } : null;
    return null;
  }
  if (NOT_PROFILE[network].includes(first.toLowerCase())) return null;
  return { handle: first };
}

function atHandle(handle: string): string {
  const bare = handle.replace(/^@+/, '').replace(/\/+$/, '').trim();
  return bare ? `@${bare}` : '';
}

function normalizeWhatsApp(text: string): string {
  const link = parseLink(text);
  if (link) {
    if (link.host === 'wa.me') {
      const digits = (link.segments[0] || '').replace(/[^\d]/g, '');
      return digits ? `+${digits}` : 'WhatsApp';
    }
    if (/(?:^|\.)whatsapp\.com$/.test(link.host)) {
      const phone = (link.params.get('phone') || '').replace(/[^\d]/g, '');
      if (phone) return `+${phone}`;
      if ((link.segments[0] || '').toLowerCase() === 'channel') return 'Canal de WhatsApp';
      return 'WhatsApp';
    }
    return cap(withoutProtocol(text));
  }
  return cap(text);
}

/** Text shown on the card for a network's stored value; '' when there is nothing to show. */
export function normalizeSocialHandle(network: SocialNetwork, raw: unknown): string {
  const text = clean(raw);
  if (!text || /^@+$/.test(text)) return '';
  if (network === 'whatsapp') return normalizeWhatsApp(text);

  const link = parseLink(text);
  if (link) {
    const found = handleFromLink(network, link);
    if (!found) return cap(withoutProtocol(text));
    return cap(found.plain ? found.handle : atHandle(found.handle));
  }
  // A value with spaces is a page or channel name, not a handle.
  if (text.includes(' ')) return cap(text);
  return cap(atHandle(text));
}

/** Stored text of a network (Instagram from instagramHandle); '' when unset or not text. */
export function rawSocialHandle(source: SocialHandleSource | undefined, network: SocialNetwork): string {
  if (!source) return '';
  if (network === 'instagram') return typeof source.instagramHandle === 'string' ? source.instagramHandle : '';
  const handles = source.socialHandles;
  if (!handles || typeof handles !== 'object') return '';
  const value = handles[network];
  return typeof value === 'string' ? value : '';
}

/** Networks with something to show, in the fixed order. */
export function networksWithValue(source: SocialHandleSource | undefined): SocialNetwork[] {
  return SOCIAL_NETWORKS.filter((network) => normalizeSocialHandle(network, rawSocialHandle(source, network)) !== '');
}

/**
 * Copy of the identity with one socialHandles network set to the typed text. A blank value removes the key,
 * and the last removed key removes socialHandles itself (Firestore rejects undefined values).
 */
export function withSocialHandle<T extends SocialHandleSource>(identity: T, network: IdentitySocialNetwork, value: string): T {
  const current = identity.socialHandles && typeof identity.socialHandles === 'object' ? identity.socialHandles : {};
  const handles: SocialHandles = { ...current };
  if (value.trim() === '') delete handles[network];
  else handles[network] = value;
  const next = { ...identity };
  if (Object.keys(handles).length === 0) delete next.socialHandles;
  else next.socialHandles = handles;
  return next;
}

export function hasSocialFields(customization: SocialCardFields): boolean {
  return SOCIAL_CARD_FIELDS.some((field) => customization[field] !== undefined);
}

/** Copy with one card field set; `undefined` removes the key instead of storing it. */
export function withSocialField<T extends SocialCardFields, K extends keyof SocialCardFields>(
  customization: T,
  key: K,
  value: SocialCardFields[K]
): T {
  const next = { ...customization };
  if (value === undefined) delete next[key];
  else next[key] = value as T[K];
  return next;
}

/** Copy without any socials field: the footer goes back to today's look. */
export function withoutSocialFields<T extends SocialCardFields>(customization: T): T {
  const next = { ...customization };
  for (const key of SOCIAL_CARD_FIELDS) delete next[key];
  return next;
}

/** Chosen networks among the available ones, in the fixed order; unset or invalid list = all available. */
export function selectedSocialNetworks(
  customization: SocialCardFields,
  available: readonly SocialNetwork[]
): SocialNetwork[] {
  const chosen = customization.socialNetworks;
  if (!Array.isArray(chosen)) return [...available];
  return SOCIAL_NETWORKS.filter((network) => available.includes(network) && chosen.includes(network));
}

/** Checks or unchecks a network; choosing every available network removes the list (default = all). */
export function withSocialNetworkToggled<T extends SocialCardFields>(
  customization: T,
  available: readonly SocialNetwork[],
  network: SocialNetwork,
  checked: boolean
): T {
  const current = selectedSocialNetworks(customization, available);
  const nextSet = checked ? [...current, network] : current.filter((item) => item !== network);
  const next = SOCIAL_NETWORKS.filter((item) => available.includes(item) && nextSet.includes(item));
  const all = available.every((item) => next.includes(item));
  return withSocialField(customization, 'socialNetworks', all ? undefined : next);
}

export interface SocialFooterItem {
  network: SocialNetwork;
  label: string;
}

export interface SocialFooter {
  style: SocialStyle;
  placement: SocialPlacement;
  items: SocialFooterItem[];
}

/** What the card footer shows, or null for nothing (switch off, unset, or no network with a value). */
export function socialFooter(source: SocialHandleSource | undefined, customization: SocialCardFields): SocialFooter | null {
  if (customization.showSocialHandles !== true) return null;
  const networks = selectedSocialNetworks(customization, networksWithValue(source));
  if (networks.length === 0) return null;
  const style = SOCIAL_STYLES.includes(customization.socialStyle as SocialStyle)
    ? (customization.socialStyle as SocialStyle)
    : SOCIAL_DEFAULTS.style;
  const placement = SOCIAL_PLACEMENTS.includes(customization.socialPlacement as SocialPlacement)
    ? (customization.socialPlacement as SocialPlacement)
    : SOCIAL_DEFAULTS.placement;
  return {
    style,
    placement,
    items: networks.map((network) => ({ network, label: normalizeSocialHandle(network, rawSocialHandle(source, network)) })),
  };
}
