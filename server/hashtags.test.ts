import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanKeywords, hashtagsOrKeywords, normalizeHashtags, MAX_HASHTAG_LENGTH } from './hashtags';

test('keeps well-formed hashtags and adds the missing #', () => {
  assert.deepEqual(normalizeHashtags(['#Encarnación', 'CACISE', '#Economía']), ['#Encarnación', '#CACISE', '#Economía']);
});

test('splits several hashtags packed into one item', () => {
  assert.deepEqual(normalizeHashtags(['#Encarnación #CACISE, #UenoBank#Paraguay']), [
    '#Encarnación',
    '#CACISE',
    '#UenoBank',
    '#Paraguay',
  ]);
});

test('drops run-on hashtags longer than the limit', () => {
  const runOn = '#EncarnaciónBusinessesConComercioCACISEuenoBankEconomiaParaguayPosadasMercadoFinanciero';
  assert.deepEqual(normalizeHashtags([runOn, '#Posadas']), ['#Posadas']);
  assert.equal(normalizeHashtags(['#' + 'a'.repeat(MAX_HASHTAG_LENGTH)]).length, 1);
  assert.equal(normalizeHashtags(['#' + 'a'.repeat(MAX_HASHTAG_LENGTH + 1)]).length, 0);
});

test('removes punctuation, duplicates and caps the list at six', () => {
  assert.deepEqual(normalizeHashtags(['#Ventas.', '#ventas', '#A', '#B', '#C', '#D', '#E', '#F']), [
    '#Ventas',
    '#A',
    '#B',
    '#C',
    '#D',
    '#E',
  ]);
});

test('returns an empty list for missing or invalid input', () => {
  assert.deepEqual(normalizeHashtags(undefined), []);
  assert.deepEqual(normalizeHashtags('#Encarnación'), []);
  assert.deepEqual(normalizeHashtags([null, 42, '#', '  ']), []);
});

test('drops the garbage the model sometimes returns: other scripts and placeholders', () => {
  const real = ['#Oberá办事处的名称通常不会出现特殊符号保持简洁即可', '#Oberá', '#Misiones', '#invalid_length_check_avoided_1', '#tag2', '#Hashtag3', '#tag_1'];
  assert.deepEqual(normalizeHashtags(real), ['#Oberá', '#Misiones']);
  assert.deepEqual(normalizeHashtags(['#Ñandutí', '#COVID19', '#Real_Madrid', '#8M', '#Müller']), ['#Ñandutí', '#COVID19', '#Real_Madrid', '#8M', '#Müller']);
});

test('keywords get the same cleaning and keep their spaces', () => {
  assert.deepEqual(cleanKeywords(['Marta Ríos', ' Casa de la Cultura ', '办事处', 'tag2', 7, '']), ['Marta Ríos', 'Casa de la Cultura']);
  assert.deepEqual(cleanKeywords(undefined), []);
});

test('three or more valid hashtags are used as they are, without adding keywords', () => {
  assert.deepEqual(hashtagsOrKeywords(['#Posadas', '#Salud', '#Dengue'], ['Oberá'], 'Policiales'), ['#Posadas', '#Salud', '#Dengue']);
});

test('fewer than three valid hashtags are completed up to three', () => {
  assert.deepEqual(hashtagsOrKeywords(['#Posadas', '#tag2'], ['Oberá', 'posadas', 'Hospital Samic', 'Salud'], 'Policiales'), ['#Posadas', '#Policiales', '#Oberá']);
});

test('without valid hashtags they are built from the category and the keywords of the note', () => {
  const keywords = ['Estados Unidos', 'soberanía tecnológica', 'Emmanuel Jaffrot', 'Tecnología', 'una frase demasiado larga para ser etiqueta'];
  const expected = ['#Tecnología', '#EstadosUnidos', '#SoberaníaTecnológica'];
  assert.deepEqual(hashtagsOrKeywords([], keywords, 'Tecnología'), expected);
  assert.deepEqual(hashtagsOrKeywords(['#' + 'a'.repeat(MAX_HASHTAG_LENGTH + 1)], keywords, 'Tecnología'), expected);
  assert.deepEqual(hashtagsOrKeywords(undefined, undefined, undefined), []);
});
