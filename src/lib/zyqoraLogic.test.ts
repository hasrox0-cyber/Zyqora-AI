import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildToolSystemPrompt,
  chunkDocumentText,
  estimateTokens,
  evaluatePasswordStrength,
  getAvailableModels,
  resolveActiveModel,
  sanitizeConversationTitle,
  validateAttachment,
  validateGoogleAnalyticsId,
} from './zyqoraLogic';

test('model catalog returns only configured available models', () => {
  const models = getAvailableModels();
  assert.ok(models.length >= 2);
  assert.ok(models.every((m) => m.available && !m.requiresPaidKey));
  assert.equal(resolveActiveModel('nonexistent-model').id, 'gemini-4-hydrogen');
  assert.equal(resolveActiveModel('gemini-3.1-flash-lite').id, 'gemini-3.1-flash-lite');
});

test('password strength evaluates weak, fair, good, and strong tiers', () => {
  assert.equal(evaluatePasswordStrength('abc').label, 'Weak');
  assert.equal(evaluatePasswordStrength('password1').score, 2);
  assert.equal(evaluatePasswordStrength('ZyqoraAI!2026').label, 'Strong');
});

test('attachment validation enforces extensions, size, and path safety', () => {
  assert.equal(validateAttachment('report.pdf', 'application/pdf', 2048).valid, true);
  assert.equal(validateAttachment('notes.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 1024).valid, true);
  assert.equal(validateAttachment('../secret.txt', 'text/plain', 500).valid, false);
  assert.equal(validateAttachment('script.exe', 'application/octet-stream', 500).valid, false);
  assert.equal(validateAttachment('huge.pdf', 'application/pdf', 15 * 1024 * 1024).valid, false);
});

test('document chunking prioritizes chunks matching user query', () => {
  const filler = 'Alpha beta gamma delta epsilon. '.repeat(120);
  const target = 'Quantum entanglement coherence protocol verification metric 9942. '.repeat(20);
  const fullText = `${filler}\n${target}\n${filler}`;
  const chunks = chunkDocumentText(fullText, 'quantum entanglement coherence', 2, 800);
  assert.ok(chunks.length >= 1);
  assert.ok(chunks[0].toLowerCase().includes('quantum'));
});

test('token estimation and title sanitization produce clean bounds', () => {
  assert.equal(estimateTokens(''), 0);
  assert.equal(estimateTokens('12345678'), 2);
  assert.equal(sanitizeConversationTitle('   '), 'New Conversation');
  assert.ok(sanitizeConversationTitle('A'.repeat(120)).length <= 72);
});

test('tool system prompts inject configured options', () => {
  const prompt = buildToolSystemPrompt('translator', { targetLang: 'Japanese' });
  assert.ok(prompt.includes('Japanese'));
});

test('Google Analytics ID validation normalizes valid GA4 IDs and rejects unsafe inputs', () => {
  assert.deepEqual(validateGoogleAnalyticsId('  '), { valid: true, normalized: '' });
  assert.deepEqual(validateGoogleAnalyticsId('g-ab12cd34ef'), {
    valid: true,
    normalized: 'G-AB12CD34EF',
  });
  assert.equal(validateGoogleAnalyticsId('UA-123456-1').valid, false);
  assert.equal(validateGoogleAnalyticsId('G-1234"><script>alert(1)</script>').valid, false);
});
