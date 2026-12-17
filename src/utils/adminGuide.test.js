import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ADMIN_GUIDE_PRIVACY_NOTE, ADMIN_GUIDE_SECTIONS } from '../data/adminGuideSections.js';
import { filterAdminGuideSections, normalizeGuideQuery } from './adminGuide.js';

describe('adminGuide data and search utilities', () => {
  it('has unique ids, sequential numbers, valid /admin quick links, and zero reference leaks', () => {
    assert.ok(ADMIN_GUIDE_SECTIONS.length >= 10, 'Expected comprehensive guide sections');

    const ids = new Set();
    const forbiddenPatterns = [
      /mamikos/i,
      /\/pengelola\//i,
      /\[alamat situs\]/i,
      /periksa fakta/i,
      /panduan\/\d+/i,
    ];

    const fullCorpus = [ADMIN_GUIDE_PRIVACY_NOTE];

    ADMIN_GUIDE_SECTIONS.forEach((section, idx) => {
      assert.ok(section.id && !ids.has(section.id), `Duplicate or empty section id: ${section.id}`);
      ids.add(section.id);
      assert.equal(section.number, idx + 1);
      assert.ok(section.title && section.summary);
      if (section.quickLink) {
        assert.match(section.quickLink.to, /^\/admin(\/|$)/);
      }

      fullCorpus.push(section.title, section.summary, section.note || '');
      for (const block of section.blocks || []) {
        fullCorpus.push(
          block.heading || '',
          ...(block.paragraphs || []),
          ...(block.steps || []),
          ...(block.bullets || []),
        );
      }
    });

    const combined = fullCorpus.join('\n');
    for (const pattern of forbiddenPatterns) {
      assert.doesNotMatch(combined, pattern, `Guide content must not match forbidden pattern ${pattern}`);
    }
  });

  it('filters sections cleanly by multi-word Indonesian queries', () => {
    assert.equal(normalizeGuideQuery('  Poster   QR '), 'poster qr');
    assert.equal(filterAdminGuideSections(ADMIN_GUIDE_SECTIONS, '').length, ADMIN_GUIDE_SECTIONS.length);

    const posterMatches = filterAdminGuideSections(ADMIN_GUIDE_SECTIONS, 'poster A4');
    assert.ok(posterMatches.some((s) => s.id === 'bagikan-dan-poster'));

    const sitemapMatches = filterAdminGuideSections(ADMIN_GUIDE_SECTIONS, 'sitemap.xml');
    assert.ok(sitemapMatches.some((s) => s.id === 'simulasi-demo-dan-google'));

    const none = filterAdminGuideSections(ADMIN_GUIDE_SECTIONS, 'xyz-tidak-ada-topik-ini');
    assert.equal(none.length, 0);
  });
});
