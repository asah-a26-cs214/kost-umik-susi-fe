export default function BrandLogo({
  alt = '',
  size = 40,
  loading,
  className = 'h-10 w-10 rounded-xl shadow-2xs',
}) {
  return (
    <picture className="shrink-0">
      <source srcSet="/logo-kost-umik-susi.webp" type="image/webp" />
      <img
        src="/logo-kost-umik-susi.png"
        alt={alt}
        width={size}
        height={size}
        loading={loading}
        decoding="async"
        className={`block shrink-0 object-cover ${className}`.trim()}
      />
    </picture>
  );
}
