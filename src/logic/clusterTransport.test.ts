import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LocalClusterTransport,
  WebSocketClusterTransport,
  parseSafeClusterWsUrl,
} from './clusterTransport';

test('parseSafeClusterWsUrl accepts valid ws and wss URLs', () => {
  assert.equal(parseSafeClusterWsUrl('wss://pty.example.com/ws'), 'wss://pty.example.com/ws');
  assert.equal(parseSafeClusterWsUrl('  ws://localhost:8080/pty  '), 'ws://localhost:8080/pty');
});

test('parseSafeClusterWsUrl rejects non-WebSocket and malformed URLs', () => {
  assert.equal(parseSafeClusterWsUrl(undefined), null);
  assert.equal(parseSafeClusterWsUrl(''), null);
  assert.equal(parseSafeClusterWsUrl('   '), null);
  assert.equal(parseSafeClusterWsUrl('https://example.com/ws'), null);
  assert.equal(parseSafeClusterWsUrl('http://localhost:8080'), null);
  assert.equal(parseSafeClusterWsUrl('javascript:alert(1)'), null);
  assert.equal(parseSafeClusterWsUrl('not a url'), null);
});

test('WebSocketClusterTransport falls back gracefully to LocalClusterTransport on invalid URL', () => {
  const transport = new WebSocketClusterTransport('https://invalid.example.com', 'default');
  const chunks: string[] = [];
  const statuses: string[] = [];
  let stateSeen = false;

  transport.connect({
    onData: (c) => chunks.push(c),
    onStateChange: () => {
      stateSeen = true;
    },
    onConnectionChange: (s) => statuses.push(s),
  });

  assert.equal(stateSeen, true);
  assert.ok(statuses.includes('connected'));
  assert.ok(chunks.join('').includes('Local Cluster Engine'));
  transport.dispose();
});

test('LocalClusterTransport connects, accepts input, and disposes cleanly', () => {
  const transport = new LocalClusterTransport('default');
  const chunks: string[] = [];
  transport.connect({
    onData: (c) => chunks.push(c),
    onStateChange: () => undefined,
  });
  transport.sendInput('help\r');
  assert.ok(chunks.join('').includes('kubectl'));
  transport.dispose();
  const lenAfterDispose = chunks.length;
  transport.sendInput('kubectl get pods\r');
  assert.equal(chunks.length, lenAfterDispose);
});
