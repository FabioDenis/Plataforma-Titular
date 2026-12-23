/** Longest hashtag kept, without the leading #. Longer tags are run-on phrases the model glued together. */
export const MAX_HASHTAG_LENGTH = 30;
export const MAX_HASHTAGS = 6;
export const MIN_HASHTAGS = 3;

/**
 * Text the model emits when it stumbles on the length limits: other scripts glued to a word ("#Oberá办事处…"),
 * or placeholders ("#tag2", "#invalid_length_check_avoided_1").
 */
function isGarbage(text: string): boolean {
  return (
    /[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(text) ||
    /^#?(hash)?tag_?\d*$/i.test(text) ||
    /^#?(invalid|placeholder|example|ejemplo|string)(_|\d|$)/i.test(text) ||
    (text.match(/_/g)?.length ?? 0) > 2
  );
}

/**
 * Cleans the hashtags returned by the model: splits items that pack several tags, strips
 * punctuation, drops run-on tags, removes case-insensitive duplicates and caps the list.
 */
export function normalizeHashtags(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    for (const part of item.split(/[\s,#]+/)) {
      if (isGarbage(part)) continue;
      const tag = part.replace(/[^\p{L}\p{N}_]/gu, '');
      if (!tag || tag.length > MAX_HASHTAG_LENGTH) continue;
      const key = tag.toLocaleLowerCase('es');
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(`#${tag}`);
      if (result.length === MAX_HASHTAGS) return result;
    }
  }
  return result;
}

export function cleanKeywords(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter((item) => item && !isGarbage(item));
}

/**
 * The hashtags of the model, completed up to MIN_HASHTAGS with the category and keywords of the same note when too
 * few are usable, so a publication never goes out without them.
 */
export function hashtagsOrKeywords(raw: unknown, keywords: unknown, category: unknown): string[] {
  const hashtags = normalizeHashtags(raw);
  if (hashtags.length >= MIN_HASHTAGS) return hashtags;
  const fromNote = cleanKeywords([category, ...cleanKeywords(keywords)]).map((phrase) =>
    phrase
      .split(/\s+/)
      .map((word) => word.charAt(0).toLocaleUpperCase('es') + word.slice(1))
      .join('')
  );
  return normalizeHashtags([...hashtags, ...fromNote]).slice(0, MIN_HASHTAGS);
}
