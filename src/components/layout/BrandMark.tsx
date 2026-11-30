export interface BrandMarkProps {
  className?: string;
}

/** The Magnum-Chess Knight emblem. Decorative: whatever holds it provides the accessible name. */
export function BrandMark({ className }: BrandMarkProps) {
  return (
    <svg
      className={className ? `magnum-mark ${className}` : 'magnum-mark'}
      viewBox="0 0 32 36"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="currentColor"
        d="m15 2 3 5 5 2 6 8-3 5-5-1-4-4-4 4 7 4 4 4v4H5v-6l3-4 3-8-6 4-3-3 5-8 6-3z"
      />
      {/* Eye and base groove, cut out in the colour of the surface behind the mark. */}
      <path className="magnum-mark-cut" d="m17 10 2.6 1.6M8 29h13" />
    </svg>
  );
}
