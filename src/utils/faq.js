export const FAQ_TOPICS = [
  'jenis_kost',
  'sekamar_berdua',
  'jam_malam',
  'tamu',
  'merokok',
  'hewan',
  'survei',
  'akses',
  'pembayaran',
  'jaminan',
  'fasilitas',
  'keamanan',
  'layanan',
  'listrik',
  'lainnya',
];

export const FAQ_TOPIC_LABELS = {
  jenis_kost: 'Jenis kost',
  sekamar_berdua: 'Sekamar berdua',
  jam_malam: 'Jam malam',
  tamu: 'Tamu',
  merokok: 'Merokok',
  hewan: 'Hewan peliharaan',
  survei: 'Survei lokasi',
  akses: 'Akses jalan',
  pembayaran: 'Pembayaran',
  jaminan: 'Jaminan & deposit',
  fasilitas: 'Fasilitas umum',
  keamanan: 'Keamanan',
  layanan: 'Layanan kost',
  listrik: 'Listrik',
  lainnya: 'Lainnya',
};

const TOPIC_INDEX = new Map(FAQ_TOPICS.map((topic, idx) => [topic, idx]));

export function sortFaqs(entries = []) {
  return [...entries].sort((a, b) => {
    const ta = TOPIC_INDEX.has(a.topic) ? TOPIC_INDEX.get(a.topic) : 999;
    const tb = TOPIC_INDEX.has(b.topic) ? TOPIC_INDEX.get(b.topic) : 999;
    if (ta !== tb) return ta - tb;
    return Number(a.id || 0) - Number(b.id || 0);
  });
}

export function groupFaqsByTopic(entries = []) {
  const sorted = sortFaqs(entries);
  const map = new Map();
  for (const entry of sorted) {
    const topic = FAQ_TOPIC_LABELS[entry.topic] ? entry.topic : 'lainnya';
    if (!map.has(topic)) {
      map.set(topic, {
        topic,
        label: FAQ_TOPIC_LABELS[topic],
        entries: [],
      });
    }
    map.get(topic).entries.push(entry);
  }
  return Array.from(map.values());
}

/**
 * "Kenapa di sini" di beranda (urutan jaminan, jam_malam, listrik, keamanan)
 * hanya dari profil kost publik dan entri FAQ terverifikasi aktif.
 */
export function pickHomeHighlights(faqs = [], property = null) {
  const byTopic = new Map();
  for (const item of sortFaqs(faqs)) {
    if (!byTopic.has(item.topic)) byTopic.set(item.topic, item);
  }

  const out = [];
  for (const topic of ['jaminan', 'jam_malam', 'listrik', 'keamanan']) {
    const entry = byTopic.get(topic);
    if (topic === 'listrik' && property?.electricity_included === 'termasuk') {
      out.push({
        topic: 'listrik',
        title: 'Listrik termasuk harga kamar',
        description:
          entry?.answer ||
          'Pemakaian listrik standar sudah termasuk harga kamar bulanan.',
      });
    } else if (entry) {
      out.push({
        topic,
        title: entry.question,
        description: entry.answer,
      });
    }
  }
  return out;
}

/**
 * "Yang perlu diketahui" di halaman kamar (listrik, jaminan, pembayaran, sekamar_berdua).
 */
export function pickRoomKnowItems(faqs = [], property = null) {
  const byTopic = new Map();
  for (const item of sortFaqs(faqs)) {
    if (!byTopic.has(item.topic)) byTopic.set(item.topic, item);
  }

  const out = [];
  for (const topic of ['listrik', 'jaminan', 'pembayaran', 'sekamar_berdua']) {
    const entry = byTopic.get(topic);
    if (topic === 'listrik' && property?.electricity_included === 'termasuk') {
      out.push({
        topic: 'listrik',
        title: 'Listrik termasuk harga kamar',
        description:
          entry?.answer ||
          'Pemakaian listrik standar sudah termasuk biaya bulanan.',
      });
    } else if (entry) {
      out.push({
        topic,
        title: entry.question,
        description: entry.answer,
      });
    }
  }
  return out;
}

export function pickSurveyFaq(faqs = []) {
  return sortFaqs(faqs).find((item) => item.topic === 'survei') || null;
}

export function validateFaqForm(values) {
  const errors = {};
  const topic = String(values.topic ?? '').trim();
  if (!FAQ_TOPICS.includes(topic)) {
    errors.topic = 'Pilih topik FAQ yang sah.';
  }

  const question = String(values.question ?? '').trim();
  if (!question) {
    errors.question = 'Pertanyaan wajib diisi.';
  } else if (question.length > 200) {
    errors.question = 'Pertanyaan maksimal 200 karakter.';
  }

  const answer = String(values.answer ?? '').trim();
  if (!answer) {
    errors.answer = 'Jawaban wajib diisi.';
  } else if (answer.length > 600) {
    errors.answer = 'Jawaban maksimal 600 karakter.';
  }

  const sourceNote = String(values.source_note ?? '').trim();
  if (sourceNote.length > 200) {
    errors.source_note = 'Catatan sumber maksimal 200 karakter.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors, payload: null };
  }

  return {
    valid: true,
    errors: {},
    payload: {
      topic,
      question,
      answer,
      source_note: sourceNote === '' ? null : sourceNote,
    },
  };
}
