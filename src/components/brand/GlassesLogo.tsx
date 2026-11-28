/** Line-drawn glasses: the BM® Studio mark. Decorative; pair it with a text label. */
export function GlassesLogo({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="34"
      height="14"
      viewBox="0 0 34 14"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="7" cy="7" r="5.5" />
      <circle cx="27" cy="7" r="5.5" />
      <path d="M12.5 6 Q17 3 21.5 6" />
    </svg>
  );
}
