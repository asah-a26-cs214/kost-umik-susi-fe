export default function RoomNotice({ tone = 'success', children }) {
  if (!children) return null;
  return tone === 'error' ? (
    <p role="alert" className="rounded-xl bg-error-bg p-3 text-sm text-error-ink">
      {children}
    </p>
  ) : (
    <p role="status" className="rounded-xl bg-available-bg p-3 text-sm text-available-ink">
      {children}
    </p>
  );
}
