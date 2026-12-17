// Data simulasi panel pengelola berlabel jelas (tanpa menyentuh DB operasional & tanpa data Mamikos).
// Hanya dipakai ketika pengelola secara eksplisit mengaktifkan mode demo (?demo=1).

export const PANEL_DEMO_BADGE = 'Data simulasi';
export const PANEL_DEMO_LABEL = 'SIMULASI — bukan data usaha Kost Umik Susi';
export const PANEL_DEMO_SEED = 42;
export const PANEL_DEMO_CSV_DISABLED_NOTE =
  'Unduh CSV operasional dinonaktifkan selama mode demo agar data simulasi tidak pernah tercampur dengan catatan usaha asli.';

export function validateDemoEnvelope(payload) {
  if (!payload || typeof payload !== 'object') {
    return { valid: false, error: 'Payload simulasi kosong.' };
  }
  if (payload.is_simulated !== true) {
    return { valid: false, error: 'Payload simulasi wajib menandai is_simulated = true.' };
  }
  if (payload.label !== PANEL_DEMO_LABEL) {
    return { valid: false, error: 'Label simulasi wajib tidak cocok.' };
  }
  if (payload.seed !== PANEL_DEMO_SEED) {
    return { valid: false, error: 'Seed simulasi tidak valid.' };
  }
  return { valid: true, error: '' };
}

export function getDashboardDemoData() {
  const rooms = [
    {
      id: -101,
      code: 'SIM-D01',
      room_type: 'Kamar AC (Simulasi)',
      house: 'depan',
      price_monthly: 1250000,
      has_ac: true,
      size_m2: 9,
      status: 'available',
      verification_status: 'verified',
      is_active: true,
      data_source: 'simulated',
      updated_at: '2026-12-15T08:30:00+07:00',
      photos: [],
    },
    {
      id: -102,
      code: 'SIM-D02',
      room_type: 'Kamar AC (Simulasi)',
      house: 'depan',
      price_monthly: 1300000,
      has_ac: true,
      size_m2: 9,
      status: 'occupied',
      available_from: '2026-12-10',
      verification_status: 'verified',
      is_active: true,
      data_source: 'simulated',
      updated_at: '2026-12-14T10:15:00+07:00',
      photos: [],
    },
    {
      id: -103,
      code: 'SIM-B01',
      room_type: 'Kamar Non-AC (Simulasi)',
      house: 'belakang',
      price_monthly: 750000,
      has_ac: false,
      size_m2: 9,
      status: 'available',
      verification_status: 'verified',
      is_active: true,
      data_source: 'simulated',
      updated_at: '2026-12-13T16:00:00+07:00',
      photos: [],
    },
    {
      id: -104,
      code: 'SIM-B02',
      room_type: 'Kamar Non-AC (Simulasi)',
      house: 'belakang',
      price_monthly: 780000,
      has_ac: false,
      size_m2: 9,
      status: 'unconfirmed',
      verification_status: 'draft',
      is_active: true,
      data_source: 'simulated',
      updated_at: '2026-12-11T09:00:00+07:00',
      photos: [],
    },
  ];

  const payload = {
    is_simulated: true,
    label: PANEL_DEMO_LABEL,
    seed: PANEL_DEMO_SEED,
    summary: {
      total_active: 20,
      available: 4,
      occupied: 15,
      unconfirmed: 1,
      last_updated: '2026-12-15T08:30:00+07:00',
    },
    unconfirmedRooms: [rooms[3]],
    overdueAvailableRooms: [
      { id: -102, code: 'SIM-D02', available_from: '2026-12-10', house: 'depan' },
    ],
    waClicks30d: {
      total: 64,
      total_clicks: 64,
      period: '16 Nov–15 Des 2026',
      period_start: '2026-11-16',
      period_end: '2026-12-15',
      period_days: 30,
      period_label: '16 Nov–15 Des 2026 (30 hari, WIB)',
    },
    faqDraftCount: 1,
    pendingMaintenance: {
      total: 2,
      oldest: [
        { id: -1, location: 'SIM-D01', category: 'electricity', status: 'reported', reported_day: '2026-12-10', open_days: 6 },
        { id: -2, location: '__shared__', category: 'water', status: 'in_progress', reported_day: '2026-12-13', open_days: 3 },
      ],
    },
    incompleteRooms: {
      total_incomplete: 2,
      rooms: [
        {
          id: -104,
          code: 'SIM-B02',
          room_type: 'Kamar Non-AC (Simulasi)',
          verification_status: 'draft',
          reasons: ['no_photo', 'no_facilities'],
        },
        {
          id: -103,
          code: 'SIM-B01',
          room_type: 'Kamar Non-AC (Simulasi)',
          verification_status: 'verified',
          reasons: ['no_photo'],
        },
      ],
    },
    rooms,
    property: {
      name: 'Kost Umik Susi (Mode Demo)',
      address: 'Rungkut, Kota Surabaya',
      whatsapp_number: '6281234567890',
      maps_url: 'https://maps.google.com',
    },
    popularRooms: [
      {
        code: 'SIM-D01',
        room_type: 'Kamar AC (Simulasi)',
        house: 'depan',
        price_monthly: 1250000,
        status: 'available',
        popularity: { rank: 1, value: 18, wa_clicks_30d: 18, tied: false },
      },
      {
        code: 'SIM-B01',
        room_type: 'Kamar Non-AC (Simulasi)',
        house: 'belakang',
        price_monthly: 750000,
        status: 'available',
        popularity: { rank: 2, value: 14, wa_clicks_30d: 14, tied: false },
      },
      {
        code: 'SIM-D02',
        room_type: 'Kamar AC (Simulasi)',
        house: 'depan',
        price_monthly: 1300000,
        status: 'occupied',
        popularity: { rank: 3, value: 11, wa_clicks_30d: 11, tied: false },
      },
    ],
    popularMeta: {
      period_label: '16 Nov–15 Des 2026 (30 hari, WIB)',
      total_clicks: 64,
    },
  };

  const check = validateDemoEnvelope(payload);
  if (!check.valid) throw new Error(check.error);
  return payload;
}

export function getOwnerSummaryDemoData() {
  const payload = {
    is_simulated: true,
    label: PANEL_DEMO_LABEL,
    seed: PANEL_DEMO_SEED,
    month: {
      month: '2026-11',
      label: 'November 2026',
      previous: '2026-10',
      next: null,
      is_current: false,
      reference_day: '2026-11-30',
      invalid_requested: false,
    },
    trial: 'official',
    official_data_from: '2026-10-01',
    rooms: {
      counted: 20,
      occupied: 15,
      available: 4,
      unconfirmed: 1,
    },
    movements: {
      move_ins: 3,
      move_outs: 2,
    },
    longest_vacant: [
      { code: 'SIM-D01', days: 19, since: '2026-11-11' },
      { code: 'SIM-B01', days: 14, since: '2026-11-16' },
      { code: 'SIM-B05', days: 8, since: '2026-11-22' },
    ],
    traffic: {
      total_visits: 142,
      total_clicks: 28,
      rows: [
        { source: 'poster', label: 'Poster', visits: 38, clicks: 9 },
        { source: 'bagikan', label: 'Bagikan', visits: 44, clicks: 10 },
        { source: 'tautan', label: 'Tautan', visits: 29, clicks: 5 },
        { source: 'langsung', label: 'Langsung', visits: 31, clicks: 4 },
      ],
    },
    chat: {
      total: 34,
      rows: [
        { source_type: 'db_dynamic', label: 'Ketersediaan & harga kamar', count: 16 },
        { source_type: 'kb_rag', label: 'Biaya, aturan & fasilitas', count: 13 },
        { source_type: 'fallback', label: 'Dialihkan ke WhatsApp', count: 5 },
      ],
    },
    maintenance: {
      reported_count: 6,
      done_count: 5,
      pending_count: 2,
      avg_days_to_done: 2.4,
      by_category: [
        { category: 'electricity', label: 'Listrik', done_count: 3, avg_days: 2.0 },
        { category: 'water', label: 'Air', done_count: 2, avg_days: 3.0 },
      ],
    },
    action_brief: {
      state: 'official',
      start: '2026-11-01',
      end: '2026-11-30',
      partial: false,
      actions: [
        { kind: 'confirm', count: 1 },
        { kind: 'promote', code: 'SIM-D01', days: 19 },
        { kind: 'maintenance', count: 2 },
      ],
    },
  };

  const check = validateDemoEnvelope(payload);
  if (!check.valid) throw new Error(check.error);
  return payload;
}

export function getIndicatorsDemoData() {
  const prevClicks = [
    1, 1, 1, 0, 1, 1, 1, 1, 1, 1,
    1, 1, 1, 1, 0, 1, 1, 1, 1, 1,
    1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  ];
  const currClicks = [
    1, 0, // 16-17 Nov (1)
    1, 1, 0, 1, 1, 1, 1, // 18-24 Nov (6)
    1, 1, 2, 1, 1, 1, 1, // 25 Nov-1 Des (8)
    1, 2, 1, 2, 1, 2, 1, // 2-8 Des (10)
    2, 1, 2, 2, 1, 2, 1, // 9-15 Des (11)
  ];
  const dailySeries = [];
  const startUtcMs = Date.parse('2026-10-17T12:00:00.000Z');
  const dayMs = 24 * 60 * 60 * 1000;
  for (let i = 0; i < 60; i += 1) {
    const day = new Date(startUtcMs + i * dayMs).toISOString().slice(0, 10);
    if (i < 30) {
      dailySeries.push({
        day,
        visits: i < 6 ? 4 : 5,
        wa_clicks: prevClicks[i],
      });
    } else {
      const ci = i - 30;
      dailySeries.push({
        day,
        visits: ci < 12 ? 5 : 6,
        wa_clicks: currClicks[ci],
      });
    }
  }

  const payload = {
    is_simulated: true,
    label: PANEL_DEMO_LABEL,
    seed: PANEL_DEMO_SEED,
    filter: { house: null, ac: null, period_months: 6 },
    daily_series: dailySeries,
    occupancy: {
      has_real_verified_rooms: true,
      has_matching_rooms: true,
      data_recorded_since: '2026-07-01',
      longest_vacant_room: {
        code: 'SIM-D01',
        room_type: 'Kamar AC (Simulasi)',
        house: 'depan',
        has_ac: true,
        vacant_days: 19,
      },
      months: [
        {
          month_key: '2026-07',
          month_label: 'Juli 2026',
          occupied_days: 446,
          available_days: 174,
          occupancy_rate: 446 / 620,
          unconfirmed_days: 0,
        },
        {
          month_key: '2026-08',
          month_label: 'Agustus 2026',
          occupied_days: 484,
          available_days: 136,
          occupancy_rate: 484 / 620,
          unconfirmed_days: 0,
        },
        {
          month_key: '2026-09',
          month_label: 'September 2026',
          occupied_days: 486,
          available_days: 114,
          occupancy_rate: 486 / 600,
          unconfirmed_days: 0,
        },
        {
          month_key: '2026-10',
          month_label: 'Oktober 2026',
          occupied_days: 521,
          available_days: 99,
          occupancy_rate: 521 / 620,
          unconfirmed_days: 0,
        },
        {
          month_key: '2026-11',
          month_label: 'November 2026',
          occupied_days: 480,
          available_days: 118,
          occupancy_rate: 480 / 598,
          unconfirmed_days: 2,
        },
        {
          month_key: '2026-12',
          month_label: 'Desember 2026',
          occupied_days: 225,
          available_days: 72,
          occupancy_rate: 225 / 297,
          unconfirmed_days: 3,
        },
      ],
      vacant_rooms: [
        { code: 'SIM-D01', room_type: 'Kamar AC (Simulasi)', house: 'depan', has_ac: true, vacant_days: 19 },
        { code: 'SIM-B01', room_type: 'Kamar Non-AC (Simulasi)', house: 'belakang', has_ac: false, vacant_days: 14 },
        { code: 'SIM-B05', room_type: 'Kamar Non-AC (Simulasi)', house: 'belakang', has_ac: false, vacant_days: 8 },
      ],
    },
    traffic: {
      period: {
        start: '2026-11-16',
        end: '2026-12-15',
        days: 30,
        label: '16 Nov–15 Des 2026 (30 hari, WIB)',
      },
      total_visits: 168,
      total_wa_clicks: 36,
      total_clicks: 36,
      by_source: [
        { source: 'poster', label: 'Poster', visits: 44, wa_clicks: 11, clicks_per_visit: 11 / 44 },
        { source: 'bagikan', label: 'Bagikan', visits: 52, wa_clicks: 13, clicks_per_visit: 13 / 52 },
        { source: 'tautan', label: 'Tautan', visits: 37, wa_clicks: 7, clicks_per_visit: 7 / 37 },
        { source: 'langsung', label: 'Langsung', visits: 35, wa_clicks: 5, clicks_per_visit: 5 / 35 },
      ],
      filter_usage: [
        { key: 'ac', label: 'Filter AC', count: 58 },
        { key: 'available', label: 'Hanya tersedia', count: 49 },
        { key: 'max_price', label: 'Batas harga', count: 41 },
        { key: 'house', label: 'Bangunan depan/belakang', count: 27 },
      ],
    },
    chat: {
      period: {
        start: '2026-11-16',
        end: '2026-12-15',
        days: 30,
        label: '16 Nov–15 Des 2026 (30 hari, WIB)',
      },
      total_questions: 42,
      answered_count: 36,
      fallback_count: 6,
      answered_rate: 36 / 42,
      fallback_rate: 6 / 42,
      by_intent: [
        { intent: 'availability', label: 'Ketersediaan kamar', count: 14 },
        { intent: 'price', label: 'Harga & biaya', count: 11 },
        { intent: 'facilities', label: 'Fasilitas kamar', count: 8 },
        { intent: 'rules', label: 'Aturan kost', count: 5 },
        { intent: 'other', label: 'Pertanyaan lain', count: 4 },
      ],
      unanswered_topics: [
        {
          intent: 'keluhan',
          label: 'Keluhan / bantuan pengelola',
          no_info: 0,
          partial: 0,
          handed_off: 3,
          total: 3,
        },
        {
          intent: 'rag',
          label: 'Info kost & aturan (KB)',
          no_info: 2,
          partial: 1,
          handed_off: 0,
          total: 3,
        },
      ],
    },
    promotion_channels: {
      state: 'ready',
      official_data_from: '2026-10-01',
      available_from: '2026-11-26',
      previous: { start: '2026-10-21', end: '2026-11-17', days: 28 },
      latest: { start: '2026-11-18', end: '2026-12-15', days: 28 },
      channels: [
        {
          source: 'poster',
          label: 'Poster',
          previous: { visits: 28, wa_clicks: 6, clicks_per_visit: 6 / 28, recorded_days: 17 },
          latest: { visits: 41, wa_clicks: 10, clicks_per_visit: 10 / 41, recorded_days: 22 },
          visits_diff: 13,
          visits_trend: 'up',
          clicks_diff: 4,
          clicks_trend: 'up',
          suggestion_key: null,
          suggestion_text: null,
        },
        {
          source: 'bagikan',
          label: 'Bagikan',
          previous: { visits: 39, wa_clicks: 9, clicks_per_visit: 9 / 39, recorded_days: 20 },
          latest: { visits: 48, wa_clicks: 12, clicks_per_visit: 12 / 48, recorded_days: 24 },
          visits_diff: 9,
          visits_trend: 'up',
          clicks_diff: 3,
          clicks_trend: 'up',
          suggestion_key: null,
          suggestion_text: null,
        },
        {
          source: 'tautan',
          label: 'Tautan',
          previous: { visits: 24, wa_clicks: 5, clicks_per_visit: 5 / 24, recorded_days: 15 },
          latest: { visits: 34, wa_clicks: 7, clicks_per_visit: 7 / 34, recorded_days: 19 },
          visits_diff: 10,
          visits_trend: 'up',
          clicks_diff: 2,
          clicks_trend: 'up',
          suggestion_key: 'shareLink',
          suggestion_text: 'Pertimbangkan membagikan tautan lewat saluran serupa.',
        },
        {
          source: 'langsung',
          label: 'Langsung',
          previous: { visits: 31, wa_clicks: 5, clicks_per_visit: 5 / 31, recorded_days: 18 },
          latest: { visits: 29, wa_clicks: 4, clicks_per_visit: 4 / 29, recorded_days: 16 },
          visits_diff: -2,
          visits_trend: 'down',
          clicks_diff: -1,
          clicks_trend: 'down',
          suggestion_key: null,
          suggestion_text: null,
        },
      ],
    },
  };

  const check = validateDemoEnvelope(payload);
  if (!check.valid) throw new Error(check.error);
  return payload;
}

export function getOccupancyCyclesDemoData() {
  const rows = [
    {
      room_id: -1,
      code: 'SIM-01',
      room_type: 'Kamar AC',
      house: 'depan',
      has_ac: true,
      observed_days: 365,
      available_days: 34,
      unconfirmed_days: 0,
      cycles: 3,
      median_vacant_days: 9,
      ongoing_vacant_days: 0,
      ongoing_truncated: false,
      annual: true,
      review_days: ['2026-08-14'],
      maintenance_count: 5,
      repeated_categories: [
        { category: 'electricity', count: 3 },
        { category: 'water', count: 2 },
      ],
    },
    {
      room_id: -2,
      code: 'SIM-02',
      room_type: 'Kamar AC',
      house: 'depan',
      has_ac: true,
      observed_days: 365,
      available_days: 28,
      unconfirmed_days: 0,
      cycles: 2,
      median_vacant_days: 10.5,
      ongoing_vacant_days: 7,
      ongoing_truncated: false,
      annual: true,
      review_days: [],
      maintenance_count: 3,
      repeated_categories: [{ category: 'bathroom', count: 2 }],
    },
    {
      room_id: -3,
      code: 'SIM-03',
      room_type: 'Kamar Non-AC',
      house: 'belakang',
      has_ac: false,
      observed_days: 365,
      available_days: 22,
      unconfirmed_days: 0,
      cycles: 2,
      median_vacant_days: 11,
      ongoing_vacant_days: 0,
      ongoing_truncated: false,
      annual: true,
      review_days: [],
      maintenance_count: 3,
      repeated_categories: [{ category: 'internet', count: 2 }],
    },
    {
      room_id: -4,
      code: 'SIM-04',
      room_type: 'Kamar AC',
      house: 'depan',
      has_ac: true,
      observed_days: 340,
      available_days: 19,
      unconfirmed_days: 3,
      cycles: 2,
      median_vacant_days: 6.5,
      ongoing_vacant_days: 4,
      ongoing_truncated: false,
      annual: false,
      review_days: ['2026-05-09', '2026-10-02'],
      maintenance_count: 1,
      repeated_categories: [],
    },
    {
      room_id: -5,
      code: 'SIM-05',
      room_type: 'Kamar Non-AC',
      house: 'belakang',
      has_ac: false,
      observed_days: 120,
      available_days: 15,
      unconfirmed_days: 0,
      cycles: 0,
      median_vacant_days: null,
      ongoing_vacant_days: 15,
      ongoing_truncated: true,
      annual: false,
      review_days: [],
      maintenance_count: 0,
      repeated_categories: [],
    },
    {
      room_id: -6,
      code: 'SIM-06',
      room_type: 'Kamar Non-AC',
      house: 'belakang',
      has_ac: false,
      observed_days: 365,
      available_days: 8,
      unconfirmed_days: 0,
      cycles: 1,
      median_vacant_days: 8,
      ongoing_vacant_days: 0,
      ongoing_truncated: false,
      annual: true,
      review_days: [],
      maintenance_count: 1,
      repeated_categories: [],
    },
  ];

  const payload = {
    is_simulated: true,
    label: PANEL_DEMO_LABEL,
    seed: PANEL_DEMO_SEED,
    maintenance_connected: true,
    period: {
      status: 'ready',
      start: '2025-12-16',
      end: '2026-12-15',
      today: '2026-12-16',
      year_days: 365,
      days: 365,
      trial: false,
      official_data_from: '2025-12-16',
    },
    rows,
  };

  const check = validateDemoEnvelope(payload);
  if (!check.valid) throw new Error(check.error);
  return payload;
}

export function getChatAnswersDemoData() {
  const answers = [
    {
      id: -201,
      answer_text:
        'Saat ini tersedia **4 kamar kosong** di **Kost Umik Susi**:\n- **Kamar SIM-D01** (Kamar AC) — **Rp1.250.000/bulan**, Status: **Tersedia**.\n- **Kamar SIM-B01** (Kamar Non-AC) — **Rp750.000/bulan**, Status: **Tersedia**.\nLokasi kost di [alamat].',
      intent: 'tanya_ketersediaan',
      intent_label: 'Ketersediaan & harga kamar',
      source_type: 'dynamic_db',
      source_type_label: 'Data kamar (langsung)',
      is_fallback: false,
      confidence: 0.95,
      day_wib: '2026-12-16',
      created_at: '2026-12-16T07:15:00.000Z',
    },
    {
      id: -202,
      answer_text:
        'Maaf, informasi tersebut belum tersedia pada data kost. Silakan hubungi pengelola melalui WhatsApp di [disamarkan] untuk konfirmasi lebih lanjut.',
      intent: 'tanya_aturan',
      intent_label: 'Aturan & ketentuan kost',
      source_type: 'fallback',
      source_type_label: 'Fallback / dialihkan',
      is_fallback: true,
      confidence: 0.42,
      day_wib: '2026-12-16',
      created_at: '2026-12-16T04:40:00.000Z',
    },
    {
      id: -203,
      answer_text:
        'Kost Umik Susi merupakan kost putra dengan fasilitas WiFi bersama, dapur bersama, dan parkir motor. Untuk jam tamu dan ketentuan tambahan, lihat halaman Biaya & Aturan.',
      intent: 'tanya_fasilitas',
      intent_label: 'Fasilitas kamar & kost',
      source_type: 'static_kb',
      source_type_label: 'Info kost & AI',
      is_fallback: false,
      confidence: 0.84,
      day_wib: '2026-12-15',
      created_at: '2026-12-15T11:20:00.000Z',
    },
    {
      id: -204,
      answer_text:
        'Untuk laporan keluhan fasilitas atau bantuan mendesak, silakan langsung hubungi pengelola melalui WhatsApp di [disamarkan].',
      intent: 'keluhan',
      intent_label: 'Keluhan / bantuan pengelola',
      source_type: 'fallback',
      source_type_label: 'Fallback / dialihkan',
      is_fallback: true,
      confidence: 0.9,
      day_wib: '2026-12-15',
      created_at: '2026-12-15T06:05:00.000Z',
    },
  ];

  const payload = {
    is_simulated: true,
    label: PANEL_DEMO_LABEL,
    seed: PANEL_DEMO_SEED,
    answers,
    meta: {
      limit: 50,
      retention_days: 90,
      total_returned: answers.length,
      fallback_count: answers.filter((a) => a.is_fallback).length,
    },
  };

  const check = validateDemoEnvelope(payload);
  if (!check.valid) throw new Error(check.error);
  return payload;
}
