/**
 * The AI sometimes escapes the line breaks twice, so its JSON brings the characters "\n" instead of a line break and
 * they ended up in the copied caption. Used by the server on new texts and by the app on those already stored.
 */
export function restoreLineBreaks<T>(value: T): T {
  if (typeof value === 'string') return value.replace(/\\r\\n|\\n/g, '\n') as T;
  if (Array.isArray(value)) return value.map(restoreLineBreaks) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, restoreLineBreaks(item)])) as T;
  }
  return value;
}
