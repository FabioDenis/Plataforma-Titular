/** Sites the model consulted through Google Search, as reported in the grounding metadata of its answer. */
export function groundingSources(response: any): string[] {
  const chunks = response?.candidates?.[0]?.groundingMetadata?.groundingChunks;
  if (!Array.isArray(chunks)) return [];
  return chunks.flatMap((chunk) => [chunk?.web?.domain, chunk?.web?.title, chunk?.web?.uri]).filter((value) => typeof value === 'string');
}

/** Whether some source is the outlet itself. Without it the answer may be about another note, or made up. */
export function isGroundedOn(sources: string[], domain: string): boolean {
  const outlet = domain.toLowerCase();
  if (!outlet) return false;
  return sources.some((source) => {
    const host = source.toLowerCase().replace(/^https?:\/\//, '').split(/[/\s]/)[0].replace(/^www\./, '');
    return host === outlet || host.endsWith(`.${outlet}`);
  });
}
