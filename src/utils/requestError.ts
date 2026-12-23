export const OFFLINE_MESSAGE = 'No hay conexión a internet. Revisá la señal y volvé a intentar.';

/** Text for the user after a failed request. Browsers report a lost connection with their own words, in English. */
export function requestErrorMessage(error: unknown, fallback: string, isOnline: boolean): string {
  const message = error instanceof Error ? error.message : '';
  const lostConnection = error instanceof TypeError && /fetch|load failed|network/i.test(message);
  if (!isOnline || lostConnection) return OFFLINE_MESSAGE;
  return message || fallback;
}
