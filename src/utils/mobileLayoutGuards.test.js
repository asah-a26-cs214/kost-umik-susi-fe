import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const srcDir = resolve(here, '..');

function listSourceFiles(dir) {
  const results = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      results.push(...listSourceFiles(fullPath));
    } else if (/\.(jsx|js)$/.test(entry) && !entry.endsWith('.test.js')) {
      results.push(fullPath);
    }
  }
  return results;
}

describe('mobile layout responsive guards', () => {
  it('never combines bare hidden with buttonClass() on the same element across src/', () => {
    // Tailwind CSS v4 emits .inline-flex after .hidden, so `hidden ... ${buttonClass(...)}`
    // leaks desktop buttons into mobile layouts (< 1024 px).
    const offending = [];
    for (const file of listSourceFiles(srcDir)) {
      const content = readFileSync(file, 'utf8');
      const classNameMatches = content.matchAll(/className=\{`([\s\S]*?)`\}/g);
      for (const match of classNameMatches) {
        const expr = match[1];
        if (expr.includes('buttonClass(') && /(^|[\s`])hidden(\s|$)/.test(expr)) {
          offending.push(file);
        }
      }
    }
    assert.deepEqual(offending, []);
  });

  it('renders a single responsive CTA button inside the home survey invite card', () => {
    const source = readFileSync(resolve(srcDir, 'pages/CatalogPage.jsx'), 'utf8');
    const surveySectionMatch = source.match(
      /data-testid="survey-invite"[\s\S]*?<\/section>/,
    );
    assert.ok(surveySectionMatch, 'Expected survey-invite section in CatalogPage.jsx');
    const surveySection = surveySectionMatch[0];
    const askManagerLabels = surveySection.match(/Tanya pengelola/g) ?? [];
    assert.equal(askManagerLabels.length, 1, 'Survey card must render exactly one "Tanya pengelola" CTA');
    assert.match(surveySection, /data-testid="survey-invite-link"/);
    assert.match(surveySection, /lg:bg-accent/);
  });

  it('wraps compact and desktop room chatbot buttons cleanly in RoomDetailPage bottom bar', () => {
    const source = readFileSync(resolve(srcDir, 'pages/RoomDetailPage.jsx'), 'utf8');
    const barMatch = source.match(
      /data-testid="whatsapp-bar"[\s\S]*?data-testid="room-chatbot-button"[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/,
    );
    assert.ok(barMatch, 'Expected whatsapp-bar block in RoomDetailPage.jsx');
    const bar = barMatch[0];
    assert.match(bar, /data-testid="whatsapp-bar-price"/);
    assert.match(bar, /data-testid="whatsapp-bar-note"/);
    assert.match(bar, /<div className="flex shrink-0 lg:hidden">[\s\S]*?data-testid="room-chatbot-button-compact"/);
    assert.match(bar, /<div className="hidden lg:block">[\s\S]*?data-testid="room-chatbot-button"/);
    assert.match(source, /<ChatbotWidget[^>]*hideTrigger/);
  });

  it('uses compact horizontal padding on WhatsAppButton when compactMobileLabel is active', () => {
    const source = readFileSync(resolve(srcDir, 'components/WhatsAppButton.jsx'), 'utf8');
    assert.match(source, /compactMobileLabel\s*\?[\s\S]*?px-4[\s\S]*?md:px-5[\s\S]*?lg:min-h-\[52px\]/);
    assert.match(source, /<span className="sr-only">Tanya lewat <\/span>/);
  });

  it('proxies /sitemap.xml dynamically to backend instead of serving a static public/sitemap.xml', () => {
    const repoRoot = resolve(srcDir, '..');
    assert.equal(
      existsSync(resolve(repoRoot, 'public/sitemap.xml')),
      false,
      'Static public/sitemap.xml must be removed so nginx proxies dynamically',
    );
    const nginxConf = readFileSync(resolve(repoRoot, 'nginx.conf.template'), 'utf8');
    assert.match(nginxConf, /location\s*=\s*\/sitemap\.xml\s*\{[\s\S]*?proxy_pass\s+\$\{API_UPSTREAM_URL\}\/sitemap\.xml;/);
  });
});
