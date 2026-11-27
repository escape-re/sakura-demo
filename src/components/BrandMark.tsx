interface BrandMarkProps {
  readonly className?: string;
}

/** Original blossom sign: a ring with five petals. No third-party assets. */
export function BrandMark({ className }: BrandMarkProps) {
  const petalAngles = [0, 72, 144, 216, 288];

  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      aria-hidden="true"
      focusable="false"
      role="presentation"
    >
      <circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" strokeWidth="2" />
      <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        {petalAngles.map((angle) => (
          <path
            key={angle}
            d="M24 24 C20 19 20 12 24 8 C28 12 28 19 24 24 Z"
            transform={`rotate(${angle} 24 24)`}
          />
        ))}
      </g>
      <circle cx="24" cy="24" r="2.5" fill="currentColor" />
    </svg>
  );
}
