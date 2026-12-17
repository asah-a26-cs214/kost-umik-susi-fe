// Lab Uji Promosi A/B (simulasi deterministik fixed-horizon, tanpa DB write, tanpa kirim WA).
// Seluruh baris dan hasil wajib berlabel SIMULASI — bukan data usaha Kost Umik Susi.

export const PROMO_LAB_TITLE = 'Lab uji promosi A/B';
export const PROMO_LAB_SIMULATION_LABEL = 'SIMULASI — bukan data usaha Kost Umik Susi';
export const PROMO_LAB_PLAIN_SIMULATION_NOTE =
  'Halaman ini hanya contoh simulasi untuk melihat cara membandingkan dua kalimat promosi. Tidak mengirim pesan WhatsApp, tidak mengubah teks di halaman Bagikan, dan angkanya bukan dari pengunjung asli.';
export const PROMO_LAB_METHOD_NOTE =
  'Lab ini menjalankan simulasi statistik fixed-horizon untuk latihan rancangan uji pesan promosi. Tidak mengirim pesan WhatsApp, tidak mengubah teks di halaman Bagikan, dan tidak menggunakan data usaha nyata. Dua puluh kamar terlalu kecil bila kamar dijadikan unit pengacakan, sehingga simulasi memodelkan paparan independen.';

export const PROMO_LAB_DEFAULTS = {
  pA: 0.1,
  pB: 0.15,
  alpha: 0.05,
  power: 0.8,
  perArm: 800,
  seed: 42,
};

export const PROMO_VARIANTS = {
  A: {
    code: 'A',
    name: 'Pesan A',
    description: 'Menonjolkan harga bulanan dan ketersediaan kamar.',
  },
  B: {
    code: 'B',
    name: 'Pesan B',
    description: 'Menonjolkan fasilitas kamar dan keterangan biaya terverifikasi.',
  },
};

const CHANNELS = ['grup', 'poster', 'tautan'];
const WINDOW_START_MS = Date.UTC(2026, 10, 1); // 2026-11-01
const DAY_MS = 24 * 60 * 60 * 1000;

/** Fungsi kesalahan komplementer erfc(x) — pendekatan Abramowitz & Stegun 7.1.26. */
export function erfc(x) {
  const z = Math.abs(x);
  const t = 1 / (1 + 0.5 * z);
  const ans =
    t *
    Math.exp(
      -z * z -
        1.26551223 +
        t *
          (1.00002368 +
            t *
              (0.37409196 +
                t *
                  (0.09678418 +
                    t *
                      (-0.18628806 +
                        t *
                          (0.27886807 +
                            t *
                              (-1.13520398 +
                                t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))),
    );
  return x >= 0 ? ans : 2 - ans;
}

export function normalCdf(z) {
  return 0.5 * erfc(-z / Math.SQRT2);
}

/** Invers CDF normal baku (pendekatan Acklam, akurasi < 1.15e-9). */
export function normalInvCdf(p) {
  if (!(p > 0 && p < 1)) return Number.NaN;
  const a = [
    -3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2,
    -3.066479806614716e1, 2.506628277459239,
  ];
  const b = [
    -5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1,
    -1.328068155288572e1,
  ];
  const c = [
    -7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734,
    4.374664141464968, 2.938163982698783,
  ];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];

  const pLow = 0.02425;
  const pHigh = 1 - pLow;
  let q;
  let r;

  if (p < pLow) {
    q = Math.sqrt(-2 * Math.log(p));
    return (
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    );
  }
  if (p <= pHigh) {
    q = p - 0.5;
    r = q * q;
    return (
      ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
    );
  }
  q = Math.sqrt(-2 * Math.log(1 - p));
  return -(
    (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
    ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
  );
}

function hashSeedString(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createMulberry32(seedInt) {
  let a = seedInt >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function validateExperimentDesign(raw = {}) {
  const errors = {};
  const pA = Number(raw.pA);
  const pB = Number(raw.pB);
  const alpha = Number(raw.alpha);
  const power = Number(raw.power);
  const perArm = Number(raw.perArm);
  const seed = Number(raw.seed);

  if (!Number.isFinite(pA) || pA <= 0 || pA >= 1) {
    errors.pA = 'Proporsi awal A harus lebih dari 0% dan kurang dari 100%.';
  }
  if (!Number.isFinite(pB) || pB <= 0 || pB >= 1) {
    errors.pB = 'Proporsi target B harus lebih dari 0% dan kurang dari 100%.';
  }
  if (!errors.pA && !errors.pB && Math.abs(pA - pB) < 1e-9) {
    errors.pB = 'Proporsi target B harus berbeda dari proporsi awal A agar ukuran sampel dapat dihitung.';
  }
  if (!Number.isFinite(alpha) || alpha <= 0 || alpha >= 1) {
    errors.alpha = 'Tingkat signifikansi alpha harus antara 0 dan 1 (bawaan 0,05).';
  }
  if (!Number.isFinite(power) || power <= 0.5 || power >= 1) {
    errors.power = 'Daya uji (power) harus lebih dari 50% dan kurang dari 100%.';
  }
  if (!Number.isInteger(perArm) || perArm < 10 || perArm > 50000) {
    errors.perArm = 'Jumlah paparan per varian harus bilangan bulat antara 10 sampai 50.000.';
  }
  if (!Number.isInteger(seed) || seed < 0 || seed > 999999) {
    errors.seed = 'Seed harus bilangan bulat 0 sampai 999.999.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    design: { pA, pB, alpha, power, perArm, seed },
  };
}

export function planTwoProportionExperiment(design) {
  const { pA, pB, alpha, power, perArm, seed } = design;
  const delta = Math.abs(pB - pA);
  const m = (pA + pB) / 2;
  const nullSd = Math.sqrt(2 * m * (1 - m));
  const effectSd = Math.sqrt(pA * (1 - pA) + pB * (1 - pB));
  const zAlpha = normalInvCdf(1 - alpha / 2);
  const zPower = normalInvCdf(power);

  const minimumPerArm = Math.ceil(((zAlpha * nullSd + zPower * effectSd) / delta) ** 2);
  const plannedPowerRaw = 1 - normalCdf((zAlpha * nullSd - delta * Math.sqrt(perArm)) / effectSd);
  const plannedPower = Math.max(0, Math.min(1, plannedPowerRaw));

  return {
    pA,
    pB,
    alpha,
    power,
    perArm,
    seed,
    mde: pB - pA,
    zAlpha,
    zPower,
    minimumPerArm,
    minimumTotal: minimumPerArm * 2,
    plannedTotal: perArm * 2,
    plannedPower,
  };
}

function isoDayOffset(offsetDays) {
  return new Date(WINDOW_START_MS + offsetDays * DAY_MS).toISOString().slice(0, 10);
}

export function simulateScenarioRows({ scenario, pA, pB, perArm, seed }) {
  const rng = createMulberry32(hashSeedString(`${seed}-${scenario}`));
  const rows = [];

  for (let i = 0; i < perArm * 2; i += 1) {
    const variant = i % 2 === 0 ? 'A' : 'B';
    const prob = variant === 'A' ? pA : pB;
    const dayOffset = Math.floor(rng() * 28);
    const channel = CHANNELS[Math.floor(rng() * CHANNELS.length)];
    const clicked = rng() < prob ? 1 : 0;

    rows.push({
      id: `${scenario}-${String(i + 1).padStart(5, '0')}`,
      scenario,
      day: isoDayOffset(dayOffset),
      channel,
      variant,
      clicked,
      is_simulated: true,
      label: PROMO_LAB_SIMULATION_LABEL,
    });
  }

  return rows;
}

export function evaluateExperimentScenario(rows, plan) {
  const integrityErrors = [];
  const seenIds = new Set();
  let scenarioName = null;
  let nA = 0;
  let clicksA = 0;
  let nB = 0;
  let clicksB = 0;

  for (const row of rows) {
    if (row.is_simulated !== true || row.label !== PROMO_LAB_SIMULATION_LABEL) {
      integrityErrors.push('Ada baris tanpa label simulasi wajib.');
      break;
    }
    if (seenIds.has(row.id)) {
      integrityErrors.push(`ID baris duplikat ditemukan: ${row.id}.`);
      break;
    }
    seenIds.add(row.id);

    if (scenarioName === null) {
      scenarioName = row.scenario;
    } else if (row.scenario !== scenarioName) {
      integrityErrors.push('Skenario tercampur dalam satu evaluasi.');
      break;
    }

    if (row.variant !== 'A' && row.variant !== 'B') {
      integrityErrors.push(`Varian tidak sah: ${row.variant}.`);
      break;
    }
    if (row.clicked !== 0 && row.clicked !== 1) {
      integrityErrors.push('Nilai klik harus bilangan bulat 0 atau 1.');
      break;
    }

    if (row.variant === 'A') {
      nA += 1;
      clicksA += row.clicked;
    } else {
      nB += 1;
      clicksB += row.clicked;
    }
  }

  if (integrityErrors.length > 0) {
    return {
      ok: false,
      integrityErrors,
    };
  }

  const propA = nA > 0 ? clicksA / nA : 0;
  const propB = nB > 0 ? clicksB / nB : 0;
  const diff = propB - propA;
  const relativeChange = propA === 0 ? null : diff / propA;
  const relativeNote =
    propA === 0 ? 'Perubahan relatif tidak dapat dihitung karena proporsi A nol.' : '';

  const holdReasons = [];
  if (nA === 0 || nB === 0) {
    holdReasons.push('Salah satu varian tidak memiliki paparan.');
  }
  if (Math.min(nA, nB) < plan.minimumPerArm) {
    holdReasons.push(
      `Ukuran sampel per varian (${Math.min(nA, nB)}) masih di bawah kebutuhan minimum rancangan (${plan.minimumPerArm}).`,
    );
  }
  if (nA !== plan.perArm || nB !== plan.perArm) {
    holdReasons.push(
      `Jumlah paparan akhir (A=${nA}, B=${nB}) menyimpang dari batas tetap yang direncanakan (${plan.perArm} per varian).`,
    );
  }
  const minCell = Math.min(clicksA, nA - clicksA, clicksB, nB - clicksB);
  if (minCell < 5) {
    holdReasons.push(
      'Syarat pendekatan normal tidak terpenuhi (ada jumlah klik atau non-klik di bawah 5 pada salah satu varian).',
    );
  }

  let inference = null;
  if (holdReasons.length === 0) {
    const pooled = (clicksA + clicksB) / (nA + nB);
    const seNull = Math.sqrt(pooled * (1 - pooled) * (1 / nA + 1 / nB));
    const zStat = seNull > 0 ? diff / seNull : 0;
    const pValue = seNull > 0 ? erfc(Math.abs(zStat) / Math.SQRT2) : 1;
    const seWald = Math.sqrt((propA * (1 - propA)) / nA + (propB * (1 - propB)) / nB);
    const margin = plan.zAlpha * seWald;

    inference = {
      zStat,
      pValue,
      rejectH0: pValue < plan.alpha,
      ciLow: diff - margin,
      ciHigh: diff + margin,
      confidenceLevel: 1 - plan.alpha,
    };
  }

  return {
    ok: true,
    scenario: scenarioName,
    label: PROMO_LAB_SIMULATION_LABEL,
    is_simulated: true,
    arms: {
      A: { n: nA, clicks: clicksA, proportion: propA },
      B: { n: nB, clicks: clicksB, proportion: propB },
    },
    difference: diff,
    relativeChange,
    relativeNote,
    holdReasons,
    inference,
  };
}

export function runPromotionExperimentLab(rawDesign = PROMO_LAB_DEFAULTS) {
  const checked = validateExperimentDesign(rawDesign);
  if (!checked.valid) {
    return { ok: false, errors: checked.errors };
  }

  const plan = planTwoProportionExperiment(checked.design);

  const effectRows = simulateScenarioRows({
    scenario: 'effect',
    pA: plan.pA,
    pB: plan.pB,
    perArm: plan.perArm,
    seed: plan.seed,
  });
  const nullRows = simulateScenarioRows({
    scenario: 'null',
    pA: plan.pA,
    pB: plan.pA,
    perArm: plan.perArm,
    seed: plan.seed,
  });

  return {
    ok: true,
    label: PROMO_LAB_SIMULATION_LABEL,
    is_simulated: true,
    plan,
    scenarios: {
      effect: {
        title: 'Skenario 1 — Selisih rancangan (effect)',
        subtitle: `Proporsi ditanamkan: A ${(plan.pA * 100).toFixed(1)}% vs B ${(plan.pB * 100).toFixed(1)}%`,
        rows: effectRows,
        evaluation: evaluateExperimentScenario(effectRows, plan),
      },
      null: {
        title: 'Skenario 2 — Tanpa efek (null)',
        subtitle: `Proporsi ditanamkan sama: A ${(plan.pA * 100).toFixed(1)}% vs B ${(plan.pA * 100).toFixed(1)}%`,
        rows: nullRows,
        evaluation: evaluateExperimentScenario(nullRows, plan),
      },
    },
  };
}

function csvCell(value) {
  const s = String(value ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function buildSimulationCsv(rows) {
  const header = ['id', 'scenario', 'day', 'channel', 'variant', 'clicked', 'is_simulated', 'label'];
  const lines = [header.join(',')];
  for (const row of rows) {
    lines.push(
      [
        row.id,
        row.scenario,
        row.day,
        row.channel,
        row.variant,
        row.clicked,
        row.is_simulated,
        row.label,
      ]
        .map(csvCell)
        .join(','),
    );
  }
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

export function formatPctPoints(diff) {
  const pp = Number(diff) * 100;
  const sign = pp > 0 ? '+' : '';
  return `${sign}${pp.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} poin %`;
}

export function formatPctId(ratio) {
  return `${(Number(ratio) * 100).toLocaleString('id-ID', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`;
}

export function formatPer100Id(ratio) {
  const per100 = Math.max(0, Number(ratio) * 100);
  return per100.toLocaleString('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  });
}

export function formatPer100Label(ratio) {
  return `${formatPer100Id(ratio)} dari 100 orang`;
}

/**
 * Ringkasan bahasa sehari-hari untuk pemilik kost (tanpa jargon statistik)
 * berdasarkan hasil evaluasi simulasi yang sudah dihitung.
 */
export function buildPlainPromoSummary(evaluation, plan) {
  if (!evaluation || !evaluation.ok || !plan) {
    return {
      ok: false,
      winner: 'tie',
      status: 'insufficient_data',
      headline: 'Contoh perbandingan belum bisa ditampilkan.',
      conclusion: 'Periksa pengaturan simulasi di bagian Detail untuk analis atau kembalikan ke bawaan.',
      minimumPeoplePerMessage: plan?.minimumPerArm ?? 686,
      seenPerMessage: 0,
      barScaleMax: 0.2,
      barScaleMidLabel: '10',
      barScaleMaxLabel: '20 dari 100 orang',
      bars: [],
    };
  }

  const armA = evaluation.arms.A;
  const armB = evaluation.arms.B;
  const diff = armB.proportion - armA.proportion;
  const winner = Math.abs(diff) < 1e-9 ? 'tie' : diff > 0 ? 'B' : 'A';

  let status = 'too_close';
  if (evaluation.holdReasons.length > 0 || !evaluation.inference) {
    status = 'insufficient_data';
  } else if (evaluation.inference.rejectH0) {
    status = 'reliable';
  }

  const seenPerMessage = Math.min(armA.n, armB.n);
  const minimumPeoplePerMessage = plan.minimumPerArm;

  let headline;
  if (winner === 'tie') {
    headline = 'Pesan A dan Pesan B sama-sama banyak membuat orang menekan WhatsApp.';
  } else if (status === 'reliable') {
    headline = `${PROMO_VARIANTS[winner].name} lebih banyak membuat orang menekan WhatsApp.`;
  } else {
    headline = `Di contoh ini, ${PROMO_VARIANTS[winner].name} sedikit lebih banyak membuat orang menekan WhatsApp.`;
  }

  let conclusion;
  if (status === 'reliable') {
    conclusion = `Dengan ${seenPerMessage.toLocaleString('id-ID')} orang melihat tiap pesan, perbedaannya sudah bisa dipercaya pada contoh simulasi ini.`;
  } else if (status === 'insufficient_data') {
    conclusion = `Belum cukup data, perlu sekitar ${minimumPeoplePerMessage.toLocaleString('id-ID')} orang melihat tiap pesan agar perbedaannya bisa dipercaya.`;
  } else {
    conclusion = `Selisihnya masih terlalu tipis sehingga belum bisa dipastikan mana yang lebih unggul — perlu sekitar ${minimumPeoplePerMessage.toLocaleString('id-ID')} orang melihat tiap pesan agar perbedaan nyata bisa terlihat.`;
  }

  const maxProp = Math.max(armA.proportion, armB.proportion, 0);
  const roundedStepPct = Math.ceil((maxProp * 100) / 5) * 5;
  const barScaleMax = Math.min(1, Math.max(0.2, roundedStepPct / 100));
  const barScaleMaxPct = Math.round(barScaleMax * 100);

  const bars = ['A', 'B'].map((code) => {
    const arm = evaluation.arms[code];
    const variant = PROMO_VARIANTS[code];
    const widthPct =
      barScaleMax > 0
        ? Math.min(100, Math.max(0, Number(((arm.proportion / barScaleMax) * 100).toFixed(2))))
        : 0;
    return {
      code,
      name: variant.name,
      description: variant.description,
      n: arm.n,
      clicks: arm.clicks,
      proportion: arm.proportion,
      per100Number: formatPer100Id(arm.proportion),
      per100Text: formatPer100Label(arm.proportion),
      widthPct,
      isHigher: winner === code,
    };
  });

  return {
    ok: true,
    winner,
    status,
    headline,
    conclusion,
    minimumPeoplePerMessage,
    seenPerMessage,
    barScaleMax,
    barScaleMidLabel: formatPer100Id(barScaleMax / 2),
    barScaleMaxLabel: `${barScaleMaxPct.toLocaleString('id-ID')} dari 100 orang`,
    bars,
  };
}
