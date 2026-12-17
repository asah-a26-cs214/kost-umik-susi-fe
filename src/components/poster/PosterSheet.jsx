import { QRCodeSVG } from 'qrcode.react';
import posterHouseUrl from '../../assets/poster-house.webp';
import { POSTER_CONTENT, POSTER_FEATURES } from '../../utils/poster';
import BrandLogo from '../ui/BrandLogo';
import { PosterCurvedArrow, PosterFeatureIcon } from './PosterIcons';

// Lembar poster cetak A4 portrait (210 × 297 mm) yang dibangun ulang dari
// Poster Kost Umik Susi A4.pdf memakai HTML/CSS + container query (cqw)
// agar proporsi layar (HP & desktop) dan hasil cetak A4 satu halaman identik.
export default function PosterSheet({ qrUrl }) {
  return (
    <article
      data-testid="poster-a4-sheet"
      aria-label={`Poster cetak A4 ${POSTER_CONTENT.headerBrand}`}
      className="poster-a4-paper mx-auto w-full max-w-[794px] bg-white text-[#0F1E4B]"
    >
      <div className="poster-a4-content flex h-full w-full flex-col justify-between font-sans font-bold">
        {/* 1. Header: Logo + nama kost & lokasi */}
        <header className="flex items-center gap-[2.55cqw]">
          <BrandLogo
            alt={`Logo ${POSTER_CONTENT.headerBrand}`}
            size={64}
            className="h-[8.54cqw] w-[8.54cqw] rounded-[2.06cqw]"
          />
          <p className="min-w-0 truncate text-[3.84cqw] leading-[1.15] font-bold tracking-[-0.02em] text-[#0F1E4B]">
            <span translate="no">{POSTER_CONTENT.headerBrand}</span>
            {' · '}
            <span>{POSTER_CONTENT.headerLocation}</span>
          </p>
        </header>

        {/* 2. Hero biru + ilustrasi rumah transparan */}
        <section className="relative flex h-[37.93cqw] w-full items-center overflow-hidden rounded-[3.48cqw] bg-[#2563EB] px-[3.32cqw]">
          {/* Lingkaran dekoratif latar belakang hero sesuai PDF */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute rounded-full bg-[#4179EF]"
            style={{
              width: '43.73cqw',
              height: '43.73cqw',
              left: '61.85%',
              top: '53.9%',
              transform: 'translate(-50%, -50%)',
            }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute rounded-full bg-[#5689F3]"
            style={{
              width: '24.13cqw',
              height: '24.13cqw',
              left: '98.47%',
              top: '1.6%',
              transform: 'translate(-50%, -50%)',
            }}
          />

          {/* Ilustrasi rumah WebP transparan di sisi kanan */}
          <img
            src={posterHouseUrl}
            alt="Ilustrasi bangunan dua lantai Kost Umik Susi"
            width={1200}
            height={1131}
            decoding="sync"
            data-testid="poster-house-img"
            className="pointer-events-none absolute right-[0.95%] bottom-[1.09cqw] z-10 w-[39.54%] max-w-none select-none"
          />

          {/* Teks judul utama di sisi kiri */}
          <div className="relative z-20 flex flex-col items-start">
            <h2 className="text-[10.45cqw] leading-[1.04] font-bold tracking-[-0.02em] text-white">
              {POSTER_CONTENT.heroLine1}
            </h2>
            <p className="mt-[0.8cqw] text-[7.28cqw] leading-[1.1] font-bold tracking-[-0.018em] text-white">
              {POSTER_CONTENT.heroLine2}
            </p>
            <div className="mt-[2.2cqw] inline-flex items-center rounded-[1.66cqw] bg-[#FBBF24] px-[2.59cqw] py-[1.45cqw]">
              <span className="text-[6.94cqw] leading-[1.08] font-bold tracking-[-0.012em] text-[#0F1E4B]">
                {POSTER_CONTENT.heroHighlight}
              </span>
            </div>
          </div>
        </section>

        {/* 3. Enam keunggulan berikon (2 kolom × 3 baris dengan garis pemisah lembut) */}
        <section aria-label="Keunggulan kost" className="px-[1.13cqw]">
          <ul className="grid grid-cols-2 gap-x-[4.5cqw]">
            {POSTER_FEATURES.map((feature, index) => {
              const hasBottomDivider = index < 4;
              return (
                <li
                  key={feature.id}
                  className={`flex items-center gap-[2.15cqw] py-[2.12cqw] ${
                    hasBottomDivider ? 'border-b-[0.17cqw] border-[#D4E1F9]' : ''
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="flex h-[9.27cqw] w-[9.27cqw] shrink-0 items-center justify-center rounded-[2.27cqw] bg-[#E9F0FF] p-[1.52cqw]"
                  >
                    <PosterFeatureIcon name={feature.icon} className="h-full w-full" />
                  </span>
                  <span className="min-w-0 text-[3.72cqw] leading-[1.12] font-bold tracking-[-0.015em] text-[#0F1E4B]">
                    {feature.lines.map((line) => (
                      <span key={line} className="block whitespace-nowrap">
                        {line}
                      </span>
                    ))}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        {/* 4. Panel navy bawah + QR dinamis */}
        <section className="relative flex h-[52.63cqw] w-full items-stretch justify-between overflow-hidden rounded-[3.48cqw] bg-[#0F1E4B] p-[2.61cqw]">
          {/* Lingkaran dekoratif panel navy sesuai PDF */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute rounded-full bg-[#152D6A]"
            style={{
              width: '32.14cqw',
              height: '32.14cqw',
              left: '-3.74%',
              bottom: '-11.1%',
              transform: 'translate(-50%, 50%)',
            }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute rounded-full bg-[#2149A8]"
            style={{
              width: '43.31cqw',
              height: '43.31cqw',
              right: '-4.27%',
              top: '-7.0%',
              transform: 'translate(50%, -50%)',
            }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute rounded-full bg-[#2563EB]"
            style={{
              width: '32.98cqw',
              height: '32.98cqw',
              right: '-1.63%',
              bottom: '-4.1%',
              transform: 'translate(50%, 50%)',
            }}
          />

          {/* Kolom kiri: ajakan + domain + panah ke QR */}
          <div className="relative z-10 flex w-[47.8%] flex-col justify-between py-[1.4cqw] pl-[1.1cqw]">
            <p className="text-[5.28cqw] leading-[1.16] font-bold tracking-[-0.012em] text-white">
              {POSTER_CONTENT.ctaLines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </p>

            <div className="inline-flex w-fit items-center rounded-[1.66cqw] bg-[#FBBF24] px-[2.1cqw] py-[1.35cqw]">
              <span
                translate="no"
                className="text-[4.4cqw] leading-[1.08] font-bold tracking-[-0.01em] text-[#0F1E4B]"
              >
                {POSTER_CONTENT.domainPill}
              </span>
            </div>

            <div className="relative pt-[1.2cqw] pb-[0.5cqw]">
              <PosterCurvedArrow className="pointer-events-none absolute -top-[1.4cqw] right-[-2.2cqw] h-[6.2cqw] w-[15.2cqw]" />
              <p className="text-[3.62cqw] leading-[1.15] font-bold tracking-[-0.012em] text-white">
                {POSTER_CONTENT.qrPromptLines.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </p>
            </div>
          </div>

          {/* Kolom kanan: kotak putih tajam berisi QR dinamis */}
          <div
            data-testid="poster-qr"
            className="relative z-10 flex aspect-square h-full shrink-0 items-center justify-center bg-white p-[4.55cqw]"
          >
            <QRCodeSVG
              value={qrUrl}
              size={256}
              bgColor="#FFFFFF"
              fgColor="#000000"
              level="M"
              title={`QR Code untuk ${qrUrl}`}
              className="h-full w-full"
            />
          </div>
        </section>
      </div>
    </article>
  );
}
