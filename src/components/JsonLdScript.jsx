import { useEffect } from 'react';
import { serializeJsonLd } from '../utils/jsonLd';

/**
 * Menyuntikkan <script type="application/ld+json"> terkelola ke <head>
 * dan menghapusnya otomatis saat komponen dilepas atau data kosong.
 */
export default function JsonLdScript({ id, data }) {
  const serialized = data ? serializeJsonLd(data) : '';

  useEffect(() => {
    const selector = `script[type="application/ld+json"][data-managed-jsonld="${id}"]`;
    const existing = document.head.querySelector(selector);

    if (!serialized) {
      if (existing) existing.remove();
      return undefined;
    }

    let script = existing;
    if (!script) {
      script = document.createElement('script');
      script.type = 'application/ld+json';
      script.setAttribute('data-managed-jsonld', id);
      script.setAttribute('data-testid', id);
      document.head.appendChild(script);
    }
    script.textContent = serialized;

    return () => {
      const node = document.head.querySelector(selector);
      if (node) node.remove();
    };
  }, [id, serialized]);

  return null;
}
