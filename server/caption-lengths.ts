import { ThinkingLevel, Type } from '@google/genai';

/** Networks that get captions in several lengths. */
export const CAPTION_LENGTH_NETWORKS = ['instagram', 'facebook'] as const;
export type CaptionLengthNetwork = (typeof CAPTION_LENGTH_NETWORKS)[number];

/** The long caption is an on-demand variant of an existing generation: it never consumes a publication. */
export const CAPTION_LONG_COMMERCIAL = false;

/**
 * Low thinking level for the long caption call only, to keep it cheap. MINIMAL is rejected with
 * HTTP 400 by gemini-3.8-flash (observed against the real API), so LOW is the lowest that works.
 */
export const LONG_CAPTION_THINKING_LEVEL = ThinkingLevel.LOW;

/**
 * Journalistic rules shared by every prompt that writes captions. The text is the one /api/generate-posts
 * has always sent; changing it changes that prompt too.
 */
export const JOURNALISTIC_RULES = `REGLAS STRICTAS DE PERIODISMO Y EDICIÓN:
1. NUNCA inventes información que no esté en el texto proporcionado.
2. NUNCA cambies cifras, porcentajes o montos financieros.
3. NUNCA modifiques fechas ni nombres propios de personas o instituciones.
4. NUNCA agregues contexto externo o suposiciones que no existan en el texto fuente.
5. NUNCA emitas opiniones personales, valoraciones ideológicas o juicios de valor.
6. NUNCA uses clickbait ni lenguaje sensacionalista o exagerado.
7. Mantén un tono strictly alineado con la voz periodística de la organización.
8. Prioriza siempre el dato o acontecimiento principal (la "pirámide invertida").`;

export type CaptionLengths = Partial<Record<CaptionLengthNetwork, { short: string; medium: string }>>;
export type LongCaptions = Record<CaptionLengthNetwork, { long: string }>;

function nonEmptyTrimmed(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function isObject(value: unknown): value is Record<string, any> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Normalizes the `captionLengths` the model returned for /api/generate-posts. Only `short` is requested;
 * `medium` is copied from the network's existing caption. Networks without a valid short (or caption) are
 * dropped, and `captionLengths` is removed when none remain. Every other field is returned untouched.
 */
export function normalizeCaptionLengths<T>(posts: T): T {
  if (!isObject(posts)) return posts;
  const { captionLengths: raw, ...rest } = posts as Record<string, any>;
  const captionLengths: CaptionLengths = {};
  if (isObject(raw)) {
    for (const network of CAPTION_LENGTH_NETWORKS) {
      const short = nonEmptyTrimmed(isObject(raw[network]) ? raw[network].short : undefined);
      const medium = nonEmptyTrimmed(isObject(rest[network]) ? rest[network].caption : undefined);
      if (short && medium) captionLengths[network] = { short, medium };
    }
  }
  return (Object.keys(captionLengths).length > 0 ? { ...rest, captionLengths } : rest) as T;
}

/** Validates the long caption response: both networks must carry a non-empty `long` text. */
export function normalizeLongCaptions(raw: unknown): LongCaptions {
  const result: Partial<LongCaptions> = {};
  for (const network of CAPTION_LENGTH_NETWORKS) {
    const long = nonEmptyTrimmed(isObject(raw) && isObject(raw[network]) ? raw[network].long : undefined);
    if (!long) throw new Error(`The AI response has no long caption for ${network}.`);
    result[network] = { long };
  }
  return result as LongCaptions;
}

/** True when the article carries the title and source text a caption is written from. */
export function hasArticleText(article: unknown): boolean {
  return isObject(article) && nonEmptyTrimmed(article.title) !== null && nonEmptyTrimmed(article.content) !== null;
}

export const LONG_CAPTION_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    instagram: { type: Type.OBJECT, properties: { long: { type: Type.STRING } }, required: ['long'] },
    facebook: { type: Type.OBJECT, properties: { long: { type: Type.STRING } }, required: ['long'] },
  },
  required: ['instagram', 'facebook'],
};

/** Gemini request for the long Instagram and Facebook captions, both in one call. */
export function buildLongCaptionRequestConfig(article: any, identity: any) {
  const hasIdentity = Boolean(identity && identity.visual);
  const editorial = hasIdentity ? identity.editorial : null;
  const callToAction = nonEmptyTrimmed(editorial?.callToAction);
  const organization = identity?.name || article?.publisher || 'Medio Digital';

  const systemInstruction = `
Eres el EDITOR IA al frente de la redacción periodística de "${organization}".
Tu única tarea es escribir la versión LARGA del caption para Instagram y para Facebook.
${hasIdentity ? `
PERFIL EDITORIAL DE LA ORGANIZACIÓN:
Tono Editorial: ${editorial?.tone || 'Objetivo y profesional'}
Nivel de Formalidad: ${editorial?.formalityLevel || 'Alta'}
Uso de Emojis: ${editorial?.emojiUsage || 'Moderado'}
Llamado a la Acción (CTA): ${callToAction || '(sin definir)'}
` : ''}
${JOURNALISTIC_RULES}

REGLAS DE LA VERSIÓN LARGA:
• "instagram.long" y "facebook.long": entre 4 a 6 párrafos (aprox. 1000 a 1500 caracteres) con más contexto tomado SOLO del texto fuente.
• Respeta el tono "${editorial?.tone || 'Periodístico'}" y el uso de emojis de la organización.
• "instagram.long": redactado para Instagram. "facebook.long": más desarrollado e informativo.
• No incluyas hashtags.
${callToAction ? `• CIERRE OBLIGATORIO DE CAPTION: ambos captions DEBEN finalizar con el llamado a la acción exacto: "${callToAction}".` : ''}

RESPONDE EXCLUSIVAMENTE CON EL OBJETO JSON SOLICITADO, SIN MARKDOWN.
`;

  const contents = `
ESCRIBE LA VERSIÓN LARGA DE LOS CAPTIONS PARA LA SIGUIENTE NOTICIA:

FUENTE / EMISOR: ${article?.publisher || identity?.name || 'Organización'}
TÍTULO ORIGINAL: ${article?.title}
SUBTÍTULO / BAJADA ORIGINAL: ${article?.subtitle || 'Sin bajada'}
CATEGORÍA: ${article?.category || 'General'}
FECHA: ${article?.publishedAt || 'Reciente'}

CONTENIDO COMPLETO DE LA NOTICIA:
${article?.content}
`;

  return {
    contents,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: LONG_CAPTION_RESPONSE_SCHEMA,
      temperature: 0.2,
      thinkingConfig: { thinkingLevel: LONG_CAPTION_THINKING_LEVEL },
    },
  };
}
