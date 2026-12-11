import Image from 'next/image';

export function Logo({ size = 22, variant = 'transparent' }: { size?: number; variant?: 'transparent' | 'white' }) {
  const src = variant === 'white' ? '/arc-logo.png' : '/arc-logo-noback.png';
  return (
    <span className="inline-flex items-center gap-2 font-semibold tracking-tight">
      <span className="relative inline-flex shrink-0 overflow-hidden rounded" style={{ width: size, height: size }}>
        <Image src={src} alt="" fill sizes={`${size}px`} unoptimized className="object-contain" />
      </span>
      <span>Architect<span className="text-cobalt">+</span></span>
    </span>
  );
}
