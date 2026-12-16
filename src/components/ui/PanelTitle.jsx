export default function PanelTitle({ id, icon, children, as: Heading = 'h2' }) {
  return (
    <Heading id={id} className="flex items-center gap-2.5 text-[18px] leading-[26px] font-semibold text-ink">
      <span
        aria-hidden="true"
        data-testid="panel-pictogram"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-primary-soft text-primary-strong"
      >
        {icon}
      </span>
      <span>{children}</span>
    </Heading>
  );
}
