import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { detectCodeLanguage, tokenizeCodeLine } from './codeSyntax';

describe('codeSyntax', () => {
  it('detects YAML manifests cleanly over shell snippets', () => {
    const yaml = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: payments-api
spec:
  replicas: 3`;
    assert.equal(detectCodeLanguage(yaml), 'yaml');
  });

  it('detects shell and kubectl commands cleanly', () => {
    const shell = `kubectl apply -f deployment.yaml -n prod
ss -tulpn | grep 8080`;
    assert.equal(detectCodeLanguage(shell), 'shell');
  });

  it('tokenizes YAML keys, operators, numbers, booleans, and inline comments', () => {
    const tokens = tokenizeCodeLine('  replicas: 3 # desired count', 'yaml');
    assert.equal(tokens.find((t) => t.kind === 'key')?.text, 'replicas');
    assert.equal(tokens.find((t) => t.kind === 'operator')?.text, ':');
    assert.equal(tokens.find((t) => t.kind === 'number')?.text, '3');
    assert.equal(tokens.find((t) => t.kind === 'comment')?.text, '# desired count');

    const boolTokens = tokenizeCodeLine('  readOnlyRootFilesystem: true', 'yaml');
    assert.equal(boolTokens.find((t) => t.kind === 'bool')?.text, 'true');

    const sepTokens = tokenizeCodeLine('---', 'yaml');
    assert.equal(sepTokens[0]?.kind, 'docsep');
  });

  it('tokenizes shell commands, flags, pipes, and quoted strings', () => {
    const tokens = tokenizeCodeLine(
      'kubectl get pods -n prod --selector="app=api" | grep Running',
      'shell'
    );
    assert.equal(tokens.some((t) => t.kind === 'command' && t.text === 'kubectl'), true);
    assert.equal(tokens.some((t) => t.kind === 'flag' && t.text === '-n'), true);
    assert.equal(tokens.some((t) => t.kind === 'flag' && t.text === '--selector'), true);
    assert.equal(tokens.some((t) => t.kind === 'operator' && t.text === '|'), true);
    assert.equal(tokens.some((t) => t.kind === 'command' && t.text === 'grep'), true);
  });
});
