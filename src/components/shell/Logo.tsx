export function Logo({ size = 22 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2 font-semibold tracking-tight">
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
        <rect x="2" y="3" width="7" height="6" rx="1.5" stroke="#2347C5" strokeWidth="1.8" />
        <rect x="15" y="3" width="7" height="6" rx="1.5" stroke="#2347C5" strokeWidth="1.8" />
        <rect x="8.5" y="15" width="7" height="6" rx="1.5" fill="#2347C5" />
        <path d="M5.5 9v3.5h13V9M12 12.5V15" stroke="#2347C5" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <span>Architect<span className="text-cobalt">+</span></span>
    </span>
  );
}
