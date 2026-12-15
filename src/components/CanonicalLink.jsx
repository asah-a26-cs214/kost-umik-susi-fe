import { useLocation } from 'react-router-dom';

const SITE_URL = 'https://kostumiksusi.live';

// Menandai alamat resmi tiap halaman publik, agar salinan di alamat run.app
// tidak dianggap halaman terpisah oleh mesin pencari.
export default function CanonicalLink() {
  const { pathname } = useLocation();
  if (pathname.startsWith('/admin')) return null;

  const path = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  return <link rel="canonical" href={`${SITE_URL}${path}`} />;
}
