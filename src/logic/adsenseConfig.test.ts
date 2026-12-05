import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAdSenseScriptSrc,
  formatAdsTxtLine,
  isValidAdSenseClientId,
  isValidAdSenseSlotId,
  resolveAdSenseConfig,
} from './adsenseConfig';

test('validates canonical 16-digit Google AdSense ca-pub client IDs only', () => {
  assert.equal(isValidAdSenseClientId('ca-pub-1234567890123456'), true);
  assert.equal(isValidAdSenseClientId('  ca-pub-9876543210987654  '), true);
  assert.equal(isValidAdSenseClientId(''), false);
  assert.equal(isValidAdSenseClientId('ca-pub-XXXXXXXXXXXXXXXX'), false);
  assert.equal(isValidAdSenseClientId('ca-pub-12345'), false);
  assert.equal(isValidAdSenseClientId('ca-pub-1234567890123456"><script>alert(1)</script>'), false);
});

test('validates numeric AdSense slot IDs and rejects malformed strings', () => {
  assert.equal(isValidAdSenseSlotId('1234567890'), true);
  assert.equal(isValidAdSenseSlotId('abc1234567'), false);
  assert.equal(isValidAdSenseSlotId('123'), false);
});

test('builds allowlisted Google AdSense script URL only for valid publisher IDs', () => {
  assert.equal(
    buildAdSenseScriptSrc('ca-pub-1234567890123456'),
    'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1234567890123456'
  );
  assert.equal(buildAdSenseScriptSrc('MY_ADSENSE_CLIENT_ID'), null);
  assert.equal(buildAdSenseScriptSrc(undefined), null);
});

test('resolveAdSenseConfig disables ads cleanly when unconfigured and formats ads.txt', () => {
  const disabled = resolveAdSenseConfig(undefined, undefined);
  assert.equal(disabled.enabled, false);
  assert.equal(disabled.clientId, null);
  assert.equal(disabled.scriptSrc, null);

  const active = resolveAdSenseConfig('ca-pub-1234567890123456', '9876543210');
  assert.equal(active.enabled, true);
  assert.equal(active.clientId, 'ca-pub-1234567890123456');
  assert.equal(active.slotId, '9876543210');
  assert.equal(
    formatAdsTxtLine('ca-pub-1234567890123456'),
    'google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0'
  );
});
