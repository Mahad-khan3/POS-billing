const variants = {
  default: 'bg-gradient-to-br from-burgundy to-burgundy-dark',
  warning: 'bg-gradient-to-br from-[#F59E0B] to-[#D97706]',
  danger: 'bg-gradient-to-br from-[#DC2626] to-[#B91C1C]',
};

export default function StatCard({ label, value, icon: Icon, variant = 'default' }) {
  return (
    <div className="dash-card dash-card-hover relative flex min-h-[84px] items-center gap-3.5 overflow-hidden px-[18px] py-3.5">
      <span
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white shadow-[0_4px_10px_rgba(94,11,31,0.25)] ${
          variants[variant] || variants.default
        }`}
      >
        <Icon size={24} strokeWidth={2} />
      </span>
      <div className="min-w-0">
        <p className="truncate text-[13px] font-semibold text-[#555]">{label}</p>
        <p className="mt-0.5 truncate text-2xl font-bold tracking-tight text-[#1A1A1A]">{value}</p>
      </div>
      <svg
        aria-hidden="true"
        viewBox="0 0 120 60"
        preserveAspectRatio="none"
        className="pointer-events-none absolute -bottom-1 -right-1 h-16 w-24"
        fill="rgba(163,29,60,0.06)"
      >
        <path d="M120 60 C 96 60 88 34 62 34 C 40 34 30 48 8 48 L0 48 L0 60 Z" />
      </svg>
    </div>
  );
}
