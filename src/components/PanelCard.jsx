export default function PanelCard({ title, subtitle, icon: Icon, action, children, className = '', bodyClassName = '' }) {
  return (
    <section className={`dash-panel ${className}`}>
      <div className="dash-panel-header flex items-center justify-between gap-3 px-5 py-4">
        <div className="flex min-w-0 items-center gap-2.5">
          {Icon && (
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-gradient-to-br from-burgundy to-burgundy-dark text-white shadow-[0_3px_8px_rgba(94,11,31,0.22)]">
              <Icon size={16} strokeWidth={2.2} />
            </span>
          )}
          <div className="min-w-0">
            <h3 className="truncate text-[17px] font-bold leading-tight text-[#1A1A1A]">{title}</h3>
            {subtitle && <p className="mt-0.5 truncate text-[13px] text-[#6B6B6B]">{subtitle}</p>}
          </div>
        </div>
        {action}
      </div>
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}
