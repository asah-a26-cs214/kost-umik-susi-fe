// Uji asap Playwright pasca-deploy untuk Frontend CD (Cloud Run).
// Memeriksa 5 jalur inti produksi secara baca-saja:
// 1. Beranda (/) memuat >= 1 kartu kamar.
// 2. Detail kamar terbuka saat kartu diklik.
// 3. Tautan WhatsApp di detail kamar memuat kode kamar.
// 4. /biaya-dan-aturan memuat >= 1 entri FAQ.
// 5. /admin mengalihkan pengunjung tanpa sesi ke /admin/login.
//
// Gagal = keluar dengan kode non-nol sehingga workflow CD gagal (tanpa rollback otomatis).

import playwright from 'playwright';

const { chromium } = playwright;

const BASE_URL = (process.env.SMOKE_BASE_URL || 'https://kostumiksusi.live').replace(/\/+$/, '');
const STEP_TIMEOUT_MS = Number(process.env.SMOKE_TIMEOUT_MS || 25_000);
const MAX_ATTEMPTS = Number(process.env.SMOKE_ATTEMPTS || 3);

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function waitMs(ms) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function runSmokeOnce() {
  const browser = await chromium.launch({ headless: true });
  const pageErrors = [];

  try {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
    });
    const page = await context.newPage();
    page.setDefaultTimeout(STEP_TIMEOUT_MS);
    page.on('pageerror', (err) => {
      pageErrors.push(err?.message || String(err));
    });

    // 1. Beranda memuat >= 1 kartu kamar
    console.log(`[1/5] Membuka beranda ${BASE_URL}/ ...`);
    const homeRes = await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
    assert(homeRes && homeRes.status() === 200, `Beranda mengembalikan HTTP ${homeRes?.status()}`);

    const firstCard = page.locator('[data-testid="room-card"]').first();
    await firstCard.waitFor({ state: 'visible', timeout: STEP_TIMEOUT_MS });
    const cardCount = await page.locator('[data-testid="room-card"]').count();
    assert(cardCount >= 1, `Jumlah kartu kamar di beranda = ${cardCount}, minimal 1`);

    const roomCode = (await firstCard.getAttribute('data-code'))?.trim() || '';
    assert(roomCode.length > 0, 'Kartu kamar pertama tidak memiliki atribut data-code');
    console.log(`      OK: ${cardCount} kartu kamar tampil, kartu pertama = ${roomCode}`);

    // 2. Detail kamar terbuka
    console.log(`[2/5] Membuka detail kamar ${roomCode} ...`);
    await Promise.all([
      page.waitForURL(
        (url) => decodeURIComponent(url.pathname).toLowerCase() === `/kamar/${roomCode.toLowerCase()}`,
        { timeout: STEP_TIMEOUT_MS },
      ),
      firstCard.click(),
    ]);

    const detailHeading = page
      .getByRole('heading', { level: 1, name: new RegExp(escapeRegex(roomCode), 'i') })
      .first();
    await detailHeading.waitFor({ state: 'visible', timeout: STEP_TIMEOUT_MS });
    const headingText = (await detailHeading.innerText()).trim();
    console.log(`      OK: detail kamar terbuka ("${headingText}")`);

    // 3. Tautan WhatsApp berisi kode kamar
    console.log(`[3/5] Memeriksa tautan WhatsApp untuk kamar ${roomCode} ...`);
    const waLink = page.locator('[data-testid="room-whatsapp-button"]').first();
    await waLink.waitFor({ state: 'visible', timeout: STEP_TIMEOUT_MS });
    const waHref = (await waLink.getAttribute('href')) || '';
    assert(
      /^https:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(waHref),
      `Tautan WhatsApp tidak valid: "${waHref}"`,
    );
    let decodedHref = waHref;
    try {
      decodedHref = decodeURIComponent(waHref);
    } catch {
      // tetap pakai waHref mentah bila terdapat karakter % tidak standar
    }
    assert(
      decodedHref.toLowerCase().includes(roomCode.toLowerCase()),
      `Tautan WhatsApp tidak memuat kode kamar "${roomCode}": ${decodedHref}`,
    );
    console.log(`      OK: tautan WhatsApp valid dan berisi kode ${roomCode}`);

    // 4. /biaya-dan-aturan berisi entri
    console.log(`[4/5] Memeriksa ${BASE_URL}/biaya-dan-aturan ...`);
    const faqRes = await page.goto(`${BASE_URL}/biaya-dan-aturan`, {
      waitUntil: 'domcontentloaded',
    });
    assert(
      faqRes && faqRes.status() === 200,
      `/biaya-dan-aturan mengembalikan HTTP ${faqRes?.status()}`,
    );
    const firstFaqEntry = page.locator('section[id^="topik-"] h3').first();
    await firstFaqEntry.waitFor({ state: 'visible', timeout: STEP_TIMEOUT_MS });
    const faqFailedCount = await page.locator('[data-testid="public-faq-failed"]').count();
    assert(faqFailedCount === 0, 'Halaman /biaya-dan-aturan menampilkan pesan gagal muat');
    const faqCount = await page.locator('section[id^="topik-"] h3').count();
    assert(faqCount >= 1, `Jumlah entri di /biaya-dan-aturan = ${faqCount}, minimal 1`);
    console.log(`      OK: /biaya-dan-aturan menampilkan ${faqCount} entri FAQ`);

    await context.close();

    // 5. /admin dialihkan ke /admin/login (konteks bersih tanpa sesi)
    console.log(`[5/5] Memeriksa pengalihan ${BASE_URL}/admin -> /admin/login ...`);
    const anonContext = await browser.newContext({
      viewport: { width: 1280, height: 800 },
    });
    const anonPage = await anonContext.newPage();
    anonPage.setDefaultTimeout(STEP_TIMEOUT_MS);
    anonPage.on('pageerror', (err) => {
      pageErrors.push(err?.message || String(err));
    });

    await anonPage.goto(`${BASE_URL}/admin`, { waitUntil: 'domcontentloaded' });
    await anonPage.waitForURL((url) => url.pathname === '/admin/login', {
      timeout: STEP_TIMEOUT_MS,
    });
    await anonPage.locator('input[type="email"]').waitFor({
      state: 'visible',
      timeout: STEP_TIMEOUT_MS,
    });
    console.log(`      OK: /admin dialihkan ke ${anonPage.url()}`);

    await anonContext.close();

    assert(
      pageErrors.length === 0,
      `Terjadi galat runtime halaman (pageerror): ${pageErrors.join(' | ')}`,
    );
  } finally {
    await browser.close();
  }
}

let lastError = null;
for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
  try {
    console.log(`=== Uji asap pasca-deploy (percobaan ${attempt}/${MAX_ATTEMPTS}) ke ${BASE_URL} ===`);
    await runSmokeOnce();
    console.log('=== SEMUA 5 UJI ASAP PASCA-DEPLOY LULUS ===');
    process.exit(0);
  } catch (err) {
    lastError = err;
    console.error(`[GAGAL percobaan ${attempt}/${MAX_ATTEMPTS}] ${err?.message || err}`);
    if (attempt < MAX_ATTEMPTS) {
      console.log('Menunggu 5 detik sebelum mencoba ulang...');
      await waitMs(5_000);
    }
  }
}

console.error(`=== UJI ASAP PASCA-DEPLOY GAGAL: ${lastError?.message || lastError} ===`);
process.exit(1);
