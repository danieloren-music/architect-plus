import Image from 'next/image';

export function Logo({ size = 22 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2 font-semibold tracking-tight">
      <span className="relative inline-flex shrink-0 overflow-hidden rounded" style={{ width: size, height: size }}>
        <Image src="/architect-plus-logo.jpeg" alt="" fill sizes={`${size}px`} className="scale-[1.8] object-cover" />
      </span>
      <span>Architect<span className="text-cobalt">+</span></span>
    </span>
  );
}
