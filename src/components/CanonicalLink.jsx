import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useHeadMeta } from '../utils/headMetaContext';
import { buildCanonicalHref, shouldEmitCanonical } from '../utils/headMeta';

// Menandai alamat resmi tiap halaman publik dan memasang meta robots=noindex
// pada halaman tidak ditemukan (mis. /kamar/<kode tidak ada>) tanpa canonical yang bertentangan.
export default function CanonicalLink() {
  const { pathname } = useLocation();
  const { noindex } = useHeadMeta();

  useEffect(() => {
    const existing = document.head.querySelector('meta[name="robots"][data-managed="head-meta"]');
    if (noindex) {
      if (!existing) {
        const meta = document.createElement('meta');
        meta.setAttribute('name', 'robots');
        meta.setAttribute('content', 'noindex');
        meta.setAttribute('data-managed', 'head-meta');
        document.head.appendChild(meta);
      } else {
        existing.setAttribute('content', 'noindex');
      }
    } else if (existing) {
      existing.remove();
    }
    return () => {
      const node = document.head.querySelector('meta[name="robots"][data-managed="head-meta"]');
      if (node && !noindex) node.remove();
    };
  }, [noindex]);

  if (!shouldEmitCanonical(pathname, noindex)) return null;

  return <link rel="canonical" href={buildCanonicalHref(pathname)} />;
}
