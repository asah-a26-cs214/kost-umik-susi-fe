import { editHeadingId } from '../../utils/adminRooms';

export default function EditCard({ section, title, aside = null, children }) {
  const headingId = editHeadingId(section);
  return (
    <section
      aria-labelledby={headingId}
      data-edit-section={section}
      data-form-card={section}
      className="min-w-0 space-y-4 rounded-2xl border border-card-line bg-surface p-4 lg:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={headingId} className="text-[16px] leading-6 font-semibold text-ink">
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}
