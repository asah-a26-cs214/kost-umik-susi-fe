import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAT_STORAGE_KEY,
  DEFAULT_WELCOME_MESSAGE,
  clearChatSession,
  loadChatSession,
  saveChatSession,
} from './chatStorage.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, val) => map.set(key, String(val)),
    removeItem: (key) => map.delete(key),
  };
}

test('loadChatSession returns default welcome message when storage is empty or corrupted', () => {
  const storage = createMemoryStorage();
  const initial = loadChatSession(storage);
  assert.ok(initial.sessionId.startsWith('web-'));
  assert.deepEqual(initial.messages, [DEFAULT_WELCOME_MESSAGE]);

  storage.setItem(CHAT_STORAGE_KEY, '{broken json');
  const recovered = loadChatSession(storage);
  assert.deepEqual(recovered.messages, [DEFAULT_WELCOME_MESSAGE]);
});

test('saveChatSession and loadChatSession persist sessionId and messages across route changes', () => {
  const storage = createMemoryStorage();
  const messages = [
    DEFAULT_WELCOME_MESSAGE,
    { id: 'user-1', role: 'user', content: 'Ada kamar AC?' },
    {
      id: 'bot-2',
      role: 'assistant',
      content: 'Kamar A1 tersedia.',
      source_type: 'dynamic_db',
      fallback: false,
      matched_rooms: [{ code: 'A1', price_monthly: 1100000 }],
      whatsapp_url: null,
    },
  ];
  saveChatSession({ sessionId: 'web-test-123', messages }, storage);

  const loaded = loadChatSession(storage);
  assert.equal(loaded.sessionId, 'web-test-123');
  assert.equal(loaded.messages.length, 3);
  assert.equal(loaded.messages[1].content, 'Ada kamar AC?');
  assert.equal(loaded.messages[2].matched_rooms[0].code, 'A1');
});

test('saveChatSession keeps welcome message and caps persisted history length', () => {
  const storage = createMemoryStorage();
  const many = [
    DEFAULT_WELCOME_MESSAGE,
    ...Array.from({ length: 40 }, (_, i) => ({
      id: `user-${i + 1}`,
      role: 'user',
      content: `Pesan ${i + 1}`,
    })),
  ];
  saveChatSession({ sessionId: 'web-cap', messages: many }, storage);

  const loaded = loadChatSession(storage);
  assert.equal(loaded.messages.length, 30);
  assert.equal(loaded.messages[0].id, 'welcome');
  assert.equal(loaded.messages[loaded.messages.length - 1].content, 'Pesan 40');
});

test('clearChatSession removes stored history cleanly', () => {
  const storage = createMemoryStorage();
  saveChatSession(
    {
      sessionId: 'web-clear',
      messages: [DEFAULT_WELCOME_MESSAGE, { id: 'u1', role: 'user', content: 'Halo' }],
    },
    storage,
  );
  clearChatSession(storage);
  assert.equal(storage.getItem(CHAT_STORAGE_KEY), null);
});
