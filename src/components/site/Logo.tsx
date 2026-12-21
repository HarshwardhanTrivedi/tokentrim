/** A token (coin) with a slice taken out: the product in one mark. Decorative; the name is text. */
export function LogoMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={className}>
      <rect width="32" height="32" rx="9" fill="#0c0a09" stroke="#ffffff26" />
      <path d="M16 7a9 9 0 1 0 8.5 6" fill="none" stroke="#34d399" strokeWidth="3" strokeLinecap="round" />
      <path d="M19.5 6.5 26 4.5M20.5 9.5l6.5 2" stroke="#fafaf9" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
