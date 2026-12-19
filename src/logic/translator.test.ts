import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isTargetLang,
  normalizeLanguage,
  parseGoogleTranslateResponse,
  preserveEdgeWhitespace,
  shouldTranslateText,
  splitIntoBatches,
} from './translator';

test('normalizeLanguage maps browser locales accurately with English fallback', () => {
  assert.equal(normalizeLanguage('en-US'), 'en');
  assert.equal(normalizeLanguage('hi-IN'), 'hi');
  assert.equal(normalizeLanguage('es-MX'), 'es');
  assert.equal(normalizeLanguage('fr-FR'), 'en');
  assert.equal(normalizeLanguage(undefined), 'en');
  assert.equal(isTargetLang('hi'), true);
  assert.equal(isTargetLang('es'), true);
  assert.equal(isTargetLang('en'), false);
});

test('shouldTranslateText accepts prose and labels while skipping code, commands, paths, and numbers', () => {
  assert.equal(shouldTranslateText('Start at the bottom: Physical CPU, RAM, Disk & NIC hardware'), true);
  assert.equal(shouldTranslateText('Explore'), true);
  assert.equal(shouldTranslateText('Hardware (CPU/RAM/NIC)'), true);
  assert.equal(shouldTranslateText('01 / 06'), false);
  assert.equal(shouldTranslateText('75 ms'), false);
  assert.equal(shouldTranslateText('v1.2.0'), false);
  assert.equal(shouldTranslateText('/var/run/docker.sock'), false);
  assert.equal(shouldTranslateText('kubectl apply -f deploy.yaml'), false);
  assert.equal(shouldTranslateText('docker run -d --name api nginx'), false);
  assert.equal(
    shouldTranslateText(
      'Docker Engine: CLI speaks REST over /var/run/docker.sock to root dockerd daemon, which delegates container lifecycle to containerd and runc.'
    ),
    true
  );
  assert.equal(shouldTranslateText('payments-canary-route'), false);
  assert.equal(shouldTranslateText('Built to Orchestrate'), false);
  assert.equal(shouldTranslateText('@trivediayush'), false);
  assert.equal(shouldTranslateText('apiVersion: apps/v1'), false);
});

test('preserveEdgeWhitespace keeps surrounding inline spacing intact', () => {
  assert.equal(preserveEdgeWhitespace('  Hello world ', 'Hola mundo'), '  Hola mundo ');
  assert.equal(preserveEdgeWhitespace('Live Labs', '  Laboratorios en vivo  '), 'Laboratorios en vivo');
});

test('splitIntoBatches respects both maxItems and maxChars constraints', () => {
  const many = Array.from({ length: 10 }, (_, i) => `item-${i}`);
  const byItems = splitIntoBatches(many, 4, 1000);
  assert.equal(byItems.length, 3);
  assert.equal(byItems[0].length, 4);
  assert.equal(byItems[2].length, 2);

  const byChars = splitIntoBatches(['a'.repeat(50), 'b'.repeat(50), 'c'.repeat(50)], 10, 80);
  assert.equal(byChars.length, 3);
});

test('parseGoogleTranslateResponse handles single string, string array, and nested tuple arrays', () => {
  assert.deepEqual(parseGoogleTranslateResponse('Hola', 1), ['Hola']);
  assert.deepEqual(parseGoogleTranslateResponse(['Hola', 'Adiós'], 2), ['Hola', 'Adiós']);
  assert.deepEqual(
    parseGoogleTranslateResponse(
      [
        ['नमस्ते', 'en'],
        ['दुनिया', 'en'],
      ],
      2
    ),
    ['नमस्ते', 'दुनिया']
  );
});
