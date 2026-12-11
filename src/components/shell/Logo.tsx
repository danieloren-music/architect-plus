import Image from 'next/image';

export function Logo({ size = 22 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2 font-semibold tracking-tight">
      <span className="relative inline-flex shrink-0 overflow-hidden rounded" style={{ width: size, height: size }}>
        <Image src="/arc-plus-logo.jpeg" alt="" fill sizes={`${size}px`} className="scale-[1.35] object-contain" />
      </span>
      <span>Architect<span className="text-cobalt">+</span></span>
    </span>
  );
}
