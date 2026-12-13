import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildChatHistoryPayload,
  parseInlineMarkdown,
  parseMarkdownBlocks,
  sanitizeAssistantReply,
  shouldShowFallbackWhatsapp,
} from './chatMessage.js';

test('sanitizeAssistantReply strips Sumber footer and [S1] citations', () => {
  const raw = 'Tidak ada jam malam [S1].\n\nSumber: [S1] FAQ Jam Malam';
  assert.equal(sanitizeAssistantReply(raw), 'Tidak ada jam malam.');
});

test('parseInlineMarkdown renders bold, italic, and safe links without raw asterisks', () => {
  const tokens = parseInlineMarkdown('**Kamar A1** harga *Rp1.500.000* (`tersedia`)');
  assert.deepEqual(tokens, [
    { type: 'bold', text: 'Kamar A1' },
    { type: 'text', text: ' harga ' },
    { type: 'italic', text: 'Rp1.500.000' },
    { type: 'text', text: ' (' },
    { type: 'code', text: 'tersedia' },
    { type: 'text', text: ')' },
  ]);
});

test('parseMarkdownBlocks parses bullet lists and preserves uppercase text', () => {
  const md = 'DAFTAR KAMAR:\n* **KAMAR A1** — Tersedia\n- **KAMAR B1** — Terisi';
  const blocks = parseMarkdownBlocks(md);
  assert.equal(blocks.length, 2);
  assert.equal(blocks[0].type, 'paragraph');
  assert.equal(blocks[0].tokens[0].text, 'DAFTAR KAMAR:');
  assert.equal(blocks[1].type, 'ul');
  assert.equal(blocks[1].items.length, 2);
  assert.equal(blocks[1].items[0][0].text, 'KAMAR A1');
});

test('shouldShowFallbackWhatsapp is true only on fallback with valid wa.me URL', () => {
  assert.equal(
    shouldShowFallbackWhatsapp({
      role: 'assistant',
      source_type: 'dynamic_db',
      fallback: false,
      whatsapp_url: 'https://wa.me/6281310892977',
    }),
    false,
  );
  assert.equal(
    shouldShowFallbackWhatsapp({
      role: 'assistant',
      source_type: 'fallback',
      fallback: true,
      whatsapp_url: 'https://wa.me/6281310892977',
    }),
    true,
  );
  assert.equal(
    shouldShowFallbackWhatsapp({
      role: 'assistant',
      source_type: 'fallback',
      fallback: true,
      whatsapp_url: 'javascript:alert(1)',
    }),
    false,
  );
});

test('buildChatHistoryPayload truncates long messages below backend 2000-char limit', () => {
  const longText = 'A'.repeat(2500);
  const payload = buildChatHistoryPayload([
    { id: 'welcome', role: 'assistant', content: 'Welcome' },
    { id: 'u1', role: 'user', content: 'Kamar apa saja?' },
    { id: 'b1', role: 'assistant', content: longText },
  ]);
  assert.equal(payload.length, 2);
  assert.equal(payload[1].content.length, 1800);
});
