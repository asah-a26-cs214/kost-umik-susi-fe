// Antrean satu kali untuk klik tombol "Tanya chatbot" sebelum widget lazy selesai mount.
export const OPEN_CHATBOT_EVENT = 'kost-open-chatbot';

let chatReady = false;
let pendingOpen = false;

export function requestOpenChatbot() {
  if (typeof window === 'undefined') return;
  if (chatReady) {
    window.dispatchEvent(new CustomEvent(OPEN_CHATBOT_EVENT));
  } else {
    pendingOpen = true;
  }
}

export function markChatReady() {
  chatReady = true;
  if (pendingOpen && typeof window !== 'undefined') {
    pendingOpen = false;
    window.dispatchEvent(new CustomEvent(OPEN_CHATBOT_EVENT));
  }
}

export function markChatNotReady() {
  chatReady = false;
}
