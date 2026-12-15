import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SOCIAL_CARD_FIELDS,
  SOCIAL_DEFAULTS,
  SOCIAL_HANDLE_MAX_LENGTH,
  SOCIAL_NETWORKS,
  hasSocialFields,
  networksWithValue,
  normalizeSocialHandle,
  rawSocialHandle,
  selectedSocialNetworks,
  socialFooter,
  withSocialField,
  withSocialHandle,
  withSocialNetworkToggled,
  withoutSocialFields,
  type SocialCardFields,
} from './socialHandles';
import { HERMES_OFFICIAL_TEMPLATES } from '../data/hermesOfficialTemplates';

test('the networks are listed in a fixed order, Instagram first', () => {
  assert.deepEqual([...SOCIAL_NETWORKS], ['instagram', 'facebook', 'x', 'tiktok', 'youtube', 'whatsapp']);
});

test('a plain handle gets a single leading @ on the @ networks', () => {
  for (const network of ['instagram', 'facebook', 'x', 'tiktok', 'youtube'] as const) {
    assert.equal(normalizeSocialHandle(network, 'tumedio'), '@tumedio');
    assert.equal(normalizeSocialHandle(network, '  @tumedio  '), '@tumedio');
    assert.equal(normalizeSocialHandle(network, '@@tumedio'), '@tumedio');
    assert.equal(normalizeSocialHandle(network, 'tu.medio_2'), '@tu.medio_2');
  }
});

test('empty, blank or non-text values normalize to an empty string (never crash)', () => {
  for (const network of SOCIAL_NETWORKS) {
    for (const value of ['', '   ', '@', ' @@ ', undefined, null, 42, {}, ['x']]) {
      assert.equal(normalizeSocialHandle(network, value), '', `${network}: ${String(value)}`);
    }
  }
});

test('pasted profile URLs give the handle', () => {
  assert.equal(normalizeSocialHandle('instagram', 'https://www.instagram.com/tumedio/'), '@tumedio');
  assert.equal(normalizeSocialHandle('instagram', 'instagram.com/tumedio?igsh=abc123'), '@tumedio');
  assert.equal(normalizeSocialHandle('facebook', 'https://facebook.com/TuMedio'), '@TuMedio');
  assert.equal(normalizeSocialHandle('facebook', 'https://m.facebook.com/tumedio/?ref=bookmarks'), '@tumedio');
  assert.equal(normalizeSocialHandle('facebook', 'https://www.facebook.com/pages/TuMedio/12345'), '@TuMedio');
  assert.equal(normalizeSocialHandle('x', 'https://x.com/tumedio'), '@tumedio');
  assert.equal(normalizeSocialHandle('x', 'https://twitter.com/tumedio/status/1'), '@tumedio');
  assert.equal(normalizeSocialHandle('tiktok', 'https://www.tiktok.com/@tumedio?lang=es'), '@tumedio');
  assert.equal(normalizeSocialHandle('youtube', 'https://www.youtube.com/@tumedio'), '@tumedio');
  assert.equal(normalizeSocialHandle('youtube', 'youtube.com/@tumedio/videos'), '@tumedio');
});

test('YouTube legacy channel links show the channel name or id without @', () => {
  assert.equal(normalizeSocialHandle('youtube', 'https://www.youtube.com/c/TuMedioTV'), 'TuMedioTV');
  assert.equal(normalizeSocialHandle('youtube', 'https://www.youtube.com/user/tumedio'), 'tumedio');
  assert.equal(normalizeSocialHandle('youtube', 'https://www.youtube.com/channel/UC123abc'), 'UC123abc');
});

test('links that are not a profile show the text without protocol and www', () => {
  assert.equal(normalizeSocialHandle('instagram', 'https://www.instagram.com/p/Cxyz/'), 'instagram.com/p/Cxyz/');
  assert.equal(normalizeSocialHandle('facebook', 'https://facebook.com/profile.php?id=100'), 'facebook.com/profile.php?id=100');
  // A link of another site in this field is shown as typed too, never as a fake handle.
  assert.equal(normalizeSocialHandle('x', 'https://tumedio.com/x'), 'tumedio.com/x');
});

test('a name with spaces is shown as a name (no @), spaces collapsed', () => {
  assert.equal(normalizeSocialHandle('facebook', '  Tu   Medio Digital '), 'Tu Medio Digital');
});

test('long values are shortened with an ellipsis', () => {
  const long = 'a'.repeat(60);
  const shown = normalizeSocialHandle('instagram', long);
  assert.equal(shown.length, SOCIAL_HANDLE_MAX_LENGTH);
  assert.ok(shown.startsWith('@aaa'));
  assert.ok(shown.endsWith('…'));
  assert.equal(normalizeSocialHandle('instagram', 'a'.repeat(SOCIAL_HANDLE_MAX_LENGTH - 1)).length, SOCIAL_HANDLE_MAX_LENGTH);
});

test('WhatsApp: the text as typed (trimmed), phone links as +number, channel links as a short label', () => {
  assert.equal(normalizeSocialHandle('whatsapp', '  +54 9 11 1234-5678 '), '+54 9 11 1234-5678');
  assert.equal(normalizeSocialHandle('whatsapp', 'Canal Tu Medio'), 'Canal Tu Medio');
  assert.equal(normalizeSocialHandle('whatsapp', '@tumedio'), '@tumedio');
  assert.equal(normalizeSocialHandle('whatsapp', 'https://wa.me/5491112345678'), '+5491112345678');
  assert.equal(normalizeSocialHandle('whatsapp', 'https://api.whatsapp.com/send?phone=5491112345678'), '+5491112345678');
  assert.equal(normalizeSocialHandle('whatsapp', 'https://whatsapp.com/channel/0029VaAbCdEf'), 'Canal de WhatsApp');
  assert.equal(normalizeSocialHandle('whatsapp', 'https://www.whatsapp.com/channel/0029VaAbCdEf'), 'Canal de WhatsApp');
  assert.equal(normalizeSocialHandle('whatsapp', 'https://chat.whatsapp.com/AbCdEf'), 'WhatsApp');
});

test('odd input never throws', () => {
  for (const network of SOCIAL_NETWORKS) {
    for (const value of ['https://', 'http://instagram.com', 'instagram.com/', '%E0%A4%A', 'https://x.com/%E0%A4%A', '////', '?', '#']) {
      assert.doesNotThrow(() => normalizeSocialHandle(network, value), `${network}: ${value}`);
    }
  }
});

test('Instagram is read from instagramHandle, the rest from socialHandles', () => {
  const source = { instagramHandle: '@ig', socialHandles: { x: 'xx', whatsapp: ' ' } };
  assert.equal(rawSocialHandle(source, 'instagram'), '@ig');
  assert.equal(rawSocialHandle(source, 'x'), 'xx');
  assert.equal(rawSocialHandle(source, 'facebook'), '');
  assert.equal(rawSocialHandle(undefined, 'x'), '');
  assert.equal(rawSocialHandle({ socialHandles: { x: 5 as unknown as string } }, 'x'), '');
});

test('networksWithValue lists only networks with a shown value, in the fixed order', () => {
  assert.deepEqual(networksWithValue(undefined), []);
  assert.deepEqual(networksWithValue({}), []);
  assert.deepEqual(
    networksWithValue({ instagramHandle: '', socialHandles: { whatsapp: '+54 11', x: '@', youtube: 'tv', facebook: 'fb' } }),
    ['facebook', 'youtube', 'whatsapp']
  );
  assert.deepEqual(networksWithValue({ instagramHandle: '@ig' }), ['instagram']);
  // Old identities and garbage stored values keep working.
  assert.deepEqual(networksWithValue({ socialHandles: null as unknown as undefined }), []);
  assert.deepEqual(networksWithValue({ socialHandles: 'x' as unknown as undefined }), []);
});

test('withSocialHandle stores the text as typed and a cleared field removes its key', () => {
  const identity = { id: 'a', name: 'Medio', instagramHandle: '@ig' };
  const withX = withSocialHandle(identity, 'x', 'https://x.com/tumedio');
  assert.deepEqual(withX, { ...identity, socialHandles: { x: 'https://x.com/tumedio' } });
  assert.equal('socialHandles' in identity, false, 'the original is not changed');

  const both = withSocialHandle(withX, 'tiktok', '@tt');
  assert.deepEqual(both.socialHandles, { x: 'https://x.com/tumedio', tiktok: '@tt' });

  const clearedX = withSocialHandle(both, 'x', '');
  assert.deepEqual(clearedX.socialHandles, { tiktok: '@tt' });
  assert.equal('x' in (clearedX.socialHandles || {}), false);

  // Clearing the last one removes socialHandles entirely: the document is as before.
  const clearedAll = withSocialHandle(clearedX, 'tiktok', '   ');
  assert.deepEqual(clearedAll, identity);
  assert.equal('socialHandles' in clearedAll, false);
  assert.equal(JSON.stringify(clearedAll).includes('undefined'), false);
});

test('no card field set (and the 4 official templates) = no socials on the card', () => {
  const source = { instagramHandle: '@ig', socialHandles: { x: 'xx' } };
  assert.equal(socialFooter(source, {}), null);
  assert.equal(hasSocialFields({}), false);
  for (const template of HERMES_OFFICIAL_TEMPLATES) {
    for (const field of SOCIAL_CARD_FIELDS) assert.equal(field in template.defaultCustomization, false);
    assert.equal(socialFooter(source, template.defaultCustomization), null);
  }
});

test('defaults: icon + handle, in its own footer row, every network with a value', () => {
  assert.deepEqual(SOCIAL_DEFAULTS, { style: 'icon-handle', placement: 'footer' });
  const source = { instagramHandle: 'instagram.com/tumedio', socialHandles: { whatsapp: 'https://wa.me/54911', x: 'tumedio' } };
  assert.deepEqual(socialFooter(source, { showSocialHandles: true }), {
    style: 'icon-handle',
    placement: 'footer',
    items: [
      { network: 'instagram', label: '@tumedio' },
      { network: 'x', label: '@tumedio' },
      { network: 'whatsapp', label: '+54911' },
    ],
  });
});

test('switch on but nothing to show = no socials element', () => {
  assert.equal(socialFooter(undefined, { showSocialHandles: true }), null);
  assert.equal(socialFooter({}, { showSocialHandles: true }), null);
  assert.equal(socialFooter({ instagramHandle: '@ig' }, { showSocialHandles: true, socialNetworks: [] }), null);
  assert.equal(socialFooter({ instagramHandle: '@ig' }, { showSocialHandles: false }), null);
});

test('the chosen networks, style and placement are applied; invalid values fall back to the defaults', () => {
  const source = { instagramHandle: '@ig', socialHandles: { facebook: 'fb', youtube: 'yt' } };
  const footer = socialFooter(source, {
    showSocialHandles: true,
    socialNetworks: ['youtube', 'instagram', 'tiktok'],
    socialStyle: 'icon-only',
    socialPlacement: 'beside-link',
  });
  assert.deepEqual(footer, {
    style: 'icon-only',
    placement: 'beside-link',
    items: [
      { network: 'instagram', label: '@ig' },
      { network: 'youtube', label: '@yt' },
    ],
  });
  const fallback = socialFooter(source, {
    showSocialHandles: true,
    socialNetworks: 'all' as unknown as [],
    socialStyle: 'big' as unknown as 'icon-only',
    socialPlacement: 'top' as unknown as 'footer',
  });
  assert.equal(fallback?.style, 'icon-handle');
  assert.equal(fallback?.placement, 'footer');
  assert.equal(fallback?.items.length, 3);
});

test('selectedSocialNetworks: unset = all available; a list keeps only valid available networks, in order', () => {
  const available = ['instagram', 'x', 'whatsapp'] as const;
  assert.deepEqual(selectedSocialNetworks({}, available), ['instagram', 'x', 'whatsapp']);
  assert.deepEqual(selectedSocialNetworks({ socialNetworks: ['whatsapp', 'tiktok', 'instagram'] }, available), [
    'instagram',
    'whatsapp',
  ]);
  assert.deepEqual(selectedSocialNetworks({ socialNetworks: ['nope' as 'x'] }, available), []);
});

test('toggling networks stores an explicit list, and back to all available removes the key', () => {
  const available = ['instagram', 'x', 'whatsapp'] as const;
  const base: SocialCardFields = { showSocialHandles: true };
  const withoutX = withSocialNetworkToggled(base, available, 'x', false);
  assert.deepEqual(withoutX, { showSocialHandles: true, socialNetworks: ['instagram', 'whatsapp'] });
  const none = withSocialNetworkToggled(withSocialNetworkToggled(withoutX, available, 'instagram', false), available, 'whatsapp', false);
  assert.deepEqual(none.socialNetworks, []);
  const back = withSocialNetworkToggled(withoutX, available, 'x', true);
  assert.deepEqual(back, { showSocialHandles: true });
  assert.equal('socialNetworks' in back, false);
});

test('withSocialField / withoutSocialFields add and delete keys (never store undefined)', () => {
  const base = HERMES_OFFICIAL_TEMPLATES[0].defaultCustomization;
  const on = withSocialField(base, 'showSocialHandles', true);
  assert.equal(on.showSocialHandles, true);
  assert.equal(hasSocialFields(on), true);
  const styled = withSocialField(withSocialField(on, 'socialStyle', 'icon-only'), 'socialPlacement', 'beside-link');
  const unset = withSocialField(styled, 'socialStyle', undefined);
  assert.equal('socialStyle' in unset, false);
  const reset = withoutSocialFields(withSocialField(styled, 'socialNetworks', ['x']));
  assert.deepEqual(reset, base);
  for (const field of SOCIAL_CARD_FIELDS) assert.equal(field in reset, false);
});

