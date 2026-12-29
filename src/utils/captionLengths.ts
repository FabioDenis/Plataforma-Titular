import type { CaptionLengthVariants, SocialPostsOutput } from '../types';

/** Pure state logic of the caption length selector (CaptionsTabs) and of saving the on-demand long texts. */

export type CaptionPlatform = 'instagram' | 'facebook';
export type CaptionLength = 'short' | 'medium' | 'long';
export type LongCaptionStatus = 'idle' | 'loading' | 'error';
/** Long captions loaded on demand for the generation on screen. */
export type LoadedLongCaptions = Partial<Record<CaptionPlatform, string>>;
export type LongCaptionsResult = Record<CaptionPlatform, { long: string }>;

/**
 * What was changed by hand on the captions of a publication: the texts, by captionEditKey, and the chosen `length`.
 * Undefined = back to the generated one.
 */
export type CaptionEdits = Record<string, string | undefined>;

type CaptionPosts = Pick<SocialPostsOutput, 'instagram' | 'facebook' | 'captionLengths'>;

const CAPTION_PLATFORMS: CaptionPlatform[] = ['instagram', 'facebook'];

function lengthsFor(posts: CaptionPosts, platform: CaptionPlatform): CaptionLengthVariants | undefined {
  return posts.captionLengths?.[platform];
}

/**
 * Length options shown for a network. Empty (selector hidden) when the network has no lengths, as in old
 * generations; "long" only when it can be requested or is already stored.
 */
export function visibleLengthOptions(posts: CaptionPosts, platform: CaptionPlatform, canRequestLong: boolean): CaptionLength[] {
  const lengths = lengthsFor(posts, platform);
  if (!lengths) return [];
  return canRequestLong || lengths.long ? ['short', 'medium', 'long'] : ['short', 'medium'];
}

/** The length actually shown: a network without lengths always shows its medium (existing) caption. */
export function effectiveLength(posts: CaptionPosts, platform: CaptionPlatform, activeLength: CaptionLength): CaptionLength {
  return lengthsFor(posts, platform) ? activeLength : 'medium';
}

/** Long text for a network: the one loaded on demand, else the one stored in the history item. */
export function longTextFor(posts: CaptionPosts, platform: CaptionPlatform, loadedLong: LoadedLongCaptions): string | undefined {
  return loadedLong[platform] ?? lengthsFor(posts, platform)?.long;
}

/** Unedited text for a network and length. */
export function baseCaptionText(posts: CaptionPosts, platform: CaptionPlatform, length: CaptionLength, loadedLong: LoadedLongCaptions): string {
  if (length === 'short') return lengthsFor(posts, platform)?.short || '';
  if (length === 'long') return longTextFor(posts, platform, loadedLong) || '';
  return posts[platform]?.caption || '';
}

/** Inline edits are kept per network and length so switching never loses them. */
export function captionEditKey(platform: CaptionPlatform, length: CaptionLength): string {
  return `${platform}:${length}`;
}

const CAPTION_LENGTHS: CaptionLength[] = ['short', 'medium', 'long'];

export function readCaptionEdits(data: unknown): CaptionEdits {
  if (!data || typeof data !== 'object') return {};
  const stored = data as Record<string, unknown>;
  const textKeys = CAPTION_PLATFORMS.flatMap((platform) => CAPTION_LENGTHS.map((length) => captionEditKey(platform, length)));
  const edits = Object.fromEntries(textKeys.filter((key) => typeof stored[key] === 'string').map((key) => [key, stored[key] as string]));
  return CAPTION_LENGTHS.includes(stored.length as CaptionLength) ? { ...edits, length: stored.length as string } : edits;
}

/** The chosen length. A stored "long" whose text is not available, nor on its way, shows the medium one. */
export function chosenLength(edits: CaptionEdits, longText: string | undefined, status: LongCaptionStatus): CaptionLength {
  const length = (edits.length as CaptionLength | undefined) ?? 'medium';
  return length === 'long' && !longText && status === 'idle' ? 'medium' : length;
}

/** Text shown in the editor (and copied): the inline edit when there is one, else the base text. */
export function currentCaptionText(
  posts: CaptionPosts,
  platform: CaptionPlatform,
  length: CaptionLength,
  loadedLong: LoadedLongCaptions,
  edits: CaptionEdits
): string {
  return edits[captionEditKey(platform, length)] ?? baseCaptionText(posts, platform, length, loadedLong);
}

/** Selecting "long" requests it only when it is not available yet and no request is in flight. */
export function shouldRequestLong(length: CaptionLength, longText: string | undefined, status: LongCaptionStatus): boolean {
  return length === 'long' && !longText && status !== 'loading';
}

/**
 * Drops responses of requests started for a previous generation: take a token when a request starts,
 * invalidate when the posts change, and ignore the response when its token is no longer current.
 */
export function createRequestSequence() {
  let current = 0;
  return {
    token: () => current,
    invalidate: () => {
      current += 1;
    },
    isCurrent: (token: number) => token === current,
  };
}

/** Clipboard text: the caption, the editorial CTA and the hashtags, each added only when not already present. */
export function buildCopyText(caption: string, callToAction: string | undefined, hashtags: string[] | undefined): string {
  const ctaText = callToAction?.trim();
  const withCta = ctaText && !caption.includes(ctaText) ? `${caption}\n\n${ctaText}` : caption;
  const hashtagLine = hashtags?.length ? hashtags.map((tag) => (tag.startsWith('#') ? tag : `#${tag}`)).join(' ') : '';
  return hashtagLine && !withCta.includes(hashtagLine) ? `${withCta}\n\n${hashtagLine}` : withCta;
}

/**
 * Networks whose long caption is saved into the history entry: only those with lengths in that generation.
 * A network without lengths has no selector, so its long text can never be shown and is not stored.
 */
export function longCaptionNetworks(posts: CaptionPosts): CaptionPlatform[] {
  return CAPTION_PLATFORMS.filter((platform) => Boolean(lengthsFor(posts, platform)));
}

/**
 * Firestore update that writes only the long texts (dotted field paths), so concurrent changes to any other
 * field of the history entry are kept. Empty when the generation has no lengths.
 */
export function buildLongCaptionsUpdate(posts: CaptionPosts, longs: LongCaptionsResult): Record<string, string> {
  const update: Record<string, string> = {};
  for (const platform of longCaptionNetworks(posts)) {
    update[`posts.captionLengths.${platform}.long`] = longs[platform].long;
  }
  return update;
}

/** Local copy of the same change: returns the posts with the long texts merged (the input is not mutated). */
export function mergeLongCaptions<T extends CaptionPosts>(posts: T, longs: LongCaptionsResult): T {
  const networks = longCaptionNetworks(posts);
  if (networks.length === 0) return posts;
  const captionLengths = { ...posts.captionLengths };
  for (const platform of networks) captionLengths[platform] = { ...captionLengths[platform], long: longs[platform].long };
  return { ...posts, captionLengths };
}
