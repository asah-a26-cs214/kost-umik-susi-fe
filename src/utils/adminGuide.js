// Utilitas pencarian dan validasi untuk halaman /admin/panduan.

export function normalizeGuideQuery(raw) {
  return String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function sectionSearchHaystack(section) {
  const parts = [section.shortLabel, section.title, section.summary, section.note || ''];
  for (const block of section.blocks || []) {
    parts.push(block.heading || '');
    for (const p of block.paragraphs || []) parts.push(p);
    for (const s of block.steps || []) parts.push(s);
    for (const b of block.bullets || []) parts.push(b);
  }
  return parts.join(' ').toLowerCase();
}

export function filterAdminGuideSections(sections, rawQuery) {
  const query = normalizeGuideQuery(rawQuery);
  if (!query) return sections;
  const terms = query.split(' ').filter(Boolean);
  return sections.filter((section) => {
    const haystack = sectionSearchHaystack(section);
    return terms.every((term) => haystack.includes(term));
  });
}
